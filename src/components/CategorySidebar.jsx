
import "./CategorySidebar.css";

function CategorySidebar({
  selectedSkill,
  setSelectedSkill,
  selectedBudget,
  setSelectedBudget
}) {
  const skills = [
    "Java",
    "React",
    "Python",
    "WordPress",
    "AWS",
    "DevOps"
  ];

  const budgets = [
    "Under $25",
    "$25-$50",
    "$50-$100",
    "$100-$200",
    "$200+"
  ];

  return (
    <aside className="filter-sidebar">
      <div className="filter-heading">
        <h3>Filters</h3>
        <button onClick={() => {
          setSelectedSkill("");
          setSelectedBudget("");
        }}>
          Clear All
        </button>
      </div>

      <div className="filter-group">
        <h4>Skills & Expertise</h4>

        {skills.map((skill) => (
          <label key={skill} className="filter-option">
            <input
              type="radio"
              name="skill"
              checked={selectedSkill === skill}
              onChange={() => setSelectedSkill(skill)}
            />
            {skill}
          </label>
        ))}
      </div>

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
