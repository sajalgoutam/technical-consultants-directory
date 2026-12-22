
import "./CategorySidebar.css";

function CategorySidebar({
  selectedSkill,
  setSelectedSkill,
  selectedBudget,
  setSelectedBudget
}) {
  const categories = [
    {
      name: "WordPress",
      subcategories: [
        "Plugin Development",
        "Theme Customisation",
        "WooCommerce"
      ]
    },
    {
      name: "Python",
      subcategories: [
        "Django",
        "FastAPI",
        "Data Engineering"
      ]
    },
    {
      name: "Java",
      subcategories: [
        "Spring Boot",
        "Microservices",
        "Android"
      ]
    }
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

        <button
          onClick={() => {
            setSelectedSkill("");
            setSelectedBudget("");
          }}
        >
          Clear All
        </button>
      </div>

      <div className="filter-group">
        <h4>Consultants</h4>

        {categories.map((category) => (
          <div key={category.name} className="category-group">
            <label className="filter-option">
              <input
                type="radio"
                name="skill"
                checked={selectedSkill === category.name}
                onChange={() => setSelectedSkill(category.name)}
              />
              {category.name}
            </label>

            <ul className="subcategory-list">
              {category.subcategories.map((subcategory) => (
                <li key={subcategory}>
                  {subcategory}
                </li>
              ))}
            </ul>
          </div>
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
