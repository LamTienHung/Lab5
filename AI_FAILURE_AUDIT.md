# AI Failure Audit — Lab 5 (Real-time & Agentic Web)

> Ghi lại các lần AI (trợ lý code) đề xuất sai/lỗi thời trong quá trình làm Lab 5,
> cách phát hiện, cách sửa và bài học rút ra. Mỗi mục được kiểm chứng bằng chạy thật
> (DevTools, terminal, npm, Lighthouse) — không dựa vào lời AI.

**Định dạng mỗi mục:** Bối cảnh → AI đề xuất → Vấn đề → Phát hiện bằng → Sửa → Bài học.

---

## Part A — Exercises (Ex0.1 → Ex3.2)

### AI-001 — Dùng API WebMCP đã lỗi thời

- **Bối cảnh:** Đăng ký tool cho agent trên trang theo W3C WebMCP.
- **AI đề xuất:** API dạng cũ (`navigator.modelContext.provideContext(...)`, schema tự chế).
- **Vấn đề:** Spec hiện tại dùng `document.modelContext` (fallback `navigator.modelContext`), tool khai báo `inputSchema` (JSON Schema), `annotations` (`readOnlyHint`, `untrustedContentHint`, `consequentialHint`), huỷ đăng ký bằng `AbortSignal`, `execute(input, client)`.
- **Phát hiện bằng:** Đối chiếu bản spec W3C mới nhất.
- **Sửa:** Viết lại theo spec; thêm mock dev `window.__webmcp` (list/schema/call) để test khi trình duyệt chưa hỗ trợ.
- **Bài học:** API "agentic web" thay đổi nhanh — luôn kiểm tra spec gốc, không tin trí nhớ của AI.

### AI-002 — Pusher unsubscribe trên socket đang đóng

- **Bối cảnh:** Cleanup `useEffect` của hook realtime (StrictMode mount 2 lần).
- **AI đề xuất:** `unsubscribe()` rồi `disconnect()` trong cleanup.
- **Vấn đề:** Gửi frame lên socket đang đóng → console `WebSocket is already in CLOSING or CLOSED state`.
- **Phát hiện bằng:** Console DevTools khi reload / đổi phòng.
- **Sửa:** Bỏ thao tác gửi frame khi sắp ngắt (bản cuối xem AI-014).
- **Bài học:** Thứ tự teardown quan trọng như thứ tự setup.

### AI-003 — Lệnh `$inc` bị PowerShell nuốt mất

