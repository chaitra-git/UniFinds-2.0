
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api";
import "./MyClaims.css";

function MyClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchClaims = async () => {
      try {
        const response = await API.get("/claims/my");
        setClaims(response.data.claims || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load your claims."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchClaims();
  }, []);

  return (
    <div className="my-claims-page">
      <nav className="claims-navbar">
        <Link to="/dashboard" className="claims-logo">
          UniFinds
        </Link>
        <Link to="/dashboard" className="back-link">
          Back to Dashboard
        </Link>
      </nav>

      <main className="claims-container">
        <div className="claims-heading">
          <span className="claims-eyebrow">YOUR ACTIVITY</span>
          <h1>My Claims</h1>
          <p>Track the items you have requested to claim.</p>
        </div>

        {loading && <p>Loading your claims...</p>}

        {error && <p className="claims-error">{error}</p>}

        {!loading && !error && claims.length === 0 && (
          <div className="empty-claims">
            <h2>No claims yet</h2>
            <p>When you claim an item, it will appear here.</p>
            <Link to="/items" className="browse-claims-btn">
              Browse Items
            </Link>
          </div>
        )}

        {!loading && !error && claims.length > 0 && (
          <div className="claims-list">
            {claims.map((claim) => (
              <article className="claim-card" key={claim._id}>
                <div className="claim-card-top">
                  <div>
                    <span className="claim-label">CLAIMED ITEM</span>
                    <h2>{claim.item?.title || "Item unavailable"}</h2>
                  </div>

                  <span
                    className={`claim-status ${(
                      claim.status || "Pending"
                    ).toLowerCase()}`}
                  >
                    {claim.status || "Pending"}
                  </span>
                </div>

                <p className="claim-message">{claim.message}</p>

                {claim.item && (
                  <div className="claim-item-details">
                    <span>📍 {claim.item.location}</span>
                    <span>📂 {claim.item.category}</span>
                  </div>
                )}

                <p className="claim-date">
                  Submitted:{" "}
                  {new Date(claim.createdAt).toLocaleDateString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default MyClaims;
