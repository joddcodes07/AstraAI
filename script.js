const chatHistory = document.getElementById('chat-history');
const welcomeScreen = document.getElementById('welcome-screen');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const modeSelect = document.getElementById('mode-select');
const typingIndicator = document.getElementById('typing-indicator');
const newChatBtn = document.getElementById('new-chat-btn');
const historyList = document.getElementById('history-list');

// Data store
let conversations = [];
let currentChatId = null;

// Mock initial history per requirements
const initialHistory = [
    {
        id: 'chat-1',
        title: 'Exploring UPSC Exam',
        messages: [
            { role: 'user', content: 'whats upsc' },
            { role: 'bot', content: 'The Union Public Service Commission (UPSC) is India\'s premier central recruiting agency for central government public servants. It is responsible for appointments to and examinations for All India services and group A & group B of Central services.' }
        ]
    },
    { id: 'chat-2', title: 'Deep Space Data Discussion', messages: [] },
    { id: 'chat-3', title: 'Image Generation Ideas', messages: [] }
];

const promptPool = [
    "Explain quantum computing to a 10-year-old",
    "Write a polite email declining a job offer",
    "Generate an image of a cyberpunk city in the rain",
    "Give me a 3-day travel itinerary for Rome",
    "Write a JavaScript function to reverse a string",
    "A photorealistic cozy cabin in the snowy mountains",
    "What are the main causes of the French Revolution?",
    "Brainstorm 5 names for a futuristic coffee shop",
    "A watercolor painting of a bustling street market",
    "How do I make a perfect shot of espresso?",
    "Generate a concept art of a futuristic electric car",
    "Summarize the plot of Shakespeare's Macbeth"
];

function loadRandomPrompts() {
    const cards = document.querySelectorAll('.suggestion-card');
    const shuffled = [...promptPool].sort(() => 0.5 - Math.random());
    cards.forEach((card, index) => {
        if (shuffled[index]) {
            card.textContent = shuffled[index];
            card.onclick = () => {
                const promptText = shuffled[index];
                document.getElementById('user-input').value = promptText;

                const lower = promptText.toLowerCase();
                const isImage = lower.includes('image') || lower.includes('photorealistic') || lower.includes('painting') || lower.includes('art');
                document.getElementById('mode-select').value = isImage ? 'image' : 'text';

                handleSendMessage();
            };
        }
    });
}

function loadFromStorage() {
    const saved = localStorage.getItem('ai_studio_conversations');
    if (saved) {
        return JSON.parse(saved);
    }
    return [...initialHistory];
}

function saveToStorage() {
    localStorage.setItem('ai_studio_conversations', JSON.stringify(conversations));
}

function init() {
    conversations = loadFromStorage();
    renderHistory();
    // Start with empty screen
    startNewChat();
}

function startNewChat() {
    currentChatId = null;
    chatHistory.innerHTML = '';
    chatHistory.classList.add('hidden');
    welcomeScreen.classList.remove('hidden');
    document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
    loadRandomPrompts();
}

function loadChat(id) {
    currentChatId = id;
    const chat = conversations.find(c => c.id === id);

    // Update UI
    welcomeScreen.classList.add('hidden');
    chatHistory.classList.remove('hidden');
    chatHistory.innerHTML = '';

    if (chat && chat.messages) {
        chat.messages.forEach(msg => {
            appendMessageUI(msg.role, msg.content, msg.isHtml);
        });
    }

    // Update active state in sidebar
    document.querySelectorAll('.history-item').forEach(i => {
        i.classList.toggle('active', i.dataset.id === id);
    });
}

function renderHistory() {
    historyList.innerHTML = '';
    conversations.forEach(chat => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.dataset.id = chat.id;
        if (chat.id === currentChatId) li.classList.add('active');

        const titleSpan = document.createElement('span');
        titleSpan.innerHTML = `💬&nbsp;&nbsp;${chat.title}`;
        titleSpan.style.flex = "1";
        titleSpan.style.overflow = "hidden";
        titleSpan.style.textOverflow = "ellipsis";
        titleSpan.style.whiteSpace = "nowrap";

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerHTML = '✖';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            conversations = conversations.filter(c => c.id !== chat.id);
            if (currentChatId === chat.id) startNewChat();
            saveToStorage();
            renderHistory();
        };

        li.appendChild(titleSpan);
        li.appendChild(deleteBtn);

        li.onclick = () => loadChat(chat.id);

        historyList.appendChild(li);
    });
}

