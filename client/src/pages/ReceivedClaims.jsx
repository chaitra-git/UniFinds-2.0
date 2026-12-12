
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api";
import "./ReceivedClaims.css";

function ReceivedClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const fetchClaims = async () => {
    try {
      const response = await API.get("/claims/received");
      setClaims(response.data.claims || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load received claims."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const handleStatusUpdate = async (claimId, status) => {
    try {
      setUpdatingId(claimId);

      await API.patch(`/claims/${claimId}/status`, { status });

      await fetchClaims();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update claim status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="received-page">
      <nav className="received-navbar">
        <Link to="/dashboard" className="received-logo">
          UniFinds
        </Link>
        <Link to="/dashboard" className="received-back">
          Back to Dashboard
        </Link>
      </nav>

      <main className="received-container">
        <div className="received-heading">
          <span className="received-eyebrow">CLAIM MANAGEMENT</span>
          <h1>Received Claims</h1>
          <p>Review requests submitted for items you have reported.</p>
        </div>

        {loading && <p>Loading received claims...</p>}

        {error && <p className="received-error">{error}</p>}

        {!loading && !error && claims.length === 0 && (
          <div className="received-empty">
            <h2>No claims received yet</h2>
            <p>Claims submitted for your reported items will appear here.</p>
            <Link to="/items" className="received-browse">
              Browse Items
            </Link>
          </div>
        )}

        {!loading && !error && claims.length > 0 && (
          <div className="received-list">
            {claims.map((claim) => (
              <article className="received-card" key={claim._id}>
                <div className="received-card-top">
                  <div>
                    <span className="received-label">CLAIMED ITEM</span>
                    <h2>{claim.item?.title || "Item unavailable"}</h2>
                  </div>

                  <span
                    className={`received-status ${(
                      claim.status || "Pending"
                    ).toLowerCase()}`}
                  >
                    {claim.status}
                  </span>
                </div>

                <div className="received-details">
                  <p>
                    <strong>Claimed by:</strong>{" "}
                    {claim.claimedBy?.name || "Unknown user"}
                  </p>
                  <p>
                    <strong>Email:</strong>{" "}
                    {claim.claimedBy?.email || "Not available"}
                  </p>
                  <p>
                    <strong>Location:</strong>{" "}
                    {claim.item?.location || "Not available"}
                  </p>
                </div>

                <div className="received-message">
                  <strong>Claim message</strong>
                  <p>{claim.message}</p>
                </div>

                <p className="received-date">
                  Submitted:{" "}
                  {new Date(claim.createdAt).toLocaleDateString()}
                </p>

                {claim.status === "Pending" && (
                  <div className="received-actions">
                    <button
                      className="approve-btn"
                      disabled={updatingId === claim._id}
                      onClick={() =>
                        handleStatusUpdate(claim._id, "Approved")
                      }
                    >
                      {updatingId === claim._id ? "Please wait..." : "Approve"}
                    </button>

                    <button
                      className="reject-btn"
                      disabled={updatingId === claim._id}
                      onClick={() =>
                        handleStatusUpdate(claim._id, "Rejected")
                      }
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default ReceivedClaims;
