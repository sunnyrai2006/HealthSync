import React from "react";
import { NavLink } from "react-router-dom";
import { ArrowRight, HeartPulse, ShieldCheck, CheckCircle2, ScanEye, ClipboardList, Utensils, Sparkles } from "lucide-react";
import Brand from "../components/Brand";

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <div>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <NavLink to="/login">Log in</NavLink>
          <NavLink to="/signup" className="btn btn-primary">Get started <ArrowRight size={15} /></NavLink>
        </div>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><Sparkles size={14} /> SMARTER HEALTHCARE, MADE SIMPLE</span>
          <h1>Your Health.<br /><em>Our Priority.</em></h1>
          <p>Explore AI-assisted health screening, understand your reports, and take informed steps toward a healthier you.</p>
          <div className="hero-buttons">
            <NavLink to="/signup" className="btn btn-primary">Get started <ArrowRight size={16} /></NavLink>
            <a href="#features" className="btn btn-light">Explore features</a>
          </div>
          <div className="trust-row">
            <span><ShieldCheck size={15} /> Privacy focused</span>
            <span><HeartPulse size={15} /> Health information</span>
            <span><CheckCircle2 size={15} /> Easy to use</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-circle"><div className="doctor-emoji">🧑🏻‍⚕️</div></div>
          <span className="float-bubble bubble-one"><HeartPulse size={17} /> Healthy habits</span>
          <span className="float-bubble bubble-two"><CheckCircle2 size={17} /> Your wellness matters</span>
        </div>
      </section>
      <section id="features" className="landing-features">
        <span className="eyebrow">ONE PLACE FOR YOUR WELLNESS</span>
        <h2>Healthcare tools designed around you</h2>
        <div className="feature-cards">
          {[[ScanEye, "AI health screening", "Explore supported screening categories."],
            [ClipboardList, "Health history", "Keep your screening activity organized."],
            [Utensils, "Meal planning", "Build a plan around your preferences."]].map(([Icon, title, desc]) => (
            <div className="feature-card" key={title}><Icon /><h3>{title}</h3><p>{desc}</p></div>
          ))}
        </div>
      </section>
      <footer>© 2026 HealthAI · This platform is for informational support and does not replace professional medical advice.</footer>
    </div>
  );
}