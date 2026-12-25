import "./ConsultantCard.css";
import { Link } from "react-router-dom";

function getAvailabilityClass(status) {
  const normalized = String(status || "Available").toLowerCase();
  if (normalized.includes("busy")) return "tc-badge-busy";
  if (normalized.includes("open")) return "tc-badge-open";
  return "tc-badge-available";
}

function ConsultantCard({
  consultant,
  onEdit,
  onDelete,
  showActions = false
}) {
  const handleDelete = () => {
    if (!onDelete) return;

    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${consultant.name}?`
    );

    if (confirmDelete) {
      onDelete(consultant.id);
    }
  };

  const skills = Array.isArray(consultant.skills) ? consultant.skills : [];
  const languages = Array.isArray(consultant.languages) && consultant.languages.length > 0
    ? consultant.languages
    : ["English", "Hindi"];
  const availability = consultant.availability || "Available";

  return (
    <article className="consultant-card">
      <div className="consultant-top">
        <div className="consultant-info">
          <div className="consultant-badges-row">
            <span className="plan-badge">{consultant.plan || "Standard"}</span>
            <span className={`tc-badge ${getAvailabilityClass(availability)}`}>
              <span className="tc-status-dot" />
              {availability}
            </span>
          </div>

          <h3>{consultant.name}</h3>
          <p className="consultant-title">{consultant.title}</p>

          <div className="consultant-meta-lines">
            <span className="consultant-location">📍 {consultant.location}</span>
            <span className="consultant-languages">🌐 {languages.join(", ")}</span>
          </div>
        </div>

        <div className="consultant-photo-box">
          {consultant.photo ? (
            <img
              src={consultant.photo}
              alt={consultant.name}
              className="consultant-photo"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="default-consultant-photo">
              {consultant.name?.charAt(0).toUpperCase() || "?"}
            </div>
          )}
        </div>
      </div>

      <div className="consultant-rating">
        ⭐ <strong>{consultant.rating > 0 ? consultant.rating : "New"}</strong> · {consultant.experience} experience
      </div>

      <div className="consultant-skills">
        {skills.slice(0, 5).map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
        {skills.length > 5 && <span>+{skills.length - 5}</span>}
      </div>

      <div className="consultant-bottom">
        <div className="consultant-rate-block">
          <strong>${consultant.hourlyRate}/hr</strong>
          <small>Hourly Consultation</small>
        </div>

        <div className="consultant-cta-group">
          <Link
            to={`/consultant/${consultant.id}#contact`}
            className="contact-consultant-btn"
          >
            Contact
          </Link>
          <Link
            to={`/consultant/${consultant.id}`}
            className="view-profile-btn"
          >
            View Profile →
          </Link>
        </div>
      </div>

      {showActions && (
        <div className="consultant-actions">
          <button
            type="button"
            className="edit-consultant-btn"
            onClick={() => onEdit?.(consultant)}
          >
            ✏️ Edit
          </button>

          <button
            type="button"
            className="delete-consultant-btn"
            onClick={handleDelete}
          >
            🗑 Delete
          </button>
        </div>
      )}
    </article>
  );
}

export default ConsultantCard;
