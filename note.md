# Ghi chú tích hợp backend cho nhánh `fe/tuan-3`

Frontend tuần 3 đã nối theo hợp đồng trong `docs/openapi.yaml`. Backend hiện tại (`server/src/app.js`) mới đăng ký `/api/auth`, `/api/me`, `/api/images`. Các API dưới đây chưa có; khi nhận 404, giao diện hiển thị dữ liệu mẫu và ghi rõ đó là dữ liệu mẫu. Vì vậy chưa thể kiểm thử luồng báo giá và thông báo với dữ liệu thật.

## API cần hoàn thành

| Nhóm | Endpoint frontend đang gọi | Mục đích |
| --- | --- | --- |
| Danh mục | `GET /api/categories` | Chọn danh mục và đơn vị mặc định trong form. |
| Yêu cầu báo giá | `GET /api/quotes?status=...&limit=50&page=...`, `GET /api/quotes/{code}` | Danh sách lọc theo trạng thái, trang chi tiết. |
| Tạo và gửi | `POST /api/quotes`, `POST /api/quotes/{code}/send` | Tạo bản nháp rồi gửi; lệnh gửi có body `{ "version": number }`. |
| Chấp nhận giá chào | `POST /api/quotes/{code}/accept` | Body `{ "bidId": number, "version": number }`; cần trả 409 khi version đã cũ. |
| Thông báo | `GET /api/notifications?limit=50&page=...`, `GET /api/notifications/unread-count`, `POST /api/notifications/read-all`, `POST /api/notifications/{id}/read` | Trang thông báo và số trên chuông (frontend hỏi lại mỗi 30 giây). |
| Tin tức | `GET /api/news?limit=50&page=...`, `GET /api/news/{slug}` | Danh sách và chi tiết tin đã xuất bản. |

Frontend đã dùng `POST /api/images` để tải logo, sau đó gửi `imageIds` trong `POST /api/quotes`. Endpoint ảnh đã có trên backend.

## Quy ước dữ liệu cần khớp

- Các API trả `{ "data": ... }`; danh sách trả thêm `meta`. `limit` tối đa 50 theo OpenAPI.
- `GET /api/quotes/{code}` cần trả `version`, `status`, `bids`, `history` và `batches`. Danh sách giá chào dùng `id`, `workshop`, `unitPrice`, `totalPrice`, `deliveryDate`, `status`. `batches` cần mã lô (`code`) để mở trang truy xuất.
- Khi hai tab cùng chấp nhận một yêu cầu, tab gửi version cũ phải nhận HTTP 409. Frontend hiện thông báo **“Yêu cầu đã thay đổi, hãy tải lại.”** và cho tải lại dữ liệu.
- `GET /api/notifications/unread-count` trả `{ "data": { "count": number } }`. Mỗi thông báo có `id`, `type`, `title`, `link`, `readAt`, `createdAt`. Frontend nhận link dạng `/bao-gia/{code}`.
- Tạo giá chào của nghệ nhân cần tạo thông báo `BID_RECEIVED` cho chủ yêu cầu để số trên chuông tăng trong lần hỏi tiếp theo (tối đa khoảng 30 giây).
- Phiên đăng nhập dùng cookie. Các API yêu cầu đăng nhập cần trả 401 khi hết phiên; frontend sẽ chuyển sang trang đăng nhập.

## Các ca kiểm thử sau khi backend sẵn sàng

1. Đăng nhập khách, tạo yêu cầu, thoát giữa form rồi mở lại: nội dung và ảnh logo nháp còn trên cùng trình duyệt.
2. Nhập hạn chào giá sau hoặc bằng ngày cần hàng: form báo lỗi và chưa gửi request tạo yêu cầu.
3. Gửi yêu cầu, cho nghệ nhân chào giá qua Swagger UI: trong khoảng 30 giây số chuông của khách tăng; mở danh sách thông báo thấy mục mới.
4. Mở cùng một yêu cầu ở hai tab, chấp nhận giá chào ở tab 1 rồi tab 2: tab 2 nhận 409 và hiện thông báo tải lại, không trắng trang.
5. Kiểm tra danh sách yêu cầu theo từng trạng thái, bảng so sánh giá chào, tiến trình trạng thái và nhật ký các lô đã gắn.
6. Mở danh sách tin và chi tiết tin từ API thật.

Frontend trên nhánh này chưa được merge vào `main`.
