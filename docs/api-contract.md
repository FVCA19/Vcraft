# vCraft – Hợp đồng API


## Quy ước chung

Backend là Express, mọi endpoint nằm dưới `/api` và chạy cùng origin với frontend. Frontend luôn gọi đường dẫn tương đối (`fetch('/api/...')`). Chi tiết từng trường nằm trong file `openapi.yaml` đi kèm; doc này liệt kê endpoint, quyền gọi và các quy tắc chung.

### Định dạng dữ liệu

- JSON UTF-8, tên trường camelCase (`unitPrice`, `biddingClosesAt`), dù cột trong CSDL là snake\_case. ORM lo việc chuyển đổi.
- Ngày: `YYYY-MM-DD`. Thời điểm: ISO 8601 có múi giờ (`2026-12-09T03:16:00+07:00`).
- Tiền VND: số nguyên (`120000`). Số lượng và chiều dài: số thập phân.
- Trong URL, tài nguyên được gọi bằng `slug` hoặc `code`. Trong body, khóa ngoại dùng `id` số (`categoryId`, `batchId`).

### Response

Thành công trả về `{ "data": … }`. Danh sách có thêm `meta`:

```json
{
  "data": [ { "slug": "khan-lua-van-chu-tho", "name": "Khăn lụa vân chữ Thọ" } ],
  "meta": { "page": 1, "limit": 20, "total": 135 }
}
```

