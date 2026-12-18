# Hệ Thống Gọi Món Tại Bàn (Node.js + Express + EJS + MySQL)

## Hướng dẫn cài đặt và chạy dự án

1. Mở XAMPP (hoặc MySQL Server) và tạo cơ sở dữ liệu bằng cách chạy file `database/schema.sql`.
2. Kiểm tra thông số kết nối database trong file `.env` (`DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`).
3. Mở Terminal tại thư mục dự án và cài đặt thư viện:
   ```bash
   npm install
   ```
4. Khởi chạy server:
   ```bash
   npm run dev
   ```
5. Truy cập trình duyệt:
   - Giao diện Khách hàng: `http://localhost:3000/`
   - Giao diện Nhân viên: `http://localhost:3000/staff`
