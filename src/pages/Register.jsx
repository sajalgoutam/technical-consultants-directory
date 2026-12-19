
import { Link } from "react-router-dom";
import "./Register.css";

function Register() {
  const handleRegister = (e) => {
    e.preventDefault();

    const password = e.target.password.value;
    const confirmPassword = e.target.confirmPassword.value;

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    alert("Registration form submitted successfully!");
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <Link to="/" className="register-logo">
          Tech<span>Consult</span>
        </Link>

        <h2>Create Your Account</h2>

        <p className="register-subtitle">
          Join TechConsult and explore new opportunities.
        </p>

        <form onSubmit={handleRegister}>

          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            placeholder="Enter your full name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            required
          />

          <label>Mobile Number</label>
          <input
            type="tel"
            name="mobile"
            placeholder="Enter mobile number"
            pattern="[0-9]{10}"
            title="Enter a valid 10-digit mobile number"
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Create password"
            minLength="6"
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm your password"
            minLength="6"
            required
          />

          <button type="submit" className="register-submit">
            Create Account
          </button>

        </form>

        <p className="register-switch">
          Already have an account?
          <Link to="/login"> Login</Link>
        </p>

        <Link to="/" className="register-back">
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default Register;
