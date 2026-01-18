/**
 * User Controller - Handles user authentication
 * Manages user registration and login operations
 */

const Usermodel = require('../Schemas/users');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken'); 

/**
 * User Registration Handler
 * Creates a new user account with hashed password
 * 
 * @param {Object} req - Express request object containing username, email, password
 * @param {Object} res - Express response object
 * @returns {JSON} Success message with status 201 or error with status 400/409/500
 */
exports.register = async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        // ===== Input Validation =====
        // Check if all required fields are provided
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email, and password are required' });
        }
        
        // ===== Check for Existing User =====
        // Prevent duplicate accounts with same email or username
        const existingUser = await Usermodel.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(409).json({ error: 'User with this email or username already exists' });
        }
        
        // ===== Password Hashing =====
        // Hash password using bcrypt with 10 salt rounds for security
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // ===== Create New User =====
        // Save new user to database with hashed password
        const newUser = new Usermodel({ username, email, password: hashedPassword });
        await newUser.save();
        
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
};

/**
 * User Login Handler
 * Authenticates user credentials and returns JWT token on success
 * 
 * @param {Object} req - Express request object containing email and password
 * @param {Object} res - Express response object
 * @returns {JSON} Success message with JWT token and username, or error with status 400/401/500
 */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // ===== Input Validation =====
        // Check if email and password are provided
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        
        // ===== Find User by Email =====
        // Query database for user with matching email
        const user = await Usermodel.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        // ===== Verify Password =====
        // Compare provided password with hashed password using bcrypt
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        // ===== Generate JWT Token =====
        // Create JWT token with user ID, valid for 7 days
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'secret_key', { expiresIn: '7d' });
        
        res.status(200).json({ message: 'Login successful', token, username: user.username });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
};

