# MODULE SERVER

> 📘 *Sinh viên mô tả phần **server** tại đây. Điền đầy đủ theo framework và bài toán của nhóm.*
Server của dự án được xây dựng để xử lý ba nhiệm vụ chính: Quản lý tài khoản người dùng, Quản lý trạng thái game (phòng chờ/trận đấu), và Truyền thông tin theo thời gian thực (Real-time) giữa các người chơi.
---

## 🎯 MỤC TIÊU

Server chịu trách nhiệm:
- Quản lý Tài khoản (Account Management): Xử lý đăng ký (/signup) và đăng nhập (/login) bằng cách mã hóa mật khẩu (bcrypt) và lưu trữ thông tin trên TiDB Serverless.

- Truyền thông Real-time: Sử dụng Socket.IO để thiết lập kết nối liên tục, cho phép người chơi di chuyển quân cờ, nhận thông báo lượt chơi, và cập nhật trạng thái game ngay lập tức.

- Logic Game: Quản lý hàng chờ tìm trận (Matchmaking Queue), khởi tạo trận đấu, xử lý nước đi, và kiểm tra điều kiện thắng (5 quân liên tiếp).

- Phân phát File Tĩnh (Static Files): Phân phát giao diện người dùng (HTML, CSS, Client JS) cho trình duyệt.

---

## ⚙️ CÔNG NGHỆ SỬ DỤNG

| Thành phần | Công nghệ |
|------------|-----------|
| Ngôn ngữ | Node.js |
| Framework | Express.js |
| Database | TiDB Serverless(MySQL) |
| Thư viện chính |	Socket.IO |
| Bảo mật | Bcrypt.js |


---

## 🚀 HƯỚNG DẪN CHẠY

### Cài đặt
```bash
# chạy lệnh sau trong thư mục chứa package.json (mid-project-139002006/source/)

npm install

```
### Cấu hình Môi trường
```bash
#Tạo file .env trong thư mục source/server/ và điền thông tin kết nối TiDB Serverless:
# .env
# THÔNG TIN KẾT NỐI TỪ TIDB SERVERLESS
DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
DB_PORT=4000
DB_USER=47fVx2ravXVsuHK.root 
DB_PASSWORD=DFWHLkvoRfl56WIC
DB_NAME=test 
```

### Khởi động server
```bash
# Trong thư mục source/server/
node server.js
```

Server chạy tại: `http://localhost:3000`

---

## 🔗 API

| Endpoint | Method | Input | Output |
|----------|--------|-------|--------|
| `/signup` | POST | `{"username": "...", "password": "..."}`  | `{"success": true/false, "message": "..."}` |
| `/login` | POST | `{"username": "...", "password": "..."}` | `{"success": true/false, "message": "..."}` |
| `Socket.IO` | join | `{name: string, boardSize: number}` | `start`  |
| `Socket.IO` | move | `{gameId: string, index: number}` | `update`  |

> **Lưu ý:** Bổ sung các endpoint của nhóm vào bảng trên.

---

## 📦 CẤU TRÚC
```
server/
├── .env
├── package-lock.json
├── package.json
├── README.md
└── server.js
```

---

## 🧪 TEST
```bash
# Test API bằng curl
curl http://localhost:3000

# Dùng cURL (hoặc Postman) để test đăng ký:
curl -X POST http://localhost:3000/signup -H "Content-Type: application/json" -d '{"username": "testuser", "password": "password123"}'

# Dùng cURL (hoặc Postman) để test đăng nhập:
curl -X POST http://localhost:3000/login -H "Content-Type: application/json" -d '{"username": "testuser", "password": "password123"}'

```

---

## 📝 GHI CHÚ

- Port mặc định: **8080**
- Có thể thay đổi trong file `.env` hoặc config