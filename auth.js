import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USERS_FILE = path.join(__dirname, "data", "users.json");

// Read users from file
function readUsers() {
  const data = fs.readFileSync(USERS_FILE, "utf-8");
  return JSON.parse(data);
}

// Save users to file
function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function setupAuthRoutes(app) {
  // SIGNUP
  app.post("/signup", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.json({ success: false, message: "Username and password are required" });
    }

    const users = readUsers();

    // Check if username already exists
    const exists = users.find((u) => u.username === username);
    if (exists) {
      return res.json({ success: false, message: "Username already taken" });
    }

    // Add new user
    const newUser = {
      id: Date.now(),
      username,
      password, // Note: in real apps, use bcrypt to hash passwords!
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveUsers(users);

    res.json({ success: true, message: "Account created!", username });
  });

  // LOGIN
  app.post("/login", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.json({ success: false, message: "Username and password are required" });
    }

    const users = readUsers();
    const user = users.find((u) => u.username === username && u.password === password);

    if (!user) {
      return res.json({ success: false, message: "Wrong username or password" });
    }

    res.json({ success: true, message: "Logged in!", username: user.username });
  });
}
