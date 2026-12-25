import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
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
          <Link to="/find-consultants">Find Consultants</Link>
        </li>

        <li><Link to="/membership">Membership</Link></li>
        <li><Link to="/contact">Contact Us</Link></li>
        <li><Link to="/add-consultant">Add Consultant</Link></li>
        <li><a href="/#about">About Us</a></li>
      </ul>

      <div className="nav-buttons">
        {client ? (
          <>
            <span className="nav-user-greeting">Hi, {firstName}</span>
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