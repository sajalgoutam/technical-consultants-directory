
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

    const newClient = {
      id: Date.now(),
      fullName: e.target.fullName.value,
      email: e.target.email.value,
      mobile: e.target.mobile.value,
      plan: e.target.plan.value
    };

    const existingClients = JSON.parse(
      localStorage.getItem("clients") || "[]"
    );

    existingClients.push(newClient);

    localStorage.setItem("clients", JSON.stringify(existingClients));

    alert("Client account registered successfully!");
    e.target.reset();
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

          <label>Client Membership Plan</label>
          <select name="plan" required defaultValue="">
            <option value="" disabled>Select Client Plan</option>
            <option value="Client Free">Client Free</option>
            <option value="Client Verified">Client Verified</option>
            <option value="Client Business">Client Business</option>
            <option value="Client Enterprise">Client Enterprise</option>
          </select>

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
