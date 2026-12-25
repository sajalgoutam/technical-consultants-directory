import "./SearchBar.css";

function SearchBar({
  search,
  setSearch,
  location = "",
  setLocation,
  budget = "",
  setBudget,
  locations = [],
  onSubmit
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit();
    } else {
      document.getElementById("consultants")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <form className="market-search" onSubmit={handleFormSubmit}>
      <div className="search-input">
        <span aria-hidden="true">⌕</span>
        <input
          type="text"
          placeholder="Skill, role or name (e.g. Java, React, AWS)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {setLocation && (
        <div className="search-select-wrap">
          <select
            aria-label="Filter by location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
      )}

      {setBudget && (
        <div className="search-select-wrap">
          <select
            aria-label="Filter by hourly budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          >
            <option value="">Any Budget</option>
            <option value="Under $25">Under $25/hr</option>
            <option value="$25-$50">$25 - $50/hr</option>
            <option value="$50-$100">$50 - $100/hr</option>
            <option value="$100-$200">$100 - $200/hr</option>
            <option value="$200+">$200+/hr</option>
          </select>
        </div>
      )}

      <button type="submit" className="search-button">
        Search Experts
      </button>
    </form>
  );
}

export default SearchBar;
