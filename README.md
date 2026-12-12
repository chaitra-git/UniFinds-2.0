# UniFinds 2.0 – Lost and Found Management System

UniFinds 2.0 is a web-based Lost and Found Management System designed to help people report lost and found belongings, discover possible matches, and manage claims through a centralized platform.

## Features

- **User Authentication:** Register and log in securely using JWT authentication.
- **Report Lost Items:** Submit details of lost belongings.
- **Report Found Items:** Publish details of items that have been found.
- **Browse Items:** View reported lost and found items.
- **Smart Matching:** Identify possible matches between lost and found reports using normalized text similarity (synonyms and light stemming), date proximity, and a same-category bonus.
- **Claim Management:** Submit claims for items and track their status.
- **Claim Approval:** Item reporters can approve or reject received claims.
- **Input Validation:** Validate user input and handle errors appropriately.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Axios
- React Router

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

### Testing
- Node.js Test Runner
- Supertest
- MongoDB Memory Server

## Project Structure

```text
UniFinds-2.0/
├── client/
│   └── src/
│       ├── pages/
│       ├── App.jsx
│       ├── api.js
│       └── main.jsx
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── app.js
│   └── server.js
├── postman/
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/chaitra-git/UniFinds-2.0.git
cd UniFinds-2.0
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret
CLIENT_URL=http://localhost:5173
```

Replace the MongoDB connection string and JWT secret with your own values.

Start the backend:

```bash
npm run dev
```

Backend runs at `http://localhost:5000`.

### 3. Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Log in a user |

### Items

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/items` | Retrieve all items |
| POST | `/api/items` | Report a lost or found item |
| GET | `/api/items/:itemId/matches` | Find possible matching items (authentication required; see Smart Matching Logic below) |

### Claims

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/claims` | Submit a claim |
| GET | `/api/claims/my` | View submitted claims |
| GET | `/api/claims/received` | View claims received |
| PATCH | `/api/claims/:claimId/status` | Approve or reject a claim |

Protected endpoints require a JWT token in the Authorization header:

```text
Authorization: Bearer YOUR_TOKEN
```

## Running Automated Tests

From the server directory:

```bash
npm test
```

The automated test suite covers authentication, item reporting, and claim management.

**Current test result: 58 tests passing** (re-verified immediately before this documentation update).

## Smart Matching Logic

UniFinds 2.0 compares lost and found reports using text similarity, date proximity, and category agreement. Matching is deliberately implemented in plain JavaScript inside `server/controllers/itemController.js` (no external APIs, no additional infrastructure).

### Workflow and filtering rules

`GET /api/items/:itemId/matches` requires a valid JWT (`Authorization: Bearer <token>`). Candidates are all **opposite-type, Active items** (a Lost report matches Found reports and vice versa) **excluding the searched item itself**. Candidates are **not** restricted to the same category: category agreement contributes a bonus instead of acting as a hard filter. Results are sorted by descending `matchingScore`.

### Text normalization (before scoring)

Each field (title, description, location) is tokenized as follows: lowercase; strip punctuation; split into words; **lightly stem** each word (common suffixes `ing`, `ed`, `es`, trailing `s` are removed, with guards so short words and words ending in `is` are untouched: e.g. `charging` becomes `charg`); **map known synonyms** to a canonical token (`mobile` becomes `phone`, `cable` becomes `charger`, `notebook` becomes `diary`); then drop a fixed stopword list (`the`, `is`, `found`, `lost`, etc.) and single-character tokens. The synonym list is a small curated map for common lost-and-found items defined in `SYNONYM_MAP`.

### Similarity measure: overlap coefficient

Text similarity uses the **overlap coefficient** over the distinct normalized token sets:

    similarity = |tokens(A) intersection tokens(B)| / min(|tokens(A)|, |tokens(B)|)

It returns 0 if either set is empty. Unlike Jaccard similarity, a short description fully contained in a longer one scores 1 instead of being penalized for the extra words.

### Scoring weights

- Item title similarity – 40%
- Description similarity – 27%
- Location similarity – 13%
- Date similarity – 10%
- Same-category bonus – +10 points (only when the candidate has the same category as the searched item)

    score = title*40 + description*27 + location*13 + date*10 + categoryBonus

