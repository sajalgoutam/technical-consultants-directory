import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { fetchConsultants } from "../api/consultantsApi";
import { fetchDirectMessages, sendDirectMessage, markMessagesRead } from "../api/dashboardApi";
import "./PublicPages.css";

function readClient() {
  try {
    const raw = localStorage.getItem("loggedInClient");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Messages() {
  const client = readClient();
  const isFreePlan = !client || String(client.plan || "").toLowerCase().includes("free");

  const [messages, setMessages] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [activePeer, setActivePeer] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [mList, cList] = await Promise.all([fetchDirectMessages(), fetchConsultants()]);
      setMessages(Array.isArray(mList) ? mList : []);
      setConsultants(Array.isArray(cList) ? cList : []);
      if (!activePeer && cList.length > 0) {
        setActivePeer(cList[0].name);
      }
    } catch (err) {
      setError(err.message || "Unable to load messages.");
    } finally {
      setLoading(false);
    }
  }, [activePeer]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const peerNames = Array.from(
    new Set([
      ...messages.map((m) => (m.senderRole === "consultant" ? m.senderName : m.recipientName)),
      ...consultants.map((c) => c.name)
    ])
  ).filter(Boolean);

  const selectConversation = async (peer) => {
    setActivePeer(peer);
    const hasUnread = messages.some((m) => !m.isRead && (m.senderName === peer || m.recipientName === peer));
    if (hasUnread) {
      await markMessagesRead(peer).catch(() => {});
      setMessages((prev) => prev.map((m) => (m.senderName === peer || m.recipientName === peer ? { ...m, isRead: true } : m)));
    }
  };

  const threadMessages = messages.filter((m) => m.senderName === activePeer || m.recipientName === activePeer);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!body.trim() || !activePeer) return;
    setError("");
    setSending(true);
    try {
      await sendDirectMessage({
        senderRole: "client",
        senderName: client?.fullName || "Guest Client",
        recipientRole: "consultant",
        recipientName: activePeer,
        subject: `Chat with ${activePeer}`,
        body: body.trim()
      });
      setBody("");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Navbar />
      <header className="tc-page-hero" style={{ padding: "40px 6%" }}>
        <div className="tc-page-hero-inner">
          <span className="tc-eyebrow">Direct Messaging</span>
          <h1>Conversations & Inquiries</h1>
          <p>Message verified technical consultants directly with live MySQL persistence.</p>
        </div>
      </header>

      <main className="tc-container">
        {isFreePlan && (
          <div className="dash-gate" style={{ marginBottom: "20px" }}>
            <span>
              ℹ️ <strong>Basic / Guest Messaging:</strong> Upgrade to <strong>Standard+</strong> for unlimited priority threads & instant attachments.
            </span>
            <Link to="/membership" className="tc-btn tc-btn-primary" style={{ padding: "8px 14px" }}>
              Upgrade Plan →
            </Link>
          </div>
        )}

        {error && <div className="dash-banner dash-banner-error">{error}</div>}

        {loading ? (
          <div className="tc-card" style={{ textAlign: "center" }}>Loading conversations...</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(240px, 300px) minmax(0, 1fr)", gap: "20px", alignItems: "start" }} className="msg-layout-grid">
            <aside className="tc-card" style={{ padding: "14px" }}>
              <h2 style={{ fontSize: "16px", padding: "6px 10px 12px" }}>Conversations</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "420px", overflowY: "auto" }}>
                {peerNames.map((peer) => {
                  const unreadCount = messages.filter((m) => !m.isRead && m.senderName === peer).length;
                  const lastMsg = [...messages].reverse().find((m) => m.senderName === peer || m.recipientName === peer);
                  return (
                    <button
                      type="button"
                      key={peer}
                      onClick={() => selectConversation(peer)}
                      style={{
                        textAlign: "left",
                        padding: "11px 12px",
                        borderRadius: "10px",
                        border: activePeer === peer ? "1px solid #2563eb" : "1px solid #e2e8f0",
                        background: activePeer === peer ? "#eff6ff" : "#ffffff"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ fontSize: "14px", color: "#0b1f3a" }}>{peer}</strong>
                        {unreadCount > 0 && (
                          <span style={{ background: "#2563eb", color: "#fff", fontSize: "11px", padding: "2px 7px", borderRadius: "999px", fontWeight: 700 }}>
                            {unreadCount}
                          </span>
                        )}
                      </div>
                      <small style={{ color: "#64748b", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {lastMsg ? lastMsg.body : "Start a conversation"}
                      </small>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="tc-card" style={{ display: "flex", flexDirection: "column", minHeight: "480px" }}>
              <div style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "14px", marginBottom: "14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h2 style={{ fontSize: "18px", color: "#0b1f3a" }}>{activePeer || "Select a conversation"}</h2>
                  <small style={{ color: "#64748b" }}>{threadMessages.length} message(s)</small>
                </div>
              </div>

              <div className="dash-chat-box" style={{ flex: 1, maxHeight: "340px" }}>
                {threadMessages.length === 0 ? (
                  <p style={{ color: "#64748b", textAlign: "center", margin: "auto" }}>No messages with {activePeer} yet. Send the first message below!</p>
                ) : (
                  threadMessages.map((m) => {
                    const isSelf = m.senderRole === "client";
                    return (
                      <div key={m.id} className={`dash-chat-msg ${isSelf ? "dash-chat-user" : "dash-chat-bot"}`}>
                        <div style={{ fontSize: "11.5px", opacity: 0.8, marginBottom: "3px" }}>
                          <strong>{m.senderName}</strong> · {new Date(m.createdAt).toLocaleString()}
                        </div>
                        <div>{m.body}</div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                <input
                  className="dash-search"
                  style={{ maxWidth: "none", flex: 1 }}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={`Write a message to ${activePeer}...`}
                  aria-label="Message text"
                  required
                />
                <button type="submit" className="tc-btn tc-btn-primary" disabled={sending || !activePeer}>
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
