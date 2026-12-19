
import "./Navbar.css";

function Navbar() {
  return (
    <nav className="navbar">
      <a href="/" className="logo">
        Tech<span>Consult</span>
      </a>

      <ul className="nav-links">
        <li><a href="/">Home</a></li>
        <li><a href="#consultants">Find Consultants</a></li>
        <li><a href="#plans">Membership</a></li>
        <li><a href="#about">About Us</a></li>
      </ul>

      <div className="nav-buttons">
        <button className="login-btn">Login</button>
        <button className="register-btn">Register</button>
      </div>
    </nav>
  );
}

export default Navbar;
