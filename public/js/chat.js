const loginForm = document.getElementById('loginForm');
let socket;
let currentUsername = '';
let currentRoom = '';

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

function joinRoom(roomId) {
    currentRoom = roomId;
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
    
    // Show chat section and hide lobby
    document.getElementById('chatContainer').innerHTML = '';
    document.getElementById('chatSection').style.display = 'block';
    document.getElementById('lobbyContainer').style.display = 'none';
}

function updatePlayerCount(count) {
    const playerCountElement = document.getElementById('playerCount');
    if (playerCountElement) {
        playerCountElement.textContent = `Players in room: ${count}`;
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
    
    if (isCurrentUser) {
        messageDiv.style.textAlign = 'right';
        messageDiv.style.backgroundColor = '#56b60c';
    } else {
        messageDiv.style.textAlign = 'left';
        messageDiv.style.backgroundColor = '#547ddd';
    }
    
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
    chatContainer.scrollTop = chatContainer.scrollHeight;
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