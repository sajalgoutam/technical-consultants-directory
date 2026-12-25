import "./CategorySidebar.css";

function CategorySidebar({
  selectedSkill,
  setSelectedSkill,
  selectedBudget,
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
  availableSkills = [],
  availableLocations = [],
  availableLanguages = [],
  availablePlans = [],
  onClearAll
}) {
  const defaultSkills = [
    "Java", "Spring Boot", "Python", "Django", "React", "JavaScript", "AWS", "Cloud", "DevOps", "MySQL", "REST API", "Azure"
  ];
  const skillOptions = availableSkills.length > 0 ? availableSkills : defaultSkills;
  const languageOptions = availableLanguages.length > 0 ? availableLanguages : ["English", "Hindi"];
  const planOptions = availablePlans.length > 0 ? availablePlans : ["Basic", "Standard", "Verified", "Premium", "Exclusive Partner"];

  const budgets = ["Under $25", "$25-$50", "$50-$100", "$100-$200", "$200+"];
  const experiences = ["0-2 Years", "2-4 Years", "4-6 Years", "6+ Years"];
  const availabilities = ["Available", "Open to Offers", "Busy"];

  const handleClear = () => {
    setSelectedSkill?.("");
    setSelectedBudget?.("");
    setSelectedLocation?.("");
    setSelectedAvailability?.("");
    setSelectedExperience?.("");
    setSelectedLanguage?.("");
    setSelectedPlan?.("");
    onClearAll?.();
  };

  return (
    <aside className="filter-sidebar" aria-label="Consultant filters">
      <div className="filter-heading">
        <h3>Filters</h3>
        <button type="button" onClick={handleClear}>
          Clear All
        </button>
      </div>

      <div className="filter-group">
        <h4>Skills & Technology</h4>
        <div className="filter-skill-list">
          {skillOptions.map((skill) => (
            <label key={skill} className="filter-option">
              <input
                type="radio"
                name="skill"
                checked={selectedSkill.toLowerCase() === skill.toLowerCase()}
                onChange={() => setSelectedSkill(skill)}
              />
              {skill}
            </label>
          ))}
        </div>
      </div>

      {setSelectedExperience && (
        <div className="filter-group">
          <h4>Experience</h4>
          <select
            className="filter-select"
            aria-label="Filter by experience"
            value={selectedExperience}
            onChange={(e) => setSelectedExperience(e.target.value)}
          >
            <option value="">Any Experience</option>
            {experiences.map((exp) => (
              <option key={exp} value={exp}>{exp}</option>
            ))}
          </select>
        </div>
      )}

      {setSelectedLanguage && (
        <div className="filter-group">
          <h4>Language</h4>
          <select
            className="filter-select"
            aria-label="Filter by language"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
          >
            <option value="">Any Language</option>
            {languageOptions.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>
      )}

      {setSelectedLocation && availableLocations.length > 0 && (
        <div className="filter-group">
          <h4>Location</h4>
          <select
            className="filter-select"
            aria-label="Filter by location"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
          >
            <option value="">All Locations</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>
      )}

      {setSelectedAvailability && (
        <div className="filter-group">
          <h4>Availability</h4>
          {availabilities.map((status) => (
            <label key={status} className="filter-option">
              <input
                type="radio"
                name="availability"
                checked={selectedAvailability === status}
                onChange={() => setSelectedAvailability(status)}
              />
              {status}
            </label>
          ))}
        </div>
      )}

      {setSelectedPlan && (
        <div className="filter-group">
          <h4>Membership Tier</h4>
          <select
            className="filter-select"
            aria-label="Filter by membership tier"
            value={selectedPlan}
            onChange={(e) => setSelectedPlan(e.target.value)}
          >
            <option value="">All Tiers</option>
            {planOptions.map((plan) => (
              <option key={plan} value={plan}>{plan}</option>
            ))}
          </select>
        </div>
      )}

      <div className="filter-group">
        <h4>Hourly Budget</h4>
        {budgets.map((budget) => (
          <label key={budget} className="filter-option">
            <input
              type="radio"
              name="budget"
              checked={selectedBudget === budget}
              onChange={() => setSelectedBudget(budget)}
            />
            {budget}
          </label>
        ))}
      </div>
    </aside>
  );
}

export default CategorySidebar;
