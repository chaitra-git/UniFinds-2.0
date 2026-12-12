
const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/items", require("./routes/itemRoutes"));
app.use("/api/claims", require("./routes/claimRoutes"));

// Welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to UniFinds 2.0 API",
    status: "Server is running",
  });
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: "The requested API route was not found.",
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large.",
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  return res.status(500).json({
    message: "An unexpected server error occurred.",
  });
});

module.exports = app;
