import { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import "./Navbar.css";

function readLoggedInClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [client, setClient] = useState(readLoggedInClient);

  useEffect(() => {
    const syncAuth = () => setClient(readLoggedInClient());
    window.addEventListener("storage", syncAuth);
    window.addEventListener("auth-change", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("auth-change", syncAuth);
    };
  }, []);

  const handleHome = () => {
    navigate("/");
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedInClient");
    window.dispatchEvent(new Event("auth-change"));
    navigate("/");
  };

  const firstName = client?.fullName ? client.fullName.split(" ")[0] : "Account";
  const isActive = (path) => (location.pathname === path ? "active" : "");

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={handleHome}>
        Tech<span>Consult</span>
      </Link>

      <ul className="nav-links">
        <li>
          <Link to="/" className={isActive("/")}>
            Home
          </Link>
        </li>
        <li>
          <Link to="/find-consultants" className={isActive("/find-consultants")}>
            Consultants
          </Link>
        </li>
        <li>
          <Link to="/get-matched" className={isActive("/get-matched")}>
            Get Matched
          </Link>
        </li>
        <li>
          <Link to="/messages" className={isActive("/messages")}>
            Messages
          </Link>
        </li>
        <li>
          <Link to="/categories" className={isActive("/categories")}>
            Categories
          </Link>
        </li>
        <li>
          <Link to="/projects" className={isActive("/projects")}>
            Projects
          </Link>
        </li>
        <li>
          <Link to="/case-studies" className={isActive("/case-studies")}>
            Case Studies
          </Link>
        </li>
        <li>
          <Link to="/membership" className={isActive("/membership")}>
            Pricing
          </Link>
        </li>
        <li>
          <Link to="/about" className={isActive("/about")}>
            About
          </Link>
        </li>
        <li>
          <Link to="/contact" className={isActive("/contact")}>
            Contact
          </Link>
        </li>
      </ul>

      <div className="nav-buttons">
        {client ? (
          <>
            <Link to="/dashboard" className="nav-user-greeting">
              Hi, {firstName}
            </Link>
            <button className="login-btn" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <button className="login-btn" onClick={() => navigate("/login")}>
              Login
            </button>

            <button className="register-btn" onClick={() => navigate("/register")}>
              Register
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
