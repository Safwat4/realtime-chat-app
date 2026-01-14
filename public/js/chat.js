const loginForm = document.getElementById('loginForm');
let socket;
let currentUsername = '';
let currentRoom = '';
const chatContainer = document.getElementById('chatContainer');
const textbox = document.getElementById('textbox');
const sendBtn = document.getElementById('sendBtn');

if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        if (username) {
            sessionStorage.setItem('username', username);
            window.location.href = '/lobby';
        }
    });
}

// Initialize for room page
function initializeRoom() {
    const roomId = document.body.getAttribute('data-room-id');
    if (!roomId) return; // Not on room page
    
    const username = sessionStorage.getItem('username');
    if (!username) {
        window.location.href = '/';
        return;
    }
    
    currentUsername = username;
    currentRoom = roomId;
    joinRoom(roomId);
}

function joinRoom(roomId) {
    currentRoom = roomId;
    currentUsername = sessionStorage.getItem('username') || '';
    socket = io(`/${roomId}`);
    
    socket.on('connect', () => {
        console.log('Connected to room:', roomId);
        socket.emit('set username', currentUsername);
    });
    
    socket.on('chat message', (data) => {
        displayMessage(data);
    });
    
    socket.on('player count', (count) => {
        updatePlayerCount(count);
    });
    
    socket.on('disconnect', () => {
        console.log('Disconnected from room:', roomId);
    });
}

function updatePlayerCount(count) {
    const playerCountElement = document.getElementById('playerCount');
    if (playerCountElement) {
        playerCountElement.textContent = `Players in room: ${count}`;
    }
}

function scrollDown() {
    const chatContainer = document.getElementById('chatContainer');
    if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

function displayMessage(data) {
    const messageDiv = document.createElement('div');
    const isCurrentUser = data.username === currentUsername;
    const senderName = isCurrentUser ? 'You' : data.username;

    messageDiv.classList.add(
        'message',
        isCurrentUser ? 'user' : 'other'
    );
        
    messageDiv.innerHTML = `
        <div style="padding: 10px;">
            <div style="font-size: 15px;font-weight: bold; margin-bottom: 5px;">${senderName}</div>
            <div style="font-size: 18px; font-weight: bold;">${data.text}</div>
            <div style="font-size: 15px; opacity: 0.7; margin-top: 5px;">
                ${new Date(data.timestamp).toLocaleTimeString()}
            </div>
        </div>
    `;
    chatContainer.appendChild(messageDiv);
    scrollDown();
}

function leaveRoom() {
    if (socket) {
        socket.disconnect();
    }
    document.getElementById('chatSection').style.display = 'none';
    document.getElementById('lobbyContainer').style.display = 'block';
    chatContainer.innerHTML = '';
    currentRoom = '';
}

sendBtn.addEventListener('click', sendMessage);
textbox.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

function sendMessage() {
    if (!socket) {
        alert('Please join a room first');
        return;
    }
    
    const message = textbox.value.trim();
    if (!message) return;
    
    socket.emit('chat message', {
        text: message,
        username: currentUsername
    });
    textbox.value = '';
}

// Initialize room when page loads
window.addEventListener('load', initializeRoom);