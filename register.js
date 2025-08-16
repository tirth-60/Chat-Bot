
const bcrypt = require('bcrypt');
const db = require('../database');

const saltRounds = 10;

async function registerHandler(req, res) {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword], function(err) {
            if (err) {
                if (err.code === 'SQLITE_CONSTRAINT') {
                    return res.status(409).json({ error: 'Username already exists' });
                }
                console.error('Error registering user:', err);
                return res.status(500).json({ error: 'Internal Server Error' });
            }
            res.status(201).json({ success: true, userId: this.lastID });
        });
    } catch (error) {
        console.error('Error hashing password:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

module.exports = registerHandler;
