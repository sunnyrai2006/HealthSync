
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  ScanEye,
  ClipboardList,
  UserRound,
  Pill,
  BookOpen,
  Utensils,
  HeartPulse,
  LogOut,
  ArrowRight,
} from "lucide-react";

import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import Brand from "./Brand";

const links = [
  ["Overview", "/app", LayoutDashboard],
  ["AI Screening", "/screening", ScanEye],
  ["Health History", "/history", ClipboardList],
  ["Meal Planner", "/meal-plan", Utensils],
  ["Medicine Info", "/medicine", Pill],
  ["Health Library", "/disease", BookOpen],
  ["My Profile", "/profile", UserRound],
];

export default function Sidebar({ user, isOpen, onClose }) {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      await signOut(auth);

      if (onClose) onClose();

      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <aside className={`sidebar ${isOpen ? "mobile-open" : ""}`}>
      <Brand />

      <div className="side-label">MENU</div>

      <nav>
        {links.map(([label, path, Icon]) => (
          <NavLink
            end={path === "/app"}
            to={path}
            key={path}
            onClick={onClose}
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <HeartPulse size={18} />

          <b>Need help?</b>

          <p>
            We're here to support your health journey.
          </p>

          <a href="mailto:support@healthai.example">
            Contact support <ArrowRight size={13} />
          </a>
        </div>

        <button
          className="side-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} />
          {loggingOut ? "Logging out..." : "Log out"}
        </button>

        <small>© 2026 HealthAI</small>
      </div>
    </aside>
  );
}
