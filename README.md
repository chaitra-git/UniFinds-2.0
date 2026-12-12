
# UniFinds 2.0 – Lost and Found Management System

UniFinds 2.0 is a web-based Lost and Found Management System designed to help people report lost and found belongings, discover possible matches, and manage claims through a centralized platform.

## Features

- **User Authentication:** Register and log in securely using JWT authentication.
- **Report Lost Items:** Submit details of lost belongings.
- **Report Found Items:** Publish details of items that have been found.
- **Browse Items:** View reported lost and found items.
- **Smart Matching:** Identify possible matches between lost and found reports using normalized text similarity, date proximity, and category agreement.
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
| GET | `/api/items/:itemId/matches` | Find possible matching items (authentication required) |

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

The automated test suite covers:

- Authentication and authorization.
- Item creation, retrieval, and public reporter privacy.
- Claim submission, retrieval, and approval workflows.
- Smart matching API behaviour, including authentication, candidate filtering, and ranking.
- Text normalization, synonym mapping, light stemming, and overlap coefficient calculations.
- Date-based scoring, category bonuses, and matching threshold guardrails.

**Current test result: 58 tests passing.**

## Smart Matching Logic

UniFinds 2.0 compares lost and found reports using text similarity, date proximity, and category agreement. Matching is implemented in plain JavaScript inside `server/controllers/itemController.js`, without external APIs or additional infrastructure.

### Workflow and Filtering Rules

The endpoint `GET /api/items/:itemId/matches` requires a valid JWT.

Candidates must:
- Be of the opposite item type (Lost matches Found and vice versa).
- Have an Active status.
- Not be the same item being searched.

Candidates are not restricted to the same category. Instead, matching categories receive an additional score bonus.

Results are sorted by descending matching score.

### Text Normalization

Before calculating similarity, the system:

1. Converts text to lowercase.
2. Removes punctuation.
3. Splits text into individual words.
4. Applies light stemming to common word endings.
5. Maps known synonyms to common words.
6. Removes stopwords and single-character tokens.

Examples of synonym mapping:

| Original Word | Normalized Word |
|---|---|
| mobile | phone |
| cellphone | phone |
| smartphone | phone |
| cable | charger |
| cord | charger |
| notebook | diary |
| journal | diary |
| flask | bottle |
| waterbottle | bottle |
| earphone | earbud |
| handbag | bag |
| tiffin | lunchbox |

### Similarity Measure: Overlap Coefficient

Text similarity uses the overlap coefficient:

```text
similarity = |tokens(A) intersection tokens(B)| / min(|tokens(A)|, |tokens(B)|)
```

It returns 0 if either token set is empty.

Unlike Jaccard similarity, the overlap coefficient does not penalize a shorter description simply because the other description contains additional words.

### Scoring Weights

- Item title similarity – 40%
- Description similarity – 27%
- Location similarity – 13%
- Date similarity – 10%
- Same-category bonus – 10 points

The scoring formula is:

```text
score = title*40 + description*27 + location*13 + date*10 + categoryBonus
```

The final score is rounded and restricted to the range 0–100.

The API response structure remains:

```javascript
{
  item,
  matchingScore
}
```

### Date Similarity

Date similarity decreases linearly over a period of 90 days.

```text
dateScore = clamp(1 - daysApart / 90, 0, 1)
```

Examples:

- Same day: 1.0
- 45 days apart: 0.5
- 90 or more days apart: 0

If a date is missing or invalid, a neutral score of 0.5 is used.

### Matching Threshold and Guardrails

A candidate is returned only when both conditions are satisfied:

- Matching score is at least 25.
- There is some overlap in the title or description.

This prevents matches based only on similar locations or dates.

## Code0 Development Activities

The following activities were completed using the Code0 coding assistant.

### Activity 1 – Architecture and Security Review

Performed a read-only review of the frontend, backend, authentication, authorization, item and claim workflows, smart matching logic, and automated tests.

Key findings included:

- Reporter email exposure through the public items API.
- Missing rate limiting on authentication endpoints.
- JWT storage in browser localStorage.
- Missing automated tests for the smart matching endpoint.

No files were modified during this activity.

### Activity 2 – Public Reporter Privacy Fix

Updated the public items API to expose only the reporter's name instead of both name and email.

Added a regression test to verify that:
- The reporter's name is available in the public response.
- The reporter's email is not exposed.

The authenticated claim workflow continues to provide the information required by item owners.

Test suite increased from 18 to 19 passing tests.

### Activity 3 – Smart Matching Improvements

#### Phase 0 – Characterization Tests

Added `server/tests/matching.test.js` with 8 tests covering:

- Authentication.
- Invalid item ID.
- Missing item.
- Self-exclusion.
- Same-type exclusion.
- Inactive item exclusion.
- Matching result ranking.
- Exclusion of unrelated items.

Test suite: 19 to 27 passing.

#### Phase 1 – Synonym Normalization and Light Stemming

Added a curated synonym map and light stemming to improve text comparison.

Examples include:

- `mobile` to `phone`
- `cable` to `charger`
- `notebook` to `diary`
- `flask` to `bottle`

Added unit tests in `server/tests/matching-helpers.test.js`.

Test suite: 27 to 44 passing.

#### Phase 2 – Overlap Coefficient

Replaced Jaccard similarity with the overlap coefficient.

This improves matching when one description is contained within another, even if the descriptions have different lengths.

Added unit tests for containment, partial overlap, and synonym normalization.

Test suite: 44 to 47 passing.

#### Phase 3 – Date-Aware Scoring and Guardrails

Introduced date-based scoring and a same-category bonus.

Updated the scoring weights:

- Title: 40%
- Description: 27%
- Location: 13%
- Date: 10%
- Same-category bonus: 10 points

Removed the same-category hard filter and introduced a minimum matching threshold of 25.

Added a guardrail requiring title or description overlap.

Added `server/tests/matching-phase3.test.js`.

Test suite: 47 to 58 passing.

#### Phase 4 – Documentation

Updated the README to document the implemented matching workflow, scoring formula, filtering rules, and automated test coverage.

All matching improvements use plain JavaScript in the existing Express controller layer. No additional dependencies, external APIs, or changes to the API response structure were introduced.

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
```

After pasting and saving, tell me **done**. I'll guide you through checking and pushing the README update.
