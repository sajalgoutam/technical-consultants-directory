
import { useNavigate, Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        Tech<span>Consult</span>
      </Link>

      <ul className="nav-links">
        <li><Link to="/">Home</Link></li>
        <li><a href="/#consultants">Find Consultants</a></li>
<li>
  <Link to="/membership">Membership</Link>
  
</li>       
<li><Link to="/contact">Contact Us</Link></li>

<li>
  <Link to="/add-consultant">Add Consultant</Link>
</li>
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
