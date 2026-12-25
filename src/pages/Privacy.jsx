
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./Privacy.css";

function Privacy() {
  return (
    <>
      <Navbar />
      <div className="privacy-page">
      <div className="privacy-container">

        <Link to="/" className="privacy-back">
          ← Back to Home
        </Link>

        <div className="privacy-heading">
          <span>TECHCONSULT</span>
          <h1>Privacy Policy</h1>
          <p>Last Updated: December 2026</p>
        </div>

        <section>
          <h2>1. Introduction</h2>
          <p>
            TechConsult is a technical consultant directory platform.
            This policy explains how information submitted through
            the platform is handled.
          </p>
        </section>

        <section>
          <h2>2. Information We Collect</h2>
          <p>
            Information may include name, email address, location,
            professional skills and consultant profile details
            submitted by users.
          </p>
        </section>

        <section>
          <h2>3. How We Use Information</h2>
          <p>
            Information is intended to help users create profiles,
            discover consultants and communicate about services.
          </p>
        </section>

        <section>
          <h2>4. Information Sharing</h2>
          <p>
            Consultant profile information may be displayed publicly.
            Users should avoid submitting sensitive personal information.
          </p>
        </section>

        <section>
          <h2>5. Data Security</h2>
          <p>
            We aim to protect submitted information. However,
            no online system can guarantee absolute security.
          </p>
        </section>

        <section>
          <h2>6. Contact Us</h2>
          <p>
            For privacy-related questions, please visit our
            <Link to="/contact"> Contact Us </Link> page.
          </p>
        </section>

      </div>
    </div>
    <Footer />
    </>
  );
}

export default Privacy;
