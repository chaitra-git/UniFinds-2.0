# UniFinds 2.0 – Lost and Found Management System

UniFinds 2.0 is a web-based Lost and Found Management System designed to help people report lost and found belongings, discover possible matches, and manage claims through a centralized platform.

## Features

- **User Authentication:** Register and log in securely using JWT authentication.
- **Report Lost Items:** Submit details of lost belongings.
- **Report Found Items:** Publish details of items that have been found.
- **Browse Items:** View reported lost and found items.
- **Smart Matching:** Identify possible matches between lost and found reports using text similarity scoring.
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
| GET | `/api/items/:itemId/matches` | Find possible matching items |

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

**Current test result: 18 tests passing.**

## Smart Matching Logic

UniFinds 2.0 compares lost and found reports using text similarity.

The matching score considers:

- Item title similarity – 50%
- Description similarity – 30%
- Location similarity – 20%

Reports are ranked based on their calculated matching scores to help users identify possible matches.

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