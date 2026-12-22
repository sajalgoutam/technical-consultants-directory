
import "./ConsultantCard.css";
import { Link } from "react-router-dom";

function ConsultantCard({ consultant, onEdit, onDelete }) {
  const handleDelete = () => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${consultant.name}?`
    );

    if (confirmDelete) {
      onDelete(consultant.id);
    }
  };

  return (
    <article className="consultant-card">
      <div className="consultant-top">
        <div className="consultant-info">
          <span className="plan-badge">
            {consultant.plan}
          </span>

          <h3>{consultant.name}</h3>
          <p>{consultant.title}</p>

          <span className="consultant-location">
            📍 {consultant.location}
          </span>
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
        ⭐ {consultant.rating} · {consultant.experience} experience
      </div>

      <div className="consultant-skills">
        {consultant.skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      <div className="consultant-bottom">
        <strong>${consultant.hourlyRate}/hr</strong>

        <Link
          to={`/consultant/${consultant.id}`}
          className="view-profile-btn"
        >
          View Profile →
        </Link>
      </div>

      <div className="consultant-actions">
        <button
          type="button"
          className="edit-consultant-btn"
          onClick={() => onEdit(consultant)}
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
    </article>
  );
}

export default ConsultantCard;
