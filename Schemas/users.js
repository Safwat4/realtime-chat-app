/**
 * User Schema - Defines MongoDB schema for user collection
 * Stores user account information with timestamps for creation/modification
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Schema = mongoose.Schema;

/**
 * User Schema Definition
 * 
 * Fields:
 * - username: String, required and unique - prevents duplicate usernames
 * - email: String, required and unique - ensures each user has unique email
 * - password: String, required - stored as bcrypt hash for security
 * - timestamps: Automatically tracks createdAt and updatedAt
 */
const userSchema = new Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}, { timestamps: true });

/**
 * Instance Method: comparePassword
 * Compares plaintext password with hashed password stored in database
 * Used during login to verify user credentials
 * 
 * @param {String} candidatePassword - Plain text password from login form
 * @returns {Promise<Boolean>} - True if password matches, false otherwise
 * 
 * Uses bcrypt.compare for secure password comparison
 */
userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
}

module.exports = mongoose.model('User', userSchema);
