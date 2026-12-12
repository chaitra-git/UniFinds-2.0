
const express = require("express");
const router = express.Router();

const {
  createClaim,
  getMyClaims,
  getReceivedClaims,
  updateClaimStatus,
} = require("../controllers/claimController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/", authMiddleware, createClaim);
router.get("/my", authMiddleware, getMyClaims);
router.get("/received", authMiddleware, getReceivedClaims);
router.patch("/:claimId/status", authMiddleware, updateClaimStatus);

module.exports = router;
