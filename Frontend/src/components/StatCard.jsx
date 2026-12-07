import React from "react";

export default function StatCard({ Icon, label, value, note, tint = "blue" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tint}`}><Icon size={18} /></div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </div>
  );
}