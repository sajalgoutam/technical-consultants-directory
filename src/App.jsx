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

import {
  fetchConsultants,
  updateConsultant,
  deleteConsultant,
  fetchStats
} from "./api/consultantsApi";

import "./App.css";

/* =====================================
   REUSABLE CONSULTANT DATA COMPONENT
===================================== */

function useConsultantData() {
  const [consultantList, setConsultantList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadConsultants() {
      setLoading(true);
      setApiError("");

      try {
        const data = await fetchConsultants();

        if (active) {
          setConsultantList(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Error loading consultants:", error);

        if (active) {
          setApiError(
            "Unable to load consultants. Please make sure the backend server is running on port 5000."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadConsultants();

    return () => {
      active = false;
    };
  }, []);

  return {
    consultantList,
    setConsultantList,
    loading,
    apiError
  };
}

/* =====================================
   SEARCH AND FILTER COMPONENT
===================================== */

function ConsultantDirectory({
  consultantList,
  loading,
  apiError,
  showActions = false,
  onEdit,
  onDelete
}) {
  const [search, setSearch] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [sortOption, setSortOption] = useState("default");

  const filteredConsultants = consultantList.filter((consultant) => {
    const searchText = search.toLowerCase();

    const skills = Array.isArray(consultant.skills)
      ? consultant.skills
      : [];

    const matchesSearch =
      (consultant.name || "").toLowerCase().includes(searchText) ||
      (consultant.title || "").toLowerCase().includes(searchText) ||
      skills.some((skill) =>
        String(skill).toLowerCase().includes(searchText)
      );

    const matchesSkill =
      !selectedSkill ||
      skills.some(
        (skill) =>
          String(skill).toLowerCase() === selectedSkill.toLowerCase()
      );

    const rate = Number(consultant.hourlyRate) || 0;

    let matchesBudget = true;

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
            <label htmlFor="sort-consultants">
              Sort By:
            </label>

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

          {loading ? (
            <div className="empty-results">
              <h3>Loading consultants...</h3>
              <p>Fetching latest records from MySQL.</p>
            </div>
          ) : apiError ? (
            <div className="empty-results">
              <h3>Database Connection Error</h3>
              <p>{apiError}</p>
            </div>
          ) : sortedConsultants.length > 0 ? (
            <div className="consultant-grid">
              {sortedConsultants.map((consultant) => (
                <ConsultantCard
                  key={consultant.id}
                  consultant={consultant}
                  onEdit={showActions ? onEdit : undefined}
                  onDelete={showActions ? onDelete : undefined}
                  showActions={showActions}
                />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <h3>No consultants found</h3>
              <p>Try changing your search or filters.</p>
            </div>
          )}

        </div>
      </div>
    </>
  );
}

/* =====================================
   HOME PAGE
===================================== */

function Home() {
  const {
    consultantList,
    setConsultantList,
    loading,
    apiError
  } = useConsultantData();

  const [search, setSearch] = useState("");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;

    fetchStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((error) => {
        console.error("Error loading stats:", error);
      });

    return () => {
      active = false;
    };
  }, [consultantList.length]);
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [sortOption, setSortOption] = useState("default");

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

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editingConsultant) return;

    const updatedPayload = {
      ...editForm,
      hourlyRate: Number(editForm.hourlyRate),
      skills: editForm.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean)
    };

    try {
      const savedConsultant = await updateConsultant(
        editingConsultant,
        updatedPayload
      );

      setConsultantList((previous) =>
        previous.map((consultant) =>
          String(consultant.id) === editingConsultant
            ? savedConsultant
            : consultant
        )
      );

      setEditingConsultant(null);

      alert("Consultant updated successfully!");
    } catch (error) {
      console.error("Error updating consultant:", error);
      alert(error.message || "Failed to update consultant.");
    }
  };

  const handleCancelEdit = () => {
    setEditingConsultant(null);
  };

  const handleDelete = async (id) => {
    const idToDelete = String(id);

    try {
      await deleteConsultant(idToDelete);

      setConsultantList((previous) =>
        previous.filter(
          (consultant) => String(consultant.id) !== idToDelete
        )
      );

      if (editingConsultant === idToDelete) {
        setEditingConsultant(null);
      }

      alert("Consultant deleted successfully!");
    } catch (error) {
      console.error("Error deleting consultant:", error);
      alert(error.message || "Failed to delete consultant.");
    }
  };

  const filteredConsultants = consultantList.filter((consultant) => {
    const searchText = search.toLowerCase();

    const skills = Array.isArray(consultant.skills)
      ? consultant.skills
      : [];

    const matchesSearch =
      (consultant.name || "").toLowerCase().includes(searchText) ||
      (consultant.title || "").toLowerCase().includes(searchText) ||
      skills.some((skill) =>
        String(skill).toLowerCase().includes(searchText)
      );

    const matchesSkill =
      !selectedSkill ||
      skills.some(
        (skill) =>
          String(skill).toLowerCase() === selectedSkill.toLowerCase()
      );

    const rate = Number(consultant.hourlyRate) || 0;

    let matchesBudget = true;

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
                <label htmlFor="home-sort">
                  Sort By:
                </label>

                <select
                  id="home-sort"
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
                    <option value="Verified">Verified</option>
                    <option value="Premium">Premium</option>
                    <option value="Exclusive">Exclusive</option>
                    <option value="Exclusive Partner">Exclusive Partner</option>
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

              {loading ? (
                <div className="empty-results">
                  <h3>Loading consultants...</h3>
                  <p>Fetching latest records from MySQL.</p>
                </div>
              ) : apiError ? (
                <div className="empty-results">
                  <h3>Database Connection Error</h3>
                  <p>{apiError}</p>
                </div>
              ) : sortedConsultants.length > 0 ? (
                <div className="consultant-grid">
                  {sortedConsultants.map((consultant) => (
                    <ConsultantCard
                      key={consultant.id}
                      consultant={consultant}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      showActions={true}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-results">
                  <h3>No consultants found</h3>
                  <p>Try changing your search or filters.</p>
                </div>
              )}

            </div>
          </div>
        </section>

        <section className="featured-consultants">
          <div className="featured-heading">
            <h2>Featured Consultants</h2>
            <p>Explore our selected technical professionals.</p>
          </div>

          <div className="featured-grid">
            {consultantList
              .filter((consultant) =>
                consultant.plan === "Exclusive Partner"
              )
              .map((consultant) => (
                <ConsultantCard
                  key={consultant.id}
                  consultant={consultant}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  showActions={true}
                />
              ))}
          </div>
        </section>

        <section className="about-section" id="about">
          <div className="about-container">
            <div className="about-content">
              <span className="about-label">
                ABOUT TECHCONSULT
              </span>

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
                <h3>{stats ? stats.consultants : consultantList.length}</h3>
                <p>Technical Consultants</p>
              </div>

              <div className="about-stat-card">
                <h3>{stats ? stats.skills : "Multiple"}</h3>
                <p>Technical Skills</p>
              </div>

              <div className="about-stat-card">
                <h3>{stats ? stats.clients : "0"}</h3>
                <p>Registered Clients</p>
              </div>

              <div className="about-stat-card">
                <h3>{stats ? stats.inquiries : "0"}</h3>
                <p>Client Inquiries</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

/* =====================================
   FIND CONSULTANTS PAGE
===================================== */

function FindConsultants() {
  const {
    consultantList,
    loading,
    apiError
  } = useConsultantData();

  return (
    <>
      <Navbar />

      <main className="marketplace-section find-consultants-page">

        <div className="find-consultants-hero">
          <span className="hero-label">
            TECHCONSULT EXPERT DIRECTORY
          </span>

          <h1>
            Find the Right
            <span> Technical Expert</span>
          </h1>

          <p>
            Search, compare and discover skilled professionals
            for your next business project.
          </p>
        </div>

        <div className="marketplace-heading">
          <div>
            <h2>Explore Our Consultants</h2>
            <p>Choose the right professional for your requirements.</p>
          </div>
        </div>

        <ConsultantDirectory
          consultantList={consultantList}
          loading={loading}
          apiError={apiError}
        />

      </main>

      <Footer />
    </>
  );
}

/* =====================================
   FOOTER COMPONENT
===================================== */

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-about">
          <h2>Tech<span>Consult</span></h2>

          <p>
            Connecting businesses with skilled technical
            consultants for better digital solutions.
          </p>

          <div className="footer-socials">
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

        <div className="footer-links">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/find-consultants">Find Consultants</Link>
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
  );
}

/* =====================================
   APP ROUTES
===================================== */

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route
        path="/find-consultants"
        element={<FindConsultants />}
      />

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
