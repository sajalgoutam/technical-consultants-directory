import { Link } from "react-router-dom";

export function StatCard({ label, value, hint }) {
  return (
    <div className="dash-kpi">
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function StatusBanner({ notice, onClose }) {
  if (!notice?.message) return null;
  const cls = notice.type === "error" ? "dash-banner-error" : "dash-banner-success";
  return (
    <div className={`dash-banner ${cls}`} role="alert">
      <span>{notice.message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  );
}

export function EmptyState({ message }) {
  return <div className="dash-empty">{message}</div>;
}

export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <input
      type="search"
      className="dash-search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="dash-pagination">
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        ← Prev
      </button>
      <span>
        Page {page} of {totalPages}
      </span>
      <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next →
      </button>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="dash-modal-backdrop" role="dialog" aria-modal="true">
      <div className="dash-modal">
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="dash-modal-actions">
          <button type="button" className="tc-btn tc-btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="dash-btn-sm dash-btn-sm-danger" style={{ padding: "10px 18px", fontSize: "14px" }} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MembershipGate({ allowed, requiredPlan, message, children }) {
  if (allowed) return children;
  return (
    <div className="dash-gate">
      <span>
        🔒 <strong>{requiredPlan} Plan Required:</strong> {message}
      </span>
      <Link to="/membership" className="tc-btn tc-btn-primary" style={{ padding: "8px 14px", fontSize: "13px" }}>
        Upgrade Plan →
      </Link>
    </div>
  );
}
