const express = require('express');
const session = require('express-session');
const passport = require('passport');
const cors = require('cors');
require('dotenv').config();

// --- Environment Variable Check ---
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error("Missing Google OAuth credentials. Please check your .env file for GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.");
}
// ------------------------------------

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('./'));
app.use(session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Set to true if using HTTPS
}));

// Passport setup
require('./passport-setup');
app.use(passport.initialize());
app.use(passport.session());

// API Routes
const chatHandler = require('./api/chat');
const { getConversations, getMessages } = require('./api/conversations');
const healthCheck = require('./api/health');
const loginHandler = require('./api/login');
const logoutHandler = require('./api/logout');
const registerHandler = require('./api/register');
const getUserHandler = require('./api/user');
const googleAuthHandler = require('./api/auth/google');
const googleCallbackHandler = require('./api/auth/google/callback');

console.log('chatHandler type:', typeof chatHandler);
console.log('getConversations type:', typeof getConversations);
console.log('getMessages type:', typeof getMessages);
console.log('healthCheck type:', typeof healthCheck);
console.log('loginHandler type:', typeof loginHandler);
console.log('logoutHandler type:', typeof logoutHandler);
console.log('registerHandler type:', typeof registerHandler);
console.log('getUserHandler type:', typeof getUserHandler);
console.log('googleAuthHandler type:', typeof googleAuthHandler);
console.log('googleCallbackHandler type:', typeof googleCallbackHandler);

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
    console.log('--- isAuthenticated Middleware ---');
    console.log('Path:', req.path);
    console.log('req.isAuthenticated():', req.isAuthenticated());
    console.log('req.user:', JSON.stringify(req.user, null, 2));
    console.log('---------------------------------');
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ error: 'Unauthorized' });
}

// Route definitions
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.get('/health', healthCheck);

// Auth routes
app.get('/auth/google', googleAuthHandler);
app.get('/auth/google/callback', googleCallbackHandler);
app.post('/api/register', registerHandler);
app.post('/api/login', loginHandler);
app.post('/api/logout', logoutHandler);
app.get('/api/user', getUserHandler);

// API routes
app.post('/api/chat', isAuthenticated, chatHandler);
app.get('/api/conversations', isAuthenticated, getConversations);
app.get('/api/conversations/:id', isAuthenticated, getMessages);


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check available at http://localhost:${PORT}/health`);
});