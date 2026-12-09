# Project Rules — UIT S3T Lab 5 (Real-Time & Agentic Web)

> "Generate with AI. Verify with Engineering."
> Mọi code (kể cả do AI sinh ra) phải tuân thủ các quy tắc dưới đây trước khi commit.
> Cập nhật lần cuối: sau HW1.

## 1. Stack chuẩn

| Lớp | Chuẩn bắt buộc | Cấm dùng (deprecated) |
|---|---|---|
| UI | React 19 + Vite, `useReducer` thuần + Split Context | MUI v4 (`@material-ui/core`), `react-ticker`, `styled-components`, `phosphor-react` |
| Style | CSS thuần / CSS Modules, `@container`, `100dvh`, `clamp()` | Container cố định `800px`, `object-fit: fill` |
| Icon | `lucide-react` (import từng icon) | `phosphor-react` |
| Backend | Express 5 (async/await native) | Mongoose callback `(err, doc) => {}` |
| DB | Mongoose 8, `$inc` nguyên tử, transaction, Change Streams (replica set `rs0`) | `useNewUrlParser`, `useUnifiedTopology`, `likes: String` |
| Real-time | Pusher Channels, cleanup đầy đủ | Socket không `disconnect()` |
| Auth | Firebase v10+ Modular SDK, `firebase-admin` (modular) verify token | Firebase v8 namespace (`firebase.auth()`) |
| Agent | W3C WebMCP `document.modelContext.registerTool()` + `inputSchema` + `annotations` + `AbortSignal` | Tool mutate không có consent gate |

## 2. Quy tắc React

- **R1 — Reducer thuần:** `appReducer(state, action)` không gọi API, không đụng DOM, không `Math.random()`/`Date.now()`. Luôn trả về object mới; action không làm đổi gì → trả **đúng** state cũ.
- **R2 — Split Context:** `AppStateContext` (đọc) và `AppDispatchContext` (chỉ `dispatch`) tách riêng. Component chỉ gửi action dùng `useAppDispatch()` + nhận prop primitive + `memo` → không re-render khi state khác đổi.
- **R3 — Zero redundant useEffect:** Dữ liệu suy ra được (`totalPages`, `visibleItems`, danh sách đã lọc, số kết quả) tính ngay trong render (hoặc `useMemo`). Không lưu vào `useState` rồi đồng bộ bằng `useEffect`.
- **R4 — useEffect chỉ dành cho đồng bộ với hệ thống ngoài:** DOM (`dataset.theme`), IntersectionObserver, Pusher, Firebase listener, WebMCP, fetch. Mỗi effect phải có cleanup (`disconnect`, `abort`, `unsubscribe`, abort signal của tool).
- **R5 — Key ổn định:** Luôn `key={item._id}`, không dùng index mảng.
- **R6 — Khởi tạo đúng kiểu:** Mảng khởi tạo bằng `[]`, không phải `""`.
- **R7 — JSX đúng cú pháp:** `className`, không `class`.
- **R8 — Reset bằng `key`:** Cần reset component khi tham số đổi (ví dụ đổi bộ lọc → cuộn về đầu) → dùng `key`, không dùng `useEffect` + `scrollTo`.
- **R9 — Giá trị khởi tạo cố định:** Trạng thái chỉ cần tính một lần (ví dụ phát hiện WebMCP) → `useState(fn)` lazy init, không `useEffect`.

## 3. Quy tắc Real-time

- **RT1:** Dependency của effect subscribe chỉ gồm `[roomId, dispatch]`. **Tuyệt đối không** đưa `messages` vào deps.
- **RT2:** Cleanup bắt buộc: `channel.unbind_all()` → `pusher.unsubscribe()` **chỉ khi** `pusher.connection.state === 'connected'` → `pusher.connection.unbind_all()` → `pusher.disconnect()`.
- **RT3:** Tin nhắn mới đi qua `dispatch({ type: 'APPEND_MESSAGE' })`; reducer chống trùng theo `_id`.
- **RT4:** Kiểm tra trên Chrome DevTools → Network → Socket: **đúng 1** kết nối Pusher đang mở qua ≥ 20 tin nhắn.
- **RT5:** Change Stream phải có handler `error`, resume token và reconnect có backoff.
- **RT6:** Route ghi dữ liệu KHÔNG tự `pusher.trigger()` — broadcast do Change Stream đảm nhận.

## 4. Quy tắc Backend

