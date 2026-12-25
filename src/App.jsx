import { useState, useEffect, useMemo } from "react";
import { Routes, Route, Link, useSearchParams } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import SearchBar from "./components/SearchBar";
import CategorySidebar from "./components/CategorySidebar";
import ConsultantCard from "./components/ConsultantCard";
import AiAssistantWidget from "./components/AiAssistantWidget";
import { Pagination } from "./components/dashboard/DashboardWidgets";

import ContactUs from "./pages/ContactUs";
import FAQ from "./pages/FAQ";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import AboutUs from "./pages/AboutUs";
import Categories from "./pages/Categories";
import ProjectListings from "./pages/ProjectListings";
import ClientProjectPosting from "./pages/ClientProjectPosting";
import ConsultationBooking from "./pages/ConsultationBooking";
import CaseStudies from "./pages/CaseStudies";
import ConsultantDashboard from "./pages/ConsultantDashboard";
import GetMatched from "./pages/GetMatched";
import Messages from "./pages/Messages";
import Membership from "./pages/Membership";
import AddConsultant from "./pages/AddConsultant";
import Register from "./pages/Register";
import ConsultantProfile from "./pages/ConsultantProfile";
import Login from "./pages/Login";

import {
  fetchConsultants,
  updateConsultant,
  deleteConsultant,
  fetchStats,
  fetchCaseStudies,
  fetchTestimonials
} from "./api/consultantsApi";

import "./App.css";

/* =====================================
   SHARED CONSULTANT DATA HOOK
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
        if (active) setLoading(false);
      }
    }

    loadConsultants();
    return () => {
      active = false;
    };
  }, []);

  return { consultantList, setConsultantList, loading, apiError };
}

function matchesBudgetRange(rateValue, selectedBudget) {
  const rate = Number(rateValue) || 0;
  if (!selectedBudget) return true;
  if (selectedBudget === "Under $25") return rate < 25;
  if (selectedBudget === "$25-$50") return rate >= 25 && rate <= 50;
  if (selectedBudget === "$50-$100") return rate > 50 && rate <= 100;
  if (selectedBudget === "$100-$200") return rate > 100 && rate <= 200;
  if (selectedBudget === "$200+") return rate > 200;
  return true;
}

function matchesExperienceRange(expString, selectedExp) {
  if (!selectedExp) return true;
  const years = parseFloat(expString) || 0;
  if (selectedExp === "0-2 Years") return years <= 2;
  if (selectedExp === "2-4 Years") return years > 2 && years <= 4;
  if (selectedExp === "4-6 Years") return years > 4 && years <= 6;
  if (selectedExp === "6+ Years") return years > 6;
  return true;
}

const PLAN_RANK = {
  "Exclusive Partner": 5,
  Exclusive: 5,
  Premium: 4,
  Verified: 3,
  Standard: 2,
  Basic: 1
};

/* =====================================
   REUSABLE CONSULTANT DIRECTORY SECTION
===================================== */

