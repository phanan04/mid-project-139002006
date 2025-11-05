const socket = io();

let symbol = "";
let gameId = "";
let boardSize = 15;
let currentTurn = "X";
let gameOver = false;
let waitingInterval;
window.currentUser = null; // Lưu tên user đã đăng nhập
let eventSource = null; // SSE connection

// Initialize SSE connection
function connectSSE(username) {
  if (eventSource) {
    eventSource.close();
  }
  
  eventSource = new EventSource(`/notifications/${username}`);
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      showNotification(data);
    } catch (error) {
      console.error("Error parsing SSE data:", error);
    }
  };
  
  eventSource.onerror = (error) => {
    console.error("SSE error:", error);
    // Reconnect after 5 seconds
    setTimeout(() => {
      if (window.currentUser) {
        connectSSE(window.currentUser);
      }
    }, 5000);
  };
}

// Show notification
function showNotification(data) {
  // Update online counter
  if (data.type === "online_count") {
    const onlineCountEl = document.getElementById("onlineCount");
    if (onlineCountEl) {
      onlineCountEl.textContent = data.count;
    }
    return;
  }

  const notificationContainer = document.getElementById("notificationContainer");
  
  const notification = document.createElement("div");
  notification.className = `notification notification-${data.type}`;
  
  let icon = "ℹ️";
  if (data.type === "game_start") icon = "🎮";
  else if (data.type === "game_end") {
    if (data.result === "win") icon = "🎉";
    else if (data.result === "lose") icon = "😢";
    else if (data.result === "draw") icon = "🤝";
  }
  
  notification.innerHTML = `
    <div class="notification-icon">${icon}</div>
    <div class="notification-content">
      <div class="notification-message">${data.message}</div>
      <div class="notification-time">${new Date(data.timestamp).toLocaleTimeString("vi-VN")}</div>
    </div>
    <button class="notification-close" onclick="this.parentElement.remove()">×</button>
  `;
  
  notificationContainer.appendChild(notification);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    notification.classList.add("notification-fade-out");
    setTimeout(() => notification.remove(), 300);
  }, 5000);
  
  // Play notification sound (optional)
  playNotificationSound(data.type);
}

// Optional: Play notification sound
function playNotificationSound(type) {
  // You can add audio elements if needed
  // For now, just use a beep
  if (window.AudioContext || window.webkitAudioContext) {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = type === "game_end" ? 800 : 600;
    oscillator.type = "sine";
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  }
}

// LOGIN
async function login() {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;

  if (!username || !password) return alert("Vui lòng nhập đầy đủ!");

  try {
    const res = await fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (data.success) {
      window.currentUser = username;
      alert("Đăng nhập thành công!");
      localStorage.setItem("username", username);
      updateUsernameDisplay();
      connectSSE(username); // Connect to SSE
      showMenu();
    } else {
      alert("Đăng nhập thất bại: " + data.message);
    }
  } catch (error) {
    alert("Lỗi mạng hoặc server!");
  }
}

// SIGNUP
async function signup() {
  const username = document.getElementById("signupUsername").value.trim();
  const password = document.getElementById("signupPassword").value;
  const confirm = document.getElementById("signupConfirmPassword").value;

  if (!username || !password || !confirm) return alert("Vui lòng nhập đầy đủ!");
  if (password !== confirm) return alert("Mật khẩu xác nhận không khớp!");

  try {
    const res = await fetch("/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (data.success) {
      alert("Đăng ký thành công! Bạn có thể đăng nhập ngay.");
      showLogin();
    } else {
      alert("Đăng ký thất bại: " + data.message);
    }
  } catch (error) {
    alert("Lỗi mạng hoặc server!");
  }
}

// Hiển thị menu chơi
function showMenu() {
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("signupForm").classList.add("hidden");
  document.getElementById("menu").classList.remove("hidden");
  document.getElementById("game").classList.add("hidden");
}

// Hiển thị form login
function showLogin() {
  document.getElementById("loginForm").classList.remove("hidden");
  document.getElementById("signupForm").classList.add("hidden");
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("game").classList.add("hidden");
}

// Hiển thị form signup
function showSignup() {
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("signupForm").classList.remove("hidden");
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("game").classList.add("hidden");
}

// Hiển thị tên user đã đăng nhập
function updateUsernameDisplay() {
  document.getElementById("usernameDisplay").textContent = window.currentUser;
}

function logout() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  window.currentUser = null;
  localStorage.removeItem("username");
  alert("Bạn đã đăng xuất.");
  showLogin();
}

function joinGame() {
  if (!window.currentUser) {
    alert("Vui lòng đăng nhập trước khi chơi!");
    showLogin();
    return;
  }

  const selectedSize = parseInt(
    document.getElementById("boardSizeInput").value
  );

  symbol = "";
  gameId = "";
  boardSize = selectedSize;
  currentTurn = "X";
  gameOver = false;

  socket.emit("join", { name: window.currentUser, boardSize: selectedSize });

  document.getElementById("cancelBtn").style.display = "inline-block";
  document.getElementById("playBtn").classList.add("hidden");
  document.getElementById("status").textContent = "";
  const waitingMessage = document.getElementById("waitingMessage");
  waitingMessage.textContent = "Đang chờ đối thủ";
  let dotCount = 0;

  waitingInterval = setInterval(() => {
    dotCount = (dotCount + 1) % 4;
    waitingMessage.textContent = "Đang chờ đối thủ" + ".".repeat(dotCount);
  }, 500);
}

