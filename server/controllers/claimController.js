
const mongoose = require("mongoose");
const Claim = require("../models/Claim");
const Item = require("../models/Item");

// Submit a claim
exports.createClaim = async (req, res) => {
  try {
    const { itemId, message } = req.body;

    if (
      !itemId ||
      !mongoose.Types.ObjectId.isValid(itemId) ||
      typeof message !== "string" ||
      message.trim().length < 10 ||
      message.trim().length > 500
    ) {
      return res.status(400).json({
        message: "Please provide a valid item ID and a message between 10 and 500 characters.",
      });
    }

    const item = await Item.findById(itemId);

    if (!item) {
      return res.status(404).json({
        message: "Item not found.",
      });
    }

    if (item.status !== "Active") {
      return res.status(400).json({
        message: "This item is no longer available for claiming.",
      });
    }

    if (item.reportedBy.toString() === req.user.id) {
      return res.status(400).json({
        message: "You cannot claim an item you reported.",
      });
    }

    const existingClaim = await Claim.findOne({
      item: itemId,
      claimedBy: req.user.id,
      status: "Pending",
    });

    if (existingClaim) {
      return res.status(409).json({
        message: "You already have a pending claim for this item.",
      });
    }

    const claim = await Claim.create({
      item: itemId,
      claimedBy: req.user.id,
      message: message.trim(),
    });

    return res.status(201).json({
      message: "Claim submitted successfully.",
      claim,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to submit claim. Please try again later.",
    });
  }
};

// Get my submitted claims
exports.getMyClaims = async (req, res) => {
  try {
    const claims = await Claim.find({
      claimedBy: req.user.id,
    })
      .populate("item")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: claims.length,
      claims,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to fetch your claims.",
    });
  }
};

// Get claims received for my reported items
exports.getReceivedClaims = async (req, res) => {
  try {
    const myItems = await Item.find({
      reportedBy: req.user.id,
    }).select("_id");

    const itemIds = myItems.map((item) => item._id);

    const claims = await Claim.find({
      item: { $in: itemIds },
    })
      .populate("item")
      .populate("claimedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: claims.length,
      claims,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to fetch received claims.",
    });
  }
};

// Approve or reject a claim
exports.updateClaimStatus = async (req, res) => {
  try {
    const { claimId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(claimId)) {
      return res.status(400).json({
        message: "Invalid claim ID.",
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Approved or Rejected.",
      });
    }

    const claim = await Claim.findById(claimId).populate("item");

    if (!claim) {
      return res.status(404).json({
        message: "Claim not found.",
      });
    }

    if (!claim.item) {
      return res.status(404).json({
        message: "The claimed item no longer exists.",
      });
    }

    if (claim.item.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You are not allowed to manage this claim.",
      });
    }

    if (claim.status !== "Pending") {
      return res.status(400).json({
        message: "This claim has already been reviewed.",
      });
    }

    if (claim.item.status !== "Active") {
      return res.status(400).json({
        message: "This item is no longer available for claim approval.",
      });
    }

    if (status === "Approved") {
      const otherPendingClaims = await Claim.updateMany(
        {
          item: claim.item._id,
          _id: { $ne: claim._id },
          status: "Pending",
        },
        {
          $set: { status: "Rejected" },
        }
      );

      claim.item.status = "Matched";
      await claim.item.save();
    }

    claim.status = status;
    await claim.save();

    return res.status(200).json({
      message: `Claim ${status.toLowerCase()} successfully.`,
      claim,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to update claim status. Please try again later.",
    });
  }
};
