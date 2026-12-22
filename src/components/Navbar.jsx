
import { useNavigate, Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  const handleHome = () => {
    navigate("/");
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={handleHome}>
        Tech<span>Consult</span>
      </Link>

      <ul className="nav-links">
        <li>
          <button className="nav-link-btn" onClick={handleHome}>
            Home
          </button>
        </li>

        <li>
  <Link to="/#consultants">Find Consultants</Link>
</li>
        <li><Link to="/membership">Membership</Link></li>
        <li><Link to="/contact">Contact Us</Link></li>
        <li><Link to="/add-consultant">Add Consultant</Link></li>
        <li><a href="/#about">About Us</a></li>
      </ul>

      <div className="nav-buttons">
        <button
          className="login-btn"
          onClick={() => navigate("/login")}
        >
          Login
        </button>

        <button
          className="register-btn"
          onClick={() => navigate("/register")}
        >
          Register
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
