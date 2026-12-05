# WannaPlay Web Admin

Trang quản trị web (`Role: ADMIN`) kết nối trực tiếp với Backend API `http://103.173.154.88:3000/` dùng chung database với ứng dụng Android `WannaPlay`.

## Chức năng đã dựng sẵn
- **Đăng nhập Admin**: `POST /auth/signIn` với `role: "ADMIN"`
- **Dashboard tổng quan**: `GET /owner/dashboard` + tổng hợp `owner-profiles`, `user-profiles`, `facilities`, `fields`, `bookings`, `payments` (biểu đồ 7 ngày theo `Asia/Ho_Chi_Minh`)
- **Duyệt hồ sơ Chủ sân**: `GET/POST/PUT/DELETE /owner-profiles` (Duyệt `APPROVED` / Từ chối `REJECTED`)
- **Quản lý Người dùng**: `GET/POST/PUT/DELETE /user-profiles`
- **Quản lý Cơ sở & Sân con**: CRUD `facilities` & `fields`, đổi trạng thái sân `ACTIVE | INACTIVE | SUSPENDED` (`PATCH /fields/:field_id/status`), upload ảnh/QR (`POST /uploads/image`)
- **Quản lý Đặt sân**: Xem/lọc đơn, xác nhận (`CONFIRMED` + `PAID`/`PARTIALLY_PAID`), hủy đơn, xóa booking (`DELETE /bookings/:booking_id`)
- **Quản lý Thanh toán**: Xem danh sách/chi tiết `payments`, tạo giao dịch thủ công (`POST /payments/create`)
- **Thông báo hệ thống**: Xem danh sách, đánh dấu đã đọc, gửi thông báo (`POST /notifications/create`)

## Cách chạy trên máy
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

> **Lưu ý:** Khi chạy `npm run dev`, Vite proxy tự động chuyển mọi request `/api/*` sang `http://103.173.154.88:3000/*` nên trình duyệt **không bị chặn CORS**.

## Bạn cần chuẩn bị gì để đăng nhập & sử dụng?
1. **Có tài khoản `ADMIN` trong Database Backend** (vì `POST /auth/signUp` chỉ đăng ký `PLAYER`/`OWNER`).
2. Nếu build tĩnh (`npm run build`) để deploy lên domain khác không dùng Vite proxy, hãy **bật `cors()` trên server Express (`103.173.154.88:3000`)** và cấu hình `VITE_API_BASE_URL=http://103.173.154.88:3000` (hoặc chỉnh trong nút `Cấu hình API`).
