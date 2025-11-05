# 🚀 Hướng dẫn Deploy lên Render (Hosting Miễn Phí)

## ✅ Bước 1: Chuẩn bị Code

### 1.1. Commit và Push code lên GitHub

```powershell
cd 'd:\bclaptrinhmang\mid-project-139002006'

# Add tất cả files
git add .

# Commit với message
git commit -m "Add match history feature and deployment config"

# Push lên GitHub
git push origin main
```

Nếu chưa có git remote, chạy:
```powershell
git remote add origin https://github.com/jnp2018/mid-project-139002006.git
git branch -M main
git push -u origin main
```

---

## ✅ Bước 2: Deploy lên Render

### 2.1. Tạo tài khoản Render
1. Truy cập: https://render.com
2. Nhấn **Get Started for Free**
3. Đăng ký bằng GitHub account (khuyến nghị)

### 2.2. Tạo Web Service
1. Sau khi đăng nhập, nhấn **New +** (góc trên bên phải)
2. Chọn **Web Service**
3. **Connect GitHub account** (nếu chưa)
4. Chọn repository: `mid-project-139002006`
5. Nhấn **Connect**

### 2.3. Cấu hình Service

Điền các thông tin sau:

| Field | Value |
|-------|-------|
| **Name** | `caro-game-139002006` (hoặc tên bạn muốn) |
| **Region** | `Singapore` (gần Việt Nam nhất) |
| **Branch** | `main` |
| **Root Directory** | *(để trống)* |
| **Runtime** | `Node` |
| **Build Command** | `cd source/server && npm install` |
| **Start Command** | `cd source/server && npm start` |
| **Instance Type** | **Free** |

### 2.4. Thêm Environment Variables

Scroll xuống phần **Environment Variables**, nhấn **Add Environment Variable** và thêm:

```
DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
DB_PORT=4000
DB_USER=47fVx2ravXVsuHK.root
DB_PASSWORD=DFWHLkvoRfl56WIC
DB_NAME=test
NODE_ENV=production
```

### 2.5. Deploy
1. Nhấn **Create Web Service** ở cuối trang
2. Đợi 5-10 phút để Render build và deploy
3. Theo dõi logs để xem quá trình deploy

---

## ✅ Bước 3: Lấy URL Online

Sau khi deploy thành công, Render sẽ cung cấp URL dạng:

```
https://caro-game-139002006.onrender.com
```

**Chia sẻ URL này cho bạn bè để chơi online!** 🎮

---

## 🔧 Cập nhật Code Sau Deploy

Mỗi khi bạn sửa code và push lên GitHub, Render sẽ tự động deploy lại:

```powershell
git add .
git commit -m "Update feature"
git push origin main
```

Render sẽ tự động detect và redeploy (mất ~3-5 phút).

---

## ⚠️ Lưu ý về Render Free Plan

### Ưu điểm:
✅ Miễn phí hoàn toàn  
✅ URL cố định (không đổi)  
✅ Auto deploy khi push code  
✅ Hỗ trợ WebSocket (Socket.IO)  
✅ SSL/HTTPS tự động  

### Hạn chế:
❌ Server **tắt sau 15 phút không hoạt động**  
❌ Khởi động lại mất **30-60 giây** khi có người truy cập  
❌ Giới hạn **750 giờ/tháng** (đủ dùng)  

**Tip:** Để server không tắt, dùng service như **UptimeRobot** (miễn phí) ping URL mỗi 5 phút.

---

## 🆘 Troubleshooting

### Lỗi: "Build failed"
1. Kiểm tra logs trong Render dashboard
2. Đảm bảo file `source/server/package.json` có đầy đủ dependencies
3. Kiểm tra `node` version (cần >= 18)

### Lỗi: "Application failed to respond"
1. Kiểm tra Environment Variables đã thêm đúng chưa
2. Kiểm tra Start Command: `cd source/server && npm start`
3. Xem logs để tìm lỗi cụ thể

### Lỗi: "Cannot connect to database"
1. Kiểm tra TiDB credentials trong Environment Variables
2. Đảm bảo TiDB cluster đang chạy
3. Whitelist Render IP (hoặc allow all IPs) trong TiDB

### Server chậm khi truy cập lần đầu
- Đây là hành vi bình thường của Free plan
- Server đang "ngủ" và cần ~30-60s để khởi động
- Sau khi khởi động, hoạt động bình thường

---

## 🎯 Kết quả

Sau khi hoàn tất, bạn sẽ có:

✅ **URL online cố định**: `https://caro-game-139002006.onrender.com`  
✅ **Chơi qua Internet** với bạn bè mọi nơi  
✅ **Tự động deploy** khi push code mới  
✅ **Lưu lịch sử** trận đấu trên database  
✅ **Miễn phí 100%**  

---

## 📱 Chia sẻ với bạn bè

Gửi link này cho bạn bè:
```
https://caro-game-139002006.onrender.com
```

Hướng dẫn họ:
1. Mở link
2. Đăng ký tài khoản
3. Chọn kích thước bàn cờ
4. Nhấn "Chơi"
5. Đợi đối thủ (bạn) cũng nhấn "Chơi" với cùng kích thước

Chúc vui vẻ! 🎮
