import {updateChart} from "./chart.js"

// ═══════════════════════════════════════════════════════
//  AUTH — Login / Signup
// ═══════════════════════════════════════════════════════

let isLoginMode = true;

let authScreen     = document.getElementById('authScreen');
let appScreen      = document.getElementById('appScreen');
let authTitle      = document.getElementById('authTitle');
let authUsername   = document.getElementById('authUsername');
let authPassword   = document.getElementById('authPassword');
let authSubmitBtn  = document.getElementById('authSubmitBtn');
let authMessage    = document.getElementById('authMessage');
let authToggleLink = document.getElementById('authToggleLink');
let loggedInLabel  = document.getElementById('loggedInLabel');
let logoutBtn      = document.getElementById('logoutBtn');

// Check if already logged in
let savedUser = localStorage.getItem('loggedInUser');
if (savedUser) {
    showApp(savedUser);
}

// Toggle login <-> signup
authToggleLink.addEventListener('click', function() {
    isLoginMode = !isLoginMode;
    if (isLoginMode) {
        authTitle.textContent      = '🔐 Login';
        authSubmitBtn.textContent  = 'Login';
        authToggleLink.textContent = "Don't have an account? Sign up";
    } else {
        authTitle.textContent      = '📝 Sign Up';
        authSubmitBtn.textContent  = 'Create Account';
        authToggleLink.textContent = 'Already have an account? Login';
    }
    authMessage.textContent = '';
});

// Submit login or signup
authSubmitBtn.addEventListener('click', async function() {
    let username = authUsername.value.trim();
    let password = authPassword.value.trim();

    if (!username || !password) {
        authMessage.textContent = 'Please fill in all fields';
        authMessage.style.color = '#e74c3c';
        return;
    }

    let url = isLoginMode ? '/login' : '/signup';

    let response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    let data = await response.json();

    if (data.success) {
        localStorage.setItem('loggedInUser', data.username);
        showApp(data.username);
    } else {
        authMessage.textContent = data.message;
        authMessage.style.color = '#e74c3c';
    }
});

// Logout
logoutBtn.addEventListener('click', function() {
    localStorage.removeItem('loggedInUser');
    authScreen.style.display = 'flex';
    appScreen.style.display  = 'none';
    authUsername.value = '';
    authPassword.value = '';
    isLoginMode = true;
    authTitle.textContent      = '🔐 Login';
    authSubmitBtn.textContent  = 'Login';
    authToggleLink.textContent = "Don't have an account? Sign up";
});

function showApp(username) {
    authScreen.style.display = 'none';
    appScreen.style.display  = 'block';
    loggedInLabel.textContent = '👤 ' + username;
}

// ═══════════════════════════════════════════════════════
//  POLL APP & PROTECTION ENGINE
// ═══════════════════════════════════════════════════════

let addOption = document.getElementById("addOption");
let removeOption = document.getElementById("removeOption");
let createPollForm = document.getElementById("createPollForm");
let optionsContainer = document.getElementById("optionsContainer");
let userVotes = document.getElementById("userVotes");
let toggleUserVotes = document.getElementById("toggleUserVotes");
let pollForm = document.getElementById("pollForm");
let pollQuestionDisplay = document.getElementById("pollQuestionDisplay");
let pollOptionsDiv = document.getElementById("pollOptions");
let voteForm = document.getElementById("voteForm");
let autoFillTriviaBtn = document.getElementById("autoFillTriviaBtn");

let socket = io();
let currentQuestionText = ""; 

// Add optional inputs dynamically
addOption.addEventListener('click', function() {
    let input = document.createElement("input");
    input.type = 'text';
    input.name = 'option';
    input.className = 'option';
    input.required = true; 
    let option_length = optionsContainer.querySelectorAll(".option").length;
    input.placeholder = `Option ${option_length + 1}`; 
    optionsContainer.append(input);
});

// Remove inputs safely down to minimum limit of 2 items
if (removeOption) {
    removeOption.addEventListener('click', function() {
        let allInputs = optionsContainer.querySelectorAll(".option");
        if (allInputs.length > 2) {
            allInputs[allInputs.length - 1].remove();
        } else {
            alert("You must have at least 2 options for a poll!");
        }
    });
}

createPollForm.addEventListener('submit', function(event) {
    event.preventDefault();            
    
    let optionArr = [];
    let question = document.getElementById("pollQuestion").value.trim();
    let optionInputs = document.querySelectorAll(".option");

    if (question === "") {
        alert("Please enter a question.");
        return;
    }

    for (let i = 0; i < optionInputs.length; i++) {
        let value = optionInputs[i].value.trim();
        if (value !== "") {
            optionArr.push(value);
        }
    }

    if (optionArr.length < 2) {
        alert("Please fill in at least two options.");
        return;
    }

    let uniqValue = new Set(optionArr);
    if (uniqValue.size !== optionArr.length) {
        alert("Options must be unique! You have a duplicate.");
        return; 
    }

    socket.emit('createPoll', { question: question, options: optionArr });

    createPollForm.reset();
    let extras = optionsContainer.querySelectorAll(".option");
    for (let i = 2; i < extras.length; i++) {
        extras[i].remove();
    }
    extras[0].value = "";
    extras[1].value = "";
});