Lỗi luôn có cùng một dạng. `details` chỉ có khi lỗi validate, để frontend hiện lỗi ngay dưới từng ô nhập:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Dữ liệu không hợp lệ",
    "details": [ { "field": "unitPrice", "message": "Phải lớn hơn 0" } ]
  }
}
```

| Mã HTTP | Khi nào |
| --- | --- |
| 200 / 201 / 204 | Thành công / đã tạo / thành công không có nội dung |
| 400 | Dữ liệu không hợp lệ (`VALIDATION_FAILED`) |
| 401 | Chưa đăng nhập hoặc phiên hết hạn |
| 403 | Đăng nhập rồi nhưng sai vai trò, hoặc chưa đổi mật khẩu tạm |
| 404 | Không tồn tại, hoặc thuộc về người khác (trả 404 thay vì 403 để không lộ dữ liệu) |
| 409 | Sai trạng thái hoặc xung đột khóa bản ghi (xem mã lỗi nghiệp vụ ở cuối) |
| 413 / 415 | Ảnh quá lớn / sai định dạng ảnh |

### Phân trang, lọc, sắp xếp

`?page=1&limit=20` (mặc định 20, tối đa 50). Sắp xếp `?sort=newest`, `price_asc`, `price_desc`. Tìm kiếm `?q=`.

### Xác thực và quyền

Phiên lưu ở server (`express-session` + `@quixo3/prisma-session-store`), trình duyệt giữ cookie `httpOnly` tên `vcraft.sid`. Frontend không đọc cookie; khi tải app thì gọi `GET /api/auth/me` để biết ai đang đăng nhập.

Cột "Quyền" trong các bảng dưới dùng các nhãn: **Công khai** (không cần đăng nhập), **Đăng nhập** (mọi vai trò), **Khách** (`BUYER`), **Nghệ nhân** (`ARTISAN` có `status = ACTIVE`), **Admin**. Mọi kiểm tra quyền làm ở middleware backend, không chỉ ẩn nút trên giao diện.

### Upload ảnh

Upload là bước riêng: gửi `multipart/form-data` tới `POST /api/images` (trường `files`, tối đa 10 file, mỗi file ≤ 10 MB, JPEG/PNG/WebP), nhận về danh sách `imageId` kèm URL các biến thể. Sau đó gửi các `imageId` trong JSON của sản phẩm, mốc nhật ký, xưởng…

## Xác thực và tài khoản

Chỉ khách (`BUYER`) tự đăng ký trên web. Tài khoản nghệ nhân do Admin cấp: Admin gặp hộ ngoài đời, kiểm tra giấy tờ, rồi tạo tài khoản kèm xưởng bằng `POST /api/admin/artisans` (Đề mục 3: Admin "kiểm duyệt và cấp tài khoản"). Máy chủ tự sinh mật khẩu tạm, chỉ trả về một lần để Admin ghi ra giấy đưa cho hộ.

Tài khoản có `mustChangePassword: true` (vừa được cấp hoặc vừa được Admin cấp lại mật khẩu) chỉ gọi được `GET /api/auth/me`, `POST /api/auth/logout` và `POST /api/me/password`; mọi API khác trả 403 `PASSWORD_CHANGE_REQUIRED`. Việc chặn làm ở middleware `requireAuth`, không chỉ trên giao diện. Đổi mật khẩu xong thì cờ tự tắt.

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Công khai | Tạo tài khoản `BUYER` (ACTIVE ngay), tạo phiên |
| POST | `/api/auth/login` | Công khai | Đăng nhập bằng email và mật khẩu |
| POST | `/api/auth/logout` | Đăng nhập | Xóa phiên, trả 204 |
| GET | `/api/auth/me` | Đăng nhập | Người đang đăng nhập; 401 nếu chưa |
| PATCH | `/api/me` | Đăng nhập | Sửa `fullName`, `phone`, `avatarImageId` |
| POST | `/api/me/password` | Đăng nhập | Đổi mật khẩu; tắt `mustChangePassword`; xóa mọi phiên khác của người đó |

Quy tắc validate: email đúng định dạng và chưa dùng (`EMAIL_TAKEN`); mật khẩu ≥ 8 ký tự, có cả chữ và số; `register` luôn tạo `BUYER`, không cần gửi `role` (nếu gửi thì chỉ nhận `"BUYER"`); Admin được tạo bằng script seed, nghệ nhân do Admin cấp. Mật khẩu mới ở `POST /api/me/password` phải khác mật khẩu hiện tại. Đăng nhập sai trả `INVALID_CREDENTIALS` cho cả hai trường hợp sai email và sai mật khẩu, để không lộ email nào đã đăng ký.

Dạng người dùng trả về từ `/api/auth/me`:

```json
{
  "data": {
    "id": 12, "email": "lan@example.com", "fullName": "Nguyễn Thị Lan",
    "role": "ARTISAN", "status": "ACTIVE", "mustChangePassword": false,
    "avatarUrl": "/uploads/2026/12/a1b2_thumb.webp",
    "workshop": { "id": 4, "slug": "xuong-lua-nguyen-gia", "name": "Xưởng lụa Nguyễn Gia" }
  }
}
```

`workshop` chỉ có với nghệ nhân. Khi `mustChangePassword` là `true`, frontend chuyển thẳng tới trang đổi mật khẩu. Không bao giờ trả `passwordHash`.

## Ảnh, danh mục, xưởng và bản đồ

Mọi URL ảnh trả về là đường dẫn tương đối (`/uploads/...`), không chứa IP, nên đổi mạng không làm hỏng ảnh. Xưởng của nghệ nhân bị khóa (`LOCKED`) không xuất hiện ở các endpoint công khai.

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| POST | `/api/images` | Đăng nhập | Upload 1–10 ảnh; backend sinh 3 biến thể WebP, trả về `id` và URL từng biến thể |
| DELETE | `/api/images/:id` | Người upload | Xóa ảnh chưa gắn vào đâu; đang dùng thì `IMAGE_IN_USE` |
| GET | `/api/categories` | Công khai | Toàn bộ danh mục, đã sắp theo `sortOrder` |
| GET | `/api/workshops` | Công khai | Danh sách xưởng; lọc `q`, `category` (slug), `openForVisit=true`; có phân trang |
| GET | `/api/workshops/map` | Công khai | Dữ liệu gọn cho ghim bản đồ, không phân trang |
| GET | `/api/workshops/:slug` | Công khai | Hồ sơ đầy đủ: câu chuyện, ảnh, chứng nhận, danh mục. Sản phẩm lấy riêng qua `/api/products?workshop=:slug` |
| GET | `/api/artisan/workshop` | Nghệ nhân | Xưởng của mình, kèm cả trường chưa công khai |
| PATCH | `/api/artisan/workshop` | Nghệ nhân | Sửa thông tin, tọa độ, `isOpenForVisit`, `categoryIds`, `coverImageId` |
| PUT | `/api/artisan/workshop/images` | Nghệ nhân | Thay cả thư viện ảnh bằng mảng `[{ imageId, caption }]` theo đúng thứ tự hiển thị |
| POST | `/api/artisan/certificates` | Nghệ nhân | Thêm chứng nhận |
| PATCH, DELETE | `/api/artisan/certificates/:id` | Nghệ nhân | Sửa, xóa chứng nhận |

`slug` của xưởng sinh một lần lúc Admin cấp tài khoản và không đổi khi sửa tên, để link cũ không bị hỏng. Thay cả thư viện ảnh bằng một lần `PUT` giúp frontend làm kéo thả sắp xếp đơn giản.

Dữ liệu ghim bản đồ (`GET /api/workshops/map`):

```json
{
  "data": [
    {
      "slug": "xuong-lua-nguyen-gia", "name": "Xưởng lụa Nguyễn Gia",
      "tagline": "Ba đời dệt lụa vân", "lat": 20.9781, "lng": 105.7752,
      "isOpenForVisit": true, "visitHours": "8:00–17:00, thứ 2–thứ 7",
      "thumbUrl": "/uploads/2026/12/c3d4_thumb.webp"
    }
  ]
}
```

Tọa độ trong ví dụ chỉ để minh họa; dữ liệu mẫu nên lấy tọa độ thật từ OpenStreetMap.

## Sản phẩm

Endpoint công khai chỉ trả sản phẩm `PUBLISHED`. Danh sách trả dạng gọn (ảnh 400 px, không có mô tả) để lưới hàng trăm sản phẩm vẫn tải nhanh.

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| GET | `/api/products` | Công khai | Lọc `q`, `category`, `workshop` (slug), `color`, `material`, `minPrice`, `maxPrice`; `sort`; phân trang |
| GET | `/api/products/facets` | Công khai | Các giá trị có sẵn để đổ vào bộ lọc: màu, chất liệu, hoa văn, khoảng giá |
| GET | `/api/products/:slug` | Công khai | Chi tiết: ảnh, thông tin, xưởng, lô (kèm `code` để link sang trang QR), sản phẩm cùng lô |
| GET | `/api/artisan/products` | Nghệ nhân | Sản phẩm của xưởng mình, mọi trạng thái; lọc `status` |
| POST | `/api/artisan/products` | Nghệ nhân | Tạo sản phẩm, mặc định `DRAFT` |
| GET | `/api/artisan/products/:id` | Nghệ nhân | Chi tiết để đổ vào form sửa |
| PATCH | `/api/artisan/products/:id` | Nghệ nhân | Sửa thông tin, `imageIds` (theo thứ tự), đổi `status` |
| DELETE | `/api/artisan/products/:id` | Nghệ nhân | Chỉ xóa được bản `DRAFT`; sản phẩm đã đăng thì chuyển `HIDDEN` |

Chuyển sang `PUBLISHED` cần `batchId` trỏ tới một lô của cùng xưởng và có ít nhất một mốc nhật ký; thiếu thì trả `PRODUCT_NEEDS_BATCH`. Sản phẩm đã đăng (`PUBLISHED` hoặc `HIDDEN`) không quay về `DRAFT` được (trả `VALIDATION_FAILED` ở ô `status`), và `DELETE` sản phẩm đó trả `PRODUCT_NOT_DRAFT`: muốn gỡ khỏi trang công khai thì chuyển `HIDDEN`, để sản phẩm từng trưng bày không bị xóa cứng. `slug` được backend sinh từ tên (bỏ dấu, thêm số nếu trùng), frontend không gửi lên.

Body tạo sản phẩm:

```json
{
  "name": "Khăn lụa vân chữ Thọ", "categoryId": 2, "batchId": 17,
  "description": "Khăn vuông 90 × 90 cm, dệt trên khung Jacquard…",
  "material": "Lụa vân", "pattern": "Chữ Thọ", "color": "Ngà",
  "price": 450000, "unit": "CHIEC", "stockQty": 40, "isUnique": false,
  "coverImageId": 101, "imageIds": [101, 102, 103]
}
```

`coverImageId` phải nằm trong `imageIds`. Bộ lọc giá nhận `minPrice` ≤ `maxPrice`, ngược lại trả `VALIDATION_FAILED`.

## Lô, nhật ký và trang QR

Trang QR của frontend (`/lo/:code`) chỉ cần gọi một endpoint: `GET /api/batches/:code`. Ảnh QR do backend sinh, mã hóa URL `<BASE_URL>/lo/:code`; `BASE_URL` lấy từ `.env`, nếu trống thì dùng IP LAN mà server tự tìm lúc khởi động.

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| GET | `/api/batches/:code` | Công khai | Dữ liệu trang QR: lô, xưởng, các mốc kèm ảnh, sản phẩm cùng lô |
| GET | `/api/batches/:code/qr` | Công khai | Ảnh QR (`?format=png` hoặc `svg`, `?size=512`), không phải JSON |
| GET | `/api/batches/stages` | Công khai | Danh sách công đoạn gợi ý kèm tiêu đề mặc định, để form tự điền |
| GET | `/api/artisan/batches` | Nghệ nhân | Lô của xưởng mình; lọc `status` |
| POST | `/api/artisan/batches` | Nghệ nhân | Tạo lô, backend sinh `code` ngẫu nhiên |
| GET | `/api/artisan/batches/:code` | Nghệ nhân | Chi tiết lô kèm mốc, để sửa |
| GET | `/api/artisan/batches/:code/template` | Nghệ nhân | Dữ liệu điền sẵn cho nút "Tạo lô từ lô cũ": tên, chất liệu, hoa văn, câu chuyện, danh sách công đoạn (không ngày, không ảnh). Không tạo gì trong CSDL |
| PATCH | `/api/artisan/batches/:code` | Nghệ nhân | Sửa thông tin lô đang `IN_PROGRESS` |
| POST | `/api/artisan/batches/:code/milestones` | Nghệ nhân | Thêm mốc: `stage`, `title`, `description`, `happenedOn`, `imageIds` |
| PATCH, DELETE | `/api/artisan/batches/:code/milestones/:id` | Nghệ nhân | Sửa, xóa mốc |
| PUT | `/api/artisan/batches/:code/milestones/order` | Nghệ nhân | Sắp lại thứ tự bằng mảng `ids` |
| POST | `/api/artisan/batches/:code/complete` | Nghệ nhân | Hoàn thành lô với `completedOn`; từ đây lô và các mốc bị khóa |

Mọi thao tác sửa trên lô `COMPLETED` trả `BATCH_LOCKED`. Hoàn thành lô mà chưa có mốc nào kèm ảnh trả `BATCH_INCOMPLETE`. `happenedOn` phải nằm trong khoảng từ `startedOn` của lô đến hôm nay.

Dữ liệu trang QR (`GET /api/batches/VP-7K3Q9A`), rút gọn:

```json
{
  "data": {
    "code": "VP-7K3Q9A", "name": "Cây lụa vân chữ Thọ, màu ngà",
    "status": "COMPLETED", "startedOn": "2026-10-02", "completedOn": "2026-10-28",
    "lengthM": 32, "story": "Cây lụa này được dệt từ tơ tằm…",
    "workshop": { "slug": "xuong-lua-nguyen-gia", "name": "Xưởng lụa Nguyễn Gia" },
    "milestones": [
      {
        "id": 81, "stage": "NHUOM_SOI", "title": "Nhuộm sợi", "happenedOn": "2026-10-06",
        "description": "Nhuộm màu ngà…",
        "images": [ { "thumbUrl": "/uploads/…_thumb.webp", "largeUrl": "/uploads/…_large.webp" } ]
      }
    ],
    "products": [ { "slug": "khan-lua-van-chu-tho", "name": "Khăn lụa vân chữ Thọ", "thumbUrl": "…" } ]
  }
}
```

## Báo giá

Mọi hành động đổi trạng thái là một `POST` riêng (không dùng `PATCH status`), và phải gửi kèm `version` mà frontend đang giữ. Sai `version` trả 409 `QUOTE_VERSION_CONFLICT`; frontend báo "Yêu cầu đã thay đổi" và tải lại. Giá chào là đấu giá kín: mỗi hộ chỉ thấy giá của mình.

### Endpoint

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| GET | `/api/quotes` | Khách | Yêu cầu của mình; lọc `status` |
| POST | `/api/quotes` | Khách | Tạo yêu cầu `DRAFT`, kèm `imageIds` đính kèm |
| PATCH, DELETE | `/api/quotes/:code` | Khách | Sửa hoặc xóa, chỉ khi còn `DRAFT` |
| GET | `/api/quotes/:code` | Khách chủ, nghệ nhân, Admin | Chi tiết; nội dung khác nhau theo vai trò (bảng dưới) |
| POST | `/api/quotes/:code/send` | Khách | `DRAFT → SENT`; gửi thông báo cho các xưởng cùng danh mục |
| POST | `/api/quotes/:code/accept` | Khách | `BIDDING → ACCEPTED` với `bidId`, `version` |
| POST | `/api/quotes/:code/cancel` | Khách | Hủy từ `DRAFT`, `SENT`, `BIDDING`; bắt buộc `reason` |
| POST | `/api/quotes/:code/confirm-delivery` | Khách | `IN_PRODUCTION → DELIVERED` |
| GET | `/api/artisan/quotes/open` | Nghệ nhân | Yêu cầu `SENT`/`BIDDING` còn hạn; yêu cầu cùng danh mục xưởng được xếp trước (`matchesMyCategories: true`) |
| GET | `/api/artisan/quotes` | Nghệ nhân | Các yêu cầu mình đã chào giá, kèm trạng thái giá chào của mình |
| PUT | `/api/quotes/:code/my-bid` | Nghệ nhân | Tạo hoặc sửa giá chào: `unitPrice`, `deliveryDate`, `note`. Giá chào đầu tiên chuyển yêu cầu sang `BIDDING` |
| DELETE | `/api/quotes/:code/my-bid` | Nghệ nhân | Rút giá chào (`WITHDRAWN`) |
| POST | `/api/quotes/:code/start-production` | Hộ thắng | `ACCEPTED → IN_PRODUCTION` |
| POST | `/api/quotes/:code/batches` | Hộ thắng | Gắn lô bằng `batchId`, chỉ khi `IN_PRODUCTION` |
| DELETE | `/api/quotes/:code/batches/:batchCode` | Hộ thắng | Gỡ lô, chỉ khi `IN_PRODUCTION` |

Tác vụ định kỳ (ví dụ `node-cron` mỗi 5 phút) chuyển các yêu cầu `SENT` đã quá `biddingClosesAt` sang `CANCELLED`. Không có endpoint cho việc này.

### Ai thấy gì ở `GET /api/quotes/:code`

| Người xem | Thấy được | Không thấy |
| --- | --- | --- |
| Khách chủ yêu cầu | Toàn bộ yêu cầu, mọi giá chào kèm tóm tắt xưởng, lịch sử trạng thái, các lô đã gắn | — |
| Nghệ nhân, khi yêu cầu đang `SENT`/`BIDDING` | Nội dung yêu cầu, tên khách, `myBid` | Giá chào và số giá chào của hộ khác; SĐT, email khách |
| Hộ thắng, từ `ACCEPTED` | Như trên, thêm SĐT, email, địa chỉ giao hàng của khách, các lô đã gắn | Giá chào của hộ khác |
| Hộ đã chào nhưng thua | Nội dung yêu cầu, `myBid` với trạng thái `REJECTED` | Ai thắng, giá thắng |
| Nghệ nhân khác, sau khi đã `ACCEPTED` | — | Trả 404 |
| Admin | Mọi thứ, chỉ đọc | — |

Yêu cầu `DRAFT` chỉ khách chủ thấy. Việc ẩn này làm ở tầng service khi dựng response, không phải ẩn trên giao diện.

### Ví dụ: khách chấp nhận một giá chào

```http
POST /api/quotes/BG-2026-0042/accept
Content-Type: application/json

