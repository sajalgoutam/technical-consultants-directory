
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AddConsultant.css";

function AddConsultant() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    title: "",
    location: "",
    experience: "",
    hourlyRate: "",
    skills: "",
    photo: "",
    plan: "Standard"
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newConsultant = {
      ...formData,
      id: Date.now(),
      hourlyRate: Number(formData.hourlyRate),
      rating: 0,
      skills: formData.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean)
    };

    const savedConsultants = localStorage.getItem("consultants");

    const consultantList = savedConsultants
      ? JSON.parse(savedConsultants)
      : [];

    consultantList.push(newConsultant);

    localStorage.setItem(
      "consultants",
      JSON.stringify(consultantList)
    );

    alert("Consultant added successfully!");

    navigate("/");
  };

  return (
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

          <input
            name="photo"
            type="url"
            placeholder="Photo URL"
            value={formData.photo}
            onChange={handleChange}
          />

          <select
            name="plan"
            value={formData.plan}
            onChange={handleChange}
          >
            <option>Standard</option>
            <option>Verified</option>
            <option>Premium</option>
            <option>Exclusive Partner</option>
          </select>

          <button type="submit">Add Consultant</button>
        </form>
      </div>
    </div>
  );
}

export default AddConsultant;