socket.on("update", (data) => {
  const cells = document.querySelectorAll(".cell");
  data.board.forEach((value, i) => {
    cells[i].textContent = value;
    cells[i].classList.remove("win");
  });

  currentTurn = data.turn;
  gameOver = data.win;

  if (data.win) {
    document.getElementById("status").textContent =
      data.winner === symbol ? "Bạn thắng!" : "Bạn thua!";
    data.winningCells.forEach((i) => cells[i].classList.add("win"));

    document.getElementById("backToMenuBtn").style.display = "inline-block";
  } else {
    document.getElementById("status").textContent =
      currentTurn === symbol ? "Đến lượt bạn" : "Đến lượt đối thủ";

    document.getElementById("backToMenuBtn").style.display = "none";
  }
});

function cancelJoin() {
  clearInterval(waitingInterval);
  socket.emit("cancelJoin");
  document.getElementById("playBtn").classList.remove("hidden");
  document.getElementById("waitingMessage").textContent = "";
  document.getElementById("cancelBtn").style.display = "none";
}

socket.on("start", (data) => {
  clearInterval(waitingInterval);
  document.getElementById("waitingMessage").textContent = "";
  document.getElementById("cancelBtn").style.display = "none";
  document.getElementById("menu").classList.add("hidden");
  symbol = data.symbol;
  gameId = data.gameId;
  boardSize = data.boardSize;
  gameOver = false;

  document.getElementById("game").classList.remove("hidden");
  document.getElementById(
    "info"
  ).textContent = `Bạn là ${symbol} | Đối thủ: ${data.opponent}`;

  createBoard();
  document.getElementById("status").textContent =
    currentTurn === symbol ? "Đến lượt bạn" : "Đến lượt đối thủ";
  
  // Clear chat
  document.getElementById("chatMessages").innerHTML = "";
});

// Send chat message
function sendChat() {
  const input = document.getElementById("chatText");
  const message = input.value.trim();
  
  if (!message || !gameId) return;
  
  socket.emit("chatMessage", { gameId, message });
  input.value = "";
}

// Receive chat message
socket.on("chatMessage", (data) => {
  const chatMessages = document.getElementById("chatMessages");
  const div = document.createElement("div");
  
  const isMe = data.sender === window.currentUser;
  div.className = `chat-message ${isMe ? "chat-me" : "chat-opponent"}`;
  
  div.innerHTML = `
    <div class="chat-sender">${data.sender} (${data.symbol})</div>
    <div>${data.message}</div>
  `;
  
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
});

// Đầu hàng
function surrender() {
  if (!confirm("Bạn chắc chắn muốn đầu hàng?")) return;
  socket.emit("surrender", { gameId });
}

function createBoard() {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = "";
  boardEl.style.gridTemplateColumns = `repeat(${boardSize}, 30px)`;

  for (let i = 0; i < boardSize * boardSize; i++) {
    const cell = document.createElement("div");
    cell.classList.add("cell");
    cell.dataset.index = i;
    cell.addEventListener("click", () => {
      if (gameOver) return;
      if (currentTurn !== symbol) return;
      socket.emit("move", { gameId, index: i });
    });
    boardEl.appendChild(cell);
  }
}

function backToMenu() {
  document.getElementById("game").classList.add("hidden");
  document.getElementById("history").classList.add("hidden");
  showMenu();
  cancelJoin();
}

window.addEventListener("DOMContentLoaded", () => {
  const savedUsername = localStorage.getItem("username");
  if (savedUsername) {
    window.currentUser = savedUsername;
    updateUsernameDisplay();
    connectSSE(savedUsername); // Connect to SSE on page load
    showMenu();
  } else {
    showLogin();
  }
});

function resetGameState() {
  symbol = "";
  gameId = "";
  currentTurn = "X";
  gameOver = false;
}

// Xem lịch sử đấu
async function viewHistory() {
  if (!window.currentUser) {
    alert("Vui lòng đăng nhập!");
    return;
  }

  try {
    const res = await fetch(`/history/${window.currentUser}`);
    const data = await res.json();

    if (data.success) {
      document.getElementById("menu").classList.add("hidden");
      document.getElementById("history").classList.remove("hidden");
      document.getElementById("historyUsername").textContent = window.currentUser;

      const historyList = document.getElementById("historyList");
      historyList.innerHTML = "";

      if (data.history.length === 0) {
        historyList.innerHTML = "<p style='text-align:center; color:#999;'>Chưa có trận đấu nào</p>";
        return;
      }

      data.history.forEach((match) => {
        const div = document.createElement("div");
        div.className = "history-item";

        const isPlayer1 = match.player1 === window.currentUser;
        const opponent = isPlayer1 ? match.player2 : match.player1;
        
        let result = "";
        let resultClass = "";
        
        if (match.winner === null) {
          result = "🤝 Hòa";
          resultClass = "draw";
        } else if (match.winner === window.currentUser) {
          result = "🎉 Thắng";
          resultClass = "win";
        } else {
          result = "😢 Thua";
          resultClass = "lose";
        }

        div.classList.add(resultClass);

        const time = new Date(match.played_at).toLocaleString("vi-VN");
        
        div.innerHTML = `
          <strong>${result}</strong>
          <div>Đối thủ: <strong>${opponent}</strong></div>
          <div>Bàn cờ: ${match.board_size}×${match.board_size}</div>
          <div class="time">${time}</div>
        `;

        historyList.appendChild(div);
      });
    } else {
      alert("Không thể tải lịch sử: " + data.message);
    }
  } catch (error) {
    console.error(error);
    alert("Lỗi khi tải lịch sử!");
  }
}
