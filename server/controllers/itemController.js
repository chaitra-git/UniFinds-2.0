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
      .populate("reportedBy", "name")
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

// Common lost-and-found synonyms. Keys are the STEMMED forms
// (synonym lookup runs after stemming in normalizeWord); values are
// arbitrary canonical tokens - only equality matters, not the wording.
const SYNONYM_MAP = {
  mobile: "phone",
  cellphone: "phone",
  smartphone: "phone",
  charg: "charger",
  charge: "charger",
  cable: "charger",
  cord: "charger",
  notebook: "diary",
  journal: "diary",
  flask: "bottle",
  spectacle: "glass",
  spec: "glass",
  earphone: "earbud",
  handbag: "bag",
  tiffin: "lunchbox",
  waterbottle: "bottle",
};

// Safe light stemming: strip a few common suffixes only.
// Short words (<= 3 chars) and words ending in "is" (e.g. the
// stopword "this") are left untouched, so getWords can safely
// normalize tokens before applying its stopword/length filter.
const stemWord = (word) => {
  if (word.length <= 3 || word.endsWith("is")) {
    return word;
  }

  if (word.endsWith("ies") && word.length > 4) {
    return `${word.slice(0, -3)}y`;
  }

  if (word.endsWith("ing") && word.length > 5) {
    return word.slice(0, -3);
  }

  if (word.endsWith("ed") && word.length > 5) {
    return word.slice(0, -2);
  }

  if (
    word.endsWith("es") &&
    word.length > 4 &&
    /(?:s|x|z|ch|sh)$/.test(word.slice(0, -2))
  ) {
    return word.slice(0, -2);
  }

  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    return word.slice(0, -1);
  }

  return word;
};

// Stem a token, then map known synonyms to their canonical form.
const normalizeWord = (word) => {
  const stemmedWord = stemWord(word);
  return SYNONYM_MAP[stemmedWord] || stemmedWord;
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
    .map(normalizeWord)
    .filter(
      (word) => word.length > 1 && !ignoredWords.includes(word)
    );
};

// Calculate text similarity using the overlap coefficient:
// |intersection| / min(|set1|, |set2|) over the normalized token
// sets from getWords(). Unlike Jaccard, a short description fully
// contained in a longer one scores 1 rather than being penalized
// for the extra words. Returns 0 if either set is empty.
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
    Math.min(words1.size, words2.size)
  );
};

// Date similarity: linear decay over 90 days, clamped to [0, 1].
// Same day -> 1, 45 days apart -> 0.5, 90+ days apart -> 0.
// Invalid or missing dates yield a neutral 0.5 instead of failing.
const calculateDateScore = (date1, date2) => {
  if (date1 == null || date2 == null) {
    return 0.5;
  }
  const time1 = new Date(date1).getTime();
  const time2 = new Date(date2).getTime();

  if (Number.isNaN(time1) || Number.isNaN(time2)) {
    return 0.5;
  }

  const daysApart = Math.abs(time1 - time2) / (1000 * 60 * 60 * 24);
  const score = 1 - daysApart / 90;

  return Math.max(0, Math.min(1, score));
};

// Find possible matching items
exports.stemWord = stemWord;
exports.normalizeWord = normalizeWord;
exports.getWords = getWords;
exports.calculateSimilarity = calculateSimilarity;
exports.calculateDateScore = calculateDateScore;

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

      const dateScore = calculateDateScore(
        currentItem.date,
        candidate.date
      );

      const categoryBonus =
        candidate.category === currentItem.category ? 10 : 0;

      const score =
        titleScore * 40 +
        descriptionScore * 27 +
        locationScore * 13 +
        dateScore * 10 +
        categoryBonus;

      return {
        titleScore,
        descriptionScore,
        item: candidate,
        matchingScore: Math.round(Math.max(0, Math.min(100, score))),
      };
    });

    const filteredMatches = matches
      .filter(
        (match) =>
          match.matchingScore >= 25 &&
          (match.titleScore > 0 || match.descriptionScore > 0)
      )
      .sort(
        (a, b) => b.matchingScore - a.matchingScore
      );

    return res.status(200).json({
      message: "Smart matching completed successfully.",
      searchedItem: currentItem.title,
      totalMatches: filteredMatches.length,
      matches: filteredMatches.map((match) => ({
        item: match.item,
        matchingScore: match.matchingScore,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to find matching items. Please try again later.",
    });
  }
};