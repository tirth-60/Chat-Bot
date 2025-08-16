
const db = require('../database');

function getConversations(req, res) {
    console.log('--- getConversations Handler ---');
    console.log('req.user:', JSON.stringify(req.user, null, 2));
    console.log('-------------------------------');
    if (!req.user || !req.user.id) {
        console.error('ERROR: Invalid user object in getConversations. req.user is:', req.user);
        return res.status(500).json({ error: 'Internal Server Error: Invalid user session.' });
    }
    const userId = req.user.id;
    db.all('SELECT id, title FROM conversations WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
        if (err) {
            console.error('Error getting conversations:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.json(rows);
    });
}

function getMessages(req, res) {
    const conversationId = req.params.id;
    const userId = req.user.id;

    // First, verify the user has access to this conversation
    db.get('SELECT id FROM conversations WHERE id = ? AND user_id = ?', [conversationId, userId], (err, row) => {
        if (err) {
            console.error('Error verifying conversation access:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ error: 'Conversation not found or access denied' });
        }

        // If access is verified, fetch the messages
        db.all('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC', [conversationId], (err, messages) => {
            if (err) {
                console.error('Error getting messages:', err);
                return res.status(500).json({ error: 'Internal Server Error' });
            }
            res.json(messages);
        });
    });
}

module.exports = { getConversations, getMessages };
