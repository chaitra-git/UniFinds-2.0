const mongoose = require("mongoose");
const Item = require("../models/Item");

const validCategories = [
  "Electronics",
  "Books",
  "Clothing",
  "Accessories",
  "Documents",
  "Others",
];

const validTypes = ["Lost", "Found"];

// Create a new item
exports.createItem = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      type,
      location,
      date,
      image,
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category ||
      !type ||
      !location?.trim() ||
      !date
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: "Please select a valid item category.",
      });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        message: "Item type must be Lost or Found.",
      });
    }

    if (title.trim().length < 3 || title.trim().length > 100) {
      return res.status(400).json({
        message: "Title must be between 3 and 100 characters.",
      });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({
        message: "Description must contain at least 10 characters.",
      });
    }

    if (location.trim().length < 2) {
      return res.status(400).json({
        message: "Please enter a valid location.",
      });
    }

    if (Number.isNaN(Date.parse(date))) {
      return res.status(400).json({
        message: "Please provide a valid date.",
      });
    }

    if (image && typeof image !== "string") {
      return res.status(400).json({
        message: "Image must be a valid URL string.",
      });
    }

    const item = await Item.create({
      title: title.trim(),
      description: description.trim(),
      category,
      type,
      location: location.trim(),
      date,
      image: image || "",
      reportedBy: req.user.id,
    });

    return res.status(201).json({
      message: "Item reported successfully.",
      item,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Please check the item details and try again.",
      });
    }

    return res.status(500).json({
      message: "Unable to create item. Please try again later.",
    });
  }
};

// Get all items
exports.getItems = async (req, res) => {
  try {
    const items = await Item.find()
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: items.length,
      items,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to fetch items. Please try again later.",
    });
  }
};

// Convert text into searchable words
const getWords = (text) => {
  const ignoredWords = [
    "the", "is", "a", "an", "and", "or", "in",
    "at", "near", "with", "my", "was", "found",
    "lost", "this", "that", "for", "of", "to",
  ];

  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (word) => word.length > 1 && !ignoredWords.includes(word)
    );
};

// Calculate text similarity using common words
const calculateSimilarity = (text1, text2) => {
  const words1 = new Set(getWords(text1));
  const words2 = new Set(getWords(text2));

  if (words1.size === 0 || words2.size === 0) {
    return 0;
  }

  const commonWords = [...words1].filter((word) =>
    words2.has(word)
  );

  return (
    commonWords.length /
    new Set([...words1, ...words2]).size
  );
};

// Find possible matching items
exports.getSmartMatches = async (req, res) => {
  try {
    const { itemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        message: "Invalid item ID.",
      });
    }

    const currentItem = await Item.findById(itemId);

    if (!currentItem) {
      return res.status(404).json({
        message: "Item not found.",
      });
    }

    const oppositeType =
      currentItem.type === "Lost" ? "Found" : "Lost";

    const candidates = await Item.find({
      _id: { $ne: currentItem._id },
      type: oppositeType,
      category: currentItem.category,
      status: "Active",
    }).populate("reportedBy", "name");

    const matches = candidates.map((candidate) => {
      const titleScore = calculateSimilarity(
        currentItem.title,
        candidate.title
      );

      const descriptionScore = calculateSimilarity(
        currentItem.description,
        candidate.description
      );

      const locationScore = calculateSimilarity(
        currentItem.location,
        candidate.location
      );

      const score =
        titleScore * 50 +
        descriptionScore * 30 +
        locationScore * 20;

      return {
        item: candidate,
        matchingScore: Math.round(score),
      };
    });

    const filteredMatches = matches
      .filter((match) => match.matchingScore >= 10)
      .sort(
        (a, b) => b.matchingScore - a.matchingScore
      );

    return res.status(200).json({
      message: "Smart matching completed successfully.",
      searchedItem: currentItem.title,
      totalMatches: filteredMatches.length,
      matches: filteredMatches,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to find matching items. Please try again later.",
    });
  }
};