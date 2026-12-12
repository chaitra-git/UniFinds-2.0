
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("unifinds_user");
    const token = localStorage.getItem("unifinds_token");

    if (!token || !savedUser) {
      navigate("/login");
      return;
    }

    setUser(JSON.parse(savedUser));

    const fetchItems = async () => {
      try {
        const response = await API.get("/items");
        setItems(response.data.items || []);
      } catch (error) {
        console.error("Unable to load items:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem("unifinds_token");
    localStorage.removeItem("unifinds_user");
    navigate("/login");
  };

  const myItems = items.filter(
    (item) => item.reportedBy?._id === user?._id
  );

  if (!user) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard-page">
      <nav className="dashboard-nav">
        <Link to="/" className="logo">
          <span className="logo-icon">U</span>
          UniFinds
        </Link>

        <div className="dashboard-nav-right">
          <span>Welcome, {user.name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </nav>

      <main className="dashboard-main">
        <div className="dashboard-welcome">
          <div>
            <span className="eyebrow">YOUR CAMPUS COMMUNITY</span>
            <h1>Your Dashboard</h1>
            <p>Manage your lost and found reports in one place.</p>
          </div>

          <Link to="/report">
            <button className="primary-btn">+ Report an Item</button>
          </Link>
        </div>

        <div className="dashboard-stats">
          <div className="stat-card">
            <span>📦</span>
            <h2>{items.length}</h2>
            <p>Total Reported Items</p>
          </div>

          <div className="stat-card">
            <span>📝</span>
            <h2>{myItems.length}</h2>
            <p>My Reports</p>
          </div>

          <div className="stat-card">
            <span>🔎</span>
            <h2>{items.filter((item) => item.status === "Active").length}</h2>
            <p>Active Reports</p>
          </div>
        </div>

        {/* Claim Management Navigation */}
        <section className="claim-navigation">
          <div className="dashboard-section-heading">
            <div>
              <h2>Claim Management</h2>
              <p>Track your claims and manage requests from others.</p>
            </div>
          </div>

          <div className="claim-navigation-grid">
            <Link to="/my-claims" className="claim-navigation-card">
              <span className="claim-navigation-icon">📝</span>
              <div>
                <h3>My Claims</h3>
                <p>Track the items you have requested to claim.</p>
              </div>
              <span className="claim-arrow">→</span>
            </Link>

            <Link to="/received-claims" className="claim-navigation-card">
              <span className="claim-navigation-icon">📥</span>
              <div>
                <h3>Received Claims</h3>
                <p>Review and approve or reject requests for your items.</p>
              </div>
              <span className="claim-arrow">→</span>
            </Link>
          </div>
        </section>

        <section className="dashboard-items">
          <div className="dashboard-section-heading">
            <div>
              <h2>Recent Lost & Found Items</h2>
              <p>Items reported by your campus community.</p>
            </div>
            <Link to="/items">View All →</Link>
          </div>

          {loading ? (
            <p className="empty-message">Loading items...</p>
          ) : items.length === 0 ? (
            <div className="empty-message">
              <span>📭</span>
              <h3>No items reported yet</h3>
              <p>Be the first to report a lost or found item!</p>
              <Link to="/report">Report an Item →</Link>
            </div>
          ) : (
            <div className="dashboard-item-grid">
              {items.slice(0, 6).map((item) => (
                <div className="dashboard-item-card" key={item._id}>
                  <span className={`item-type ${item.type.toLowerCase()}`}>
                    {item.type}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="item-details">
                    <span>📍 {item.location}</span>
                    <span>📁 {item.category}</span>
                  </div>
                  <div className="item-reporter">
                    Reported by {item.reportedBy?.name || "Campus member"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
