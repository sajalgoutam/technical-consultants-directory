
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginClient } from "../api/consultantsApi";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const form = e.target;

    try {
      setIsSubmitting(true);
      const client = await loginClient({
        email: form.email.value,
        password: form.password.value
      });

      localStorage.setItem("loggedInClient", JSON.stringify(client));
      window.dispatchEvent(new Event("auth-change"));
      alert(`Welcome back, ${client.fullName}!`);
      navigate("/");
    } catch (error) {
      console.error("Login error:", error);
      alert(error.message || "Invalid email or password.");
    } finally {
      setIsSubmitting(false);
    }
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
            name="email"
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            required
          />

          <button type="submit" className="auth-submit" disabled={isSubmitting}>
            {isSubmitting ? "Logging in..." : "Login"}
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
