# MODULE CLIENT

> 📘 *Sinh viên mô tả phần **client** tại đây. Điền đầy đủ theo framework và bài toán của nhóm.*

Phần client được xây dựng dưới dạng ứng dụng web, chịu trách nhiệm xử lý toàn bộ giao diện người dùng, quản lý trạng thái local (như tên người dùng đang đăng nhập), và giao tiếp hai chiều với Server thông qua các API HTTP và WebSocket.

---

## 🎯 MỤC TIÊU

Client chịu trách nhiệm:
- Giao diện người dùng (UI): Hiển thị các form Đăng nhập/Đăng ký, Menu chọn kích thước bàn cờ (10x10, 15x15, 20x20), và Giao diện Game (bàn cờ).
- Quản lý phiên (Session Management): Xử lý việc đăng nhập, đăng ký thông qua Fetch API (gửi HTTP POST request) và lưu trữ trạng thái đăng nhập (tên người dùng) cục bộ bằng localStorage.
- Tương tác Real-time: Sử dụng Socket.IO để gửi nước đi (move) và nhận cập nhật trạng thái game (update, start) từ Server ngay lập tức.
- Logic Giao diện: Cập nhật hiển thị lượt chơi, thông báo thắng/thua/hòa, và tô màu các ô chiến thắng.
- Tạo Bàn cờ Động: Xây dựng bàn cờ (Grid CSS) dựa trên kích thước được chọn.

---

## ⚙️ CÔNG NGHỆ SỬ DỤNG

| Thành phần | Công nghệ |
|------------|-----------|
| Ngôn ngữ | Node.js, HTML5, CSS3 |
| Thư viện chính | Fetch API |
| Giao thức | WebSocket (qua Socket.IO Client) |
| Quản lý trạng thái | localStorage |

---

## 🚀 HƯỚNG DẪN CHẠY

### Cài đặt
```bash

# Không cần cài đặt gì thêm ngoài các thư viện đã được tải bởi npm install ở phía Server. Hoặc nếu đọc phần này trước thì chạy:

npm install

```

### Chạy chương trình
```bash
# Đảm bảo Server Node.js đã được khởi động và chạy tại cổng 3000.

# Mở trình duyệt web.

# Truy cập vào địa chỉ: http://localhost:3000
```

### Cấu hình (nếu cần)
- Server URL: `http://localhost:3000`
- Có thể thay đổi trong file `config.js` hoặc `.env`

---

## 📦 CẤU TRÚC
```
client/
├── client.js
├── index.html
├── README.md
└── style.css
```

---

## 💡 SỬ DỤNG
```bash
# Truy cập: Người dùng truy cập http://localhost:3000.

# Đăng nhập/Đăng ký: Nhập thông tin và sử dụng các nút tương ứng để gọi API /login hoặc /signup. Tên người dùng được lưu vào localStorage.

# Vào Game: Chọn kích thước bàn cờ (ví dụ: 15x15) và nhấn "Chơi". Client gửi sự kiện join qua Socket.IO.

# Chơi Game: Khi nhận được sự kiện start, bàn cờ được tạo. Người chơi nhấn vào ô để gửi sự kiện move cho Server.

```

---

## 📝 GHI CHÚ

- Mặc định kết nối đến `localhost:3000`