{ "bidId": 57, "version": 3 }
```

Thành công trả 200 với yêu cầu mới (`status: "ACCEPTED"`, `version: 4`, `acceptedBidId: 57`). Nếu tab khác vừa hủy hoặc vừa chấp nhận trước:

```json
{
  "error": {
    "code": "QUOTE_VERSION_CONFLICT",
    "message": "Yêu cầu đã thay đổi, vui lòng tải lại.",
    "current": { "status": "ACCEPTED", "version": 4 }
  }
}
```

`deliveryDate` của giá chào phải từ hôm nay trở đi. Nếu muộn hơn `neededBy` của yêu cầu thì vẫn hợp lệ, nhưng frontend hiển thị cảnh báo cho cả hai phía.

## Tin tức, thông báo và Admin

Frontend gọi `GET /api/notifications/unread-count` mỗi 30 giây để cập nhật số trên chuông, không cần WebSocket. Endpoint `/api/admin/*` chỉ Admin gọi được.

| Method | Endpoint | Quyền | Mô tả |
| --- | --- | --- | --- |
| GET | `/api/news` | Công khai | Tin `PUBLISHED`, tin ghim lên đầu; lọc `type`; phân trang |
| GET | `/api/news/:slug` | Công khai | Chi tiết tin |
| GET | `/api/notifications` | Đăng nhập | Thông báo của mình, mới nhất trước; `unreadOnly=true` |
| GET | `/api/notifications/unread-count` | Đăng nhập | `{ "data": { "count": 3 } }` |
| POST | `/api/notifications/:id/read` | Đăng nhập | Đánh dấu đã đọc |
| POST | `/api/notifications/read-all` | Đăng nhập | Đánh dấu tất cả đã đọc |
| GET | `/api/admin/stats` | Admin | Số xưởng, số tài khoản theo vai trò, yêu cầu báo giá theo trạng thái |
| POST | `/api/admin/artisans` | Admin | Cấp tài khoản nghệ nhân: tạo user `ARTISAN` (`ACTIVE`, `mustChangePassword: true`) và xưởng trong một transaction; trả mật khẩu tạm một lần |
| GET | `/api/admin/users` | Admin | Lọc `role`, `status`, `q` |
| PATCH | `/api/admin/users/:id/status` | Admin | Khóa (`LOCKED`) hoặc mở lại (`ACTIVE`); khóa thì xóa mọi phiên của người đó |
| POST | `/api/admin/users/:id/reset-password` | Admin | Cấp lại mật khẩu tạm khi người dùng quên (không có email khôi phục); bật `mustChangePassword`, xóa mọi phiên của người đó |
| GET | `/api/admin/quotes` | Admin | Danh sách yêu cầu báo giá, chỉ đọc |
| GET, POST | `/api/admin/news` | Admin | Danh sách mọi trạng thái; tạo tin |
| PATCH, DELETE | `/api/admin/news/:id` | Admin | Sửa, đăng, ẩn; chỉ xóa được tin `DRAFT` |
| POST | `/api/admin/categories` | Admin | Thêm danh mục |
| PATCH | `/api/admin/categories/:id` | Admin | Sửa danh mục |

Tin tức: tin mới tạo mặc định `DRAFT` nếu không gửi `status`. `slug` được backend sinh từ tiêu đề một lần lúc tạo (trùng thì thêm `-2`), không đổi khi sửa tiêu đề, frontend không gửi lên. `publishedAt` ghi ở lần đầu chuyển sang `PUBLISHED`; ẩn rồi đăng lại vẫn giữ ngày cũ. Tin đã đăng (`PUBLISHED` hoặc `HIDDEN`) không quay về `DRAFT` được (trả `VALIDATION_FAILED` ở ô `status`), và `DELETE` tin đó trả `NEWS_NOT_DRAFT`: muốn gỡ thì chuyển `HIDDEN`. `coverImageId` phải là ảnh do chính Admin đó tải lên (sai thì `VALIDATION_FAILED` ở ô `coverImageId`). `GET /api/admin/news` trả `NewsDetail` mọi trạng thái, lọc `status`, sắp xếp như trang công khai.

Admin không tự khóa chính mình (`CANNOT_LOCK_SELF`) và không cấp lại mật khẩu cho tài khoản Admin (trả 404; Admin tự đổi bằng `POST /api/me/password`).

Cấp tài khoản nghệ nhân (`POST /api/admin/artisans`):

```json
{
  "email": "lan@example.com", "fullName": "Nguyễn Thị Lan", "phone": "0912345678",
  "workshopName": "Xưởng lụa Nguyễn Gia", "address": "Số 12, ngõ 8, Phố Lụa, Vạn Phúc",
  "categoryIds": [1, 2], "lat": 20.9792, "lng": 105.7736
}
```

`phone`, `categoryIds`, `lat`, `lng` không bắt buộc; thiếu tọa độ thì xưởng đặt tạm ở trung tâm làng (20.9805, 105.7750) để nghệ nhân tự chỉnh trên bản đồ sau. Máy chủ sinh `slug` của xưởng từ `workshopName` (bỏ dấu, thêm số nếu trùng). Trả 201:

```json
{
  "data": {
    "user": { "id": 31, "email": "lan@example.com", "fullName": "Nguyễn Thị Lan", "role": "ARTISAN", "status": "ACTIVE", "mustChangePassword": true },
    "workshop": { "id": 12, "slug": "xuong-lua-nguyen-gia", "name": "Xưởng lụa Nguyễn Gia" },
    "temporaryPassword": "k7Qm-4xTp-9wRb"
  }
}
```

`temporaryPassword` chỉ xuất hiện trong response này (và trong `reset-password`, dạng `{ "data": { "temporaryPassword": "…" } }`). CSDL chỉ lưu bản băm bcrypt, nên mất giấy thì Admin cấp lại mật khẩu mới, không xem lại được mật khẩu cũ.

Nội dung tin tức lưu dạng Markdown; frontend hiển thị qua thư viện có lọc XSS.

## Mã lỗi và phân công

Frontend xử lý lỗi theo `error.code`, không theo nội dung `message`, nên đổi câu chữ không làm hỏng giao diện.

### Mã lỗi

| Mã | HTTP | Khi nào |
| --- | --- | --- |
| `VALIDATION_FAILED` | 400 | Dữ liệu sai; có `details` theo từng trường |
| `UNAUTHENTICATED` | 401 | Chưa đăng nhập hoặc phiên hết hạn |
| `INVALID_CREDENTIALS` | 401 | Sai email hoặc mật khẩu |
| `FORBIDDEN` | 403 | Sai vai trò |
| `PASSWORD_CHANGE_REQUIRED` | 403 | Tài khoản đang dùng mật khẩu tạm gọi API khác ngoài `auth/me`, `auth/logout`, `me/password` |
| `ACCOUNT_LOCKED` | 403 | Tài khoản bị khóa |
| `NOT_FOUND` | 404 | Không tồn tại hoặc không phải của mình |
| `EMAIL_TAKEN` | 409 | Email đã được dùng |
| `IMAGE_TOO_LARGE` | 413 | Ảnh trên 10 MB |
| `IMAGE_TYPE_NOT_ALLOWED` | 415 | Không phải JPEG, PNG, WebP |
| `IMAGE_IN_USE` | 409 | Xóa ảnh đang được dùng |
| `PRODUCT_NEEDS_BATCH` | 409 | Đăng sản phẩm chưa có lô hợp lệ |
| `PRODUCT_NOT_DRAFT` | 409 | Xóa sản phẩm đã đăng hoặc đã ẩn (chỉ xóa được `DRAFT`; còn lại thì chuyển `HIDDEN`) |
| `NEWS_NOT_DRAFT` | 409 | Xóa tin đã đăng hoặc đã ẩn (chỉ xóa được `DRAFT`; muốn gỡ thì chuyển `HIDDEN`) |
| `BATCH_LOCKED` | 409 | Sửa lô đã hoàn thành |
| `BATCH_INCOMPLETE` | 409 | Hoàn thành lô khi chưa có mốc kèm ảnh |
| `QUOTE_INVALID_STATE` | 409 | Hành động không hợp lệ với trạng thái hiện tại |
| `QUOTE_VERSION_CONFLICT` | 409 | `version` gửi lên đã cũ; có `current` |
| `BIDDING_CLOSED` | 409 | Chào, sửa, rút giá sau hạn hoặc sau khi khách đã chấp nhận |
| `CANNOT_LOCK_SELF` | 409 | Admin tự khóa mình |

### Ghi chú cho Express

- Khai báo route cố định trước route có tham số: `/api/batches/stages` trước `/api/batches/:code`, `/api/workshops/map` trước `/:slug`, `/api/products/facets` trước `/:slug`, `/api/notifications/unread-count` và `read-all` trước `/:id`. Sai thứ tự thì `stages` bị hiểu là một mã lô.
- Ba middleware dùng chung: `requireAuth`, `requireRole('BUYER' | 'ADMIN')`, `requireActiveArtisan`.
- Validate bằng một thư viện schema (ví dụ `zod`) cho mỗi route; một error handler chung chuyển mọi lỗi về đúng dạng `{ error: { code, message, details } }`.
- Cấu trúc thư mục `routes → controllers → services → ORM`: controller chỉ đọc request và trả response, mọi quy tắc nghiệp vụ nằm trong service (tiêu chí 5).

### Phân công hai người backend

| Người | Nhóm endpoint | Việc dùng chung phải làm sớm |
| --- | --- | --- |
| Backend 1 | `/api/auth`, `/api/me`, `/api/images`, `/api/categories`, `/api/workshops`, `/api/artisan/workshop`, `/api/artisan/certificates`, `/api/products`, `/api/artisan/products`, `/api/news`, `/api/notifications`, `/api/admin/*` (trừ quotes) | Khung Express, session, 3 middleware quyền, error handler, upload và resize ảnh, hàm `notify(userId, type, title, link)` |
| Backend 2 | `/api/batches`, `/api/artisan/batches`, `/api/quotes`, `/api/artisan/quotes`, `/api/admin/quotes`, tác vụ hết hạn báo giá | Sinh QR, tự tìm IP LAN cho `BASE_URL`, script seed dữ liệu mẫu |
