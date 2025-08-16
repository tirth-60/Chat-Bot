// DOM Elements
const chatContainer = document.getElementById('chat-container');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const clearButton = document.getElementById('clear-button');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const loginButton = document.getElementById('login-button');
const historyList = document.getElementById('history-list');

const API_BASE_URL = 'http://localhost:3000';

// Chat history
let chatHistory = [];
let currentConversationId = null;

// Function to create a message element
function createMessageElement(content, isUser, isHtml = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add(isUser ? 'user-message' : 'ai-message');
    
    if (isHtml) {
        messageDiv.innerHTML = content;
    } else {
        messageDiv.textContent = content;
    }
    
    const timeSpan = document.createElement('div');
    timeSpan.classList.add('message-time');
    const now = new Date();
    timeSpan.textContent = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
    messageDiv.appendChild(timeSpan);
    
    return messageDiv;
}

// Function to display typing indicator
function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.classList.add('typing-indicator');
    indicator.innerHTML = '<span></span><span></span><span></span>';
    indicator.id = 'typing-indicator';
    chatContainer.appendChild(indicator);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Function to remove typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
        indicator.remove();
    }
}

// Function to handle user message
function handleUserMessage(existingMessage) {
    const message = existingMessage || userInput.value.trim();
    if (!message) return;

    const userMessageElement = createMessageElement(message, true);
    chatContainer.appendChild(userMessageElement);
    userInput.value = '';
    chatHistory.push({ role: 'user', content: message });
    chatContainer.scrollTop = chatContainer.scrollHeight;
    showTypingIndicator();
    getAIResponse(message);
}

// Function to get AI response from backend
async function getAIResponse(userMessage) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: userMessage,
                history: chatHistory,
                conversationId: currentConversationId
            }),
        });

        if (!response.ok) {
            if (response.status === 401) {
                window.location.href = '/login.html';
                return; 
            }
            // Try to get more specific error info from the server response
            const errorData = await response.json().catch(() => null); // Use .catch in case the body isn't valid JSON
            const errorMessage = errorData?.error || `Failed to get response from server (status: ${response.status})`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        const aiResponse = data.response;
        currentConversationId = data.conversationId;

        removeTypingIndicator();
        const formattedResponse = marked.parse(aiResponse);
        const aiMessageElement = createMessageElement(formattedResponse, false, true);
        chatContainer.appendChild(aiMessageElement);
        chatHistory.push({ role: 'assistant', content: aiResponse });
        chatContainer.scrollTop = chatContainer.scrollHeight;

        if (chatHistory.length <= 2) {
            loadConversations();
        }
    } catch (error) {
        console.error('Error getting AI response:', error);
        removeTypingIndicator();
        const errorMessage = createMessageElement(`Sorry, I encountered an error: ${error.message}`, false);
        chatContainer.appendChild(errorMessage);
    }
}

// Function to clear chat
function clearChat() {
    chatContainer.innerHTML = '';
    chatHistory = [];
    currentConversationId = null;
    setTimeout(() => {
        const greeting = createMessageElement("Hello! I'm your AI assistant. How can I help you today?", false);
        chatContainer.appendChild(greeting);
    }, 100);
}

// Function to load conversations into the history panel
async function loadConversations() {
    const response = await fetch(`${API_BASE_URL}/api/conversations`);
    if (response.ok) {
        const conversations = await response.json();
        historyList.innerHTML = '';
        conversations.forEach(conv => {
            const listItem = document.createElement('li');
            listItem.textContent = conv.title;
            listItem.dataset.conversationId = conv.id;
            listItem.addEventListener('click', () => {
                loadConversation(conv.id);
            });
            historyList.appendChild(listItem);
        });
        return conversations;
    }
    historyList.innerHTML = '<li>Could not load history.</li>';
    return [];
}

// Function to load a conversation from history
async function loadConversation(conversationId) {
    const response = await fetch(`${API_BASE_URL}/api/conversations/${conversationId}`);
    if (response.ok) {
        const messages = await response.json();
        chatContainer.innerHTML = '';
        chatHistory = [];
        currentConversationId = conversationId;
        messages.forEach(item => {
            const isHtml = item.role === 'assistant';
            const content = isHtml ? marked.parse(item.content) : item.content;
            const messageElement = createMessageElement(content, item.role === 'user', isHtml);
            chatContainer.appendChild(messageElement);
            chatHistory.push(item);
        });
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }
}

// Event listeners
sendButton.addEventListener('click', () => handleUserMessage());
userInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') handleUserMessage();
});
clearButton.addEventListener('click', clearChat);
darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode') ? 'enabled' : 'disabled');
});

// Initial setup
window.addEventListener('load', async () => {
    const response = await fetch(`${API_BASE_URL}/api/user`);
    const data = await response.json();
    if (data.loggedIn) {
        loginButton.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
        loginButton.addEventListener('click', async () => {
            await fetch(`${API_BASE_URL}/api/logout`, { method: 'POST' });
            window.location.href = '/login.html';
        });
        const conversations = await loadConversations();
        if (conversations.length > 0) {
            loadConversation(conversations[0].id);
        } else {
            clearChat();
        }
    } else {
        window.location.href = '/login.html';
        return;
    }

    if (localStorage.getItem('darkMode') === 'enabled') {
        document.body.classList.add('dark-mode');
    }
});