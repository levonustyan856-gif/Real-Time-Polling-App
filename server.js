let express = require('express');
const http = require('http'); 
const fs = require('fs');
const path = require('path');
let app = express();
let server = http.createServer(app);
let { Server } = require('socket.io');
let io = new Server(server);
const bcrypt = require("bcryptjs");
const saltRounds = 12; 

app.use(express.static("public"));
app.use(express.json()); 

const USERS_FILE = path.join(__dirname, 'user.json');
const QUESTIONS_FILE = path.join(__dirname, 'questions.json');

// Read users from user.json
function readUsers() {
    if (!fs.existsSync(USERS_FILE)) {
        return [];
    }
    let data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data || '[]');
}

// Save users to user.json
function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// ─── LOCAL TRIVIA API ENDPOINT ────────────────────────────────────────
app.get('/api/local-trivia', function(req, res) {
    try {
        if (!fs.existsSync(QUESTIONS_FILE)) {
            return res.status(404).json({ success: false, message: 'questions.json file not found' });
        }

        let rawData = fs.readFileSync(QUESTIONS_FILE, 'utf-8');
        let questions = JSON.parse(rawData || '[]');

        if (questions.length === 0) {
            return res.json({ success: false, message: 'No local trivia questions available' });
        }

        // Pick a random question index
        let randomIndex = Math.floor(Math.random() * questions.length);
        let randomQuestion = questions[randomIndex];

        res.json({ success: true, data: randomQuestion });
    } catch (error) {
        console.error("Server error reading questions:", error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

// ─── SIGNUP (Using Bcrypt) ────────────────────────────────────────────
app.post('/signup', async function(req, res) {
    let { username, password } = req.body;

    if (!username || !password) {
        return res.json({ success: false, message: 'Username and password required' });
    }

    let users = readUsers();
    let exists = users.find(u => u.username === username);
    if (exists) {
        return res.json({ success: false, message: 'Username already taken' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        users.push({ username, password: hashedPassword });
        saveUsers(users);
        res.json({ success: true, username });
    } catch (error) {
        res.json({ success: false, message: 'Error creating account' });
    }
});

// ─── LOGIN (Using Bcrypt) ─────────────────────────────────────────────
app.post('/login', async function(req, res) {
    let { username, password } = req.body;

    if (!username || !password) {
        return res.json({ success: false, message: 'Username and password required' });
    }

    let users = readUsers();
    let user = users.find(u => u.username === username);

    if (!user) {
        return res.json({ success: false, message: 'Wrong username or password' });
    }

    try {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: 'Wrong username or password' });
        }
        res.json({ success: true, username: user.username });
    } catch (error) {
        res.json({ success: false, message: 'An error occurred during login' });
    }
});

// ─── POLLS & SOCKETS ──────────────────────────────────────────────────
let poll = {
    question: 'What is your favorite color?',
    options: {
        'Green': 0,
        'Pink': 0,
        'Black': 0,
        'Red': 0
    }
};

let voters = {};

io.on('connection', function(socket) {
    console.log('New client connected:', socket.id);
    socket.emit('pollUpdate', poll);

    socket.on('createPoll', function(data) {
        console.log('New poll created:', data);
        poll.question = data.question;
        poll.options = {};
        data.options.forEach(opt => {
            poll.options[opt] = 0;
        });
        voters = {};
        io.emit('pollUpdate', poll);
    });

    socket.on('vote', function(data) {
        console.log('Vote received from', socket.id, ':', data.option);
        if (poll.options[data.option] === undefined) {
            socket.emit('voteError', 'Invalid option');
            return;
        }
        if (voters[socket.id]) {
            socket.emit('voteError', 'You already voted!');
            return;
        }
        poll.options[data.option]++;
        voters[socket.id] = data.option;
        io.emit('pollUpdate', poll);
        socket.emit('voteConfirmed', data.option);
    });

    socket.on('disconnect', function() {
        console.log('Client disconnected:', socket.id);
        delete voters[socket.id];
    });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));