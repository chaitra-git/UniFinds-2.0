
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

process.env.JWT_SECRET = "test_secret_key_for_unifinds";

const app = require("../app");
const User = require("../models/User");
const Item = require("../models/Item");
const { calculateDateScore } = require("../controllers/itemController");

// Phase 3 behaviour: date-aware scoring, category bonus instead of a
// hard filter, >= 25 threshold, and the title/description-overlap
// guardrail. The Phase 0 characterization suite (matching.test.js)
// continues to pin the preserved contract (auth, exclusions).

describe("calculateDateScore (unit)", () => {
  const base = "2026-12-10";

  it("returns 1 for the same day", () => {
    assert.equal(calculateDateScore(base, base), 1);
  });

  it("returns 0.5 at 45 days apart, in either direction", () => {
    assert.equal(calculateDateScore(base, "2026-10-26"), 0.5);
    assert.equal(calculateDateScore("2026-10-26", base), 0.5);
  });

  it("returns 0 at 90 days apart and clamps beyond that", () => {
    assert.equal(calculateDateScore(base, "2026-09-11"), 0);
    assert.equal(calculateDateScore(base, "2026-08-12"), 0);
  });

  it("returns a neutral 0.5 for invalid or missing dates", () => {
    assert.equal(calculateDateScore("not-a-date", base), 0.5);
    assert.equal(calculateDateScore(base, "not-a-date"), 0.5);
    assert.equal(calculateDateScore(null, base), 0.5);
    assert.equal(calculateDateScore(base, undefined), 0.5);
    assert.equal(calculateDateScore(null, null), 0.5);
  });

  it("accepts Date objects as produced by Mongoose", () => {
    assert.equal(
      calculateDateScore(new Date(base), new Date("2026-10-26")),
      0.5
    );
  });
});

describe("Smart Matching Phase 3 (API)", () => {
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

  const getMatches = (itemId) =>
    request(app)
      .get(`/api/items/${itemId}/matches`)
      .set("Authorization", `Bearer ${token}`);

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
        name: "Phase3 Test User",
        email: "phase3test@example.com",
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

  it("considers cross-category candidates and awards no category bonus", async () => {
    const lost = await seedItem();
    // Excellent textual match filed under a DIFFERENT category.
    // Components: title 1*40 + desc 1*27 + loc 1*13 + date 1*10 = 90,
    // with no +10 category bonus -> exactly 90 (bonus would make 100).
    const crossCategory = await seedItem({
      type: "Found",
      category: "Others",
      title: "Black Wallet",
      description: "black leather wallet library",
      location: "College Library",
    });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 1);
    assert.equal(
      response.body.matches[0].item._id,
      crossCategory._id.toString()
    );
    assert.equal(response.body.matches[0].matchingScore, 90);
  });

  it("awards the same-category bonus", async () => {
    const lost = await seedItem();
    await seedItem({
      type: "Found",
      title: "Black Wallet",
      description: "black leather wallet library",
      location: "College Library",
    });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 1);
    // Same perfect text/date as the cross-category case, plus +10 -> 100.
    assert.equal(response.body.matches[0].matchingScore, 100);
  });

  it("does not let date alone carry an otherwise empty match", async () => {
    const lost = await seedItem();
    // Identical location and date, same category, but zero title and
    // zero description overlap -> raw score 1*13 + 1*10 + 10 = 33,
    // which passes the numeric threshold, so the guardrail is what
    // must reject it.
    await seedItem({
      type: "Found",
      title: "Blue umbrella",
      description: "blue umbrella with wooden handle",
      location: "College Library",
    });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
    assert.deepEqual(response.body.matches, []);
  });

  it("returns a title-only contained candidate above the threshold", async () => {
    const lost = await seedItem({
      title: "Red wallet",
      description: "crimson bifold wallet keeper",
      location: "Main Gate",
    });
    // Title {red,wallet} vs {wallet}: overlap coefficient = 1/1 -> 40 pts.
    // Description/location/date/category all contribute 0 -> total 40,
    // which is >= 25 with titleScore > 0, so this candidate IS returned.
    // (Under the old Jaccard this pair scored 25 on title alone.)
    // all contribute 0 -> total 20 < 25, even though titleScore > 0.
    await seedItem({
      type: "Found",
      category: "Others",
      title: "Wallet",
      description: "smooth plastic card holder",
      location: "Sports Complex",
      date: new Date("2026-09-11"),
    });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 1);
    assert.equal(response.body.matches[0].matchingScore, 40);
  });

  it("rejects candidates below the 25-point threshold", async () => {
    const lost = await seedItem({
      title: "Crimson bifold wallet",
      description: "crimson bifold wallet keeper",
      location: "Main Gate",
    });
    // Title {crimson,bifold,wallet} vs {wallet}: overlap = 1/1 = 1
    // -> 40 pts... pin the coefficient math instead with a disjoint
    // title but a tiny description overlap: title contributes 0,
    // description contributes 27 * (1/4) = 6.75 -> 7 < 25 -> rejected.
    // Description tokens: lost {crimson,bifold,wallet,keeper} vs found
    // {smooth,plastic,card,wallet} -> intersection {wallet} = 1,
    // min size 4 -> 0.25.
    await seedItem({
      type: "Found",
      category: "Others",
      title: "Card holder",
      description: "smooth plastic card wallet",
      location: "Sports Complex",
      date: new Date("2026-09-11"),
    });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.totalMatches, 0);
  });

  it("keeps the API response shape unchanged", async () => {
    const lost = await seedItem();
    await seedItem({ type: "Found" });

    const response = await getMatches(lost._id);

    assert.equal(response.status, 200);
    assert.equal(response.body.searchedItem, "Black wallet");
    assert.equal(typeof response.body.totalMatches, "number");
    assert.equal(response.body.matches.length, 1);
    assert.deepEqual(Object.keys(response.body.matches[0]).sort(), [
      "item",
      "matchingScore",
    ]);
    assert.equal(typeof response.body.matches[0].matchingScore, "number");
  });
});
