const socket = io();

const chatContainer = document.getElementById('chatContainer');
const textbox = document.getElementById('textbox');
const sendBtn = document.getElementById('sendBtn');

sendBtn.addEventListener('click', sendMessage);

textbox.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

function sendMessage() {
    const message = textbox.value.trim();
    if (!message) return;

    socket.emit('chat message', message);
    textbox.value = '';
}

socket.on('chat message', (data) => {
    const messageDiv = document.createElement('div');

    messageDiv.classList.add(
        'message',
        data.sender === socket.id ? 'user' : 'bot'
    );
    if (data.sender === socket.id) {
        messageDiv.style.textAlign = 'right';
        messageDiv.style.backgroundColor = '#56b60c'; // Green for own messages
        messageDiv.innerText =
            `You: ${data.text} (${new Date(data.timestamp).toLocaleTimeString()})`;
    } else {
        messageDiv.style.textAlign = 'left';
        messageDiv.style.backgroundColor = '#a11a1a'; // Red for others' messages
        messageDiv.innerText =
            `User ${data.sender.substring(0, 5)}: ${data.text} (${new Date(data.timestamp).toLocaleTimeString()})`;
    }

    messageDiv.innerText =
        `${data.text} (${new Date(data.timestamp).toLocaleTimeString()})`;

    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
});

