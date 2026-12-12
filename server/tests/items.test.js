
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.JWT_SECRET = "test_secret_key_for_unifinds";

const app = require("../app");
const User = require("../models/User");
const Item = require("../models/Item");

describe("Items API Tests", () => {
  let mongoServer;
  let token;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await User.init();
    await Item.init();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Item.deleteMany({});

    const registerResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Item Test User",
        email: "itemtest@example.com",
        password: "Test123456",
      });

    token = registerResponse.body.token;
  });

  after(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("should create a new item successfully", async () => {
    const response = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blue Water Bottle",
        description: "Blue Milton water bottle found near the college library.",
        category: "Accessories",
        type: "Found",
        location: "College Library",
        date: "2026-12-10",
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.item.title, "Blue Water Bottle");
    assert.equal(response.body.item.type, "Found");
  });

  it("should reject item creation without authentication", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        title: "Black Wallet",
        description: "A black leather wallet found near the main gate.",
        category: "Accessories",
        type: "Found",
        location: "Main Gate",
        date: "2026-12-10",
      });

    assert.equal(response.status, 401);
  });

  it("should reject an invalid item category", async () => {
    const response = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Black Wallet",
        description: "A black leather wallet found near the main gate.",
        category: "Invalid Category",
        type: "Found",
        location: "Main Gate",
        date: "2026-12-10",
      });

    assert.equal(response.status, 400);
  });

  it("should reject an invalid item type", async () => {
    const response = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Black Wallet",
        description: "A black leather wallet found near the main gate.",
        category: "Accessories",
        type: "Missing",
        location: "Main Gate",
        date: "2026-12-10",
      });

    assert.equal(response.status, 400);
  });

  it("should fetch all reported items", async () => {
    await Item.create({
      title: "Blue Water Bottle",
      description: "Blue Milton water bottle found near the college library.",
      category: "Accessories",
      type: "Found",
      location: "College Library",
      date: new Date("2026-12-10"),
      reportedBy: new mongoose.Types.ObjectId(),
    });

    const response = await request(app).get("/api/items");

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
    assert.equal(response.body.items[0].title, "Blue Water Bottle");
  });

  it("should not expose reporter email in public items list", async () => {
    const user = await User.create({
      name: "Privacy Test User",
      email: "privacy@example.com",
      password: "Test123456",
    });

    await Item.create({
      title: "Privacy Test Item",
      description: "An item used to verify reporter privacy.",
      category: "Accessories",
      type: "Found",
      location: "College Library",
      date: new Date("2026-12-10"),
      reportedBy: user._id,
    });

    const response = await request(app).get("/api/items");

    assert.equal(response.status, 200);
    assert.equal(response.body.items[0].reportedBy.name, "Privacy Test User");
    assert.equal(response.body.items[0].reportedBy.email, undefined);
  });
});
