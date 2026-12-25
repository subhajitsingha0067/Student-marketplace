
### Flow

1. Open a conversation over HTTP. The client uses the existing REST endpoints to get or create the conversation and load its message history.
2. Connect when the chat screen opens. The frontend opens a WebSocket using the logged-in user’s JWT. The backend verifies the JWT and identifies the user.
3. Join the conversation. The client sends a join event with the conversation ID. The backend checks that the authenticated user is a buyer or seller in that conversation.
4. Send a message. The client sends the conversation ID and message text. The backend checks membership again, validates the text, saves it to the database, and sends the saved message to both participants who are currently connected.
5. Close on exit. When the user leaves the chat screen, the frontend closes the WebSocket.
6. Recover after disconnects. When the chat opens or reconnects, the client reloads history over REST so it can catch up on messages it missed.

That keeps sockets limited to active chat screens. It also avoids losing messages: the database is the source of truth, and the socket only delivers new messages live.