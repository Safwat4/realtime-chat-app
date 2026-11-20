# Real-Time Chat Application

A room-based real-time chat application built with Node.js, Express, Socket.IO, MongoDB, and EJS. Users can register or log in, enter a lobby, join one of five chat rooms, send messages, and see join/leave and active-player updates in real time.

## Features

- Account registration and login
- Password hashing with bcrypt
- JWT-based login tokens
- Lobby with five predefined chat rooms
- Real-time text messaging over Socket.IO namespaces
- Join and leave notifications
- Live player counts for each room
- Server-rendered pages with EJS

## Technology Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js |
| HTTP server | Express |
| Real-time communication | Socket.IO |
| Database | MongoDB with Mongoose |
| Passwords | bcrypt |
| Authentication | JSON Web Tokens (jsonwebtoken) |
| Templates | EJS |
| Development watcher | Nodemon |
| Environment configuration | dotenv |

## Architecture

```mermaid
flowchart LR
    Browser["Web Browser"]
    EJS["EJS Pages"]
    Express["Express HTTP Server"]
    Auth["User API Controller"]
    MongoDB["MongoDB"]
    SocketIO["Socket.IO Server"]

    Browser -->|"GET /, /login, /register, /lobby, /room/:roomId"| Express
    Express --> EJS
    EJS -->|"Render HTML and serve CSS/JavaScript"| Browser

    Browser -->|"POST /api/users/register or /api/users/login"| Auth
    Auth -->|"Create/find users"| MongoDB

    Browser <-->|"Socket namespace: /room1 ... /room5"| SocketIO
    SocketIO -->|"set username, chat message, player count"| Browser
```

The application uses one HTTP server and multiple Socket.IO namespaces. Each namespace corresponds to a chat room, such as `/room1` or `/room5`. HTTP routes serve pages and authentication endpoints, while Socket.IO handles live room membership and messages.

## Project Structure

```text
Chat-room/
|-- app.js                 # Express, MongoDB, routes, and Socket.IO setup
|-- Controllers/users.js    # Registration and login logic
|-- Routers/users.js        # /api/users route definitions
|-- Schemas/users.js        # Mongoose User schema
|-- public/
|   |-- css/styles.css      # Application styles
|   `-- js/chat.js          # Shared chat client behavior
|-- views/
|   |-- index.ejs           # Landing page
|   |-- register.ejs        # Registration page
|   |-- login.ejs           # Login page
|   |-- lobby.ejs           # Room lobby
|   `-- room.ejs            # Chat room page
|-- package.json
`-- .env
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally, or a reachable MongoDB connection string

## MongoDB Setup

1. Install MongoDB or MongoDB Community Server.
2. Start the MongoDB service.
3. Confirm the local database is reachable on port `27017`.
4. The application uses the `chatRoomUsersDB` database by default.

Windows services can usually be managed from **MongoDB Compass**, MongoDB Community Server configuration, or the Services application. A local MongoDB URI is:

```text
mongodb://localhost:27017/chatRoomUsersDB
```

The MongoDB connection is established in `app.js` when the server starts. The application currently supports both `MONGO_URI` and `LOCAL_DB_URI`; `MONGO_URI` takes precedence.

## Environment Variables

Create or update `.env` in the project root:

```dotenv
NODE_ENV=development
PORT=4000
LOCAL_DB_URI=mongodb://localhost:27017/chatRoomUsersDB
JWT_SECRET=replace-with-a-long-random-secret
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `4000` | HTTP and Socket.IO server port |
| `LOCAL_DB_URI` | Yes for local MongoDB | None | Local MongoDB connection URI |
| `MONGO_URI` | No | `LOCAL_DB_URI` | Preferred MongoDB URI for local or hosted deployments |
| `JWT_SECRET` | Recommended | `secret_key` | Signs and verifies login JWTs |
| `NODE_ENV` | No | None | Indicates the runtime environment |

Do not commit real credentials or production secrets. For production, use a hosted secrets manager or deployment environment variables.

The login controller creates tokens that expire after seven days. The currently configured `ACCESS_TOKEN_SECRET` and `ACCESS_TOKEN_EXPIRES_IN` variables are not used by the existing authentication controller.

## Installation and Running

Install dependencies:

```bash
npm install
```

Start MongoDB, then start the application:

```bash
npm start
```

The server runs with Nodemon at:

```text
http://localhost:4000
```

Open `/register` to create an account, `/login` to log in, or `/` for the welcome page.

## HTTP Pages

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/` | Landing/welcome page |
| `GET` | `/register` | User registration page |
| `GET` | `/login` | User login page |
| `GET` | `/lobby` | Lobby containing Room 1 through Room 5 |
| `GET` | `/room/:roomId` | Chat page for a valid room ID |

