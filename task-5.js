 // Use BroadcastChannel for simulated real-time messaging across browser tabs/windows (same origin)
    const channel = new BroadcastChannel('chat-app');

    // Mock data (in a real app, this would come from a server)
    const mockOnlineUsers = ['Alice', 'Bob', 'Charlie']; // Simulate other users
    const availableRooms = ['general', 'random', 'tech']; // Available chat rooms
    const botResponses = [
      "That's interesting!",
      "Tell me more about that.",
      "Happy to chat!",
      "Got it, thanks!",
      "Cool story!",
      "I see, very insightful.",
      "Let's keep talking.",
      "Nice point!",
      "Agreed!",
      "Fun topic!"
    ];

    let currentUser = localStorage.getItem('currentUser') || null;
    let currentConversation = 'general';
    let currentType = 'room'; // 'room' or 'dm'
    let conversationName = 'General';
    let typingUsers = new Set();
    let typingTimer = null;
    let isTyping = false;
    let messageCounter = 0; // To simulate unique message IDs

    // Check if user is already authenticated
    if (currentUser) {
      showChat();
    }

    // User Authentication
    const loginBtn = document.getElementById('login-btn');
    loginBtn.addEventListener('click', () => {
      const usernameInput = document.getElementById('username-input').value.trim();
      const passwordInput = document.getElementById('password-input').value.trim();

      if (usernameInput && passwordInput.length >= 4) {
        currentUser = usernameInput;
        localStorage.setItem('currentUser', currentUser);
        showChat();
        loadMessages();
        announceUserJoin();
      } else {
        alert('Please enter a valid username and password (at least 4 characters).');
      }
    });

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('currentUser');
      currentUser = null;
      location.reload(); // Refresh to show auth section
    });

    // Show chat interface
    function showChat() {
      document.getElementById('auth-section').classList.add('hidden');
      document.getElementById('chat-section').classList.remove('hidden');
      document.getElementById('current-conversation').textContent = conversationName;
      addConversationListeners();
      loadMessages();
      startPeriodicBotResponse(); // Simulate other users messaging
    }

    // Add event listeners for conversations
    function addConversationListeners() {
      document.querySelectorAll('.conversation-item').forEach(item => {
        item.addEventListener('click', () => {
          // Remove active state from all
          document.querySelectorAll('.conversation-item').forEach(el => el.classList.remove('active-chat', 'border-l-4', 'border-blue-500'));
          // Add active state to clicked item
          item.classList.add('active-chat', 'border-l-4', 'border-blue-500');

          currentType = item.dataset.type;
          currentConversation = item.dataset.id;
          conversationName = item.dataset.name;
          document.getElementById('current-conversation').textContent = conversationName;
          document.getElementById('conversation-status').textContent = currentType === 'room' ? '3 participants' : '1 online';
          loadMessages();
        });
      });
    }

    // Load messages from localStorage (persistence simulation)
    function loadMessages() {
      const messagesKey = `${currentType}-${currentConversation}`;
      const messages = JSON.parse(localStorage.getItem(messagesKey) || '[]');
      const messagesDiv = document.getElementById('messages');
      messagesDiv.innerHTML = '';

      messages.forEach(msg => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message-bubble p-3 rounded-2xl max-w-xs ${msg.user === currentUser ? 'message-own' : 'message-other'} shadow-md mt-2`;
        messageDiv.innerHTML = `
          <div class="font-semibold text-sm mb-1 ${msg.user === currentUser ? 'text-right' : ''}">${msg.user}</div>
          <div class="text-gray-800">${msg.message}</div>
          <div class="text-xs text-gray-500 mt-1 ${msg.user === currentUser ? 'text-right' : ''}">${new Date(msg.timestamp).toLocaleTimeString()}</div>
        `;
        messagesDiv.appendChild(messageDiv);
      });

      // Scroll to bottom
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    // Send message
    function sendMessage() {
      const messageInput = document.getElementById('message-input');
      const messageText = messageInput.value.trim();
      if (messageText) {
        const messagesKey = `${currentType}-${currentConversation}`;
        const messages = JSON.parse(localStorage.getItem(messagesKey) || '[]');
        const messageObj = {
          id: ++messageCounter,
          user: currentUser,
          message: messageText,
          timestamp: Date.now()
        };

        messages.push(messageObj);
        localStorage.setItem(messagesKey, JSON.stringify(messages));

        // Simulate broadcast to other "users" (simulate real-time)
        channel.postMessage({ type: 'newMessage', data: messageObj, key: messagesKey });

        loadMessages(); // Reload messages in current tab
        messageInput.value = '';

        // Stop typing indicator
        stopTyping();

        // Simulate a response after a delay (for demo)
        setTimeout(() => sendBotMessage(), Math.random() * 3000 + 1000);
      }
    }

    // Send message on Enter key or button click
    document.getElementById('message-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
    document.getElementById('send-btn').addEventListener('click', sendMessage);

    // Typing indicators
    document.getElementById('message-input').addEventListener('input', () => {
      if (!isTyping) {
        isTyping = true;
        channel.postMessage({ type: 'typing', data: { user: currentUser, conversation: currentConversation, type: currentType } });
      }
      clearTimeout(typingTimer);
      typingTimer = setTimeout(stopTyping, 2000);
    });

    function stopTyping() {
      if (isTyping) {
        isTyping = false;
        channel.postMessage({ type: 'stopTyping', data: { user: currentUser, conversation: currentConversation, type: currentType } });
      }
    }

    // BroadcastChannel event listener for real-time simulation
    channel.addEventListener('message', (event) => {
      const { type, data, key } = event.data;
      const currentKey = `${currentType}-${currentConversation}`;

      if (key === currentKey && data.user !== currentUser) {
        if (type === 'newMessage') {
          loadMessages(); // Refresh messages
        } else if (type === 'typing') {
          typingUsers.add(data.user);
          updateTypingIndicator();
        } else if (type === 'stopTyping') {
          typingUsers.delete(data.user);
          updateTypingIndicator();
        }
      }
    });

    function updateTypingIndicator() {
      const indicator = document.getElementById('typing-indicator');
      const textSpan = document.getElementById('typing-users');
      if (typingUsers.size > 0) {
        textSpan.textContent = Array.from(typingUsers).join(', ') + ` ${typingUsers.size === 1 ? 'is' : 'are'} typing...`;
        indicator.classList.remove('hidden');
      } else {
        indicator.classList.add('hidden');
      }
    }

    // Simulate announce user join
    function announceUserJoin() {
      const joinMessage = `${currentUser} joined the chat`;
      const systemKey = `room-general`; // Join general by default
      const messages = JSON.parse(localStorage.getItem(systemKey) || '[]');
      messages.push({
        user: 'System',
        message: joinMessage,
        timestamp: Date.now()
      });
      localStorage.setItem(systemKey, JSON.stringify(messages));
    }

    // Simulate bot responses for interactivity
    function startPeriodicBotResponse() {
      setInterval(() => {
        if (Math.random() < 0.3) { // 30% chance every 5 seconds
          sendBotMessage();
        }
      }, 5000);
    }

    function sendBotMessage() {
      const botUser = mockOnlineUsers[Math.floor(Math.random() * mockOnlineUsers.length)];
      const botMessage = botResponses[Math.floor(Math.random() * botResponses.length)];
      const messagesKey = `${currentType}-${currentConversation}`;
      const messages = JSON.parse(localStorage.getItem(messagesKey) || '[]');

      messages.push({
        user: botUser,
        message: botMessage,
        timestamp: Date.now()
      });
      localStorage.setItem(messagesKey, JSON.stringify(messages));
      loadMessages(); // Update UI
    }

    // Additional features: Search conversations
    document.getElementById('search-input').addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll('.conversation-item').forEach(item => {
        const name = item.dataset.name.toLowerCase();
        item.style.display = name.includes(query) ? 'block' : 'none';
      });
    });

    // Mock attach file (alert for demo)
    document.getElementById('attach-btn').addEventListener('click', () => {
      alert('File attachment feature - In a real app, this would open a file dialog and upload to a server.');
    });

    // Mock emoji button
    document.getElementById('emoji-btn').addEventListener('click', () => {
      document.getElementById('message-input').value += '😊'; // Simple emoji insertion
    });

    // Initial load
    loadMessages();