- **B1:** Chỉ dùng `async/await`; Express 5 tự chuyển promise reject tới error middleware. `try/catch` chỉ khi cần xử lý riêng (ví dụ E11000 → 409, token → 401).
- **B2:** Bộ đếm cập nhật bằng `findByIdAndUpdate(id, { $inc: {...} }, { new: true, runValidators: true })`. Cấm read-modify-write (`findById` → `++` → `save()`).
- **B3:** Schema có kiểu số + validate (`type: Number, default: 0, min: 0`) và `{ timestamps: true }`.
- **B4:** Route ghi dữ liệu phải qua middleware `verifyFirebaseToken` (401 nếu thiếu/sai token). Danh tính lấy từ `req.user`, **không** tin body/query.
- **B5:** Trả mã HTTP đúng ngữ nghĩa: 200/201, 400, 401, 404, **409 (trùng/đã thực hiện)**, 500.
- **B6 — Idempotent:** Hành động chỉ được làm 1 lần/người dùng → **unique index** (ví dụ `{ reelId, voterHash }`) chặn ở tầng DB; không tự kiểm tra "đã tồn tại chưa" bằng code (race condition).
- **B7 — Transaction:** Nhiều thao tác ghi phải cùng thành công/cùng huỷ (chữ ký + `$inc`) → `session.withTransaction()`; luôn `endSession()` trong `finally`.
- **B8:** `app.set('trust proxy', 1)` khi đứng sau proxy để `req.ip` đúng.

## 5. Quy tắc bảo mật

- **S1:** Không commit secret. Chỉ commit `.env.example`. Vi phạm: **−20 điểm**. `.gitignore` chặn `.env*`, `serviceAccount*.json`, `*-firebase-adminsdk-*.json`, thư mục `media/`.
- **S2:** Client chỉ đọc biến `import.meta.env.VITE_*` (key public). Secret Pusher / service account Firebase / salt chỉ nằm ở server (`process.env`).
- **S3:** Input từ chat/agent coi là không tin cậy: validate độ dài, kiểu, `enum`, trim, bỏ ký tự điều khiển trước khi lưu. React render text thuần, cấm `dangerouslySetInnerHTML`.
- **S4 — Hash định danh:** Không lưu uid/IP gốc khi chỉ cần so khớp → `HMAC-SHA256(SALT, value)` với `SALT` ≥ 32 ký tự ngẫu nhiên, kiểm tra khi khởi động. Khoá idempotent dựa trên uid, IP lưu hash riêng.

## 6. Quy tắc Agentic Web (WebMCP)

- **A1:** Truy cập qua lớp tương thích: ưu tiên `document.modelContext`, fallback `navigator.modelContext`; không có → app vẫn chạy (fallback UI). Dev mock (`window.__webmcp`) chỉ bật khi `import.meta.env.DEV`.
- **A2:** Đăng ký tool trong `useEffect`; cleanup = abort `AbortSignal` (chuẩn mới) + `unregisterTool` nếu có (chuẩn cũ).
- **A3:** Tham số khai báo bằng `inputSchema` (JSON Schema, có `enum`, `maxLength`, `additionalProperties: false`). Tool chỉ đọc: `annotations: { readOnlyHint: true }`.
- **A4:** Tool thay đổi state **bắt buộc** consent gate (`requestUserInteraction()` hoặc hộp xác nhận) **trước** mọi network request; người dùng từ chối → throw, không gửi. Thêm `consequentialHint: true` và rate limit.
- **A5:** Tool ghi chỉ đăng ký khi người dùng đã đăng nhập; đăng xuất → gỡ ngay.
- **A6:** Công bố `/public/llms.txt` (tool, endpoint, rate limit, chính sách an toàn) và `/public/robots.txt`; nội dung phải khớp code.

## 7. Accessibility (WCAG 2.2 AA)

- Vùng chạm tối thiểu **44×44px**; tương phản chữ ≥ **4.5:1** (lớp phủ trên video dùng màu cố định, không theo theme).
- Dùng `<button>` thật, `aria-pressed`, `aria-label` (bắt buộc với nút chỉ có icon), `aria-expanded`; danh sách chat `role="log"` + `aria-live="polite"`.
- Không truyền thông tin chỉ bằng màu: badge luôn có chữ (`NOMINAL`, `DESYNC`, `SYNCED`).
- Icon trang trí luôn `aria-hidden="true"`.
- Ưu tiên thẻ HTML ngữ nghĩa (`<details>`, `<time>`, `<dl>`, `<ol>`) trước khi tự viết JS.
- Tôn trọng `@media (prefers-reduced-motion: reduce)`.
- Mục tiêu Lighthouse Accessibility ≥ 95.

## 8. Quy trình Git & AI

- Commit nguyên tử, Conventional Commits: `feat(hw1): ...`, `fix(ex2): ...`, `docs: ...`, `chore: ...`, `test: ...`.
- Mỗi sprint ≥ 2 commit; mỗi homework ~10 commit.
- **PowerShell:** commit message đặt trong nháy đơn `'...'` (nháy kép sẽ nuốt `$inc`).
- Trước mỗi commit: `git status --untracked-files=all <thư mục>` — không có `.env`, `serviceAccount.json`, `node_modules`, `media/`.
- Ảnh bằng chứng lưu trong `docs/`, tên không lặp đuôi (`.png.png`).
- Mỗi lần AI sinh code/hướng dẫn sai → ghi vào `AI_FAILURE_AUDIT.md` (code sai, triệu chứng, nguyên nhân, bản sửa, cách kiểm chứng).
- Cập nhật trạng thái task trong `TASK_DECOMPOSITION.md` khi hoàn thành.