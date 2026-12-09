# Project Rules — UIT S3T Lab 5 (Real-Time & Agentic Web)

> "Generate with AI. Verify with Engineering."
> Mọi code (kể cả do AI sinh ra) phải tuân thủ các quy tắc dưới đây trước khi commit.
> Cập nhật lần cuối: sau HW3.

## 1. Stack chuẩn

| Lớp | Chuẩn bắt buộc | Cấm dùng (deprecated) |
|---|---|---|
| UI | React 19 + Vite, `useReducer` thuần + Split Context | MUI v4 (`@material-ui/core`), `react-ticker`, `styled-components`, `phosphor-react` |
| Style | CSS thuần / CSS Modules, `@container`, `100dvh`, `clamp()` | Container cố định `800px`, `object-fit: fill` |
| Icon | `lucide-react` (import từng icon) | `phosphor-react` |
| Validation | `zod` v4 (client + server), `z.toJSONSchema()` cho WebMCP | Validate tay rải rác, schema trùng lặp |
| Backend | Express 5 (async/await native) | Mongoose callback `(err, doc) => {}` |
| DB | Mongoose 8, `$inc` nguyên tử, transaction, Change Streams (replica set `rs0` local / Atlas khi deploy) | `useNewUrlParser`, `useUnifiedTopology`, `likes: String` |
| Real-time | Pusher Channels, **1 client dùng chung cho cả phiên**, đổi phòng = subscribe/unsubscribe channel | `new Pusher()` trong effect phụ thuộc state; `connection.unbind_all()` |
| Auth | Firebase v10+ Modular SDK, `firebase-admin` (modular) verify token | Firebase v8 namespace (`firebase.auth()`) |
| Agent | W3C WebMCP `document.modelContext.registerTool()` + `inputSchema` + `annotations` + `AbortSignal` | `@webmcp/runtime` (không tồn tại), tool mutate không có consent gate |
| Deploy | MongoDB Atlas + Render (server) + Vercel (client) | Script `start` đọc file `.env`; secret dạng file trên host |

## 2. Quy tắc React

- **R1 — Reducer thuần:** `appReducer(state, action)` không gọi API, không đụng DOM, không `Math.random()`/`Date.now()`. Luôn trả về object mới; action không làm đổi gì → trả **đúng** state cũ.
- **R2 — Split Context:** `AppStateContext` (đọc) và `AppDispatchContext` (chỉ `dispatch`) tách riêng. Component chỉ gửi action dùng `useAppDispatch()` + nhận prop primitive + `memo` → không re-render khi state khác đổi.
- **R3 — Zero redundant useEffect:** Dữ liệu suy ra được (`totalPages`, `visibleItems`, danh sách đã lọc, kết quả so sánh) tính ngay trong render (hoặc `useMemo`). Không lưu vào `useState` rồi đồng bộ bằng `useEffect`.
- **R4 — useEffect chỉ dành cho đồng bộ với hệ thống ngoài:** DOM, IntersectionObserver, Pusher, Firebase listener, WebMCP, fetch. Mỗi effect phải có cleanup.
- **R5 — Key ổn định:** Luôn `key={item._id}`. Ngoại lệ có lý do: danh sách tĩnh không đổi thứ tự, không có id (ghép index + nội dung).
- **R6 — Khởi tạo đúng kiểu:** Mảng khởi tạo bằng `[]`, không phải `""`.
- **R7 — JSX đúng cú pháp:** `className`, không `class`.
- **R8 — Reset bằng `key`:** Cần reset component khi tham số đổi → dùng `key`, không `useEffect` + `scrollTo`.
- **R9 — Giá trị khởi tạo cố định:** `useState(fn)` lazy init, không `useEffect`.
- **R10 — Store ngoài React:** Dữ liệu sống ngoài React (log hoạt động agent) → `useSyncExternalStore(subscribe, getSnapshot)`; snapshot chỉ đổi tham chiếu khi dữ liệu đổi.
- **R11 — State cục bộ:** State chỉ một component dùng (giá trị form) → `useState` cục bộ, không đưa vào reducer.
- **R12 — Tài nguyên đắt sống theo phiên, không theo state:** Kết nối mạng, client SDK (Pusher, Firebase) tạo **một lần** ở cấp module (singleton lazy); effect chỉ gắn/gỡ phần phụ thuộc state (channel, listener).

