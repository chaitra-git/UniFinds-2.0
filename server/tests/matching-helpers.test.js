
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  stemWord,
  normalizeWord,
  getWords,
  calculateSimilarity,
} = require("../controllers/itemController");

// Unit tests for the pure matching helpers (Phase 1: synonym
// normalization + light stemming). These helpers are exported from
// itemController.js (Option A) purely for testability. Phase 2
// replaced the Jaccard calculation with the overlap coefficient;
// weights unchanged in that phase. Phase 3 then reweighted scoring
// to 40/27/13/10 with a +10 same-category bonus, removed the category
// hard filter, and raised the threshold to >= 25 with a
// title/description-overlap guardrail (see matching-phase3.test.js).

describe("stemWord (light normalization)", () => {
  it("strips common verb suffixes", () => {
    assert.equal(stemWord("charging"), "charg");
    assert.equal(stemWord("charged"), "charg");
  });

  it("reduces plural forms to their singular stem", () => {
    assert.equal(stemWord("spectacles"), "spectacle");
    assert.equal(stemWord("watches"), "watch");
    assert.equal(stemWord("phones"), "phone");
  });

  it("leaves short words untouched", () => {
    assert.equal(stemWord("gas"), "gas");
    assert.equal(stemWord("bus"), "bus");
    assert.equal(stemWord("cup"), "cup");
  });

  it("leaves canonical forms unchanged", () => {
    assert.equal(stemWord("charger"), "charger");
    assert.equal(stemWord("wallet"), "wallet");
    assert.equal(stemWord("bottle"), "bottle");
  });
});

describe("normalizeWord (stemming + synonyms)", () => {
  it("maps device synonyms to a canonical token", () => {
    assert.equal(normalizeWord("mobile"), "phone");
    assert.equal(normalizeWord("cellphone"), "phone");
    assert.equal(normalizeWord("smartphone"), "phone");
    assert.equal(normalizeWord("phone"), "phone");
  });

  it("maps charger variants, including stemmed forms", () => {
    assert.equal(normalizeWord("charger"), "charger");
    assert.equal(normalizeWord("charging"), "charger");
    assert.equal(normalizeWord("cable"), "charger");
  });

  it("maps other common item synonyms", () => {
    assert.equal(normalizeWord("notebook"), "diary");
    assert.equal(normalizeWord("journal"), "diary");
    assert.equal(normalizeWord("flask"), "bottle");
    assert.equal(normalizeWord("handbag"), "bag");
  });

  it("routes plural/synonym input through stemming first", () => {
    assert.equal(normalizeWord("spectacles"), "glass");
    assert.equal(normalizeWord("handbags"), "bag");
  });

  it("leaves unmapped words unchanged (after stemming)", () => {
    assert.equal(normalizeWord("wallet"), "wallet");
    assert.equal(normalizeWord("umbrellas"), "umbrella");
  });
});

describe("getWords (tokenization pipeline)", () => {
  it("lowercases and strips punctuation", () => {
    assert.deepEqual(getWords("Black Wallet!"), ["black", "wallet"]);
  });

  it("removes stopwords", () => {
    assert.deepEqual(getWords("the wallet is lost"), ["wallet"]);
  });

  it("normalizes synonyms before set comparison", () => {
    const words = getWords("Lost my phone and mobile");
    assert.equal(words.filter((word) => word === "phone").length, 2);
  });

  it("returns an empty set for empty or nullish input", () => {
    assert.deepEqual(getWords(""), []);
    assert.deepEqual(getWords(null), []);
    assert.deepEqual(getWords(undefined), []);
  });
});

describe("calculateSimilarity (overlap coefficient)", () => {
  it("returns 1 when one token set fully contains the other", () => {
    assert.equal(
      calculateSimilarity("phone", "phone with cracked screen"),
      1
    );
    assert.equal(
      calculateSimilarity("phone with cracked screen", "phone"),
      1
    );
  });

  it("returns the exact coefficient for partial overlap", () => {
    // Normalized sets: {black, wallet} vs {black, leather, wallet}.
    // Intersection = 2, min size = 2 -> 1 (full containment of smaller set).
    assert.equal(
      calculateSimilarity("black wallet", "black leather wallet"),
      1
    );
    // {black, wallet, card} vs {black, purse, wallet}: intersection = 2
    // (black, wallet), min size = 3 -> 2/3.
    assert.equal(
      calculateSimilarity("black wallet card", "black purse wallet"),
      2 / 3
    );
  });

  it("still normalizes synonyms before computing overlap", () => {
    // After normalization both sides are {phone, canteen} -> 2/2 = 1.
    assert.equal(
      calculateSimilarity(
        "Lost my mobile in canteen",
        "Found a phone in the canteen"
      ),
      1
    );
  });
  it("returns 1 for identical text regardless of case", () => {
    assert.equal(calculateSimilarity("black wallet", "BLACK WALLET"), 1);
  });

  it("returns 0 when either side has no usable words", () => {
    assert.equal(calculateSimilarity("", "wallet"), 0);
    assert.equal(calculateSimilarity("wallet", ""), 0);
  });

  it("no longer scores 0 for synonym pairs", () => {
    const score = calculateSimilarity(
      "Lost my phone in canteen",
      "Found a mobile in the canteen"
    );
    assert.equal(score, 1);
  });

  it("still scores 0 for genuinely unrelated text", () => {
    assert.equal(
      calculateSimilarity("black wallet", "blue umbrella"),
      0
    );
  });
});
