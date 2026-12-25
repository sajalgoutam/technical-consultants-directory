
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./Terms.css";

function Terms() {
  return (
    <>
      <Navbar />
      <div className="terms-page">
      <div className="terms-container">

        <Link to="/" className="terms-back">
          ← Back to Home
        </Link>

        <div className="terms-heading">
          <span>TECHCONSULT</span>
          <h1>Terms & Conditions</h1>
          <p>Last Updated: December 2026</p>
        </div>

        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By using TechConsult, users agree to follow
            the terms and conditions described on this page.
          </p>
        </section>

        <section>
          <h2>2. User Accounts</h2>
          <p>
            Users should provide accurate information when
            creating an account or submitting a consultant profile.
          </p>
        </section>

        <section>
          <h2>3. Consultant Profiles</h2>
          <p>
            Consultants are responsible for the accuracy of their
            professional details, skills and experience.
          </p>
        </section>

        <section>
          <h2>4. Acceptable Use</h2>
          <p>
            Users must not submit misleading information,
            misuse the platform or violate other users' rights.
          </p>
        </section>

        <section>
          <h2>5. Membership</h2>
          <p>
            Membership information and available plans may be
            updated as the platform develops.
          </p>
        </section>

        <section>
          <h2>6. Contact</h2>
          <p>
            For questions about these terms, visit our
            <Link to="/contact"> Contact Us </Link> page.
          </p>
        </section>

      </div>
    </div>
    <Footer />
    </>
  );
}

export default Terms;