## 3. Quy tắc Real-time

- **RT1:** Dependency của effect subscribe chỉ gồm `[roomId, dispatch]`. **Tuyệt đối không** đưa `messages` vào deps.
- **RT2:** Một Pusher client cấp module (`getPusher()`). Effect theo phòng:
  `pusher.subscribe(channel)` + `channel.bind(event, handler)` + `connection.bind('state_change', handler)`;
  cleanup gỡ **đúng handler của mình**: `channel.unbind(event, handler)` → `pusher.unsubscribe(channel)` → `connection.unbind('state_change', handler)`.
  **Không** `unbind_all()` (xoá cả listener nội bộ pusher-js), **không** `disconnect()` khi đổi phòng. (AI-012, AI-014)
- **RT3:** Tin nhắn mới đi qua `dispatch({ type: 'APPEND_MESSAGE' })`; reducer chống trùng theo `_id` và giới hạn số tin giữ trong bộ nhớ.
- **RT4:** DevTools → Network → Socket → Clear → Ctrl+F5 → đổi phòng nhiều lần + ≥ 20 tin: **tổng cộng đúng 1** dòng websocket (không chỉ "1 đang mở").
- **RT5:** Change Stream phải có handler `error`, resume token và reconnect có backoff.
- **RT6:** Route ghi dữ liệu KHÔNG tự `pusher.trigger()` — broadcast do Change Stream đảm nhận.
- **RT7 — Multi-room:** Danh sách phòng cố định ở server (`data/rooms.js`, frozen); `roomId` lạ → 404 trước mọi truy vấn. Change Stream lọc `$match: { 'fullDocument.roomId': { $in: ROOM_IDS } }`; mỗi phòng một channel `room-<id>`. Fetch lịch sử theo phòng có `AbortController`.

## 4. Quy tắc Backend

- **B1:** Chỉ dùng `async/await`; Express 5 tự chuyển promise reject tới error middleware. `try/catch` chỉ khi cần xử lý riêng (E11000 → 409, token → 401).
- **B2:** Bộ đếm cập nhật bằng `findByIdAndUpdate(id, { $inc: {...} }, { new: true, runValidators: true })`. Cấm read-modify-write.
- **B3:** Schema có kiểu + validate (`type`, `min`, `max`, `enum`, `match`, validator mảng) và `{ timestamps: true }`.
- **B4:** Route ghi dữ liệu phải qua `verifyFirebaseToken` (401). Danh tính lấy từ `req.user`, **không** tin body/query.
- **B5:** Mã HTTP đúng ngữ nghĩa: 200/201, 400, 401, 404, **409**, **429 (+ `Retry-After`)**, 500, **503** (dịch vụ phụ thuộc chưa sẵn sàng).
- **B6 — Idempotent:** Hành động chỉ làm 1 lần/người → **unique index** chặn ở DB.
- **B7 — Transaction:** Nhiều thao tác ghi phải cùng thành công/cùng huỷ → `session.withTransaction()`; `endSession()` trong `finally`.
- **B8:** `app.set('trust proxy', 1)` khi đứng sau proxy.
- **B9 — Server validate lại:** Mọi body ghi dữ liệu được `zod.safeParse` ở server, dù client đã validate.
- **B10 — Rate limit:** API đọc 100 req/min/IP (header `RateLimit-*`); thao tác ghi có giới hạn riêng theo người dùng (ví dụ 10 bản nháp/giờ).
- **B11 — Tham chiếu phải tồn tại:** id được trích dẫn (reelIds) phải kiểm tra tồn tại trong DB trước khi lưu.

## 5. Quy tắc bảo mật

