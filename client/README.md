# vCraft frontend

Yêu cầu Node.js 22 trở lên. Frontend hiện không cần file `.env` hay API key.

```powershell
cd D:\Vcraft\client
npm install
npm run dev
```

Mở `http://localhost:3001`. Vite chuyển các yêu cầu `/api` và `/uploads` sang backend ở `http://localhost:3000`. Đăng nhập và đăng ký cần backend chạy; các trang nội dung vẫn dùng dữ liệu mẫu.
