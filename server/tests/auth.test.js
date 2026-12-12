
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.JWT_SECRET = "test_secret_key_for_unifinds";

const app = require("../app");
const User = require("../models/User");

describe("Authentication API Tests", () => {
  let mongoServer;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();

    await mongoose.connect(mongoServer.getUri());

    await User.init();
  });

  after(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Test123456",
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.ok(response.body.token);
    assert.equal(response.body.user.email, "test@example.com");
  });

  it("should prevent duplicate email registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "test@example.com",
        password: "Test123456",
      });

    assert.equal(response.status, 409);
    assert.equal(response.body.success, false);
  });

  it("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Invalid User",
        email: "invalid-email",
        password: "Test123456",
      });

    assert.equal(response.status, 400);
  });

  it("should reject a short password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Short Password",
        email: "short@example.com",
        password: "123",
      });

    assert.equal(response.status, 400);
  });

  it("should log in an existing user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "Test123456",
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.token);
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "WrongPassword123",
      });

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });
});
