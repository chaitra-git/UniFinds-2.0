
const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: [true, "Item reference is required"],
      index: true,
    },

    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Claiming user is required"],
      index: true,
    },

    message: {
      type: String,
      required: [true, "Claim message is required"],
      trim: true,
      minlength: [10, "Claim message must contain at least 10 characters"],
      maxlength: [500, "Claim message cannot exceed 500 characters"],
    },

    status: {
      type: String,
      enum: {
        values: ["Pending", "Approved", "Rejected"],
        message: "Invalid claim status",
      },
      default: "Pending",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Improve retrieval of a user's claims for a particular item
claimSchema.index({ item: 1, claimedBy: 1, status: 1 });

module.exports = mongoose.model("Claim", claimSchema);
