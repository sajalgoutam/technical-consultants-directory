
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { registerClient } from "../api/consultantsApi";
import "./Register.css";

function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultPlan = searchParams.get("plan") || "";
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    const form = e.target;

    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    const newClient = {
      fullName: form.fullName.value,
      email: form.email.value,
      mobile: form.mobile.value,
      plan: form.plan.value,
      password
    };

    try {
      setIsSubmitting(true);
      await registerClient(newClient);
      alert("Client account registered successfully!");
      form.reset();
      navigate("/login");
    } catch (error) {
      console.error("Registration error:", error);
      alert(error.message || "Unable to register account.");
    } finally {
      setIsSubmitting(false);
    }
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
          <select name="plan" required defaultValue={defaultPlan}>
            <option value="" disabled>Select Client Plan</option>
            <option value="Client Free">Client Free</option>
            <option value="Client Standard">Client Standard</option>
            <option value="Client Verified">Client Verified</option>
            <option value="Client Premium">Client Premium</option>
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

          <button type="submit" className="register-submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating Account..." : "Create Account"}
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
