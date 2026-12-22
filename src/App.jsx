
import { useState, useEffect } from "react";
import { Routes, Route, Link } from "react-router-dom";
import ContactUs from "./pages/ContactUs";
import FAQ from "./pages/FAQ";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import ClientProjectPosting from "./pages/ClientProjectPosting";
import ConsultationBooking from "./pages/ConsultationBooking";
import CaseStudies from "./pages/CaseStudies";

import Membership from "./pages/Membership";
import AddConsultant from "./pages/AddConsultant";
import Navbar from "./components/Navbar";
import SearchBar from "./components/SearchBar";
import CategorySidebar from "./components/CategorySidebar";
import ConsultantCard from "./components/ConsultantCard";
import Register from "./pages/Register";
import ConsultantProfile from "./pages/ConsultantProfile";
import Login from "./pages/Login";

import consultants from "./data/consultants";
import "./App.css";

function Home() {
  const [search, setSearch] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [sortOption, setSortOption] = useState("default");

  const [consultantList, setConsultantList] = useState(() => {
    try {
      const saved = localStorage.getItem("consultants");

      if (!saved) return consultants;

      const savedList = JSON.parse(saved);

      if (!Array.isArray(savedList)) return consultants;

      const mergedDefaults = consultants.map((original) => {
        const savedVersion = savedList.find(
          (item) => String(item.id) === String(original.id)
        );

        return savedVersion
          ? { ...original, ...savedVersion }
          : original;
      });

      const newConsultants = savedList.filter(
        (savedItem) =>
          !consultants.some(
            (original) =>
              String(original.id) === String(savedItem.id)
          )
      );

      return [...mergedDefaults, ...newConsultants];
    } catch (error) {
      console.error("Error loading consultants:", error);
      return consultants;
    }
  });

  const [editingConsultant, setEditingConsultant] = useState(null);

  const [editForm, setEditForm] = useState({
    name: "",
    title: "",
    location: "",
    experience: "",
    hourlyRate: "",
    skills: "",
    photo: "",
    plan: "Standard"
  });

  // Save consultant list in Local Storage
  useEffect(() => {
    localStorage.setItem(
      "consultants",
      JSON.stringify(consultantList)
    );
  }, [consultantList]);

  // Open edit form
  const handleEdit = (consultant) => {
    setEditingConsultant(String(consultant.id));

    setEditForm({
      name: consultant.name || "",
      title: consultant.title || "",
      location: consultant.location || "",
      experience: consultant.experience || "",
      hourlyRate: consultant.hourlyRate ?? "",
      skills: Array.isArray(consultant.skills)
        ? consultant.skills.join(", ")
        : "",
      photo: consultant.photo || "",
      plan: consultant.plan || "Standard"
    });

    setTimeout(() => {
  document.querySelector(".edit-consultant-form")?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}, 100);
  };

  // Handle form changes
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Update consultant
  const handleUpdate = (e) => {
    e.preventDefault();

    if (!editingConsultant) return;

    const updatedConsultant = {
      ...editForm,
      hourlyRate: Number(editForm.hourlyRate),
      skills: editForm.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean)
    };

    setConsultantList((previous) =>
      previous.map((consultant) =>
        String(consultant.id) === editingConsultant
          ? { ...consultant, ...updatedConsultant }
          : consultant
      )
    );

    setEditingConsultant(null);

    alert("Consultant updated successfully!");
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingConsultant(null);
  };

  // Delete consultant
  const handleDelete = (id) => {
    const idToDelete = String(id);

    setConsultantList((previous) =>
      previous.filter(
        (consultant) => String(consultant.id) !== idToDelete
      )
    );

    if (editingConsultant === idToDelete) {
      setEditingConsultant(null);
    }

    alert("Consultant deleted successfully!");
  };

  // Search and filter consultants
  const filteredConsultants = consultantList.filter((consultant) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (consultant.name || "").toLowerCase().includes(searchText) ||
      (consultant.title || "").toLowerCase().includes(searchText) ||
      (consultant.skills || []).some((skill) =>
        skill.toLowerCase().includes(searchText)
      );

    const matchesSkill =
      !selectedSkill ||
      (consultant.skills || []).some(
        (skill) =>
          skill.toLowerCase() === selectedSkill.toLowerCase()
      );

    let matchesBudget = true;
    const rate = Number(consultant.hourlyRate) || 0;

    if (selectedBudget === "Under $25") {
      matchesBudget = rate < 25;
    } else if (selectedBudget === "$25-$50") {
      matchesBudget = rate >= 25 && rate <= 50;
    } else if (selectedBudget === "$50-$100") {
      matchesBudget = rate > 50 && rate <= 100;
    } else if (selectedBudget === "$100-$200") {
      matchesBudget = rate > 100 && rate <= 200;
    } else if (selectedBudget === "$200+") {
      matchesBudget = rate > 200;
    }

    return matchesSearch && matchesSkill && matchesBudget;
  });

  const sortedConsultants = [...filteredConsultants].sort((a, b) => {
  switch (sortOption) {
    case "price-low":
      return Number(a.hourlyRate || 0) - Number(b.hourlyRate || 0);

    case "price-high":
      return Number(b.hourlyRate || 0) - Number(a.hourlyRate || 0);

    case "experience":
      return (
        parseFloat(b.experience || 0) -
        parseFloat(a.experience || 0)
      );

    case "rating":
      return Number(b.rating || 0) - Number(a.rating || 0);

    default:
      return 0;
  }
});

  return (
    <>
      <Navbar />

      <main>
        <section className="market-hero">
          <div className="market-hero-content">
            <span className="hero-label">
              TECHNICAL CONSULTANT MARKETPLACE
            </span>

            <h1>
              Find Expert Consultants
              <br />
              <span>For Your Business</span>
            </h1>

            <p>
              Discover skilled technology professionals
              and bring your projects to life.
            </p>

            <SearchBar
              search={search}
              setSearch={setSearch}
            />
          </div>
        </section>

        <section id="consultants" className="marketplace-section">
          <div className="marketplace-heading">
            <div>
              <h2>Explore Technical Consultants</h2>
              <p>Find the right expert for your project.</p>
            </div>
          </div>

          <div className="marketplace-layout">
            <CategorySidebar
              selectedSkill={selectedSkill}
              setSelectedSkill={setSelectedSkill}
              selectedBudget={selectedBudget}
              setSelectedBudget={setSelectedBudget}
            />

            <div className="consultant-results">
              <div className="results-heading">
                <div className="results-title">
                  <span className="section-label">
                    OUR EXPERT NETWORK
                  </span>

                  <h3>
                    Available <span>Consultants</span>
                  </h3>

                  <p>
                    Explore experienced professionals ready to help your business.
                  </p>
                </div>

                <div className="consultant-count">
                  <strong>{filteredConsultants.length}</strong>
                  <span>Experts Found</span>
                </div>
              </div>

              <div className="sort-container">
  <label htmlFor="sort-consultants">Sort By:</label>

  <select
    id="sort-consultants"
    value={sortOption}
    onChange={(e) => setSortOption(e.target.value)}
  >
    <option value="default">Default</option>
    <option value="price-low">Price: Low to High</option>
    <option value="price-high">Price: High to Low</option>
    <option value="experience">Experience: Highest First</option>
    <option value="rating">Rating: Highest First</option>
  </select>
</div>

              {/* Edit Consultant Form */}
              {editingConsultant !== null && (
                <form
                  className="edit-consultant-form"
                  onSubmit={handleUpdate}
                >
                  <h2>Edit Consultant Details</h2>

                  <label>Name</label>
                  <input
                    type="text"
                    name="name"
                    value={editForm.name}
                    onChange={handleEditChange}
                    required
                  />

                  <label>Professional Title</label>
                  <input
                    type="text"
                    name="title"
                    value={editForm.title}
                    onChange={handleEditChange}
                    required
                  />

                  <label>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={editForm.location}
                    onChange={handleEditChange}
                    required
                  />

                  <label>Experience</label>
                  <input
                    type="text"
                    name="experience"
                    value={editForm.experience}
                    onChange={handleEditChange}
                    required
                  />

                  <label>Hourly Rate ($)</label>
                  <input
                    type="number"
                    name="hourlyRate"
                    value={editForm.hourlyRate}
                    onChange={handleEditChange}
                    min="0"
                    required
                  />

                  <label>Skills (comma separated)</label>
                  <input
                    type="text"
                    name="skills"
                    value={editForm.skills}
                    onChange={handleEditChange}
                    required
                  />

                  <label>Photo URL</label>
                  <input
                    type="text"
                    name="photo"
                    value={editForm.photo}
                    onChange={handleEditChange}
                  />

                  <label>Membership Plan</label>
                  <select
                    name="plan"
                    value={editForm.plan}
                    onChange={handleEditChange}
                  >
                    <option value="Standard">Standard</option>
                    <option value="Premium">Premium</option>
                    <option value="Exclusive">Exclusive</option>
                    <option value="Verified">Verified</option>
                  </select>

                  <div className="edit-form-actions">
                    <button type="submit">
                      Update Consultant
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Consultant Cards */}
          {sortedConsultants.length > 0 ? (
  sortedConsultants.map((consultant) => (
    <ConsultantCard
      key={consultant.id}
      consultant={consultant}
      onEdit={handleEdit}
      onDelete={handleDelete}
    />
  ))
) : (
  <div className="empty-results">
    <h3>No consultants found</h3>
    <p>Try changing your search or filters.</p>
  </div>
)}
            </div>
          </div>
        </section>
{/* Featured Consultants Section */}
<section className="featured-consultants">
  <div className="featured-heading">
    <h2>Featured Consultants</h2>
    <p>Explore our selected technical professionals.</p>
  </div>

  <div className="featured-grid">
    {consultantList
      .filter((consultant) => consultant.plan === "Exclusive Partner")
      .map((consultant) => (
        <ConsultantCard
          key={consultant.id}
          consultant={consultant}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ))}
  </div>
</section>
        {/* About Us Section */}
<section className="about-section" id="about">
  <div className="about-container">
    <div className="about-content">
      <span className="about-label">ABOUT TECHCONSULT</span>

      <h2>
        Connecting Businesses With
        <span> Technical Experts</span>
      </h2>

      <p>
        TechConsult is a technical consultant directory
        designed to help businesses discover skilled
        professionals for their technology needs.
      </p>

      <p>
        Our platform makes it easier to explore consultants,
        compare their skills and find the right expertise
        for your projects.
      </p>

      <Link to="/add-consultant" className="about-button">
        Join Our Network →
      </Link>
    </div>

    <div className="about-stats">
      <div className="about-stat-card">
        <h3>Easy</h3>
        <p>Consultant Discovery</p>
      </div>

      <div className="about-stat-card">
        <h3>Multiple</h3>
        <p>Technical Skills</p>
      </div>

      <div className="about-stat-card">
        <h3>Flexible</h3>
        <p>Professional Profiles</p>
      </div>

      <div className="about-stat-card">
        <h3>Simple</h3>
        <p>Search Experience</p>
      </div>
    </div>
  </div>
</section>
      </main>
     
{/* Footer Section */}
<footer className="footer">
  <div className="footer-container">

    <div className="footer-about">
      <h2>Tech<span>Consult</span></h2>
      <p>
        Connecting businesses with skilled technical
        consultants for better digital solutions.
      </p>

      <div className="footer-socials">
        <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">LinkedIn</a>
        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a>
        <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">Facebook</a>
      </div>
    </div>

    <div className="footer-links">
      <h3>Quick Links</h3>
      <Link to="/">Home</Link>
      <a href="/#consultants">Find Consultants</a>
      <Link to="/membership">Membership</Link>
      <a href="/#about">About Us</a>
      <Link to="/add-consultant">Add Consultant</Link>
    </div>

    <div className="footer-links">
      <h3>Support</h3>
      <Link to="/login">Login</Link>
      <Link to="/register">Register</Link>
      <Link to="/contact">Contact Us</Link>
      <Link to="/privacy">Privacy Policy</Link>
     <Link to="/terms">Terms & Conditions</Link>
      <Link to="/faq">FAQs</Link>
    </div>

    <div className="footer-map">
      <h3>Our Location</h3>
      <p>📍 Nagpur, Maharashtra, India</p>

      <iframe
        title="TechConsult location in Nagpur"
        src="https://maps.google.com/maps?q=Nagpur%2C%20Maharashtra%2C%20India&output=embed"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      ></iframe>
    </div>

  </div>

  <div className="footer-bottom">
    <p>© 2026 TechConsult. All rights reserved.</p>
    <p>Designed for connecting businesses with technical experts.</p>
  </div>
</footer>

    </>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/add-consultant" element={<AddConsultant />} />
      <Route path="/membership" element={<Membership />} />
      <Route path="/contact" element={<ContactUs />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />

      <Route path="/case-studies" element={<CaseStudies />} />

      <Route
  path="/client-project-posting"
  element={<ClientProjectPosting />}
/>

<Route
  path="/consultation-booking"
  element={<ConsultationBooking />}
/>
      <Route
        path="/consultant/:id"
        element={<ConsultantProfile />}
      />
    </Routes>
  );
}

export default App;
