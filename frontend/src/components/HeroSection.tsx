import laptopImage from '../assets/paysplit-laptop-cutout.png'

function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <div className="hero-text">
          <h1>
            We automate
            <br />
            salary partitions
            <br />
            that ignite
            <br />
            financial clarity.
          </h1>

          <div className="download-buttons">
            <a href="#app-store" className="store-button">
              <span className="store-icon">●</span>
              <span>
                <small>Download on the</small>
                <strong>App Store</strong>
              </span>
            </a>

            <a href="#google-play" className="store-button">
              <span className="store-icon">▶</span>
              <span>
                <small>Download on the</small>
                <strong>Google Play</strong>
              </span>
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src={laptopImage}
            alt="PaySplit dashboard displayed on a laptop"
          />
        </div>
      </div>
    </section>
  )
}

export default HeroSection