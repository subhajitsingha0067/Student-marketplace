export function ArtCollage({ primaryImage, secondaryImage, primaryAlt = '', secondaryAlt = '' }) {
  return (
    <div className="hero04-collage" aria-label="Featured campus marketplace listings">
      <div className="hero04-orbit hero04-orbit-one" />
      <div className="hero04-orbit hero04-orbit-two" />
      <figure className="hero04-art-card hero04-art-main">
        {primaryImage ? <img src={primaryImage} alt={primaryAlt} /> : <div className="hero04-art-placeholder"><span>Good things</span><strong>find<br />new homes.</strong><b>✳</b></div>}
        <figcaption>THE CAMPUS EDITION</figcaption>
      </figure>
      <figure className="hero04-art-card hero04-art-secondary">
        {secondaryImage ? <img src={secondaryImage} alt={secondaryAlt} /> : <div className="hero04-secondary-placeholder">✳</div>}
        <figcaption>Passed along with care</figcaption>
      </figure>
      <div className="hero04-art-note hero04-note-top">Made for campus life <span>✳</span></div>
      <div className="hero04-art-note hero04-note-bottom">A community marketplace <span>↗</span></div>
    </div>
  )
}
