
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.JWT_SECRET = "test_secret_key_for_unifinds";

const app = require("../app");
const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

describe("Claims API Tests", () => {
  let mongoServer;
  let reporterToken;
  let claimantToken;
  let itemId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    await User.init();
    await Item.init();
    await Claim.init();
  });

  beforeEach(async () => {
    await Claim.deleteMany({});
    await Item.deleteMany({});
    await User.deleteMany({});

    const reporterResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Reporter User",
        email: "reporter@example.com",
        password: "Test123456",
      });

    reporterToken = reporterResponse.body.token;

    const claimantResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Claimant User",
        email: "claimant@example.com",
        password: "Test123456",
      });

    claimantToken = claimantResponse.body.token;

    const reporter = await User.findOne({
      email: "reporter@example.com",
    });

    const item = await Item.create({
      title: "Blue Water Bottle",
      description: "Blue Milton water bottle found near the college library.",
      category: "Accessories",
      type: "Found",
      location: "College Library",
      date: new Date("2026-12-10"),
      reportedBy: reporter._id,
    });

    itemId = item._id.toString();
  });

  after(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("should submit a claim successfully", async () => {
    const response = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.claim.status, "Pending");
  });

  it("should reject a claim without authentication", async () => {
    const response = await request(app)
      .post("/api/claims")
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    assert.equal(response.status, 401);
  });

  it("should prevent users from claiming their own items", async () => {
    const response = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${reporterToken}`)
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    assert.equal(response.status, 400);
  });

  it("should prevent duplicate pending claims", async () => {
    const claimData = {
      itemId,
      message: "This is my bottle. I can identify its unique features.",
    };

    await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send(claimData);

    const response = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send(claimData);

    assert.equal(response.status, 409);
  });

  it("should retrieve my submitted claims", async () => {
    await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    const response = await request(app)
      .get("/api/claims/my")
      .set("Authorization", `Bearer ${claimantToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
  });

  it("should retrieve claims received for my items", async () => {
    await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    const response = await request(app)
      .get("/api/claims/received")
      .set("Authorization", `Bearer ${reporterToken}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
  });

  it("should approve a claim and mark the item as matched", async () => {
    const claimResponse = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({
        itemId,
        message: "This is my bottle. I can identify its unique features.",
      });

    const claimId = claimResponse.body.claim._id;

    const response = await request(app)
      .patch(`/api/claims/${claimId}/status`)
      .set("Authorization", `Bearer ${reporterToken}`)
      .send({
        status: "Approved",
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.claim.status, "Approved");

    const updatedItem = await Item.findById(itemId);

    assert.equal(updatedItem.status, "Matched");
  });
});
