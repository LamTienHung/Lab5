# Project Rules — UIT S3T Lab 5 (Real-Time & Agentic Web)

> "Generate with AI. Verify with Engineering."
> Mọi code (kể cả do AI sinh ra) phải tuân thủ các quy tắc dưới đây trước khi commit.
> Cập nhật lần cuối: sau HW2.

## 1. Stack chuẩn

| Lớp | Chuẩn bắt buộc | Cấm dùng (deprecated) |
|---|---|---|
| UI | React 19 + Vite, `useReducer` thuần + Split Context | MUI v4 (`@material-ui/core`), `react-ticker`, `styled-components`, `phosphor-react` |
| Style | CSS thuần / CSS Modules, `@container`, `100dvh`, `clamp()` | Container cố định `800px`, `object-fit: fill` |
| Icon | `lucide-react` (import từng icon) | `phosphor-react` |
| Validation | `zod` v4 (client + server), `z.toJSONSchema()` cho WebMCP | Validate tay rải rác, schema trùng lặp |
| Backend | Express 5 (async/await native) | Mongoose callback `(err, doc) => {}` |
| DB | Mongoose 8, `$inc` nguyên tử, transaction, Change Streams (replica set `rs0`) | `useNewUrlParser`, `useUnifiedTopology`, `likes: String` |
| Real-time | Pusher Channels, cleanup đầy đủ | Socket không `disconnect()` |
| Auth | Firebase v10+ Modular SDK, `firebase-admin` (modular) verify token | Firebase v8 namespace (`firebase.auth()`) |
| Agent | W3C WebMCP `document.modelContext.registerTool()` + `inputSchema` + `annotations` + `AbortSignal` | `@webmcp/runtime` (không tồn tại), tool mutate không có consent gate |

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

## 3. Quy tắc Real-time

- **RT1:** Dependency của effect subscribe chỉ gồm `[roomId, dispatch]`. **Tuyệt đối không** đưa `messages` vào deps.
- **RT2:** Cleanup bắt buộc: `channel.unbind_all()` → `pusher.unsubscribe()` **chỉ khi** `pusher.connection.state === 'connected'` → `pusher.connection.unbind_all()` → `pusher.disconnect()`.
- **RT3:** Tin nhắn mới đi qua `dispatch({ type: 'APPEND_MESSAGE' })`; reducer chống trùng theo `_id`.
- **RT4:** DevTools → Network → Socket: **đúng 1** kết nối Pusher đang mở qua ≥ 20 tin nhắn.
- **RT5:** Change Stream phải có handler `error`, resume token và reconnect có backoff.
- **RT6:** Route ghi dữ liệu KHÔNG tự `pusher.trigger()` — broadcast do Change Stream đảm nhận.

## 4. Quy tắc Backend

- **B1:** Chỉ dùng `async/await`; Express 5 tự chuyển promise reject tới error middleware. `try/catch` chỉ khi cần xử lý riêng (E11000 → 409, token → 401).
- **B2:** Bộ đếm cập nhật bằng `findByIdAndUpdate(id, { $inc: {...} }, { new: true, runValidators: true })`. Cấm read-modify-write.
- **B3:** Schema có kiểu + validate (`type`, `min`, `max`, `enum`, `match`, validator mảng) và `{ timestamps: true }`.
- **B4:** Route ghi dữ liệu phải qua `verifyFirebaseToken` (401). Danh tính lấy từ `req.user`, **không** tin body/query.
- **B5:** Mã HTTP đúng ngữ nghĩa: 200/201, 400, 401, 404, **409**, **429 (+ `Retry-After`)**, 500.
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
- `<button>` thật, `aria-pressed`, `aria-label` (bắt buộc với nút chỉ có icon), `aria-expanded`; vùng cập nhật động có `aria-live="polite"`.
- Form: `<fieldset>` + `<legend>` cho nhóm; `aria-invalid` + `aria-describedby` trỏ tới lỗi; `noValidate` để hiện lỗi thống nhất.
- Bảng: `<caption>`, `<th scope="col|row">`; vùng cuộn ngang `tabIndex={0}`.
- Không truyền thông tin chỉ bằng màu; icon trang trí `aria-hidden="true"`.
- Ưu tiên thẻ HTML ngữ nghĩa (`<details>`, `<time>`, `<dl>`, `<ol>`).
- Tôn trọng `prefers-reduced-motion`. Có favicon (tránh lỗi 404 trong Console).
- Mục tiêu Lighthouse Accessibility ≥ 95.

## 8. Quy trình Git & AI

- Commit nguyên tử, Conventional Commits: `feat(hw2): ...`, `fix(ex2): ...`, `docs: ...`, `chore: ...`, `test: ...`.
- Mỗi sprint ≥ 2 commit; mỗi homework ~10 commit.
- **PowerShell:** commit message đặt trong nháy đơn `'...'`.
- Trước mỗi commit: `git status --untracked-files=all <thư mục>` — không có `.env`, `serviceAccount.json`, `node_modules`, `media/`.
- Một đường dẫn sai trong `git add` làm **cả lệnh** thất bại → kiểm tra `git status` sau mỗi commit.
- Ảnh bằng chứng lưu trong `docs/`, tên không lặp đuôi (`.png.png`).
- Mỗi lần AI sinh code/hướng dẫn