function ensureActiveChat(firstMessage) {
    if (!currentChatId) {
        welcomeScreen.classList.add('hidden');
        chatHistory.classList.remove('hidden');

        const newId = 'chat-' + Date.now();
        currentChatId = newId;
        const shortTitle = firstMessage.length > 25 ? firstMessage.substring(0, 25) + '...' : firstMessage;

        conversations.unshift({
            id: newId,
            title: shortTitle,
            messages: []
        });
        saveToStorage();
        renderHistory();
    }
}

function saveMessage(role, content, isHtml = false) {
    if (currentChatId) {
        const chat = conversations.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages.push({ role, content, isHtml });
            saveToStorage();
        }
    }
}

function scrollToBottom() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

function showTyping() {
    typingIndicator.classList.add('active');
    scrollToBottom();
}

function hideTyping() {
    typingIndicator.classList.remove('active');
}

function appendMessageUI(sender, content, isHtml = false) {
    const wrapper = document.createElement('div');
    wrapper.classList.add('message-wrapper', sender);

    const avatar = document.createElement('div');
    avatar.classList.add('avatar');
    avatar.innerHTML = sender === 'user' ? '👤' : '🤖';

    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', sender);

    if (isHtml) {
        msgDiv.innerHTML = content;
    } else {
        msgDiv.textContent = content;
    }

    wrapper.appendChild(avatar);
    wrapper.appendChild(msgDiv);

    chatHistory.appendChild(wrapper);
    scrollToBottom();
}

async function query(data) {
    const userToken = document.getElementById('hf-token').value.trim();
    if (!userToken) {
        document.getElementById('typing-indicator').classList.remove('active');
        alert("Please enter your Hugging Face API token in the sidebar first.");
        throw new Error("Missing API Token");
    }
    const response = await fetch(
        "https://router.huggingface.co/v1/chat/completions",
        {
            headers: {
                Authorization: `Bearer ${userToken}`,
                "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify(data),
        }
    );
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error?.message || result.error || "Unknown API error");
    }
    return result;
}

async function generateImage(prompt) {
    const userToken = document.getElementById('hf-token').value.trim();
    if (!userToken) {
        document.getElementById('typing-indicator').classList.remove('active');
        alert("Please enter your Hugging Face API token in the sidebar first.");
        throw new Error("Missing API Token");
    }
    const response = await fetch(
        "https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0",
        {
            headers: {
                Authorization: `Bearer ${userToken}`,
                "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify({ inputs: prompt }),
        }
    );
    if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText);
    }
    return await response.blob();
}

async function handleSendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    userInput.value = '';
    const mode = modeSelect.value;

    ensureActiveChat(text);

    if (mode === 'text') {
        appendMessageUI('user', text);
        saveMessage('user', text);
        showTyping();

        try {
            const response = await query({
                model: "meta-llama/Llama-3.1-8B-Instruct",
                messages: [{ role: "user", content: text }]
            });

            hideTyping();
            const botReply = response.choices[0].message.content;
            appendMessageUI('bot', botReply);
            saveMessage('bot', botReply);
        } catch (error) {
            console.error("Error during text generation:", error);
            hideTyping();
            const errMsg = `AI Error: ${error.message}`;
            appendMessageUI('bot', errMsg);
            saveMessage('bot', errMsg);
        }
    } else if (mode === 'image') {
        const promptMsg = `Generating image for: ${text}`;
        appendMessageUI('user', promptMsg);
        saveMessage('user', promptMsg);
        showTyping();

        try {
            const blob = await generateImage(text);
            const imageUrl = URL.createObjectURL(blob);

            hideTyping();
            const imgHtml = `<img src="${imageUrl}" alt="Generated Image for: ${text}">`;
            appendMessageUI('bot', imgHtml, true);
            saveMessage('bot', imgHtml, true);
        } catch (error) {
            console.error("Error during image generation:", error);
            hideTyping();
            const errMsg = `Image formatting Error: ${error.message}`;
            appendMessageUI('bot', errMsg);
            saveMessage('bot', errMsg);
        }
    }
}

sendBtn.addEventListener('click', handleSendMessage);
newChatBtn.addEventListener('click', startNewChat);

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleSendMessage();
    }
});

init();
