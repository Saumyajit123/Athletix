document.addEventListener("DOMContentLoaded", () => {
  const chat = window.athletixChat;

  if (!chat || !chat.receiverId || typeof io === "undefined") {
    return;
  }

  const socket = io({
    withCredentials: true,
    reconnection: true,
  });

  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const messageInput = document.getElementById("chatMessageInput");
  const typingIndicator = document.getElementById("typingIndicator");

  let typingTimeout;

  socket.on("connect", () => {
    console.log("Athletix chat connected");
  });

  socket.on("connect_error", (error) => {
    console.error("Chat connection failed:", error.message);
  });

  // -------------------------------
  // Receive messages
  // -------------------------------

  socket.on("chat:message", (message) => {
    const senderId = String(message.senderId);
    const receiverId = String(message.receiverId);

    const belongsToConversation =
      (senderId === String(chat.currentUserId) &&
        receiverId === String(chat.receiverId)) ||
      (senderId === String(chat.receiverId) &&
        receiverId === String(chat.currentUserId));

    if (!belongsToConversation) return;

    appendMessage(message);

    if (senderId === String(chat.receiverId)) {
      socket.emit("chat:read", { senderId: chat.receiverId }, (response) => {
        if (!response?.success) {
          console.error("Unable to mark messages as read");
        }
      });
    }
  });

  function appendMessage(message) {
    if (!chatMessages) return;

    document.getElementById("emptyChat")?.remove();

    const isMine = String(message.senderId) === String(chat.currentUserId);

    const row = document.createElement("div");
    row.className = `message-row ${isMine ? "message-mine" : "message-theirs"}`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const text = document.createElement("p");
    text.textContent = message.message;

    const time = document.createElement("small");
    time.textContent = new Date(
      message.createdAt || Date.now(),
    ).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    bubble.appendChild(text);
    bubble.appendChild(time);
    row.appendChild(bubble);

    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // -------------------------------
  // Send message
  // -------------------------------

  chatForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) return;

    socket.emit(
      "chat:send",
      {
        receiverId: chat.receiverId,
        message,
      },
      (response) => {
        if (!response?.success) {
          alert(response?.message || "Unable to send message");
          return;
        }

        messageInput.value = "";
        messageInput.focus();
      },
    );
  });

  // -------------------------------
  // Typing indicator
  // -------------------------------

  messageInput?.addEventListener("input", () => {
    socket.emit("chat:typing:start", {
      receiverId: chat.receiverId,
    });

    clearTimeout(typingTimeout);

    typingTimeout = setTimeout(() => {
      socket.emit("chat:typing:stop", {
        receiverId: chat.receiverId,
      });
    }, 1200);
  });

  socket.on("chat:typing:start", (data) => {
    if (String(data.senderId) === String(chat.receiverId)) {
      typingIndicator?.classList.remove("d-none");
    }
  });

  socket.on("chat:typing:stop", (data) => {
    if (String(data.senderId) === String(chat.receiverId)) {
      typingIndicator?.classList.add("d-none");
    }
  });

  // -------------------------------
  // Search contacts
  // -------------------------------

  const contactSearch = document.getElementById("contactSearch");

  contactSearch?.addEventListener("input", () => {
    const search = contactSearch.value.toLowerCase();

    document.querySelectorAll(".contact-item").forEach((item) => {
      const name = item.dataset.contactName || "";

      item.style.display = name.includes(search) ? "flex" : "none";
    });
  });

  // -------------------------------
  // Initial scroll
  // -------------------------------

  if (chatMessages) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  socket.emit("chat:read", { senderId: chat.receiverId }, () => {});
});
