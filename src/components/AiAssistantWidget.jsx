import { useState } from "react";
import { Link } from "react-router-dom";
import { askAssistant, createLead } from "../api/dashboardApi";
import "./AiAssistantWidget.css";

function readClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingLead, setPendingLead] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "Hi! I'm the TechConsult AI Assistant. Describe your project (e.g. 'Need an AWS consultant under $80/hr' or 'Post a React lead') and I'll search our live MySQL directory.",
      recommendations: []
    }
  ]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const client = readClient();
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await askAssistant(text, client?.fullName);
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: res.reply,
          recommendations: Array.isArray(res.recommendations) ? res.recommendations : []
        }
      ]);
      if (res.proposedLead) {
        setPendingLead(res.proposedLead);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: "bot", text: `Sorry, I couldn't reach the directory API: ${err.message}`, recommendations: [] }]);
    } finally {
      setLoading(false);
    }
  };

  const confirmCreateLead = async () => {
    if (!pendingLead) return;
    try {
      const res = await createLead(pendingLead);
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: `✅ Lead #${res.id} ("${pendingLead.title}") has been created in MySQL and is now visible to consultants!`, recommendations: [] }
      ]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: "bot", text: `Failed to create lead: ${err.message}`, recommendations: [] }]);
    } finally {
      setPendingLead(null);
    }
  };

  return (
    <div className="ai-widget-root">
      {open && (
        <div className="ai-widget-panel" role="dialog" aria-label="TechConsult AI Assistant">
          <div className="ai-widget-head">
            <div>
              <strong>TechConsult AI Assistant</strong>
              <small>Live MySQL directory search</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close AI assistant">
              ×
            </button>
          </div>

          <div className="ai-widget-body">
            {messages.map((m, idx) => (
              <div key={idx} className={`ai-msg ${m.role === "user" ? "ai-msg-user" : "ai-msg-bot"}`}>
                <p>{m.text}</p>
                {m.recommendations?.length > 0 && (
                  <div className="ai-rec-list">
                    {m.recommendations.map((c) => (
                      <div key={c.id} className="ai-rec-card">
                        <div className="ai-rec-top">
                          <strong>{c.name}</strong>
                          <span>${c.hourlyRate}/hr · {c.matchScore}% match</span>
                        </div>
                        <small>{c.title} · {c.location}</small>
                        <p className="ai-rec-why">{c.reasons?.[0]}</p>
                        <Link to={`/consultant/${c.id}`} onClick={() => setOpen(false)}>
                          View Profile →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {pendingLead && (
              <div className="ai-lead-confirm">
                <p><strong>Confirm Lead Creation:</strong> Publish “{pendingLead.title}” ({pendingLead.budget}) to consultants?</p>
                <div className="ai-lead-actions">
                  <button type="button" className="ai-confirm-yes" onClick={confirmCreateLead}>
                    Yes, Create Lead
                  </button>
                  <button type="button" className="ai-confirm-no" onClick={() => setPendingLead(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {loading && <div className="ai-msg ai-msg-bot">Searching live consultants...</div>}
          </div>

          <form className="ai-widget-form" onSubmit={handleSend}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for a skill, budget, or lead..."
              aria-label="Ask AI Assistant"
            />
            <button type="submit" disabled={loading}>Send</button>
          </form>
        </div>
      )}

      <button type="button" className="ai-widget-fab" onClick={() => setOpen((o) => !o)} aria-label="Toggle AI assistant">
        {open ? "×" : "🤖 Ask AI"}
      </button>
    </div>
  );
}
