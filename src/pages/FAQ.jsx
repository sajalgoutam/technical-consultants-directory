
import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./FAQ.css";

const questions = [
  {
    question: "What is TechConsult?",
    answer: "TechConsult is a directory platform where businesses can discover technical consultants."
  },
  {
    question: "How can I find a consultant?",
    answer: "You can browse consultant profiles and use search and filters to find suitable professionals."
  },
  {
    question: "How can I add my consultant profile?",
    answer: "Click on Add Consultant, complete the form and submit your professional details."
  },
  {
    question: "Can I edit my consultant profile?",
    answer: "Yes, you can use the Edit option on your consultant listing to update its details."
  },
  {
    question: "How can I contact TechConsult?",
    answer: "Visit the Contact Us page and submit your question through the contact form."
  }
];

function FAQ() {
  const [activeIndex, setActiveIndex] = useState(null);

  return (
    <>
      <Navbar />
      <div className="faq-page">
      <div className="faq-container">

        <Link to="/" className="faq-back">
          ← Back to Home
        </Link>

        <div className="faq-heading">
          <span>HELP CENTER</span>
          <h1>Frequently Asked Questions</h1>
          <p>Find answers to common questions about TechConsult.</p>
        </div>

        <div className="faq-list">
          {questions.map((item, index) => (
            <div className="faq-item" key={index}>
              <button
                className="faq-question"
                onClick={() =>
                  setActiveIndex(activeIndex === index ? null : index)
                }
              >
                {item.question}
                <span>{activeIndex === index ? "−" : "+"}</span>
              </button>

              {activeIndex === index && (
                <p className="faq-answer">{item.answer}</p>
              )}
            </div>
          ))}
        </div>

      </div>
    </div>
    <Footer />
    </>
  );
}

export default FAQ;
