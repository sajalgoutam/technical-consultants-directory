
import { Link } from "react-router-dom";
import "./Login.css";

function Login() {
  const handleLogin = (e) => {
    e.preventDefault();
    alert("Login form submitted successfully!");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <Link to="/" className="auth-logo">
          Tech<span>Consult</span>
        </Link>

        <h2>Welcome Back!</h2>
        <p className="auth-subtitle">
          Login to access your account.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            required
          />

          <button type="submit" className="auth-submit">
            Login
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?
          <Link to="/register"> Register</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default Login;
