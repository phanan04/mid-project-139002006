const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, ".env") });const app = express();

const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "client")));

// Store SSE connections by username
const sseClients = new Map();
const onlineUsers = new Set(); // Dùng Set để tránh trùng username

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,
  ssl: {
    rejectUnauthorized: true,
  },
});

// Tạo bảng match_history nếu chưa có
(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS match_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        player1 VARCHAR(255) NOT NULL,
        player2 VARCHAR(255) NOT NULL,
        winner VARCHAR(255),
        board_size INT NOT NULL,
        played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_player1 (player1),
        INDEX idx_player2 (player2)
      )
    `);
    console.log("Table match_history ready");
  } catch (err) {
    console.error("Error creating match_history table:", err);
  }
})();

// Đăng ký
app.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.json({
      success: false,
      message: "Thiếu username hoặc password",
    });

  try {
    const [rows] = await pool.query("SELECT id FROM users WHERE username = ?", [
      username,
    ]);
    if (rows.length > 0) {
      return res.json({ success: false, message: "Tên người dùng đã tồn tại" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)",
      [username, passwordHash]
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: "Lỗi server" });
  }
});

// Đăng nhập
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const [rows] = await pool.query("SELECT * FROM users WHERE username = ?", [
      username,
    ]);
    if (rows.length === 0)
      return res.json({
        success: false,
        message: "Tên người dùng không tồn tại",
      });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match)
      return res.json({ success: false, message: "Mật khẩu không đúng" });

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: "Lỗi server" });
  }
});

// API: Lấy lịch sử đấu
app.get("/history/:username", async (req, res) => {
  const { username } = req.params;
  
  try {
    const [rows] = await pool.query(
      `SELECT * FROM match_history 
       WHERE player1 = ? OR player2 = ? 
       ORDER BY played_at DESC 
       LIMIT 50`,
      [username, username]
    );
    res.json({ success: true, history: rows });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: "Lỗi server" });
  }
});

// SSE endpoint for notifications
app.get("/notifications/:username", (req, res) => {
  const { username } = req.params;
  
  // Set headers for SSE
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  
  // Send initial comment to establish connection
  res.write(": connected\n\n");
  
  // Xóa kết nối cũ nếu user này đã connect trước đó
  const oldConnection = sseClients.get(username);
  if (oldConnection) {
    oldConnection.end();
  }
  
  // Store client connection
  sseClients.set(username, res);
  onlineUsers.add(username); // Thêm vào Set (tự động loại trùng)
  console.log(`SSE client connected: ${username}. Online: ${onlineUsers.size}`);
  
  // Broadcast online count to all users
  broadcastNotification({
    type: "online_count",
    count: onlineUsers.size,
    timestamp: new Date().toISOString()
  });
  
  // Send welcome notification
  sendNotification(username, {
    type: "info",
    message: "Đã kết nối hệ thống thông báo",
    timestamp: new Date().toISOString()
  });
  
  // Handle client disconnect
  req.on("close", () => {
    sseClients.delete(username);
    onlineUsers.delete(username);
    console.log(`SSE client disconnected: ${username}. Online: ${onlineUsers.size}`);
    
    // Broadcast online count to all users
    broadcastNotification({
      type: "online_count",
      count: onlineUsers.size,
      timestamp: new Date().toISOString()
    });
  });
});

// Helper function to send notification to a specific user
function sendNotification(username, data) {
  const client = sseClients.get(username);
  if (client) {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  }
}

// Helper function to broadcast notification to all connected users
function broadcastNotification(data) {
  sseClients.forEach((client, username) => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}

let queue = {};
let games = [];

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join", ({ name, boardSize }) => {
    socket.playerName = name;
    boardSize = parseInt(boardSize);

    if (!queue[boardSize]) queue[boardSize] = [];
    queue[boardSize].push(socket);

    console.log(`${name} joined queue for boardSize ${boardSize}`);

    if (queue[boardSize].length >= 2) {
      const player1 = queue[boardSize].shift();
      const player2 = queue[boardSize].shift();

      const gameId = Date.now().toString();
      const game = {
        id: gameId,
        players: { X: player1, O: player2 },
        board: Array(boardSize * boardSize).fill(""),
        boardSize,
        turn: "X",
        win: false,
        winner: null,
        winningCells: [],
      };

      games.push(game);

      [player1, player2].forEach((player, idx) => {
        player.emit("start", {
          symbol: idx === 0 ? "X" : "O",
          opponent: idx === 0 ? player2.playerName : player1.playerName,
          gameId,
          boardSize,
        });
      });

      // Send SSE notifications to both players
      sendNotification(player1.playerName, {
        type: "game_start",
        message: `Đã tìm thấy đối thủ: ${player2.playerName}`,
        opponent: player2.playerName,
        symbol: "X",
        timestamp: new Date().toISOString()
      });
      
      sendNotification(player2.playerName, {
        type: "game_start",
        message: `Đã tìm thấy đối thủ: ${player1.playerName}`,
        opponent: player1.playerName,
        symbol: "O",
        timestamp: new Date().toISOString()
      });

      console.log(
        `Game started: ${gameId} between ${player1.playerName} and ${player2.playerName}`
      );
    }
  });

  // Hủy tìm trận
  socket.on("cancelJoin", () => {
    for (const size in queue) {
      queue[size] = queue[size].filter((s) => s !== socket);
    }
    socket.emit("cancelled");
  });

  // Chat
  socket.on("chatMessage", ({ gameId, message }) => {
    const game = games.find((g) => g.id === gameId);
    if (!game) return;
    const symbol = Object.entries(game.players).find(([s, p]) => p === socket)?.[0];
    if (!symbol) return;
    Object.values(game.players).forEach((p) => p.emit("chatMessage", {
      sender: socket.playerName, symbol, message: message.trim()
    }));
  });

  // Đầu hàng
  socket.on("surrender", async ({ gameId }) => {
    const game = games.find((g) => g.id === gameId);
    if (!game || game.win) return;
    const symbol = Object.entries(game.players).find(([s, p]) => p === socket)?.[0];
    if (!symbol) return;
    
    game.win = true;
    game.winner = symbol === "X" ? "O" : "X";
    await saveMatchHistory(game);
    updateGame(game);
  });

  socket.on("move", async ({ gameId, index }) => {
    const game = games.find((g) => g.id === gameId);
    if (!game || game.win) return;

    const player = socket;
    const symbol = Object.entries(game.players).find(
      ([sym, s]) => s === player
    )?.[0];

    if (symbol !== game.turn || game.board[index] !== "") return;

    game.board[index] = symbol;

    // Kiểm tra thắng
    const check = checkWin(game.board, game.boardSize, index, symbol);

    if (check.win) {
      game.win = true;
      game.winner = symbol;
      game.winningCells = check.winningCells;

      const loser = symbol === "X" ? "O" : "X";
      const winnerName = game.players[symbol].playerName;
      const loserName = game.players[loser].playerName;

      // Lưu lịch sử
      await saveMatchHistory(game);
      
      // Send SSE notifications for game end
      sendNotification(winnerName, {
        type: "game_end",
        message: `Chúc mừng! Bạn đã thắng ${loserName}`,
        result: "win",
        opponent: loserName,
        timestamp: new Date().toISOString()
      });
      
      sendNotification(loserName, {
        type: "game_end",
        message: `Bạn đã thua ${winnerName}`,
        result: "lose",
        opponent: winnerName,
        timestamp: new Date().toISOString()
      });
      
    } else if (isBoardFull(game.board)) {
      // Hòa
      game.win = true;
      game.winner = null;
      game.winningCells = [];

      const players = Object.values(game.players);
      const playerNames = players.map((p) => p.playerName);

      // Lưu lịch sử (hòa)
      await saveMatchHistory(game);

      // Send SSE notifications for draw
      playerNames.forEach(playerName => {
        const opponent = playerNames.find(p => p !== playerName);
        sendNotification(playerName, {
          type: "game_end",
          message: `Trận đấu hòa với ${opponent}`,
          result: "draw",
          opponent: opponent,
          timestamp: new Date().toISOString()
        });
      });

    } else {
      game.turn = game.turn === "X" ? "O" : "X";
    }

    updateGame(game);
  });
});

function updateGame(game) {
  const data = {
    board: game.board,
    turn: game.turn,
    win: game.win,
    winner: game.winner,
    winningCells: game.winningCells,
  };
  Object.values(game.players).forEach((p) => p.emit("update", data));
}

function checkWin(board, size, index, symbol) {
  const directions = [
    { dx: 1, dy: 0 }, // ngang
    { dx: 0, dy: 1 }, // dọc
    { dx: 1, dy: 1 }, // chéo /
    { dx: 1, dy: -1 }, // chéo \
  ];

  const row = Math.floor(index / size);
  const col = index % size;

  for (const { dx, dy } of directions) {
    let count = 1;
    const cells = [index];

    for (let dir = -1; dir <= 1; dir += 2) {
      let r = row,
        c = col;
      while (true) {
        r += dy * dir;
        c += dx * dir;
        if (r < 0 || r >= size || c < 0 || c >= size) break;
        const i = r * size + c;
        if (board[i] === symbol) {
          count++;
          cells.push(i);
        } else break;
      }
    }

    if (count >= 5) {
      return { win: true, winningCells: cells };
    }
  }
  return { win: false };
}

function isBoardFull(board) {
  return board.every((cell) => cell !== "");
}

// Lưu lịch sử trận đấu
async function saveMatchHistory(game) {
  try {
    const player1Name = game.players.X.playerName;
    const player2Name = game.players.O.playerName;
    const winner = game.winner; // "X", "O", hoặc null (hòa)
    const winnerName = winner ? game.players[winner].playerName : null;
    
    await pool.query(
      `INSERT INTO match_history (player1, player2, winner, board_size) 
       VALUES (?, ?, ?, ?)`,
      [player1Name, player2Name, winnerName, game.boardSize]
    );
    console.log(`Match history saved: ${player1Name} vs ${player2Name}`);
  } catch (err) {
    console.error("Error saving match history:", err);
  }
}

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
