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
  availableSkills = [],
  availableLocations = [],
  onClearAll
}) {
  const defaultSkills = [
    "Java",
    "Spring Boot",
    "Python",
    "Django",
    "React",
    "JavaScript",
    "AWS",
    "Cloud",
    "DevOps",
    "MySQL",
    "REST API",
    "Azure"
  ];

  const skillOptions =
    availableSkills.length > 0 ? availableSkills : defaultSkills;

  const budgets = [
    "Under $25",
    "$25-$50",
    "$50-$100",
    "$100-$200",
    "$200+"
  ];

  const availabilities = ["Available", "Open to Offers", "Busy"];

  const handleClear = () => {
    setSelectedSkill("");
    setSelectedBudget("");
    setSelectedLocation?.("");
    setSelectedAvailability?.("");
    onClearAll?.();
  };

  return (
    <aside className="filter-sidebar">
      <div className="filter-heading">
        <h3>Filters</h3>
        <button type="button" onClick={handleClear}>
          Clear All
        </button>
      </div>

      <div className="filter-group">
        <h4>Skills & Expertise</h4>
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

      {setSelectedLocation && availableLocations.length > 0 && (
        <div className="filter-group">
          <h4>Location</h4>
          <select
            className="filter-select"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
          >
            <option value="">All Locations</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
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
