const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
// Create HTTP server
const server = http.createServer(app);
// Create Socket.io server
const io = new Server(server);


// Set EJS as templating engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// Render the index page
app.get('/', (req, res) => {
    res.render('index');
});

// Sample data for rooms
const rooms = [
    { id: 'room1', name: 'Room 1' },
    { id: 'room2', name: 'Room 2' },
    { id: 'room3', name: 'Room 3' },
    { id: 'room4', name: 'Room 4' },
    { id: 'room5', name: 'Room 5' }
];

// Track active players per room
const roomPlayers = {
    'room1': 0,
    'room2': 0,
    'room3': 0,
    'room4': 0,
    'room5': 0

};

app.get('/lobby', (req, res) => {
    // Add current player count to each room
    const roomsWithPlayers = rooms.map(room => ({
        ...room,
        players: roomPlayers[room.id] || 0
    }));
    res.render('lobby', { rooms: roomsWithPlayers });
});

// Render room chat page
app.get('/room/:roomId', (req, res) => {
    const roomId = req.params.roomId;
    const room = rooms.find(r => r.id === roomId);
    if (!room) {
        return res.status(404).send('Room not found');
    }
    const roomWithPlayers = {
        ...room,
        players: roomPlayers[roomId] || 0
    };
    res.render('room', { room: roomWithPlayers });
});

// Render individual room pages
for (let r of rooms) {
    const chatRoom = io.of(`/${r.id}`);

    chatRoom.on('connection', (socket) => {
        let username = '';
        roomPlayers[r.id]++;
        console.log(`User connected to ${r.name}. Total players: ${roomPlayers[r.id]}`);

        // Broadcast updated player count to all clients in the room
        chatRoom.emit('player count', roomPlayers[r.id]);

        socket.on('set username', (name) => {
            username = name;
            socket.data.username = name;

            chatRoom.emit('chat message', {
                text: `${username} has joined the chat.`,
                username: 'System',
                sender: socket.id,
                timestamp: Date.now()
            });
        });

        socket.on('chat message', (data) => {
            chatRoom.emit('chat message', {
                text: data.text,
                username: data.username,
                sender: socket.id,
                timestamp: Date.now()
            });
        });

        socket.on('disconnect', () => {
            roomPlayers[r.id] = Math.max(0, roomPlayers[r.id] - 1);

            console.log(`User disconnected from ${r.name}. Total players: ${roomPlayers[r.id]}`);

            chatRoom.emit('player count', roomPlayers[r.id]);

            if (socket.data.username) {
                chatRoom.emit('chat message', {
                    text: `${socket.data.username} has left the chat.`,
                    username: 'System',
                    timestamp: Date.now()
                });
            }
        });

    });
}


// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
