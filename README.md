# Real-Time Polling App

A real-time polling application built with **Node.js**, **Express**, and **Socket.io**. Users can sign up, log in, create polls, and vote — with results updating live for everyone.

## Features

- 🔐 User authentication (signup & login) with **bcrypt** password hashing
- 📊 Create custom polls with multiple options
- ⚡ Real-time vote updates using **Socket.io**
- 🧠 Trivia questions loaded from a local JSON file
- 💾 User data persisted to `user.json`

## Tech Stack

- **Backend:** Node.js, Express, Socket.io, bcrypt
- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Storage:** JSON files (`user.json`, `questions.json`)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/levonustyan856-gif/Real-Time-Polling-App.git
cd Real-Time-Polling-App
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the server

```bash
node server.js
```

### 4. Open in browser

```
http://localhost:3000
```

## Project Structure

```
├── server.js          # Express server, Socket.io logic, auth routes
├── auth.js            # Authentication helpers
├── questions.json     # Local trivia questions
├── user.json          # Stored user accounts
├── package.json
└── public/
    ├── index.html     # Main UI
    ├── script.js      # Frontend logic (fetch, socket events)
    ├── chart.js       # Poll results chart
    └── style.css      # Styles
```

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/signup` | Register a new user |
| POST | `/login` | Log in with username & password |
| GET | `/api/local-trivia` | Get a random trivia question |

## Author

**Levon** — built as part of a Node.js/Express learning curriculum at TUMO.
