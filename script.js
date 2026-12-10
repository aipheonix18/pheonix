const GROQ_API_KEY = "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"; 

let currentChatId = Date.now().toString();

window.onload = function() {
    loadChatHistoryList();
    loadActiveChat();
};

function checkEnter(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
}

function sendPreset(text) {
    document.getElementById("user-input").value = text;
    sendMessage();
}

function startNewChat() {
    currentChatId = Date.now().toString();
    const chatBox = document.getElementById("chat-box");
    chatBox.innerHTML = `
        <div class="welcome-container" id="welcome-screen">
            <div class="welcome-hero">
                <div class="avatar-glow large-glow">🔥</div>
                <h2>Phoenix AI Studio</h2>
                <p>Select a preset module or type your query below to begin engineering at lightning speed.</p>
            </div>
            <div class="welcome-cards-grid">
                <div class="welcome-card" onclick="sendPreset('Explain quantum algorithms simply with a step-by-step breakdown')">
                    <div class="card-icon">⚛️</div>
                    <h3>Study & Concepts</h3>
                    <p>Break down complex topics into clear explanations.</p>
                </div>
                <div class="welcome-card" onclick="sendPreset('How can I optimize this neural network for larger datasets with a Python code example?')">
                    <div class="card-icon">🧠</div>
                    <h3>Deep Learning</h3>
                    <p>Write, refactor, and debug advanced code architectures.</p>
                </div>
                <div class="welcome-card" onclick="sendPreset('Give me a comprehensive knowledge summary on modern web security practices')">
                    <div class="card-icon">📖</div>
                    <h3>Knowledge Hub</h3>
                    <p>Synthesize documentation and study notes instantly.</p>
                </div>
            </div>
        </div>
    `;
    saveCurrentChat([]);
    loadChatHistoryList();
}

function loadChatHistoryList() {
    const historyList = document.getElementById("history-list");
    if (!historyList) return;
    historyList.innerHTML = "";
    
    const keys = Object.keys(localStorage).filter(k => k.startsWith("phoenix_chat_"));
    keys.sort().reverse();

    keys.forEach(key => {
        const chatId = key.replace("phoenix_chat_", "");
        const chatData = JSON.parse(localStorage.getItem(key));
        if (chatData && chatData.length > 0) {
            const firstMsg = chatData[0].text;
            const btn = document.createElement("button");
            btn.className = "history-item";
            btn.innerText = firstMsg;
            btn.onclick = () => {
                currentChatId = chatId;
                renderChat(chatData);
            };
            historyList.appendChild(btn);
        }
    });
}

function loadActiveChat() {
    const messages = getStoredMessages();
    renderChat(messages);
}

function renderChat(messages) {
    const chatBox = document.getElementById("chat-box");
    if (!chatBox) return;
    
    if (!messages || messages.length === 0) {
        startNewChat();
        return;
    }

    chatBox.innerHTML = "";
    messages.forEach(msg => {
        const msgDiv = document.createElement("div");
        msgDiv.className = `message ${msg.role === 'user' ? 'user-message' : 'ai-message'}`;
        msgDiv.innerHTML = `
            <div class="avatar-glow">${msg.role === 'user' ? '👤' : '🔥'}</div>
            <div class="content">${formatMessageContent(msg.text)}</div>
        `;
        chatBox.appendChild(msgDiv);
    });
    chatBox.scrollTop = chatBox.scrollHeight;
}

function saveCurrentChat(messages) {
    localStorage.setItem(`phoenix_chat_${currentChatId}`, JSON.stringify(messages));
    loadChatHistoryList();
}

function getStoredMessages() {
    const data = localStorage.getItem(`phoenix_chat_${currentChatId}`);
    return data ? JSON.parse(data) : [];
}

async function sendMessage() {
    const inputField = document.getElementById("user-input");
    const chatBox = document.getElementById("chat-box");
    if (!inputField || !chatBox) return;
    
    const userText = inputField.value.trim();
    if (!userText) return;

    // Remove welcome screen on first message
    const welcomeScreen = document.getElementById("welcome-screen");
    if (welcomeScreen) {
        welcomeScreen.remove();
    }

    // Display User Message
    const userMsgDiv = document.createElement("div");
    userMsgDiv.className = "message user-message";
    userMsgDiv.innerHTML = `
        <div class="avatar-glow">👤</div>
        <div class="content">${escapeHtml(userText)}</div>
    `;
    chatBox.appendChild(userMsgDiv);
    inputField.value = "";
    chatBox.scrollTop = chatBox.scrollHeight;

    let messages = getStoredMessages();
    messages.push({ role: 'user', text: userText });
    saveCurrentChat(messages);

    // Display Loading AI Message container with typing cursor
    const aiMsgDiv = document.createElement("div");
    aiMsgDiv.className = "message ai-message";
    aiMsgDiv.innerHTML = `
        <div class="avatar-glow">🔥</div>
        <div class="content"><span class="typing-text">Phoenix is thinking...</span></div>
    `;
    chatBox.appendChild(aiMsgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "openai/gpt-oss-20b",
                messages: [{ role: "user", content: userText }]
            })
        });

        const data = await response.json();
        
        if (data.choices && data.choices.length > 0) {
            const reply = data.choices[0].message.content;
            
            // Live word-by-word typing effect
            const contentDiv = aiMsgDiv.querySelector(".content");
            contentDiv.innerHTML = "";
            let i = 0;
            
            function typeWriter() {
                if (i < reply.length) {
                    contentDiv.innerHTML = formatMessageContent(reply.substring(0, i + 1));
                    i++;
                    chatBox.scrollTop = chatBox.scrollHeight;
                    setTimeout(typeWriter, 12);
                } else {
                    messages.push({ role: 'ai', text: reply });
                    saveCurrentChat(messages);
                }
            }
            typeWriter();

        } else if (data.error) {
            aiMsgDiv.querySelector(".content").innerText = "Groq Error: " + data.error.message;
        } else {
            aiMsgDiv.querySelector(".content").innerText = "Received an unexpected response format.";
        }
    } catch (error) {
        aiMsgDiv.querySelector(".content").innerText = "Network connection error.";
    }
}

function formatMessageContent(text) {
    let escaped = escapeHtml(text);
    // Convert basic markdown code blocks ``` code ```
    escaped = escaped.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    // Convert newlines to breaks
    return escaped.replace(/\n/g, '<br>');
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
