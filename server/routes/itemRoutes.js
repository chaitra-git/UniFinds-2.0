
const express = require("express");
const router = express.Router();

const {
  createItem,
  getItems,
  getSmartMatches,
} = require("../controllers/itemController");

const authMiddleware = require("../middleware/authMiddleware");

// Get all items
router.get("/", getItems);

// Get smart matches for a particular item
router.get("/:itemId/matches", authMiddleware, getSmartMatches);

// Create an item (login required)
router.post("/", authMiddleware, createItem);

module.exports = router;
