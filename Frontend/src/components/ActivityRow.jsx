import React from "react";

export default function ActivityRow({ Icon, title, description, date, tint = "blue" }) {
  return (
    <div className="activity-row">
      <span className={`activity-icon ${tint}`}><Icon size={16} /></span>
      <div className="activity-copy">
        <b>{title}</b>
        <small>{description}</small>
      </div>
      <time>{date}</time>
    </div>
  );
}