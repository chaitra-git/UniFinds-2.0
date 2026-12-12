
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Item title is required"],
      trim: true,
      minlength: [3, "Title must contain at least 3 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must contain at least 10 characters"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "Electronics",
          "Books",
          "Clothing",
          "Accessories",
          "Documents",
          "Others",
        ],
        message: "Please select a valid category",
      },
    },

    type: {
      type: String,
      required: [true, "Item type is required"],
      enum: {
        values: ["Lost", "Found"],
        message: "Item type must be Lost or Found",
      },
    },

    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      minlength: [2, "Location must contain at least 2 characters"],
      maxlength: [150, "Location cannot exceed 150 characters"],
    },

    date: {
      type: Date,
      required: [true, "Item date is required"],
    },

    image: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Image URL is too long"],
    },

    status: {
      type: String,
      enum: ["Active", "Matched", "Resolved"],
      default: "Active",
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Reporting user is required"],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Improve item filtering and smart matching queries
itemSchema.index({ type: 1, category: 1, status: 1 });
itemSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Item", itemSchema);
