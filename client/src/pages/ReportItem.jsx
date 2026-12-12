
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import "./ReportItem.css";

function ReportItem() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Electronics",
    type: "Lost",
    location: "",
    date: "",
    image: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!localStorage.getItem("unifinds_token")) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);

      await API.post("/items", formData);

      alert("Your item has been reported successfully!");
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit your report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-page">
      <nav className="report-nav">
        <Link to="/" className="logo">
          <span className="logo-icon">U</span>
          UniFinds
        </Link>
        <Link to="/dashboard" className="back-link">
          Back to Dashboard
        </Link>
      </nav>

      <main className="report-container">
        <div className="report-heading">
          <span className="eyebrow">CAMPUS LOST & FOUND</span>
          <h1>Report an Item</h1>
          <p>
            Help your campus community reconnect with lost belongings.
          </p>
        </div>

        <form className="report-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>What would you like to report?</label>
            <div className="type-options">
              <button
                type="button"
                className={formData.type === "Lost" ? "type-option selected" : "type-option"}
                onClick={() => setFormData({ ...formData, type: "Lost" })}
              >
                🔍 I Lost Something
              </button>

              <button
                type="button"
                className={formData.type === "Found" ? "type-option selected" : "type-option"}
                onClick={() => setFormData({ ...formData, type: "Found" })}
              >
                📦 I Found Something
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="title">Item Name *</label>
            <input
              id="title"
              name="title"
              type="text"
              placeholder="e.g. Black Wallet"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              placeholder="Describe the item, its colour, brand, and other details..."
              value={formData.description}
              onChange={handleChange}
              rows="4"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="Electronics">Electronics</option>
                <option value="Books">Books</option>
                <option value="Clothing">Clothing</option>
                <option value="Accessories">Accessories</option>
                <option value="Documents">Documents</option>
                <option value="Others">Others</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">Date *</label>
              <input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input
              id="location"
              name="location"
              type="text"
              placeholder="Where was the item lost or found?"
              value={formData.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="image">Image URL (Optional)</label>
            <input
              id="image"
              name="image"
              type="url"
              placeholder="Paste an image URL"
              value={formData.image}
              onChange={handleChange}
            />
          </div>

          {error && <p className="report-error">{error}</p>}

          <button
            type="submit"
            className="submit-report-btn"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Report"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default ReportItem;
