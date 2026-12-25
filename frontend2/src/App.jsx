import { useEffect, useRef, useState } from 'react'
import socket from "./socket";
import './App.css'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
const savedToken = () => localStorage.getItem('campusToken') || ''

// All HTTP calls go through this helper. Private requests include the saved JWT.
async function request(path, { token = '', ...options } = {}) {
  const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${API}${path}`, { ...options, headers })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`)
  return result.data
}

function userIdFromToken(token) {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).userId } catch { return '' }
}
function mergeMessages(current, incoming) {
  const byId = new Map(current.map(message => [message.id, message]))
  for (const message of incoming) {
    if (message?.id) byId.set(message.id, message)
  }
  return [...byId.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
}
function joinConversationRoom(conversationId) {
  return new Promise((resolve, reject) => {
    if (!socket.connected) {
      reject(new Error("Socket is not connected"));
      return;
    }

    socket.timeout(5000).emit(
      "joinConversation",
      { conversationId },
      (error, response) => {
        if (error) {
          reject(new Error("Joining conversation timed out"));
          return;
        }

        if (!response?.ok) {
          reject(
            new Error(response?.error || "Could not join conversation")
          );
          return;
        }

        resolve();
      }
    );
  });
}
function leaveConversationRoom(conversationId) {
  if (!conversationId || !socket.connected) return;

  socket.emit("leaveConversation", conversationId);
}

function App() {
  const [token, setToken] = useState(savedToken)
  const [user, setUser] = useState(null)
  const [section, setSection] = useState('Products')
  const [products, setProducts] = useState([])
  const [colleges, setColleges] = useState([])
  const [campusCollegeId, setCampusCollegeId] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [myProducts, setMyProducts] = useState([])
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const messageListRef = useRef(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ username: '', email: '', password: '', collegeId: '' })
  const [productForm, setProductForm] = useState({ name: '', price: '', description: '', images: null })
  const [editingId, setEditingId] = useState('')
  const [messageText, setMessageText] = useState('')
  const userId = userIdFromToken(token)

  const campusCollege = colleges.find(college => college.id === campusCollegeId)
  const profileCollege = user?.collegeName || campusCollege?.name || 'Campus not linked'
  const productsById = new Map()
  for (const product of [...products, ...myProducts]) {
    const previous = productsById.get(product.id)
    productsById.set(product.id, {
      ...previous,
      ...product,
      images: product.images?.length ? product.images : previous?.images || [],
    })
  }
  const exploreProducts = [...productsById.values()]
  const myListingsWithImages = myProducts.map(product => ({
    ...product,
    images: product.images?.length ? product.images : productsById.get(product.id)?.images || [],
  }))

  async function loadProducts(collegeId = campusCollegeId) {
    if (!collegeId) {
      setProducts([])
      return
    }
    const rows = await request(`/products/view?collegeId=${encodeURIComponent(collegeId)}`)
    setProducts(Array.isArray(rows) ? rows : [])
  }
  async function loadMyProducts(currentToken = token) {
    setMyProducts(await request('/products/get-my-products', { token: currentToken }))
  }
  async function loadConversations(currentToken = token) {
    setConversations(await request('/chat/conversations', { token: currentToken }))
  }

  useEffect(() => {
    request('/auth/get-colleges')
      .then(data => setColleges(Array.isArray(data.colleges) ? data.colleges : []))
      .catch(error => setNotice(error.message))
  }, [])
  useEffect(() => {
    if (!profileOpen) return undefined
    const closeOnEscape = event => { if (event.key === 'Escape') setProfileOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [profileOpen])
  useEffect(() => {
    const conversationId = activeConversation?.id
    if (!conversationId) return undefined

    function handleNewMessage(message) {
      if (message.conversationId !== conversationId) return
      setMessages(current => mergeMessages(current, [message]))
    }

    socket.on('newMessage', handleNewMessage)
    return () => socket.off('newMessage', handleNewMessage)
  }, [activeConversation?.id])
  useEffect(() => {
    const list = messageListRef.current
    if (!list) return
    list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
  }, [activeConversation?.id, messages])
  useEffect(() => {
    if (!token) { setUser(null); setMyProducts([]); setConversations([]); setProducts([]); setCampusCollegeId(''); return }
    request('/auth/get-user', { token }).then(account => {
      setUser(account)
      const rememberedCollegeId = account.collegeId || localStorage.getItem(`campusCollege:${account.email?.toLowerCase()}`) || ''
      setCampusCollegeId(rememberedCollegeId)
      if (rememberedCollegeId) loadProducts(rememberedCollegeId).catch(error => setNotice(error.message))
      else setProducts([])
    }).catch(error => {
      setNotice(error.message); localStorage.removeItem('campusToken'); setToken('')
    })
    loadMyProducts(token).catch(error => setNotice(error.message))
    loadConversations(token).catch(error => setNotice(error.message))
  }, [token])

  async function submitAuth(event) {
    event.preventDefault(); setBusy(true); setNotice('')
    try {
      const data = await request(`/auth/${authMode}`, { method: 'POST', body: JSON.stringify(authForm) })
      if (authMode === 'register') {
        localStorage.setItem(`campusCollege:${authForm.email.trim().toLowerCase()}`, authForm.collegeId)
        setNotice('Account created. Sign in with your new account.'); setAuthMode('login')
      } else {
        localStorage.setItem('campusToken', data.token); setToken(data.token); setAuthForm({ username: '', email: '', password: '', collegeId: '' }); setNotice('Signed in.')
      }
    } catch (error) { setNotice(error.message) } finally { setBusy(false) }
  }

  async function logout() {
    try { await request('/auth/logout', { method: 'POST', token }) } catch (error) { setNotice(error.message) }
    localStorage.removeItem('campusToken'); setToken(''); setUser(null); setActiveConversation(null); setMessages([]); setProfileOpen(false)
  }

  function startEdit(product) {
    setEditingId(product.id)
    setProductForm({ name: product.name, price: String((product.price / 100).toFixed(2)), description: product.description, images: null })
  }
  async function submitProduct(event) {
    event.preventDefault(); setBusy(true); setNotice('')
    try {
      if (editingId) {
        const body = { name: productForm.name, price: Math.round(Number(productForm.price) * 100), description: productForm.description }
        await request(`/products/update/${editingId}`, { method: 'PATCH', token, body: JSON.stringify(body) })
        setNotice('Listing updated.')
      } else {
        const body = new FormData()
        body.append('name', productForm.name); body.append('price', String(Math.round(Number(productForm.price) * 100))); body.append('description', productForm.description)
        Array.from(productForm.images || []).slice(0, 5).forEach(file => body.append('images', file))
        await request('/products/sell', { method: 'POST', token, body })
        setNotice('Listing created.')
      }
      setProductForm({ name: '', price: '', description: '', images: null }); setEditingId('')
      await loadProducts(); await loadMyProducts()
    } catch (error) { setNotice(error.message) } finally { setBusy(false) }
  }
  async function deleteProduct(id) {
    if (!window.confirm('Delete this listing?')) return
    try { await request(`/products/delete/${id}`, { method: 'DELETE', token }); setNotice('Listing deleted.'); await loadProducts(); await loadMyProducts() }
    catch (error) { setNotice(error.message) }
  }
  async function openConversation(product) {
    try {
      const conversation = await request('/chat/conversations', { method: 'POST', token, body: JSON.stringify({ productId: product.id }) })
      if (activeConversation?.id !== conversation.id) {
        leaveConversationRoom(activeConversation?.id);
        setMessages([])
      }
      setActiveConversation(conversation)
      setSection('Chat')
      await joinConversationRoom(conversation.id);
      await loadConversations()
      const history = await request(`/chat/conversations/${conversation.id}/messages`, { token })
      setMessages(current => mergeMessages(current, history.messages || []))
    } catch (error) { setNotice(error.message) }
  }
async function selectConversation(conversation) {
  try {
    if (activeConversation?.id !== conversation.id) {
      leaveConversationRoom(activeConversation?.id);
      setMessages([])
    }

    setActiveConversation(conversation)
    await joinConversationRoom(conversation.id);

    const history = await request(
      `/chat/conversations/${conversation.id}/messages`,
      { token }
    );

    setMessages(current => mergeMessages(current, history.messages || []));
  } catch (error) {
    setNotice(error.message);
  }
}
function sendMessage(event) {
  event.preventDefault();

  const conversationId = activeConversation?.id;
  const body = messageText.trim();
  if (!conversationId || !body) return;

  socket.timeout(5000).emit(
    "sendMessage",
    { conversationId, body },
    (error, response) => {
      if (error) {
        setNotice("Message could not be sent. Please try again.");
        return;
      }
      if (!response?.ok) {
        setNotice(response?.error || "Could not send message");
        return;
      }

      setMessages(current => mergeMessages(current, [response.message]));
      setMessageText("");
    }
  );
}

// this for whenevr internet lost and user reconnects to socket and has to join in the last convo room
useEffect(() => {
  const handleConnect = async () => {
    if (!activeConversation || !token) return;

    try {
      // Rejoin the active conversation room
      await joinConversationRoom(activeConversation.id);

      // Reload history to recover missed messages
      const history = await request(
        `/chat/conversations/${activeConversation.id}/messages`,
        { token }
      );

      setMessages(current => mergeMessages(current, history.messages || []));
    } catch (error) {
      console.error("Failed to restore chat:", error);
      setNotice("Could not reconnect to chat. Please try again.");
    }
  };

  socket.on("connect", handleConnect);

  return () => {
    socket.off("connect", handleConnect);
  };
}, [activeConversation?.id, token]);

useEffect(() => {   // so whenevr the dependency token arry changes this code reruns
  if (!token) {
    socket.disconnect();
    return;
  }

  socket.auth = { token };

  const onConnect = () => {
    console.log("Socket connected:", socket.id);
  };

  const onConnectError = (error) => {
    console.error("Socket connection failed:", error.message);
  };

  socket.on("connect", onConnect);
  socket.on("connect_error", onConnectError);
  socket.connect();

  return () => {   //cleanup function //It disconnects the old socket connection so you don't leave unnecessary connections open.
    socket.off("connect", onConnect);
    socket.off("connect_error", onConnectError);
    socket.disconnect();
  };
}, [token]);


//this one is for when internt disconnects and we reconnect back to socket but it dont know which convo to join
useEffect(() => {
  const handleConnect = () => {
    if (activeConversation) {
      joinConversationRoom(activeConversation.id);
    }
  };

  socket.on("connect", handleConnect);

  return () => {
    socket.off("connect", handleConnect);
  };
}, [activeConversation?.id]);



  return <main className="app">
    <header className="top">
      <a className="brand" href="#top" aria-label="Campus Finds home"><span className="brand-mark">c</span><span>campus<span className="brand-light">finds</span></span></a>
      <nav className="main-nav" aria-label="Main navigation">
        <button className={section === 'Products' ? 'nav-link active' : 'nav-link'} onClick={() => setSection('Products')}>Explore</button>
        {user && <button className={section === 'My listings' ? 'nav-link active' : 'nav-link'} onClick={() => setSection('My listings')}>Sell</button>}
        {user && <button className={section === 'Chat' ? 'nav-link active' : 'nav-link'} onClick={() => setSection('Chat')}>Messages</button>}
      </nav>
      <div className="header-actions">
        {user ? <button className="profile-trigger" aria-label="Open profile" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}><span>{user.username?.slice(0, 1)?.toUpperCase() || 'U'}</span><span className="profile-trigger-name">{user.username}</span><span aria-hidden="true">⌄</span></button> : <button className="button-quiet" onClick={() => { setAuthMode('login'); document.getElementById('account-panel')?.scrollIntoView({ behavior: 'smooth' }) }}>Sign in</button>}
        {!user && <button className="button-dark header-join" onClick={() => { setAuthMode('register'); document.getElementById('account-panel')?.scrollIntoView({ behavior: 'smooth' }) }}>Join the community</button>}
      </div>
    </header>

    {user && profileOpen && <>
      <button className="profile-backdrop" aria-label="Close profile" onClick={() => setProfileOpen(false)} />
      <aside className="profile-drawer" role="dialog" aria-modal="true" aria-label="Your profile">
        <div className="profile-drawer-heading"><div><span className="eyebrow">YOUR ACCOUNT</span><h2>Profile</h2></div><button className="profile-close" aria-label="Close profile" onClick={() => setProfileOpen(false)}>×</button></div>
        <div className="profile-identity"><span className="profile-avatar">{user.username?.slice(0, 1)?.toUpperCase() || 'U'}</span><div><strong>{user.username}</strong><span>Campus member</span></div></div>
        <dl className="profile-details"><div><dt>Username</dt><dd>{user.username || '—'}</dd></div><div><dt>Email</dt><dd>{user.email || '—'}</dd></div><div><dt>College</dt><dd>{profileCollege}</dd></div></dl>
        <button className="profile-logout" onClick={logout}>Log out <span aria-hidden="true">↗</span></button>
      </aside>
    </>}

    {section === 'Products' && <>
      <section className="browse-section" id="product-browser">
        <div className="browse-heading"><div><span className="eyebrow">A GOOD PLACE TO START</span><h2>Explore the marketplace</h2><p>Find something useful. Give a good thing a second life.</p></div><button className="refresh-button" onClick={() => loadProducts().catch(error => setNotice(error.message))} aria-label="Refresh listings">↻ <span>Refresh</span></button></div>
        <div className="listing-heading"><div><h3>{campusCollege ? `Finds at ${campusCollege.name}` : 'Your listings'}</h3><span>{exploreProducts.length} {exploreProducts.length === 1 ? 'item' : 'items'} to explore</span></div></div>
        {user && !campusCollegeId && <p className="campus-feed-note">Your college isn’t linked to this session, so only your own listings are shown.</p>}
        {exploreProducts.length === 0 ? <div className="empty-state"><span>✳</span><h3>No finds here just yet</h3><p>New listings from your campus will appear here.</p></div> : <div className="cards">{exploreProducts.map((product, index) => <article className="card" key={product.id}>
          <div className="product-photo-wrap">{product.images?.[0] ? <img className="product-image" src={product.images[0].imageUrl} alt={product.name}/> : <div className={`product-placeholder placeholder-${index % 4}`}><span>{product.name?.slice(0, 1)?.toUpperCase() || '✳'}</span></div>}</div>
          <div className="product-card-body"><div className="product-card-title"><h3>{product.name}</h3><strong>₹{(product.price / 100).toFixed(2)}</strong></div><p className="product-description">{product.description}</p><div className="product-card-footer"><span className="seller-mark">{(product.sellerName || (product.sellerId === userId ? user?.username : 'Student seller'))?.slice(0, 1)?.toUpperCase() || 'S'}</span><span>Sold by <strong>{product.sellerName || (product.sellerId === userId ? user?.username : 'Student seller')}</strong></span><div className="card-actions"><button className="details-button" onClick={async () => { try { const detail = await request(`/products/get-product/${product.id}`); window.alert(`${detail.name}\n\n${detail.description}\n\nPrice: ₹${(detail.price / 100).toFixed(2)}\n\nID: ${detail.id}`) } catch (error) { setNotice(error.message) } }}>Details</button>{user && product.sellerId !== userId && <button className="message-button" onClick={() => openConversation(product)} aria-label={`Message seller about ${product.name}`}>↗</button>}</div></div></div>
        </article>)}</div>}
      </section>
    </>}

    {!user && <section className="panel account-panel" id="account-panel"><div className="account-intro"><span className="eyebrow">YOUR CAMPUS, YOUR COMMUNITY</span><h2>{authMode === 'login' ? 'Welcome back' : 'Find your people on campus'}</h2><p>{authMode === 'login' ? 'Sign in to pick up where you left off.' : 'Create an account to browse, list, and connect with students nearby.'}</p></div>
      <form className="form-row" onSubmit={submitAuth}>{authMode === 'register' && <label>Username<input required minLength="3" maxLength="24" value={authForm.username} onChange={event => setAuthForm({ ...authForm, username: event.target.value })}/></label>}
        {authMode === 'register' && <label>College<select required value={authForm.collegeId} onChange={event => setAuthForm({ ...authForm, collegeId: event.target.value })}><option value="">Choose your college</option>{colleges.map(college => <option key={college.id} value={college.id}>{college.name}</option>)}</select></label>}
        <label>Email<input type="email" required value={authForm.email} onChange={event => setAuthForm({ ...authForm, email: event.target.value })}/></label>
        <label>Password<input type="password" required minLength={authMode === 'register' ? 5 : 1} value={authForm.password} onChange={event => setAuthForm({ ...authForm, password: event.target.value })}/></label>
        <button disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Register'}</button>
      </form><button className="link-button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>
    </section>}

    {section === 'My listings' && user && <section className="panel"><h2>{editingId ? 'Edit listing' : 'Create a listing'}</h2>
      <form className="product-form" onSubmit={submitProduct}><label>Name<input required minLength="2" maxLength="255" value={productForm.name} onChange={event => setProductForm({ ...productForm, name: event.target.value })}/></label>
        <label>Price in rupees<input type="number" required min="0.01" step="0.01" value={productForm.price} onChange={event => setProductForm({ ...productForm, price: event.target.value })}/></label>
        <label>Description<textarea required minLength="5" value={productForm.description} onChange={event => setProductForm({ ...productForm, description: event.target.value })}/></label>
        {!editingId && <label>Images (up to 5)<input type="file" accept="image/*" multiple onChange={event => setProductForm({ ...productForm, images: event.target.files })}/></label>}
        <div className="actions"><button disabled={busy}>{editingId ? 'Save changes' : 'Create listing'}</button>{editingId && <button type="button" onClick={() => { setEditingId(''); setProductForm({ name: '', price: '', description: '', images: null }) }}>Cancel edit</button>}</div>
      </form><h2 className="subheading">My products</h2>
      {myListingsWithImages.length === 0 ? <p>You have no listings.</p> : <div className="cards">{myListingsWithImages.map((product, index) => <article className="card my-listing-card" key={product.id}><div className="my-listing-photo-wrap">{product.images?.[0] ? <img className="my-listing-photo" src={product.images[0].imageUrl} alt={product.name}/> : <div className={`product-placeholder placeholder-${index % 4}`}><span>{product.name?.slice(0, 1)?.toUpperCase() || '✳'}</span></div>}</div><div className="my-listing-top"><span className="listing-status"><i /> Listed</span></div><h3>{product.name}</h3><p>{product.description}</p><p className="my-listing-price">₹{(product.price / 100).toFixed(2)}</p><div className="my-listing-actions"><button onClick={() => startEdit(product)}>Edit listing</button><button onClick={() => deleteProduct(product.id)}>Remove</button></div></article>)}</div>}
    </section>}

    {section === 'Chat' && user && <section className="panel"><h2>Conversations</h2><button onClick={() => loadConversations().catch(error => setNotice(error.message))}>Refresh</button>
      {conversations.length === 0 ? <p>No conversations yet. Start one using “Message seller” on a product.</p> : <div className="chat-layout"><div className="conversation-list">{conversations.map(conversation => <button key={conversation.id} className={activeConversation?.id === conversation.id ? 'conversation active' : 'conversation'} onClick={() => selectConversation(conversation)}><strong>{conversation.otherUser}</strong><span>{conversation.productName}</span><span className="small">{conversation.id}</span></button>)}</div>
        <div className="messages"><h3>{activeConversation ? `${activeConversation.productName || 'Conversation'}` : 'Select a conversation'}</h3>
          <div className="message-list" ref={messageListRef}>{messages.map(message => <article className={message.senderId === userId ? 'message mine' : 'message'} key={message.id}><p>{message.body}</p><small>{new Date(message.createdAt).toLocaleString()}</small></article>)}</div>
          {activeConversation && <form className="send-form" onSubmit={sendMessage}><input maxLength="2000" value={messageText} onChange={event => setMessageText(event.target.value)} placeholder="Write a message"/><button>Send</button></form>}
        </div></div>}
    </section>}

    {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')}>Dismiss</button></div>}
    <footer>API: {API}</footer>
  </main>
}

export default App