function ConsultantDirectory({
  consultantList,
  loading,
  apiError,
  search = "",
  selectedSkill = "",
  setSelectedSkill,
  selectedBudget = "",
  setSelectedBudget,
  selectedLocation = "",
  setSelectedLocation,
  selectedAvailability = "",
  setSelectedAvailability,
  selectedExperience = "",
  setSelectedExperience,
  selectedLanguage = "",
  setSelectedLanguage,
  selectedPlan = "",
  setSelectedPlan,
  sortOption = "relevance",
  setSortOption,
  showActions = false,
  onEdit,
  onDelete,
  onClearAll,
  children
}) {
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const availableSkills = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      (Array.isArray(c.skills) ? c.skills : []).forEach((s) => {
        if (s) set.add(String(s).trim());
      });
    });
    return Array.from(set).sort();
  }, [consultantList]);

  const availableLocations = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      if (c.location) set.add(String(c.location).trim());
    });
    return Array.from(set).sort();
  }, [consultantList]);

  const availableLanguages = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      (Array.isArray(c.languages) && c.languages.length ? c.languages : ["English", "Hindi"]).forEach((l) => {
        if (l) set.add(String(l).trim());
      });
    });
    return Array.from(set).sort();
  }, [consultantList]);

  const availablePlans = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      if (c.plan) set.add(String(c.plan).trim());
    });
    return Array.from(set).sort();
  }, [consultantList]);

  const filteredConsultants = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return consultantList.filter((consultant) => {
      const skills = Array.isArray(consultant.skills) ? consultant.skills : [];
      const languages = Array.isArray(consultant.languages) && consultant.languages.length ? consultant.languages : ["English", "Hindi"];

      const matchesSearch =
        !searchText ||
        (consultant.name || "").toLowerCase().includes(searchText) ||
        (consultant.title || "").toLowerCase().includes(searchText) ||
        (consultant.location || "").toLowerCase().includes(searchText) ||
        skills.some((skill) => String(skill).toLowerCase().includes(searchText));

      const matchesSkill =
        !selectedSkill ||
        skills.some((skill) => String(skill).toLowerCase() === selectedSkill.toLowerCase());

      const matchesLocation =
        !selectedLocation ||
        String(consultant.location || "").toLowerCase() === selectedLocation.toLowerCase();

      const matchesAvailability =
        !selectedAvailability ||
        String(consultant.availability || "Available").toLowerCase() === selectedAvailability.toLowerCase();

      const matchesLanguage =
        !selectedLanguage ||
        languages.some((l) => String(l).toLowerCase() === selectedLanguage.toLowerCase());

      const matchesPlan =
        !selectedPlan ||
        String(consultant.plan || "").toLowerCase() === selectedPlan.toLowerCase();

      const matchesExp = matchesExperienceRange(consultant.experience, selectedExperience);
      const matchesBudget = matchesBudgetRange(consultant.hourlyRate, selectedBudget);

      return matchesSearch && matchesSkill && matchesLocation && matchesAvailability && matchesLanguage && matchesPlan && matchesExp && matchesBudget;
    });
  }, [consultantList, search, selectedSkill, selectedLocation, selectedAvailability, selectedLanguage, selectedPlan, selectedExperience, selectedBudget]);

  const sortedConsultants = useMemo(() => {
    return [...filteredConsultants].sort((a, b) => {
      switch (sortOption) {
        case "membership":
          return (PLAN_RANK[b.plan] || 0) - (PLAN_RANK[a.plan] || 0);
        case "price-low":
          return Number(a.hourlyRate || 0) - Number(b.hourlyRate || 0);
        case "price-high":
          return Number(b.hourlyRate || 0) - Number(a.hourlyRate || 0);
        case "experience":
          return parseFloat(b.experience || 0) - parseFloat(a.experience || 0);
        case "rating":
          return Number(b.rating || 0) - Number(a.rating || 0);
        case "relevance":
        default:
          return (PLAN_RANK[b.plan] || 0) * 10 + Number(b.rating || 0) - ((PLAN_RANK[a.plan] || 0) * 10 + Number(a.rating || 0));
      }
    });
  }, [filteredConsultants, sortOption]);

  const totalPages = Math.max(1, Math.ceil(sortedConsultants.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedConsultants = sortedConsultants.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="marketplace-layout">
      <CategorySidebar
        selectedSkill={selectedSkill}
        setSelectedSkill={(v) => { setSelectedSkill?.(v); setPage(1); }}
        selectedBudget={selectedBudget}
        setSelectedBudget={(v) => { setSelectedBudget?.(v); setPage(1); }}
        selectedLocation={selectedLocation}
        setSelectedLocation={(v) => { setSelectedLocation?.(v); setPage(1); }}
        selectedAvailability={selectedAvailability}
        setSelectedAvailability={(v) => { setSelectedAvailability?.(v); setPage(1); }}
        selectedExperience={selectedExperience}
        setSelectedExperience={setSelectedExperience ? (v) => { setSelectedExperience(v); setPage(1); } : undefined}
        selectedLanguage={selectedLanguage}
        setSelectedLanguage={setSelectedLanguage ? (v) => { setSelectedLanguage(v); setPage(1); } : undefined}
        selectedPlan={selectedPlan}
        setSelectedPlan={setSelectedPlan ? (v) => { setSelectedPlan(v); setPage(1); } : undefined}
        availableSkills={availableSkills}
        availableLocations={availableLocations}
        availableLanguages={availableLanguages}
        availablePlans={availablePlans}
        onClearAll={() => { setPage(1); onClearAll?.(); }}
      />

      <div className="consultant-results">
        <div className="results-heading">
          <div className="results-title">
            <span className="section-label">OUR EXPERT NETWORK</span>
            <h3>
              Available <span>Consultants</span>
            </h3>
            <p>Explore experienced professionals ready to help your business.</p>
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
            onChange={(e) => { setSortOption(e.target.value); setPage(1); }}
          >
            <option value="relevance">Relevance</option>
            <option value="experience">Experience: Highest First</option>
            <option value="membership">Membership Tier</option>
            <option value="rating">Rating: Highest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>

        {children}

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
        ) : pagedConsultants.length > 0 ? (
          <>
            <div className="consultant-grid">
              {pagedConsultants.map((consultant) => (
                <ConsultantCard
                  key={consultant.id}
                  consultant={consultant}
                  onEdit={showActions ? onEdit : undefined}
                  onDelete={showActions ? onDelete : undefined}
                  showActions={showActions}
                />
              ))}
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </>
        ) : (
          <div className="empty-results">
            <h3>No consultants found</h3>
            <p>Try adjusting your search keywords, location, or budget filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* =====================================
   HOME PAGE
===================================== */

function Home() {
  const { consultantList, setConsultantList, loading, apiError } = useConsultantData();

  const [search, setSearch] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [selectedAvailability, setSelectedAvailability] = useState("");
  const [selectedExperience, setSelectedExperience] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [sortOption, setSortOption] = useState("relevance");

  const [stats, setStats] = useState(null);
  const [caseStudies, setCaseStudies] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  const [editingConsultant, setEditingConsultant] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    title: "",
    location: "",
    experience: "",
    hourlyRate: "",
    skills: "",
    photo: "",
    plan: "Standard",
    availability: "Available"
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchStats().catch(() => null),
      fetchCaseStudies().catch(() => []),
      fetchTestimonials().catch(() => [])
    ]).then(([s, cs, t]) => {
      if (!active) return;
      if (s) setStats(s);
      setCaseStudies(Array.isArray(cs) ? cs.slice(0, 3) : []);
      setTestimonials(Array.isArray(t) ? t.slice(0, 3) : []);
    });
    return () => {
      active = false;
    };
  }, [consultantList.length]);

  const availableLocations = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      if (c.location) set.add(String(c.location).trim());
    });
    return Array.from(set).sort();
  }, [consultantList]);

  const topCategories = useMemo(() => {
    const counts = new Map();
    consultantList.forEach((c) => {
      (Array.isArray(c.skills) ? c.skills : []).forEach((s) => {
        const key = String(s).trim();
        if (key) counts.set(key, (counts.get(key) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [consultantList]);

  const newConsultants = useMemo(
    () => [...consultantList].sort((a, b) => b.id - a.id).slice(0, 3),
    [consultantList]
  );

  const featuredConsultants = useMemo(
    () => consultantList.filter((c) => c.plan === "Exclusive Partner" || c.plan === "Exclusive"),
    [consultantList]
  );

  const handleEdit = (consultant) => {
    setEditingConsultant(String(consultant.id));
    setEditForm({
      name: consultant.name || "",
      title: consultant.title || "",
      location: consultant.location || "",
      experience: consultant.experience || "",
      hourlyRate: consultant.hourlyRate ?? "",
      skills: Array.isArray(consultant.skills) ? consultant.skills.join(", ") : "",
      photo: consultant.photo || "",
      plan: consultant.plan || "Standard",
      availability: consultant.availability || "Available"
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
    setEditForm((prev) => ({ ...prev, [name]: value }));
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
      const savedConsultant = await updateConsultant(editingConsultant, updatedPayload);
      setConsultantList((prev) =>
        prev.map((c) => (String(c.id) === editingConsultant ? savedConsultant : c))
      );
      setEditingConsultant(null);
      alert("Consultant updated successfully!");
    } catch (error) {
      alert(error.message || "Failed to update consultant.");
    }
  };

  const handleDelete = async (id) => {
    const idToDelete = String(id);
    try {
      await deleteConsultant(idToDelete);
      setConsultantList((prev) => prev.filter((c) => String(c.id) !== idToDelete));
      if (editingConsultant === idToDelete) setEditingConsultant(null);
      alert("Consultant deleted successfully!");
    } catch (error) {
      alert(error.message || "Failed to delete consultant.");
    }
  };

  return (
    <>
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="market-hero">
          <div className="market-hero-content">
            <span className="hero-label">B2B TECHNICAL CONSULTANT MARKETPLACE</span>
            <h1>
              Hire Vetted Technical Experts
              <br />
              <span>For Your Next Project</span>
            </h1>
            <p>
              Search verified engineers, architects, and cloud specialists by skill, location, and hourly budget.
            </p>

            <SearchBar
              search={search}
              setSearch={setSearch}
              location={selectedLocation}
              setLocation={setSelectedLocation}
              budget={selectedBudget}
              setBudget={setSelectedBudget}
              locations={availableLocations}
            />

            <div className="hero-trust-strip">
              <span><strong>{stats?.consultants ?? consultantList.length}+</strong> Verified Experts</span>
              <span><strong>{stats?.skills ?? topCategories.length}+</strong> Core Technologies</span>
              <span><strong>{stats?.clients ?? 0}+</strong> Registered Clients</span>
              <span><strong>Direct</strong> MySQL Booking & Inquiries</span>
            </div>
          </div>
        </section>

        {/* CATEGORIES & TECHNICAL EXPERTISE */}
        <section className="home-band home-band-white">
          <div className="home-band-inner">
            <div className="tc-section-head">
              <span className="tc-eyebrow">Categories & Expertise</span>
              <h2>Browse by Technical Domain</h2>
              <p>Filter live consultants by the technologies powering your roadmap.</p>
            </div>

            <div className="home-category-grid">
              {topCategories.map(([skill, count]) => (
                <Link
                  key={skill}
                  to={`/find-consultants?skill=${encodeURIComponent(skill)}`}
                  className="home-category-card"
                >
                  <strong>{skill}</strong>
                  <span>{count} {count === 1 ? "consultant" : "consultants"} →</span>
                </Link>
              ))}
            </div>

            <div style={{ textAlign: "center", marginTop: "28px" }}>
              <Link to="/categories" className="tc-btn tc-btn-secondary">
                View All Categories →
              </Link>
            </div>
          </div>
        </section>

        {/* NEW CONSULTANTS */}
        {newConsultants.length > 0 && (
          <section className="home-band home-band-alt">
            <div className="home-band-inner">
              <div className="home-band-head-row">
                <div>
                  <span className="tc-eyebrow">Recently Joined</span>
                  <h2>New Consultants</h2>
                  <p>Fresh technical talent added to the TechConsult directory.</p>
                </div>
                <Link to="/add-consultant" className="tc-btn tc-btn-primary">
                  + Add Consultant
                </Link>
              </div>
              <div className="consultant-grid">
                {newConsultants.map((c) => (
                  <ConsultantCard key={c.id} consultant={c} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FEATURED CONSULTANTS */}
        {featuredConsultants.length > 0 && (
          <section className="featured-consultants">
            <div className="home-band-inner">
              <div className="featured-heading">
                <span className="tc-eyebrow">Spotlight</span>
                <h2>Featured Consultants</h2>
                <p>Exclusive Partner professionals trusted for high-impact architecture and delivery.</p>
              </div>

              <div className="featured-grid">
                {featuredConsultants.map((consultant) => (
                  <ConsultantCard
                    key={consultant.id}
                    consultant={consultant}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    showActions={true}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* EXPLORE DIRECTORY */}
        <section id="consultants" className="marketplace-section">
          <div className="marketplace-heading">
            <div>
              <h2>Explore Technical Consultants</h2>
              <p>Filter, compare, edit, and connect directly with experts across India and remote.</p>
            </div>
          </div>

          <ConsultantDirectory
            consultantList={consultantList}
            loading={loading}
            apiError={apiError}
            search={search}
            selectedSkill={selectedSkill}
            setSelectedSkill={setSelectedSkill}
            selectedBudget={selectedBudget}
            setSelectedBudget={setSelectedBudget}
            selectedLocation={selectedLocation}
            setSelectedLocation={setSelectedLocation}
            selectedAvailability={selectedAvailability}
            setSelectedAvailability={setSelectedAvailability}
            selectedExperience={selectedExperience}
            setSelectedExperience={setSelectedExperience}
            selectedLanguage={selectedLanguage}
            setSelectedLanguage={setSelectedLanguage}
            selectedPlan={selectedPlan}
            setSelectedPlan={setSelectedPlan}
            sortOption={sortOption}
            setSortOption={setSortOption}
            showActions={true}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onClearAll={() => {
              setSearch("");
              setSortOption("relevance");
            }}
          >
            {editingConsultant !== null && (
              <form className="edit-consultant-form" onSubmit={handleUpdate}>
                <h2>Edit Consultant Details</h2>

                <label>Name</label>
                <input name="name" value={editForm.name} onChange={handleEditChange} required />

                <label>Professional Title</label>
                <input name="title" value={editForm.title} onChange={handleEditChange} required />

                <label>Location</label>
                <input name="location" value={editForm.location} onChange={handleEditChange} required />

                <label>Experience</label>
                <input name="experience" value={editForm.experience} onChange={handleEditChange} required />

                <label>Hourly Rate ($)</label>
                <input type="number" name="hourlyRate" value={editForm.hourlyRate} onChange={handleEditChange} min="0" required />

                <label>Skills (comma separated)</label>
                <input name="skills" value={editForm.skills} onChange={handleEditChange} required />

                <label>Photo URL</label>
                <input name="photo" value={editForm.photo} onChange={handleEditChange} />

                <label>Availability</label>
                <select name="availability" value={editForm.availability} onChange={handleEditChange}>
                  <option value="Available">Available</option>
                  <option value="Open to Offers">Open to Offers</option>
                  <option value="Busy">Busy</option>
                </select>

                <label>Membership Plan</label>
                <select name="plan" value={editForm.plan} onChange={handleEditChange}>
                  <option value="Standard">Standard</option>
                  <option value="Verified">Verified</option>
                  <option value="Premium">Premium</option>
                  <option value="Exclusive Partner">Exclusive Partner</option>
                </select>

                <div className="edit-form-actions">
                  <button type="submit">Update Consultant</button>
                  <button type="button" onClick={() => setEditingConsultant(null)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </ConsultantDirectory>
        </section>

        {/* HOW IT WORKS */}
        <section className="home-band home-band-white">
          <div className="home-band-inner">
            <div className="tc-section-head">
              <span className="tc-eyebrow">How It Works</span>
              <h2>Simple Workflow for Clients & Consultants</h2>
              <p>From discovery to booked engagement in three clear steps.</p>
            </div>

            <div className="how-it-works-grid">
              <div className="how-panel">
                <h3>For Clients</h3>
                <ol>
                  <li><strong>Search & Shortlist:</strong> Filter experts by skill, location, availability, and budget.</li>
                  <li><strong>Review & Compare:</strong> Inspect portfolios, verified badges, and real client reviews.</li>
                  <li><strong>Book or Post:</strong> Schedule a 1-on-1 consultation or post your full project scope.</li>
                </ol>
                <Link to="/client-project-posting" className="tc-btn tc-btn-primary">
                  Post a Project →
                </Link>
              </div>

              <div className="how-panel how-panel-accent">
                <h3>For Consultants</h3>
                <ol>
                  <li><strong>Create Your Profile:</strong> Showcase your tech stack, hourly fee, and experience.</li>
                  <li><strong>Select a Tier:</strong> Upgrade for verified badges, featured placement, and priority leads.</li>
                  <li><strong>Get Booked:</strong> Receive direct inquiries, consultation bookings, and client reviews.</li>
                </ol>
                <Link to="/add-consultant" className="tc-btn tc-btn-dark">
                  Join as Consultant →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        {testimonials.length > 0 && (
          <section className="home-band home-band-alt">
            <div className="home-band-inner">
              <div className="tc-section-head">
                <span className="tc-eyebrow">Client Feedback</span>
                <h2>Trusted by Engineering Teams</h2>
                <p>Verified reviews submitted directly on TechConsult consultant profiles.</p>
              </div>

              <div className="home-grid-3">
                {testimonials.map((t) => (
                  <article key={t.id} className="testimonial-card">
                    <div className="review-stars">{"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}</div>
                    <p>“{t.comment}”</p>
                    <div className="testimonial-author">
                      <strong>{t.reviewerName}</strong>
                      <span>Worked with {t.consultantName} · {t.consultantTitle}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CASE STUDIES */}
        {caseStudies.length > 0 && (
          <section className="home-band home-band-white">
            <div className="home-band-inner">
              <div className="home-band-head-row">
                <div>
                  <span className="tc-eyebrow">Case Studies</span>
                  <h2>Real Technical Outcomes</h2>
                  <p>Explore measurable impact delivered through TechConsult specialists.</p>
                </div>
                <Link to="/case-studies" className="tc-btn tc-btn-secondary">
                  View All Case Studies →
                </Link>
              </div>

              <div className="home-grid-3">
                {caseStudies.map((cs) => (
                  <article key={cs.id} className="tc-card home-cs-card">
                    <span className="tc-badge tc-badge-open">{cs.category}</span>
                    <h3>{cs.title}</h3>
                    <p>{cs.summary}</p>
                    <strong className="home-cs-metric">{cs.impactMetric}</strong>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FINAL CTA */}
        <section className="home-band home-band-white" style={{ paddingTop: 0 }}>
          <div className="home-band-inner">
            <div className="cta-banner" style={{ marginTop: 0 }}>
              <div>
                <h2>Accelerate your roadmap with expert talent</h2>
                <p>Compare verified consultants, check availability, and book your first session today.</p>
              </div>
              <div className="cta-banner-actions">
                <Link to="/find-consultants" className="tc-btn tc-btn-primary">
                  Find Consultants
                </Link>
                <Link to="/membership" className="tc-btn tc-btn-secondary">
                  View Pricing
                </Link>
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
  const [searchParams, setSearchParams] = useSearchParams();
  const { consultantList, loading, apiError } = useConsultantData();

  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [selectedSkill, setSelectedSkill] = useState(searchParams.get("skill") || "");
  const [selectedBudget, setSelectedBudget] = useState(searchParams.get("budget") || "");
  const [selectedLocation, setSelectedLocation] = useState(searchParams.get("location") || "");
  const [selectedAvailability, setSelectedAvailability] = useState(searchParams.get("availability") || "");
  const [selectedExperience, setSelectedExperience] = useState(searchParams.get("experience") || "");
  const [selectedLanguage, setSelectedLanguage] = useState(searchParams.get("language") || "");
  const [selectedPlan, setSelectedPlan] = useState(searchParams.get("plan") || "");
  const [sortOption, setSortOption] = useState(searchParams.get("sort") || "relevance");

  useEffect(() => {
    const next = new URLSearchParams();
    if (search) next.set("q", search);
    if (selectedSkill) next.set("skill", selectedSkill);
    if (selectedBudget) next.set("budget", selectedBudget);
    if (selectedLocation) next.set("location", selectedLocation);
    if (selectedAvailability) next.set("availability", selectedAvailability);
    if (selectedExperience) next.set("experience", selectedExperience);
    if (selectedLanguage) next.set("language", selectedLanguage);
    if (selectedPlan) next.set("plan", selectedPlan);
    if (sortOption && sortOption !== "relevance") next.set("sort", sortOption);
    setSearchParams(next, { replace: true });
  }, [search, selectedSkill, selectedBudget, selectedLocation, selectedAvailability, selectedExperience, selectedLanguage, selectedPlan, sortOption, setSearchParams]);

  const availableLocations = useMemo(() => {
    const set = new Set();
    consultantList.forEach((c) => {
      if (c.location) set.add(String(c.location).trim());
    });
    return Array.from(set).sort();
  }, [consultantList]);

  return (
    <>
      <Navbar />
      <header className="tc-page-hero">
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">TechConsult Expert Directory</span>
          <h1>Find the Right Technical Expert</h1>
          <p>Search, filter across 7 criteria, sort, and share synced filter URLs directly.</p>
          <SearchBar
            search={search}
            setSearch={setSearch}
            location={selectedLocation}
            setLocation={setSelectedLocation}
            budget={selectedBudget}
            setBudget={setSelectedBudget}
            locations={availableLocations}
            onSubmit={() => {}}
          />
        </div>
      </header>

      <main className="marketplace-section">
        <ConsultantDirectory
          consultantList={consultantList}
          loading={loading}
          apiError={apiError}
          search={search}
          selectedSkill={selectedSkill}
          setSelectedSkill={setSelectedSkill}
          selectedBudget={selectedBudget}
          setSelectedBudget={setSelectedBudget}
          selectedLocation={selectedLocation}
          setSelectedLocation={setSelectedLocation}
          selectedAvailability={selectedAvailability}
          setSelectedAvailability={setSelectedAvailability}
          selectedExperience={selectedExperience}
          setSelectedExperience={setSelectedExperience}
          selectedLanguage={selectedLanguage}
          setSelectedLanguage={setSelectedLanguage}
          selectedPlan={selectedPlan}
          setSelectedPlan={setSelectedPlan}
          sortOption={sortOption}
          setSortOption={setSortOption}
          onClearAll={() => {
            setSearch("");
            setSortOption("relevance");
          }}
        />
      </main>

      <Footer />
    </>
  );
}

/* =====================================
   APP ROUTES
===================================== */

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/find-consultants" element={<FindConsultants />} />
        <Route path="/get-matched" element={<GetMatched />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/projects" element={<ProjectListings />} />
        <Route path="/case-studies" element={<CaseStudies />} />
        <Route path="/about" element={<AboutUs />} />
        <Route path="/membership" element={<Membership />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/add-consultant" element={<AddConsultant />} />
        <Route path="/client-project-posting" element={<ClientProjectPosting />} />
        <Route path="/consultation-booking" element={<ConsultationBooking />} />
        <Route path="/dashboard" element={<ConsultantDashboard />} />
        <Route path="/dashboard/:role" element={<ConsultantDashboard />} />
        <Route path="/consultant/:id" element={<ConsultantProfile />} />
      </Routes>
      <AiAssistantWidget />
    </>
  );
}

export default App;
