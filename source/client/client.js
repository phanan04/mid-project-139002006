const socket = io();

let symbol = "";
let gameId = "";
let boardSize = 15;
let currentTurn = "X";
let gameOver = false;
let waitingInterval;
window.currentUser = null; // Lưu tên user đã đăng nhập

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
});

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
  showMenu();
  cancelJoin();
}

window.addEventListener("DOMContentLoaded", () => {
  const savedUsername = localStorage.getItem("username");
  if (savedUsername) {
    window.currentUser = savedUsername;
    updateUsernameDisplay();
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
