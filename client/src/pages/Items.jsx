
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api";
import "./Items.css";

function Items() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [matches, setMatches] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchingError, setMatchingError] = useState("");

  const [claimingItemId, setClaimingItemId] = useState("");
  const [claimMessage, setClaimMessage] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState({
    itemId: "",
    type: "",
    message: "",
  });

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await API.get("/items");
        setItems(response.data.items || []);
      } catch (err) {
        setError("Unable to load items. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const findMatches = async (item) => {
    try {
      setSelectedItem(item);
      setMatches([]);
      setMatchingError("");
      setMatchingLoading(true);
      setClaimingItemId("");
      setClaimMessage("");
      setClaimFeedback({
        itemId: "",
        type: "",
        message: "",
      });

      const response = await API.get(`/items/${item._id}/matches`);

      setMatches(response.data.matches || []);
    } catch (err) {
      setMatchingError(
        err.response?.data?.message ||
          "Unable to find matching items. Please try again."
      );
    } finally {
      setMatchingLoading(false);
    }
  };

  const closeMatches = () => {
    setSelectedItem(null);
    setMatches([]);
    setMatchingError("");
    setClaimingItemId("");
    setClaimMessage("");
    setClaimFeedback({
      itemId: "",
      type: "",
      message: "",
    });
  };

  const handleClaimSubmit = async (itemId) => {
    if (claimMessage.trim().length < 10) {
      setClaimFeedback({
        itemId,
        type: "error",
        message: "Please enter at least 10 characters.",
      });
      return;
    }

    try {
      setClaimSubmitting(true);
      setClaimFeedback({
        itemId: "",
        type: "",
        message: "",
      });

      const response = await API.post("/claims", {
        itemId,
        message: claimMessage.trim(),
      });

      setClaimFeedback({
        itemId,
        type: "success",
        message:
          response.data.message || "Claim submitted successfully!",
      });

      setClaimMessage("");
      setClaimingItemId("");
    } catch (err) {
      setClaimFeedback({
        itemId,
        type: "error",
        message:
          err.response?.data?.message ||
          "Unable to submit claim. Please try again.",
      });
    } finally {
      setClaimSubmitting(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      item.title?.toLowerCase().includes(searchText) ||
      item.description?.toLowerCase().includes(searchText) ||
      item.location?.toLowerCase().includes(searchText);

    const matchesType =
      typeFilter === "All" || item.type === typeFilter;

    const matchesCategory =
      categoryFilter === "All" || item.category === categoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  return (
    <div className="items-page">
      <nav className="items-nav">
        <Link to="/" className="logo">
          <span className="logo-icon">U</span>
          UniFinds
        </Link>

        <div className="items-nav-links">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/report" className="nav-button">
            + Report Item
          </Link>
        </div>
      </nav>

      <main className="items-container">
        <div className="items-heading">
          <span className="eyebrow">CAMPUS COMMUNITY</span>
          <h1>Lost & Found Items</h1>
          <p>
            Explore reported items and help reconnect them with their owners.
          </p>
        </div>

        <div className="items-filters">
          <input
            type="text"
            placeholder="Search by item name, description or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            <option value="Lost">Lost Items</option>
            <option value="Found">Found Items</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Electronics">Electronics</option>
            <option value="Books">Books</option>
            <option value="Clothing">Clothing</option>
            <option value="Accessories">Accessories</option>
            <option value="Documents">Documents</option>
            <option value="Others">Others</option>
          </select>
        </div>

        <div className="items-result-count">
          Showing {filteredItems.length} of {items.length} items
        </div>

        {loading ? (
          <p className="items-message">Loading items...</p>
        ) : error ? (
          <p className="items-message items-error">{error}</p>
        ) : filteredItems.length === 0 ? (
          <div className="items-empty">
            <span>🔍</span>
            <h3>No matching items found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="items-grid">
            {filteredItems.map((item) => (
              <article className="item-card" key={item._id}>
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="item-image"
                  />
                )}

                <div className="item-card-content">
                  <div className="item-card-top">
                    <span className={`item-type ${item.type.toLowerCase()}`}>
                      {item.type}
                    </span>
                    <span className="item-status">{item.status}</span>
                  </div>

                  <h3>{item.title}</h3>
                  <p className="item-description">{item.description}</p>

                  <div className="item-information">
                    <span>📍 {item.location}</span>
                    <span>📁 {item.category}</span>
                    <span>📅 {item.date?.slice(0, 10)}</span>
                  </div>

                  <div className="item-reporter">
                    Reported by {item.reportedBy?.name || "Campus member"}
                  </div>

                  {item.status === "Active" && (
                    <button
                      className="smart-match-btn"
                      onClick={() => findMatches(item)}
                    >
                      ✨ Find Matches
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {selectedItem && (
          <div className="matches-overlay">
            <div className="matches-modal">
              <button
                className="matches-close"
                onClick={closeMatches}
                aria-label="Close matching results"
              >
                ×
              </button>

              <span className="eyebrow">SMART MATCHING</span>
              <h2>Possible Matches</h2>
              <p>
                Looking for items similar to{" "}
                <strong>{selectedItem.title}</strong>
              </p>

              {matchingLoading ? (
                <p className="items-message">
                  Searching for possible matches...
                </p>
              ) : matchingError ? (
                <p className="items-error">{matchingError}</p>
              ) : matches.length === 0 ? (
                <div className="matches-empty">
                  <span>🔎</span>
                  <h3>No possible matches found</h3>
                  <p>
                    There are no sufficiently similar opposite-type reports
                    right now.
                  </p>
                </div>
              ) : (
                <div className="matches-list">
                  {matches.map((match) => (
                    <article
                      className="match-result-card"
                      key={match.item._id}
                    >
                      <div className="match-result-top">
                        <span
                          className={`item-type ${match.item.type.toLowerCase()}`}
                        >
                          {match.item.type}
                        </span>

                        <span className="match-score">
                          {match.matchingScore}% word-match score
                        </span>
                      </div>

                      <h3>{match.item.title}</h3>
                      <p>{match.item.description}</p>

                      <div className="item-information">
                        <span>📍 {match.item.location}</span>
                        <span>📁 {match.item.category}</span>
                      </div>

                      <small>
                        Reported by{" "}
                        {match.item.reportedBy?.name || "Campus member"}
                      </small>

                      {claimFeedback.itemId === match.item._id && (
                        <p
                          className={`claim-feedback ${
                            claimFeedback.type === "error" ? "error" : ""
                          }`}
                        >
                          {claimFeedback.message}
                        </p>
                      )}

                      {claimingItemId === match.item._id ? (
                        <div className="claim-form">
                          <label htmlFor={`claim-${match.item._id}`}>
                            Why do you think this item belongs to you?
                          </label>

                          <textarea
                            id={`claim-${match.item._id}`}
                            placeholder="Describe identifying details to help verify your claim (at least 10 characters)..."
                            value={claimMessage}
                            onChange={(e) => setClaimMessage(e.target.value)}
                            disabled={claimSubmitting}
                          />

                          <button
                            className="claim-submit-btn"
                            disabled={claimSubmitting}
                            onClick={() =>
                              handleClaimSubmit(match.item._id)
                            }
                          >
                            {claimSubmitting
                              ? "Submitting..."
                              : "Submit Claim"}
                          </button>

                          <button
                            className="claim-match-btn"
                            disabled={claimSubmitting}
                            onClick={() => {
                              setClaimingItemId("");
                              setClaimMessage("");
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          className="claim-match-btn"
                          onClick={() => {
                            setClaimingItemId(match.item._id);
                            setClaimMessage("");
                            setClaimFeedback({
                              itemId: "",
                              type: "",
                              message: "",
                            });
                          }}
                        >
                          Claim This Item
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}

              <button className="matches-done-btn" onClick={closeMatches}>
                Close
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Items;