The final score is clamped to 0–100 and rounded. The API response shape is unchanged: each match is `{ item, matchingScore }`.

### Date similarity

Dates decay linearly over 90 days:

    dateScore = clamp(1 - daysApart / 90, 0, 1)

Same day = 1, 45 days apart = 0.5, 90 or more days apart = 0. If either date is missing or invalid, the date score is a neutral **0.5**.

### Threshold and guardrail

A candidate is returned only if **both** conditions hold:

- `matchingScore >= 25`, and
- it has some title **or** description overlap (`titleScore > 0 || descriptionScore > 0`).

The second rule prevents location-only or date-only coincidences from being presented as matches.

Reports are ranked based on their calculated matching scores to help users identify possible matches.

## Code0 Development Activities

The following work was completed on this project with the Code0 coding assistant (analysis and implementation, in order):

- **Activity 1 – Architecture and security review (analysis only).** Reviewed the frontend structure, backend routes/controllers/models, JWT authentication and authorization, item and claim workflows, smart matching, and test structure. Findings included a private-data exposure in the public items API (`reportedBy` populated with both name and email, readable by unauthenticated callers), the absence of rate limiting on authentication endpoints, client-side JWT storage in `localStorage`, and the complete absence of tests for the matching endpoint. No files were changed in this activity. (Two specialist reviewers were used for parts of this review; the privacy finding was verified directly in the source before any change was proposed.)
- **Activity 2 – Privacy fix and regression test.** The public `GET /api/items` populate was changed from `reportedBy: "name email"` to `reportedBy: "name"`, so reporter email addresses are no longer exposed to unauthenticated visitors. A regression test seeds a real user and item, calls the endpoint without authentication, and asserts the reporter's name is present while the email is absent. The authenticated, owner-only claim populate in `claimController.js` was intentionally left unchanged. Test suite: 18 -> 19 passing.
- **Activity 3, Phase 0 – Characterization tests.** Added `server/tests/matching.test.js` (8 tests) pinning the then-current matching behaviour before any algorithm change: authentication, invalid item ID, missing item, self-exclusion, same-type exclusion, non-Active exclusion, near-identical matches ranked first, and unrelated items excluded. Test suite: 19 -> 27 passing.
- **Activity 3, Phase 1 – Synonym normalization and light stemming.** Added a curated synonym map (e.g. `mobile -> phone`, `cable -> charger`, `notebook -> diary`, `flask -> bottle`) and safe suffix stemming to the token pipeline, and exported the matching helpers from `itemController.js` for unit testing. Added `server/tests/matching-helpers.test.js` unit tests. Weights, similarity calculation, category filter, and threshold were unchanged in this phase. Test suite: 27 -> 44 passing.
- **Activity 3, Phase 2 – Overlap coefficient.** Replaced the Jaccard similarity calculation with the overlap coefficient (`|intersection| / min(|A|, |B|)`) so contained descriptions are no longer penalized for extra words. Added unit tests for containment, exact partial-overlap fractions, and synonym normalization under the new coefficient. Test suite: 44 -> 47 passing.
- **Activity 3, Phase 3 – Date-aware scoring, category bonus, and guardrails.** Added a 90-day linear date-decay factor (neutral 0.5 for missing/invalid dates), reweighted scoring to title 40 / description 27 / location 13 / date 10 plus a +10 same-category bonus, removed the same-category hard filter, and raised the threshold to `>= 25` with a title-or-description-overlap guardrail. Added `server/tests/matching-phase3.test.js`. Test suite: 47 -> 58 passing.
- **Activity 3, Phase 4 – Documentation (this update).** Updated this README to describe the implemented matching workflow, formulas, filtering rules, and test results.

All changes were made with plain JavaScript in the existing Express controller layer: no new dependencies, no external APIs, and no changes to routes, models, the frontend, or the API response structure.

## Future Enhancements

- AI-powered image-based item recognition.
- Improved semantic matching.
- Image upload and storage.
- Email notifications for claim updates.
- Deployment for public access.

## Repository

GitHub: https://github.com/chaitra-git/UniFinds-2.0

---

**UniFinds 2.0 – Helping people reconnect with their belongings.**