import logo from '../assets/logo-transparent.png'

function Navbar() {
  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <a href="/" className="navbar-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <div className="navbar-links">
          <a href="#about">About PaySplit</a>
          <a href="#blog">Blog</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="navbar-actions">
          <a href="/login" className="login-link">
            Login <span>→</span>
          </a>

          <a href="/register" className="navbar-cta">
            Get Started <span>→</span>
          </a>
        </div>
      </nav>
    </header>
  )
}

export default Navbar