voteForm.addEventListener('submit', function(event) {
    event.preventDefault();
    let selected = document.querySelector('input[name="pollOption"]:checked');
    if (!selected) {
        alert("Please select an option before voting.");
        return;
    }
    socket.emit('vote', { option: selected.value });
});

socket.on('pollUpdate', function(data) {
    console.log('Poll update received:', data);
    currentQuestionText = data.question; 

    let optionsArr = Object.keys(data.options);
    let votesArr = Object.values(data.options);

    pollForm.style.display = "block";
    pollQuestionDisplay.innerText = data.question;

    pollOptionsDiv.innerHTML = "";
    for (let i = 0; i < optionsArr.length; i++) {
        let label = document.createElement("label");
        let radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "pollOption";
        radio.value = optionsArr[i];
        label.append(radio);
        label.append(" " + optionsArr[i]);
        pollOptionsDiv.append(label);
    }

    // 🔒 Persistence Check block
    let voteButton = document.getElementById("voteButton");
    if (localStorage.getItem("voted_" + currentQuestionText)) {
        voteButton.disabled = true;
        voteButton.textContent = "✅ Vote submitted!";
        let radios = pollOptionsDiv.querySelectorAll('input[type="radio"]');
        radios.forEach(r => r.disabled = true);
    } else {
        voteButton.disabled = false;
        voteButton.textContent = "🗳️ Vote";
    }

    updateChart(data.question, optionsArr, votesArr);

    let text_box = document.querySelector(".text_box");
    text_box.innerHTML = "";
    let h3 = document.createElement("h3");
    h3.innerText = "Current results:";
    text_box.append(h3);
    for (let i = 0; i < optionsArr.length; i++) {
        let p = document.createElement("p");
        p.innerText = `${optionsArr[i]}: ${votesArr[i]} vote(s)`;
        text_box.append(p);
    }
});

socket.on('voteConfirmed', function(option) {
    console.log('Your vote was counted for:', option);
    
    // 💾 Keep trace across browser sessions 
    localStorage.setItem("voted_" + currentQuestionText, option);

    let voteButton = document.getElementById("voteButton");
    voteButton.disabled = true;
    voteButton.textContent = "✅ Vote submitted!";
    
    let radios = pollOptionsDiv.querySelectorAll('input[type="radio"]');
    radios.forEach(r => r.disabled = true);

    let p = document.createElement("p");
    let now = new Date().toLocaleTimeString();
    let username = localStorage.getItem('loggedInUser') || 'Anonymous';
    p.innerText = `${username} voted: ${option} at ${now}`;
    userVotes.append(p);
});

socket.on('voteError', function(msg) {
    alert("Vote error: " + msg);
});

toggleUserVotes.addEventListener('click', function() {
    if (toggleUserVotes.innerText === 'Show Votes') {
        userVotes.style.display = 'block';
        toggleUserVotes.innerText = 'Hide Votes';
    } else {
        userVotes.style.display = 'none';
        toggleUserVotes.innerText = 'Show Votes';
    }
});

// ═══════════════════════════════════════════════════════
//  LOCAL SERVER TRIVIA AUTOFILL FEATURE
// ═══════════════════════════════════════════════════════
if (autoFillTriviaBtn) {
    autoFillTriviaBtn.addEventListener('click', async function() {
        try {
            autoFillTriviaBtn.textContent = "🔄 Fetching local trivia...";
            autoFillTriviaBtn.disabled = true;

            const res = await fetch("/api/local-trivia");
            const result = await res.json();
            
            if (!result.success) {
                alert("Error: " + result.message);
                return;
            }

            const q = result.data;
            document.getElementById("pollQuestion").value = q.question;

            let allAnswers = [q.correct_answer, ...q.incorrect_answers];
            allAnswers.sort(() => Math.random() - 0.5); 

            let optionInputs = optionsContainer.querySelectorAll(".option");
            while (optionInputs.length < allAnswers.length) {
                addOption.click();
                optionInputs = optionsContainer.querySelectorAll(".option");
            }

            for (let i = 0; i < allAnswers.length; i++) {
                optionInputs[i].value = allAnswers[i];
            }

        } catch (error) {
            console.error("Error fetching local trivia data:", error);
            alert("Failed to load local trivia question!");
        } finally {
            autoFillTriviaBtn.textContent = "✨ Get Random Trivia Question";
            autoFillTriviaBtn.disabled = false;
        }
    });
}