Valid room IDs are `room1`, `room2`, `room3`, `room4`, and `room5`. An unknown room ID returns HTTP `404`.

## Authentication API

All authentication endpoints use JSON request and response bodies.

### Register

```http
POST /api/users/register
Content-Type: application/json
```

Request:

```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "a-secure-password"
}
```

Response:

- `201` - User created successfully
- `400` - One or more required fields are missing
- `409` - Username or email already exists
- `500` - Server error

Example success:

```json
{
  "message": "User registered successfully"
}
```

### Login

```http
POST /api/users/login
Content-Type: application/json
```

Request:

```json
{
  "email": "alice@example.com",
  "password": "a-secure-password"
}
```

Responses:

- `200` - Login accepted
- `400` - Email or password is missing
- `401` - Credentials are invalid
- `500` - Server error

Example success:

```json
{
  "message": "Login successful",
  "token": "<jwt>",
  "username": "alice"
}
```

The browser stores the returned token in `localStorage` and stores the username in `sessionStorage`. The username is used to identify room chat participants. Socket.IO room connections currently do not validate the JWT.

## Data Design

### User Document

MongoDB collection: `users`

```text
User
|-- _id: ObjectId
|-- username: String (required, unique)
|-- email: String (required, unique)
|-- password: String (bcrypt hash, required)
|-- createdAt: Date
`-- updatedAt: Date
```

The Mongoose schema automatically creates `createdAt` and `updatedAt` timestamps. Passwords are hashed with 10 bcrypt salt rounds before storage and are never returned by the login/register responses.

### Room and Message State

Rooms and active-player counts are maintained in memory by `app.js`; they are not stored in MongoDB.

```text
rooms
|-- room1: Room 1
|-- room2: Room 2
|-- room3: Room 3
|-- room4: Room 4
`-- room5: Room 5
```

Chat messages are broadcast through Socket.IO but are not persisted. Restarting the server resets room counts and clears the chat history visible to clients.

## Real-Time Connection Flow

1. The browser loads `/room/:roomId`.
2. The browser creates a Socket.IO connection to `/<roomId>`, for example `/room1`.
3. The server increments that room's in-memory player count.
4. The server emits `player count` to room members.
5. The browser emits `set username` with the session username.
6. The server broadcasts a system join message.
7. The browser emits `chat message` for user messages.
8. The server rebroadcasts the message to all members of that namespace.
9. Disconnection decrements the room count and broadcasts a leave notification.

## Socket.IO Events

### Client to Server

| Event | Payload | Description |
| --- | --- | --- |
| `set username` | `string` | Associates a username with the socket |
| `chat message` | `{ "text": "Hello", "username": "alice" }` | Sends a text message |

### Server to Client

| Event | Payload | Description |
| --- | --- | --- |
| `chat message` | `{ "text": "Hello", "username": "alice", "sender": "<socket id>", "timestamp": 1234567890 }` | Delivers a user or system message |
| `player count` | `number` | Updates the active-player count |

System join and leave messages use `"username": "System"`.

## Development Notes

- Use `npm start` as defined in `package.json`; there is no `npm run dev` script.
- Nodemon restarts `app.js` after supported file changes.
- MongoDB must be running before the server can complete startup.
- The current lobby and room pages rely on the username in `sessionStorage`.
- Clearing `sessionStorage` logs the browser out of the chat UI.

## Security Considerations

- Replace fallback or example JWT secrets before deployment.
- Passwords are hashed, but user-provided chat text should be treated as untrusted input.
- Socket room connections should validate authentication tokens before trusting usernames for stronger security.
- MongoDB connection strings and credentials should be kept in environment variables and excluded from source control.