- **S1:** Không commit secret. Chỉ commit `.env.example`. Vi phạm: **−20 điểm**. `.gitignore` chặn `.env*`, `serviceAccount*.json`, `*-firebase-adminsdk-*.json`, `media/`.
- **S2:** Client chỉ đọc `import.meta.env.VITE_*`. Secret Pusher / service account / salt chỉ ở server.
- **S3:** Input từ chat/agent/form coi là không tin cậy: validate độ dài, kiểu, `enum`, trim, bỏ HTML & ký tự điều khiển; cấm link trong nội dung đơn. React render text thuần, cấm `dangerouslySetInnerHTML`.
- **S4 — Hash định danh:** `HMAC-SHA256(SALT, value)` với `SALT` ≥ 32 ký tự; khoá idempotent dựa trên uid, IP hash riêng; không lưu uid/IP gốc.
- **S5 — Phụ thuộc có thật:** Trước khi thêm gói vào `package.json`: `npm view <pkg> version` — gói phải tồn tại, phiên bản phải là bản hiện hành.
- **S6 — Không lộ secret qua ảnh/chat:** Che mật khẩu DB, connection string, `PUSHER_SECRET`, base64 service account trước khi chụp màn hình hoặc gửi cho AI. Đã lộ → đổi ngay (rotate).

## 6. Quy tắc Agentic Web (WebMCP)

- **A1:** Truy cập qua lớp tương thích: ưu tiên `document.modelContext`, fallback `navigator.modelContext`; không có → app vẫn chạy. Dev mock (`window.__webmcp`) chỉ khi `import.meta.env.DEV`.
- **A2:** Đăng ký tool trong `useEffect`; cleanup = abort `AbortSignal` + `unregisterTool` nếu có. `client` là tham số `execute(input, client)`, **không import**.
- **A3:** `inputSchema` sinh từ **cùng schema Zod** dùng để validate (`z.toJSONSchema(schema, { io: 'input' })`), `.strict()` → `additionalProperties: false`. Không dùng `.transform()` trong schema input.
- **A4:** Tool chỉ đọc: `annotations: { readOnlyHint: true }`; trả nội dung do người dùng tạo → `untrustedContentHint: true` + đóng gói `{ untrustedContent: true, notice, data }`.
- **A5:** Tool ghi: thứ tự **Zod → làm sạch + chặn link/injection → kiểm tra đăng nhập & rate limit → consent → network**. Consent phải **kiểm tra kết quả**; từ chối → `throw new Error('Action canceled by user')`. Hộp xác nhận hiện nguyên văn nội dung. Thêm `consequentialHint: true`.
- **A6:** Tool ghi chỉ đăng ký khi đã đăng nhập; đăng xuất → gỡ ngay.
- **A7:** Thao tác của agent chỉ **stage/nháp**, không công bố; dữ liệu ghi nhận `origin: 'agent'` do code đặt, không do agent khai.
- **A8 — Dual-interface:** Mỗi tool có giao diện tương đương cho người dùng, dùng chung hàm thuần / API / schema.
- **A9:** Tool so sánh/phân tích chỉ trả **quan sát khách quan**, không phán quyết về người thật.
- **A10:** `public/llms.txt` + `public/robots.txt` (trong `client/public/`, **không** phải `src/public/`); nội dung khớp code; `index.html` có `<link rel="alternate" href="/llms.txt">`.

## 7. Accessibility (WCAG 2.2 AA)

