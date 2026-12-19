
import Navbar from "./components/Navbar";
import "./App.css";

function App() {
  return (
    <>
      <Navbar />

      <section className="hero">
        <div className="hero-content">
          <span className="hero-tag">
            YOUR TECHNOLOGY PARTNER
          </span>

          <h1>
            Find the Right Technical
            <span> Consultant for Your Business</span>
          </h1>

          <p>
            Connect with experienced technology experts
            and find the right solutions to grow your business.
          </p>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search Java, React, Python..."
            />

            <button>Search Consultants</button>
          </div>

          <div className="hero-info">
            <span>✓ Verified Consultants</span>
            <span>✓ Expert Technology Support</span>
          </div>
        </div>
      </section>
    </>
  );
}

export default App;
