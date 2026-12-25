import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="tc-footer">
      <div className="tc-footer-grid">
        <div>
          <h2>
            Tech<span>Consult</span>
          </h2>
          <p>
            A B2B technical consultants marketplace connecting ambitious
            businesses with vetted engineering experts.
          </p>
          <div className="tc-footer-socials">
            <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
              Facebook
            </a>
          </div>
        </div>

        <div className="tc-footer-col">
          <h3>Directory</h3>
          <Link to="/">Home</Link>
          <Link to="/find-consultants">Find Consultants</Link>
          <Link to="/get-matched">Get Matched</Link>
          <Link to="/messages">Messages</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/projects">Project Listings</Link>
          <Link to="/case-studies">Case Studies</Link>
        </div>

        <div className="tc-footer-col">
          <h3>For Users</h3>
          <Link to="/add-consultant">Add Consultant</Link>
          <Link to="/client-project-posting">Post a Project</Link>
          <Link to="/consultation-booking">Book Consultation</Link>
          <Link to="/membership">Membership Pricing</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>

        <div className="tc-footer-col">
          <h3>Company & Legal</h3>
          <Link to="/about">About Us</Link>
          <Link to="/contact">Contact Us</Link>
          <Link to="/faq">FAQs</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div>

        <div className="tc-footer-map">
          <h3>Our Location</h3>
          <p>📍 Nagpur, Maharashtra, India</p>
          <iframe
            title="TechConsult location in Nagpur"
            src="https://maps.google.com/maps?q=Nagpur%2C%20Maharashtra%2C%20India&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>

      <div className="tc-footer-bottom">
        <span>© 2026 TechConsult. All rights reserved.</span>
        <span>Built for connecting businesses with verified technical experts.</span>
      </div>
    </footer>
  );
}

export default Footer;