- Vùng chạm tối thiểu **44×44px** (kể cả hàng checkbox); tương phản chữ ≥ **4.5:1**.
- `<button>` thật, `aria-pressed`, `aria-label` (bắt buộc với nút chỉ có icon); vùng cập nhật động có `aria-live="polite"`.
- **Disclosure (drawer/menu):** `aria-expanded` + `aria-controls` đặt trên **nút điều khiển**, không đặt trên vùng bị mở; trạng thái hiển thị cho CSS dùng `data-*` (`data-open`); Esc đóng; mục đang chọn có `aria-current`. (AI-011)
- Form: `<fieldset>` + `<legend>` cho nhóm; `aria-invalid` + `aria-describedby` trỏ tới lỗi; `noValidate` để hiện lỗi thống nhất.
- Bảng: `<caption>`, `<th scope="col|row">`; vùng cuộn ngang `tabIndex={0}`.
- Danh sách: `<li>` chỉ nằm trong `<ul>` / `<ol>` / `<menu>` (Lighthouse "List items are not contained within…").
- Không truyền thông tin chỉ bằng màu; icon trang trí `aria-hidden="true"`.
- Ưu tiên thẻ HTML ngữ nghĩa (`<details>`, `<time>`, `<dl>`, `<ol>`).
- Tôn trọng `prefers-reduced-motion`. Có favicon (tránh lỗi 404 trong Console).
- Mục tiêu Lighthouse Accessibility ≥ 95 — đo trên **bản production**.

## 8. Quy tắc Deploy (HW3)

- **D1 — Script production:** `"start": "node server.js"`; `--env-file=.env` chỉ dùng trong `dev`. (AI-013)
- **D2 — Secret qua biến môi trường host:** Khai báo trên Render; file JSON (service account) chuyển thành `FIREBASE_SERVICE_ACCOUNT_BASE64`. Không khai `PORT` (host tự cấp), không khai biến trỏ tới file không tồn tại.
- **D3 — CORS whitelist:** `CLIENT_ORIGINS` liệt kê origin chính xác, ngăn bằng dấu phẩy, **không** `/` cuối; dùng domain cố định của project (`lab5-ebon.vercel.app`), không dùng URL deployment có hash.
- **D4 — Firebase Auth:** Domain client production phải có trong *Authentication → Settings → Authorized domains* (không có `https://`).
- **D5 — Health check:** `/api/health` trả 200 khi DB sẵn sàng, 503 khi chưa; khai báo làm Health Check Path trên Render.
- **D6 — Atlas:** User DB quyền *Read and write to any database* (không Atlas Admin); IP `0.0.0.0/0` kèm mật khẩu mạnh; tên DB ghi rõ trong URI (`/lab5_hw3`); cluster là replica set nên Change Streams chạy.
- **D7 — Biến client là build-time:** `VITE_API_BASE_URL` (không `/` cuối) được nhúng lúc build → đổi biến phải **redeploy** Vercel.
- **D8 — Cold start:** Render Free ngủ sau ~15 phút → client retry có backoff và hiển thị trạng thái "đang đánh thức server".
- **D9 — Kiểm chứng trên production:** Sau push, xác nhận bản mới đã chạy (Vercel *Deployments* = Ready, tên bundle `index-*.js` đổi, Ctrl+F5) **trước** khi chụp bằng chứng. Sửa trong `HW3/client` không làm Render deploy lại (Root Directory = `HW3/server`).

## 9. Quy trình Git & AI

- Commit nguyên tử, Conventional Commits: `feat(hw2): ...`, `fix(ex2): ...`, `docs: ...`, `chore: ...`, `test: ...`.
- Mỗi sprint ≥ 2 commit; mỗi homework ~10 commit.
- **PowerShell:** commit message đặt trong nháy đơn `'...'`.
- Trước mỗi commit: `git status --untracked-files=all <thư mục>` — không có `.env`, `serviceAccount.json`, `node_modules`, `media/`.
- Một đường dẫn sai trong `git add` làm **cả lệnh** thất bại → kiểm tra `git status` sau mỗi commit.
- Sau `git push`: xác nhận có dòng `main -> main`; báo `ahead of 'origin/main'` nghĩa là **chưa push**. Lỗi `Could not resolve host` là lỗi mạng → push lại.
- Ảnh bằng chứng lưu trong `docs/`, tên không lặp đuôi (`.png.png`).
- Mỗi lần AI sinh code/hướng dẫn sai và đã được kiểm chứng là sai → ghi vào `AI_FAILURE_AUDIT.md` (code sai, triệu chứng, nguyên nhân gốc, bản sửa, cách kiểm chứng) trước khi chuyển sang task tiếp theo.