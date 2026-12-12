
import { Routes, Route, Link } from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ReportItem from "./pages/ReportItem";
import Items from "./pages/Items";
import MyClaims from "./pages/MyClaims";
import ReceivedClaims from "./pages/ReceivedClaims";

import "./App.css";

function Home() {
  return (
    <div className="home-page">
      <nav className="navbar">
        <Link to="/" className="logo">
          <span className="logo-icon">U</span>
          UniFinds
        </Link>

        <div className="nav-links">
          <Link to="/login">Login</Link>
          <Link to="/register" className="nav-button">
            Get Started
          </Link>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            YOUR CAMPUS LOST & FOUND PLATFORM
          </span>

          <h1>
            Lost something? <br />
            Let's help you <span>find it.</span>
          </h1>

          <p>
            A smarter way to report lost belongings and reconnect people
            with the things that matter.
          </p>

          <div className="hero-buttons">
            <Link to="/report" className="primary-btn">
              Report an Item
            </Link>

            <Link to="/items" className="secondary-btn">
              Browse Items
            </Link>
          </div>
        </div>
      </section>

      <section className="features">
        <h2>Making Lost & Found Easier</h2>
        <p>One campus community. One place to reconnect.</p>

        <div className="feature-grid">
          <div className="feature-card">
            <h3>📦 Report Items</h3>
            <p>Report belongings that you have lost or found.</p>
          </div>

          <div className="feature-card">
            <h3>🔎 Find Faster</h3>
            <p>Browse reports and discover items that match yours.</p>
          </div>

          <div className="feature-card">
            <h3>🤝 Reconnect</h3>
            <p>Help return belongings to their rightful owners.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        UniFinds 2.0 — Bringing lost belongings back home.
      </footer>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/report" element={<ReportItem />} />
      <Route path="/items" element={<Items />} />
      <Route path="/my-claims" element={<MyClaims />} />
      <Route path="/received-claims" element={<ReceivedClaims />} />
    </Routes>
  );
}

export default App;
