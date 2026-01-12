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

// Handle Socket.io connections
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Handle chat message event
    socket.on('chat message', (msg) => {
        const messageData = {
            sender: socket.id,
            text: msg,
            timestamp: new Date().toISOString()
        };
        console.log('Message received:', messageData);
        io.emit('chat message', messageData); // Broadcast message to all clients
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});



// Note: Make sure to create a "views" directory with an "index.ejs" file
// and a "public" directory for static assets like CSS and client-side JS.
// The "index.ejs" file should contain the HTML structure for the chat room.
// The "public/js/chat.js" file should contain the client-side Socket.io logic.
