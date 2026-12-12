
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.JWT_SECRET = "test_secret_key_for_unifinds";

const app = require("../app");
const User = require("../models/User");
const Item = require("../models/Item");

// Characterization tests for the PRESERVED endpoint contract:
// authentication, error responses, self / same-type / non-Active
// exclusion, and basic ranking. These assertions hold across all
// scoring phases. Phase-specific scoring behaviour (weights, date
// factor, category bonus, threshold) is covered in
// matching-helpers.test.js and matching-phase3.test.js. Note: the
// near-identical pair below still asserts matchingScore >= 80; the
// exact score changed with each phase (85 Jaccard -> ~98 overlap ->
// 100 with the full weighted formula).

describe("Smart Matching API Tests (characterization)", () => {
  let mongoServer;
  let token;
  let userId;

  const seedItem = (overrides = {}) =>
    Item.create({
      title: "Black wallet",
      description: "Lost my black leather wallet near library",
      category: "Accessories",
      type: "Lost",
      location: "College Library",
      date: new Date("2026-12-10"),
      reportedBy: userId,
      ...overrides,
    });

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
        name: "Matching Test User",
        email: "matchingtest@example.com",
        password: "Test123456",
      });

    token = registerResponse.body.token;
    userId = registerResponse.body.user.id;
  });

  after(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("should require authentication", async () => {
    const item = await seedItem();

    const response = await request(app).get(
      `/api/items/${item._id}/matches`
    );

    assert.equal(response.status, 401);
  });

  it("should reject an invalid item ID", async () => {
    const response = await request(app)
      .get("/api/items/not-a-valid-id/matches")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 400);
  });

  it("should return 404 for a missing item", async () => {
    const missingId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .get(`/api/items/${missingId}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 404);
  });

  it("should exclude the searched item itself", async () => {
    const item = await seedItem();

    const response = await request(app)
      .get(`/api/items/${item._id}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
    assert.equal(
      response.body.matches.some(
        (match) => match.item._id === item._id.toString()
      ),
      false
    );
  });

  it("should exclude items of the same type", async () => {
    const lost = await seedItem();
    // Identical wording, but also a Lost report: must never appear as a match.
    await seedItem({ type: "Lost", title: "Black Wallet" });

    const response = await request(app)
      .get(`/api/items/${lost._id}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
  });

  it("should exclude non-Active items", async () => {
    const lost = await seedItem();
    await seedItem({
      type: "Found",
      title: "Black Wallet",
      description: "Found a black wallet near college library entrance",
      status: "Matched",
    });

    const response = await request(app)
      .get(`/api/items/${lost._id}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
  });

  it("should return near-identical opposite-type items ranked first", async () => {
    const lost = await seedItem();
    const nearIdentical = await seedItem({
      type: "Found",
      title: "Black Wallet",
      description: "Found a black wallet near college library entrance",
    });
    await seedItem({
      type: "Found",
      title: "Blue umbrella",
      description: "blue umbrella with wooden handle",
      location: "Sports Complex",
    });

    const response = await request(app)
      .get(`/api/items/${lost._id}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.searchedItem, "Black wallet");
    assert.equal(response.body.totalMatches, 1);
    assert.equal(response.body.matches[0].item._id, nearIdentical._id.toString());
    assert.ok(response.body.matches[0].matchingScore >= 80);
  });

  it("should exclude unrelated items below the score threshold", async () => {
    const lost = await seedItem();
    await seedItem({
      type: "Found",
      title: "Blue umbrella",
      description: "blue umbrella with wooden handle",
      location: "Sports Complex",
    });

    const response = await request(app)
      .get(`/api/items/${lost._id}/matches`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
    assert.deepEqual(response.body.matches, []);
  });
});
