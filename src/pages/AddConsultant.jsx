
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { createConsultant } from "../api/consultantsApi";
import "./AddConsultant.css";

function AddConsultant() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPlan = searchParams.get("plan") || "Standard";

  const [formData, setFormData] = useState({
    name: "",
    title: "",
    location: "",
    experience: "",
    hourlyRate: "",
    skills: "",
    photo: "",
    plan: initialPlan,
    availability: "Available",
    languages: "English, Hindi",
    bio: ""
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value
    }));

    setError("");
  };
  const handlePhotoChange = (e) => {
  const file = e.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setError("Please select a valid image.");
    e.target.value = "";
    return;
  }

  if (file.size > 1024 * 1024) {
    setError("Photo size must be less than 1 MB.");
    e.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onloadend = () => {
    setFormData((prevData) => ({
      ...prevData,
      photo: reader.result
    }));
    setError("");
  };

  reader.readAsDataURL(file);
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const rate = Number(formData.hourlyRate);
    const skills = formData.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (!Number.isFinite(rate) || rate < 0) {
      setError("Please enter a valid hourly rate.");
      return;
    }

    if (skills.length === 0) {
      setError("Please enter at least one skill.");
      return;
    }

    const newConsultant = {
      ...formData,
      hourlyRate: rate,
      rating: 0,
      skills
    };

    try {
      setIsSubmitting(true);
      await createConsultant(newConsultant);

      alert("Consultant added successfully!");
      navigate("/");
    } catch (error) {
      console.error("Error saving consultant:", error);
      setError(error.message || "Unable to save consultant. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="add-consultant-page">
      <div className="add-consultant-container">
        <Link to="/" className="add-back-link">
          ← Back to Home
        </Link>

        <h1>Add New Consultant</h1>
        <p>Enter professional details below.</p>

        <form onSubmit={handleSubmit} className="add-consultant-form">
          <input
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <input
            name="title"
            placeholder="Professional Title"
            value={formData.title}
            onChange={handleChange}
            required
          />

          <input
            name="location"
            placeholder="Location"
            value={formData.location}
            onChange={handleChange}
            required
          />

          <input
            name="experience"
            placeholder="Experience (e.g. 3 Years)"
            value={formData.experience}
            onChange={handleChange}
            required
          />

          <input
            name="hourlyRate"
            type="number"
            min="0"
            step="0.01"
            placeholder="Hourly Rate ($)"
            value={formData.hourlyRate}
            onChange={handleChange}
            required
          />

          <input
            name="skills"
            placeholder="Skills (Java, React, SQL)"
            value={formData.skills}
            onChange={handleChange}
            required
          />

         <div className="photo-upload-section">
  <label htmlFor="consultant-photo">Upload Consultant Photo</label>

  <input
    id="consultant-photo"
    type="file"
    accept="image/*"
    onChange={handlePhotoChange}
  />

  {formData.photo && (
    <div className="photo-preview">
      <img src={formData.photo} alt="Consultant Preview" />

      <button
        type="button"
        onClick={() =>
          setFormData((prevData) => ({
            ...prevData,
            photo: ""
          }))
        }
      >
        Remove Photo
      </button>
    </div>
  )}
</div>

          <select
            name="plan"
            value={formData.plan}
            onChange={handleChange}
          >
            <option>Basic</option>
            <option>Standard</option>
            <option>Verified</option>
            <option>Premium</option>
            <option>Exclusive</option>
            <option>Exclusive Partner</option>
          </select>

          <select
            name="availability"
            value={formData.availability}
            onChange={handleChange}
          >
            <option value="Available">Available</option>
            <option value="Open to Offers">Open to Offers</option>
            <option value="Busy">Busy</option>
          </select>

          <input
            name="languages"
            placeholder="Languages (e.g. English, Hindi)"
            value={formData.languages}
            onChange={handleChange}
          />

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Add Consultant"}
          </button>
        </form>
      </div>
    </div>
    <Footer />
    </>
  );
}

export default AddConsultant;
