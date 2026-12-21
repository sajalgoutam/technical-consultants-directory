
import { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";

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

  // Load default and saved consultants
  const [consultantList, setConsultantList] = useState(() => {
    const savedConsultants = localStorage.getItem("consultants");

    if (!savedConsultants) {
      return consultants;
    }

    const savedList = JSON.parse(savedConsultants);

    const newConsultants = savedList.filter(
      (saved) =>
        !consultants.some(
          (original) => original.id === saved.id
        )
    );

    return [...consultants, ...newConsultants];
  });

  // Save consultants in Local Storage
  useEffect(() => {
    localStorage.setItem(
      "consultants",
      JSON.stringify(consultantList)
    );
  }, [consultantList]);

  // Search and filter consultants
  const filteredConsultants = consultantList.filter((consultant) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      consultant.name.toLowerCase().includes(searchText) ||
      consultant.title.toLowerCase().includes(searchText) ||
      consultant.skills.some((skill) =>
        skill.toLowerCase().includes(searchText)
      );

    const matchesSkill =
      !selectedSkill ||
      consultant.skills.some(
        (skill) =>
          skill.toLowerCase() === selectedSkill.toLowerCase()
      );

    let matchesBudget = true;

    if (selectedBudget === "Under $25") {
      matchesBudget = consultant.hourlyRate < 25;
    } else if (selectedBudget === "$25-$50") {
      matchesBudget =
        consultant.hourlyRate >= 25 &&
        consultant.hourlyRate <= 50;
    } else if (selectedBudget === "$50-$100") {
      matchesBudget =
        consultant.hourlyRate > 50 &&
        consultant.hourlyRate <= 100;
    } else if (selectedBudget === "$100-$200") {
      matchesBudget =
        consultant.hourlyRate > 100 &&
        consultant.hourlyRate <= 200;
    } else if (selectedBudget === "$200+") {
      matchesBudget = consultant.hourlyRate > 200;
    }

    return matchesSearch && matchesSkill && matchesBudget;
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

        <section className="marketplace-section">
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

              {filteredConsultants.length > 0 ? (
                filteredConsultants.map((consultant) => (
                  <ConsultantCard
                    key={consultant.id}
                    consultant={consultant}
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
      </main>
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
      <Route
        path="/consultant/:id"
        element={<ConsultantProfile />}
      />
    </Routes>
  );
}

export default App;
