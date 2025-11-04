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

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,
  ssl: {
    rejectUnauthorized: true,
  },
});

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

      
    } else if (isBoardFull(game.board)) {
      // Hòa
      game.win = true;
      game.winner = null;
      game.winningCells = [];

      const players = Object.values(game.players);
      const playerNames = players.map((p) => p.playerName);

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

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
