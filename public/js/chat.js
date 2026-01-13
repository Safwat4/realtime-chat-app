const chatContainer = document.getElementById('chatContainer');
const textbox = document.getElementById('textbox');
const sendBtn = document.getElementById('sendBtn');
const loginForm = document.getElementById('loginForm');
let socket;
let currentUsername = '';

if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        if (username) {
            currentUsername = username;
            loginToSocket(username);
            document.getElementById('loginContainer').style.display = 'none';
            document.getElementById('chatSection').style.display = 'block';
        }
    });
}

function loginToSocket(username) {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to socket with username:', username);
        socket.emit('set username', username);
    });
    
    socket.on('chat message', (data) => {
        const messageDiv = document.createElement('div');
        const isCurrentUser = data.sender === socket.id;
        const senderName = isCurrentUser ? 'You' : (data.username || `User ${data.sender.substring(0, 5)}`);
        
        messageDiv.classList.add(
            'message',
            isCurrentUser ? 'user' : 'bot'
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
                <div style="font-size: 15
                px;font-weight: bold; margin-bottom: 5px;">${senderName}</div>
                <div style="font-size: 18px; font-weight: bold;">${data.text}</div>
                <div style="font-size: 15px; opacity: 0.7; margin-top: 5px;">
                    ${new Date(data.timestamp).toLocaleTimeString()}
                </div>
            </div>
        `;
        chatContainer.appendChild(messageDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
    });
}

sendBtn.addEventListener('click', sendMessage);
textbox.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

function sendMessage() {
    if (!socket) {
        alert('Please login first');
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