const { GoogleGenerativeAI } = require('@google/generative-ai');
const  db  = require('../database'); // Assumes your database connection is exported from here

// This check is crucial and should run when your server starts.
if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing Gemini API key. Please check your .env file for GEMINI_API_KEY.");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Handles incoming chat requests, gets a response from the Gemini API,
 * and saves the full conversation to the database.
 */
async function chatHandler(req, res) {
    // 1. Get data from the request
    // This assumes you have authentication middleware that adds a `user` object to the request.
    const { message, history, conversationId } = req.body;
    const userId = req.user.id;

    // 2. Validate the input
    if (!message) {
        return res.status(400).json({ error: 'Message is required' });
    }

    // 3. Use a try...catch block to handle errors without crashing the server
    try {
        // --- Transform History for API ---
        // Converts the history from {role, content} to the required {role, parts} format.
        // Also maps the role 'assistant' to 'model' as required by the API.
        const formattedHistory = (history || []).map(item => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content }]
        }));

        // --- Get AI Response ---
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const chat = model.startChat({
            history: formattedHistory, // Use the newly formatted history
            generationConfig: {
                maxOutputTokens: 2048,
            },
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const aiResponse = response.text();

        // --- Save Conversation to Database ---
        let currentConversationId = conversationId;

        // If it's a new chat, create a conversation record first
        if (!currentConversationId) {
            const conversation = await new Promise((resolve, reject) => {
                const query = 'INSERT INTO conversations (user_id, title) VALUES (?, ?)';
                const params = [userId, message.substring(0, 50)];

                // Use a classic function to access `this.lastID` from the db driver
                db.run(query, params, function(err) {
                    if (err) return reject(err);
                    // Resolve with the ID of the newly created conversation
                    resolve({ id: this.lastID });
                });
            });
            currentConversationId = conversation.id;
        }

        // Save the user's message to the database
        await new Promise((resolve, reject) => {
            const query = 'INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)';
            db.run(query, [currentConversationId, 'user', message], (err) => {
                if (err) return reject(err);
                resolve();
            });
        });

        // Save the AI's response to the database
        await new Promise((resolve, reject) => {
            const query = 'INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)';
            db.run(query, [currentConversationId, 'assistant', aiResponse], (err) => {
                if (err) return reject(err);
                resolve();
            });
        });

        // 4. Send the successful response back to the client
        res.status(200).json({ response: aiResponse, conversationId: currentConversationId });

    } catch (error) {
        // If anything fails, log the detailed error and send a generic response
        console.error("💥 AN ERROR OCCURRED IN /api/chat:", error);
        res.status(500).json({ error: "The server encountered an unexpected error." });
    }
}

module.exports = chatHandler;