- **Bối cảnh:** Test atomic update bằng `mongosh --eval` trên Windows.
- **AI đề xuất:** Escape kiểu bash `\$inc` trong chuỗi nháy kép.
- **Vấn đề:** PowerShell nội suy `$inc` thành biến rỗng; `\` không phải ký tự escape của PowerShell.
- **Phát hiện bằng:** Lệnh chạy không lỗi nhưng dữ liệu không đổi.
- **Sửa:** Bọc toàn bộ biểu thức bằng **nháy đơn** `'...'`.
- **Bài học:** Lệnh shell phải viết đúng cho shell người dùng đang dùng (PowerShell ≠ bash).

### AI-004 — `Copy-Item -Exclude` không loại được `node_modules`

- **Bối cảnh:** Sao chép project exercise sang thư mục mới.
- **AI đề xuất:** `Copy-Item -Recurse -Exclude node_modules`.
- **Vấn đề:** `-Exclude` chỉ áp cho cấp đầu → vẫn chép `node_modules`, còn tạo thư mục lồng nhau.
- **Phát hiện bằng:** Kiểm tra cây thư mục sau khi chép.
- **Sửa:** `robocopy SRC DST /E /XD node_modules`.
- **Bài học:** Kiểm tra kết quả lệnh file-system, đừng giả định.

### AI-005 — App-bar EX1 lệch bố cục

- **Bối cảnh:** Thanh tiêu đề giao diện EX1.
- **AI đề xuất:** Layout flex không giới hạn co giãn.
- **Vấn đề:** Thanh bị đẩy/lệch khi nội dung dài hoặc màn hình hẹp.
- **Phát hiện bằng:** Kiểm tra trực quan ở nhiều kích thước.
- **Sửa:** Grid/flex có `min-width: 0`, cắt chữ bằng ellipsis.
- **Bài học:** Luôn thử layout ở nhiều độ rộng.

### AI-006 — Bong bóng chat bị kéo giãn hết chiều ngang

- **Bối cảnh:** Danh sách tin nhắn dạng flex column.
- **AI đề xuất:** Bubble là con trực tiếp của flex column, không đặt `align-self`.
- **Vấn đề:** Mặc định `align-items: stretch` → bubble rộng full khung.
- **Phát hiện bằng:** Nhìn giao diện.
- **Sửa:** `align-self: flex-start | flex-end` + `max-width` cho bubble.
- **Bài học:** Nhớ giá trị mặc định của flexbox.

---

## Part B — Homeworks (HW1 → HW3)

### AI-007 — `voterHash` ghép IP + uid (HW1)

- **Bối cảnh:** Chống vote trùng (idempotent endorse).
- **AI đề xuất:** Hash `ip + uid`.
- **Vấn đề:** Cùng user đổi mạng → hash mới → vote lần nữa; IP là dữ liệu cá nhân không cần thiết.
- **Phát hiện bằng:** Stress test + rà logic.
- **Sửa:** HMAC-SHA256(uid) với pepper `VOTER_HASH_SALT`; unique compound index → E11000 trả 409.
- **Bài học:** Khoá idempotency phải dựa trên danh tính ổn định, không dựa vào mạng.

### AI-008 — Gói `@webmcp/runtime` không tồn tại (HW2)

- **Bối cảnh:** Cài thư viện WebMCP.
- **AI đề xuất:** `npm install @webmcp/runtime`.
- **Vấn đề:** npm trả **404** — gói do AI bịa ra.
- **Phát hiện bằng:** Chạy `npm install`.
- **Sửa:** Dùng API trình duyệt trực tiếp + mock `window.__webmcp`.
- **Bài học:** Kiểm tra gói tồn tại trên npm trước khi đưa vào code.

### AI-009 — Không kiểm tra kết quả consent (HW2)

- **Bối cảnh:** Tool có `consequentialHint` cần người dùng đồng ý.
- **AI đề xuất:** Gọi xin consent rồi thực thi luôn.
- **Vấn đề:** Người dùng từ chối nhưng hành động vẫn chạy.
- **Phát hiện bằng:** Test bấm "Từ chối" qua mock WebMCP.
- **Sửa:** Kiểm tra kết quả consent, từ chối → trả lỗi, không thực thi.
- **Bài học:** Cổng an toàn chỉ có giá trị khi kết quả của nó được tôn trọng.

### AI-010 — Đoán phiên bản `lucide-react ^0.500.0`

- **Bối cảnh:** Thêm icon library.
- **AI đề xuất:** `"lucide-react": "^0.500.0"`.
- **Vấn đề:** Phiên bản đoán, không khớp registry hiện tại.
- **Phát hiện bằng:** `npm view lucide-react version`.
- **Sửa:** Dùng `^1.89.0` theo registry.
- **Bài học:** Lấy phiên bản từ registry, không từ trí nhớ AI.

### AI-011 — `aria-expanded` đặt trên drawer thay vì nút toggle (HW3)

- **Bối cảnh:** Room drawer ở chế độ hẹp (container query ≤ 600px).
- **AI đề xuất:** Theo mẫu slide 32, gắn `aria-expanded` lên `<nav>` drawer.
- **Vấn đề:** `aria-expanded` thuộc về **phần tử điều khiển** (nút), không thuộc vùng bị mở/đóng → screen reader đọc sai chỗ.
- **Phát hiện bằng:** Đối chiếu WAI-ARIA Authoring Practices (Disclosure pattern).
- **Sửa:** Nút ☰ mang `aria-expanded={drawerOpen}` + `aria-controls="room-drawer"`; drawer chỉ dùng `id` và `data-open` cho CSS; Esc đóng, chọn phòng tự đóng.
- **Bài học:** Slide minh hoạ không phải chuẩn — ARIA phải đối chiếu spec.

### AI-012 — Cleanup Pusher gỡ cả listener nội bộ (HW3)

- **Bối cảnh:** Cleanup khi đổi phòng / StrictMode.
- **AI đề xuất:** `pusher.connection.unbind_all()` trong cleanup.
- **Vấn đề:** Xoá luôn listener **nội bộ** của pusher-js (ping/pong) → lỗi ping, kết nối chập chờn.
- **Phát hiện bằng:** Console DevTools khi đổi phòng liên tục.
- **Sửa:** Chỉ `unbind` đúng handler của mình (giữ tham chiếu hàm).
- **Bài học:** Cleanup chỉ gỡ những gì mình đã gắn.

### AI-013 — Start script dùng `--env-file=.env` trên Render (HW3)

- **Bối cảnh:** Deploy `HW3/server` lên Render.
- **AI đề xuất:** Dùng `node --env-file=.env server.js` cho cả `dev` và `start`.
- **Vấn đề:** `.env` không được commit → trên Render không có file → server không khởi động.
- **Phát hiện bằng:** Rà checklist deploy trước khi tạo Web Service.
- **Sửa:** `start` = `node server.js`; biến môi trường khai báo trên Render; service account qua `FIREBASE_SERVICE_ACCOUNT_BASE64`.
- **Bài học:** Script production không phụ thuộc file chỉ có ở máy dev.

### AI-014 — Mỗi lần đổi phòng tạo Pusher client mới → nhiều WebSocket (HW3)

- **Bối cảnh:** Yêu cầu "1 WebSocket duy nhất" khi gửi 20 tin và chuyển phòng.
- **AI đề xuất:** `new Pusher(...)` trong `useEffect([roomId])`, cleanup `disconnect()`.
- **Vấn đề:** Mỗi lần đổi phòng mở 1 socket mới (Network → Socket: 7 rồi 13 kết nối). Kiểm tra ở EX3 chỉ đếm "1 Pending" nên bỏ sót.
- **Phát hiện bằng:** DevTools → Network → Socket trên bản production Vercel.
- **Sửa:** Một Pusher client dùng chung cấp module (`getPusher()`); đổi phòng chỉ `subscribe`/`unsubscribe`, không bao giờ `disconnect()`. Kết quả: **1 socket** sau Ctrl+F5 + nhiều lần đổi phòng.
- **Bài học:** Kiểm tra đúng tiêu chí đề (tổng số socket), không phải tiêu chí dễ đạt hơn.

---

## Bảng mẫu lỗi đã phòng ngừa

| # | Mẫu sai | Cách chặn |
|---|---|---|
| AI-001, AI-008 | API/gói "agentic" lỗi thời hoặc bịa | Đối chiếu spec W3C; `npm view` trước khi cài |
| AI-002, AI-012 | Teardown sai thứ tự / gỡ tài nguyên thư viện | Chỉ gỡ handler của mình, không gửi frame khi socket sắp đóng |
| AI-003, AI-004 | Lệnh shell kiểu bash trên PowerShell | Nháy đơn; `robocopy /XD` |
| AI-005, AI-006 | Bỏ qua mặc định CSS (flex stretch, min-width) | Test nhiều độ rộng; `align-self`, `min-width: 0` |
| AI-007 | Khoá idempotency dựa vào IP | HMAC(uid) + pepper + unique index |
| AI-009 | Bỏ qua kết quả consent | Kiểm tra kết quả trước khi thực thi |
| AI-010 | Đoán phiên bản thư viện | Lấy từ registry |
| AI-011 | ARIA theo slide minh hoạ | Đối chiếu WAI-ARIA APG |
| AI-013 | Script `start` đọc file `.env` | `start` chỉ dùng `process.env` |
| AI-014 | Tạo client realtime trong effect phụ thuộc state | Singleton cấp module; effect chỉ subscribe/unsubscribe |