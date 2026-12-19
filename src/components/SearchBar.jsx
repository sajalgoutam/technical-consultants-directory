
import "./SearchBar.css";

function SearchBar({ search, setSearch }) {
  return (
    <div className="market-search">
      <div className="search-input">
        <span>⌕</span>
        <input
          type="text"
          placeholder="Search skills, e.g. Java, React, Python"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <button className="search-button">
        Search Experts
      </button>
    </div>
  );
}

export default SearchBar;
