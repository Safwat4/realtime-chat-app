/**
 * Chat Room Application - Main Server File
 * This file sets up the Express server, Socket.IO for real-time chat,
 * MongoDB connection, and handles room-based chat functionality
 */

const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const usersRoutes = require('./Routers/users');

// Initialize Express app
const app = express();

// Middleware setup
app.use(bodyParser.json());

// MongoDB connection URI from environment variables
const uri = process.env.MONGO_URI || process.env.LOCAL_DB_URI;

/**
 * Connects to MongoDB database
 * Handles connection errors and exits process if connection fails
 */
const connectDB = async () => {
    try {
        mongoose.set('strictQuery', false);
        await mongoose.connect(uri);
        console.log("MongoDB connected");
    } catch (err) {
        console.error("Failed to connect to MongoDB", err);
        process.exit(1);
    }
};
connectDB();

// API Routes for user authentication (register/login)
app.use('/api/users', usersRoutes);

// Create HTTP server with Socket.IO integration
const server = http.createServer(app);
// Initialize Socket.IO for real-time communication
const io = new Server(server);


// View engine setup - using EJS for server-side template rendering
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files (CSS, JS, images) from public directory
app.use(express.static(path.join(__dirname, 'public')));

// ===== Route Handlers =====

/**
 * Home page route - displays welcome page with login/register options
 */
app.get('/', (req, res) => {
    res.render('index');
});

/**
 * User registration page route
 */
app.get('/register', (req, res) => {
    res.render('register');
});

/**
 * User login page route
 */
app.get('/login', (req, res) => {
    res.render('login');
});

/**
 * Available chat rooms - predefined list of rooms
 * Users can join any of these rooms to chat with other connected users
 */
const rooms = [
    { id: 'room1', name: 'Room 1' },
    { id: 'room2', name: 'Room 2' },
    { id: 'room3', name: 'Room 3' },
    { id: 'room4', name: 'Room 4' },
    { id: 'room5', name: 'Room 5' }
];

/**
 * Track active player count in each room
 * Incremented when user joins, decremented when user disconnects
 */
const roomPlayers = {
    'room1': 0,
    'room2': 0,
    'room3': 0,
    'room4': 0,
    'room5': 0
};

/**
 * Lobby page route - displays all available rooms with player count
 * Each room shows how many users are currently active
 */
app.get('/lobby', (req, res) => {
    // Add current player count to each room object
    const roomsWithPlayers = rooms.map(room => ({
        ...room,
        players: roomPlayers[room.id] || 0
    }));
    res.render('lobby', { rooms: roomsWithPlayers });
});

/**
 * Individual room chat page route
 * Validates that room exists before rendering chat interface
 */
app.get('/room/:roomId', (req, res) => {
    const roomId = req.params.roomId;
    // Find room by ID
    const room = rooms.find(r => r.id === roomId);
    
    // Return 404 if room doesn't exist
    if (!room) {
        return res.status(404).send('Room not found');
    }
    
    // Prepare room data with current player count and render
    const roomWithPlayers = {
        ...room,
        players: roomPlayers[roomId] || 0
    };
    res.render('room', { room: roomWithPlayers });
});

/**
 * Socket.IO Room Configuration
 * Creates separate namespaces for each chat room
 * Handles real-time messaging, user connections/disconnections, and player count
 */
for (let r of rooms) {
    // Create a namespace for each room (e.g., /room1, /room2, etc.)
    const chatRoom = io.of(`/${r.id}`);

    /**
     * Socket connection handler for room
     * Triggered when a user connects to the room
     */
    chatRoom.on('connection', (socket) => {
        let username = '';
        
        // Increment player count when user joins
        roomPlayers[r.id]++;
        console.log(`User connected to ${r.name}. Total players: ${roomPlayers[r.id]}`);

        // Broadcast updated player count to all clients in the room
        chatRoom.emit('player count', roomPlayers[r.id]);

        /**
         * Handle username setting when user joins
         * Store username and broadcast system message to all room members
         */
        socket.on('set username', (name) => {
            username = name;
            socket.data.username = name;

            // Broadcast join notification as system message
            chatRoom.emit('chat message', {
                text: `${username} has joined the chat.`,
                username: 'System',
                sender: socket.id,
                timestamp: Date.now()
            });
        });

        /**
         * Handle incoming chat messages
         * Broadcast message from sender to all room members
         */
        socket.on('chat message', (data) => {
            chatRoom.emit('chat message', {
                text: data.text,
                username: data.username,
                sender: socket.id,
                timestamp: Date.now()
            });
        });

        /**
         * Handle user disconnection
         * Decrement player count and broadcast leave notification
         */
        socket.on('disconnect', () => {
            // Prevent negative player count
            roomPlayers[r.id] = Math.max(0, roomPlayers[r.id] - 1);
            console.log(`User disconnected from ${r.name}. Total players: ${roomPlayers[r.id]}`);

            // Broadcast updated player count to remaining users
            chatRoom.emit('player count', roomPlayers[r.id]);

            // Broadcast leave notification if username was set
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

/**
 * Start the HTTP server and listen on configured PORT
 * Default port is 4000 if PORT environment variable is not set
 */
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
