# AI Failure Audit — UIT S3T Lab 5

> Ghi lại các đoạn code / hướng dẫn **sai thật sự** do AI (Claude) sinh ra hoặc lỗi trong code contract
> mà AI/slide đưa ra trong quá trình làm Lab 5, nguyên nhân gốc, bản sửa đã kiểm chứng và bằng chứng.
> Công cụ AI: Claude (claude.ai). Người kiểm chứng: Lâm Tiến Hưng.

## Bảng tổng hợp

| ID | Bài | Loại lỗi | Mô tả ngắn | Trạng thái |
|---|---|---|---|---|
| AI-001 | EX3 | `OTHER` — API lỗi thời | Contract WebMCP trong slide/AI dùng API cũ (`navigator.modelContext`, `parameters`, `unregisterTool`) | ✅ Đã sửa |
| AI-002 | EX2/EX3 | `REACTIVE-LOOP` (biến thể cleanup) | `pusher.unsubscribe()` vô điều kiện → lỗi *WebSocket is already in CLOSING or CLOSED state* | ✅ Đã sửa |
| AI-003 | Git | `OTHER` — sai shell | Commit message dùng `\$inc` (cú pháp Bash) trên PowerShell | ✅ Đã sửa |
| AI-004 | EX3 | `OTHER` — sai lệnh hệ thống | `Copy-Item -Recurse ... -Exclude node_modules` copy lồng thư mục & không loại trừ node_modules | ✅ Đã sửa |
| AI-005 | EX1 | `OTHER` — CSS layout | `.app-bar` fixed full-width làm tiêu đề lệch khỏi cột reel 480px | ✅ Đã sửa |
| AI-006 | EX2 | `OTHER` — CSS layout | Bong bóng chat người khác bị kéo giãn hết chiều ngang | ✅ Đã sửa |
| AI-007 | HW1 | `OTHER` — thiết kế bảo mật | Contract slide 30 `voterHash = sha256(req.ip + req.user.uid)` phá idempotent & dò ngược được | ✅ Đã sửa |
| AI-008 | HW2 | `DEAD-DEPENDENCY` — package hallucination | Contract slide 31 `import { client } from '@webmcp/runtime'` — gói không tồn tại (npm 404) | ✅ Đã sửa |
| AI-009 | HW2 | `UNGUARDED-AGENT` | Contract slide 31 `await client.requestUserInteraction()` không kiểm tra kết quả → từ chối vẫn ghi | ✅ Đã sửa |
| AI-010 | HW1 | `OTHER` — phiên bản bịa | AI ghi `"lucide-react": "^0.500.0"` trong khi bản hiện hành là 1.x | ✅ Đã sửa |
| AI-011 | HW3 | `OTHER` — ARIA sai chỗ | Contract slide 32 đặt `aria-expanded` trên drawer thay vì nút điều khiển | ✅ Đã sửa |
| AI-012 | HW3 | `REACTIVE-LOOP` (biến thể cleanup) | Bản sửa AI-002 dùng `pusher.connection.unbind_all()` → gỡ cả listener nội bộ của pusher-js | ✅ Đã sửa |
| AI-013 | HW3 | `OTHER` — cấu hình deploy | Script `start` dùng `--env-file=.env` → server không khởi động trên Render | ✅ Đã sửa |
| AI-014 | HW3 | `REACTIVE-LOOP` (biến thể tài nguyên) | Tạo `new Pusher()` mỗi lần đổi phòng → 7–13 WebSocket thay vì 1 | ✅ Đã sửa |

**Loại lỗi tham chiếu (Slide 29):**
`REACTIVE-LOOP` · `FIREBASE-V8` · `MONGOOSE-CALLBACK` · `DEAD-DEPENDENCY` · `UNGUARDED-AGENT` · `OTHER`

---

## Phần A — Exercises (Ex 0.1 → 3.2)

### AI-001 — Contract WebMCP lỗi thời (navigator vs document)
- **Bài / File:** `EX3/src/agent/modelContext.js`, `EX3/src/hooks/useEvidenceMcp.js`
- **Loại lỗi:** `OTHER` (API hallucination / tài liệu lỗi thời)
- **Code sai (theo slide 18, 27):**
  ```js
  navigator.modelContext.registerTool({
    name: 'searchEvidenceClips',
    parameters: { type: 'object', properties: { player: { type: 'string' } } },
    readOnlyHint: true,
    execute: async ({ player }) => queryClips(player),
  });
  return () => navigator.modelContext.unregisterTool('searchEvidenceClips');
  ```
- **Triệu chứng:** Đối chiếu đặc tả W3C WebMCP & tài liệu Chrome hiện tại: `modelContext` nằm trên `document`;
  tham số khai báo bằng `inputSchema`; `readOnlyHint` nằm trong `annotations`; không còn `unregisterTool` —
  gỡ tool bằng `AbortSignal` truyền vào `registerTool()`. Code theo slide sẽ không đăng ký đúng trên Chrome bật cờ WebMCP.
- **Nguyên nhân gốc:** Đặc tả WebMCP còn thử nghiệm và thay đổi nhanh; slide và AI dựa trên bản nháp cũ.
- **Bản sửa:** Lớp tương thích hỗ trợ cả hai chuẩn + mock cho dev:
  ```js
  export function getModelContext() {
    if (document.modelContext) return document.modelContext;               // chuẩn mới
    if ('modelContext' in navigator) return navigator.modelContext;         // chuẩn cũ (slide)
    return null;
  }
  export function registerTool(tool) {
    const mc = getModelContext();
    if (!mc) return () => {};
    const controller = new AbortController();
    mc.registerTool(tool, { signal: controller.signal });
    return () => {
      controller.abort();
      if (typeof mc.unregisterTool === 'function') mc.unregisterTool(tool.name);
    };
  }
  // Tool: inputSchema + annotations: { readOnlyHint: true }
  ```
- **Cách kiểm chứng:** Console: `__webmcp.list()` → 2 tool; `__webmcp.call('searchEvidenceClips', { player: 'Himass', limit: 3 })` → `{ ok: true, count: 3 }`; không có lỗi "Tool already registered" khi StrictMode mount 2 lần (chứng minh cleanup chạy).

---

### AI-002 — Cleanup Pusher gửi frame lên socket đã đóng
- **Bài / File:** `EX2/client/src/hooks/useRealtimeRoom.js`, `EX3/src/hooks/useRealtimeRoom.js`
- **Loại lỗi:** `REACTIVE-LOOP` (biến thể: cleanup không an toàn)
- **Code sai (bám contract slide 26):**
  ```js
  return () => {
    channel.unbind_all();
    pusher.unsubscribe(channelName);   // gọi cả khi socket chưa mở / đã đóng
    pusher.disconnect();
  };
  ```
- **Triệu chứng:** Console đỏ `WebSocket is already in CLOSING or CLOSED state` (`useRealtimeRoom.js:43`) mỗi khi Vite HMR / StrictMode remount lúc socket đang bắt tay.
- **Nguyên nhân gốc:** `unsubscribe()` gửi frame `pusher:unsubscribe` lên socket; khi cleanup chạy trước lúc kết nối xong, socket đã ở trạng thái CLOSING.
- **Bản sửa:**
  ```js
  return () => {
    channel.unbind_all();
    if (pusher.connection.state === 'connected') {
      pusher.unsubscribe(channelName);
    }
    pusher.connection.unbind_all();
    pusher.disconnect();   // server tự huỷ mọi subscription của kết nối
  };
  ```
- **Cách kiểm chứng:** F5 + lưu file nhiều lần → Console còn 0 lỗi; DevTools Network → Socket: vẫn đúng 1 kết nối Pusher mở qua 20 tin (`docs/sprint3-single-websocket.png`).
- **Ghi chú (HW3):** Bản sửa này vẫn còn lỗi — xem **AI-012** (`connection.unbind_all()`) và **AI-014** (tiêu chí "1 kết nối *đang mở*" chưa đủ).

---

### AI-003 — Escape sai shell trong commit message
- **Bài / File:** Lệnh git commit EX1
- **Loại lỗi:** `OTHER`
- **Code sai:**
  ```powershell
  git commit -m "feat(ex1): Express 5 + Mongoose 8 reels API with atomic \$inc endorse"
  ```
- **Triệu chứng:** Trong PowerShell, `\` không phải ký tự escape; `$inc` trong chuỗi nháy kép bị hiểu là biến rỗng → message mất chữ `$inc`.
- **Nguyên nhân gốc:** AI sinh lệnh theo cú pháp Bash, không tính tới môi trường Windows PowerShell của người dùng.
- **Bản sửa:**
  ```powershell
  git commit -m 'feat(ex1): Express 5 + Mongoose 8 reels API with atomic $inc endorse'
  ```
- **Cách kiểm chứng:** `git log --oneline` hiển thị đúng `$inc`.

---

### AI-004 — Lệnh copy thư mục sai trên PowerShell
- **Bài / File:** Tạo `EX3` từ `EX2/client`
- **Loại lỗi:** `OTHER`
- **Code sai:**
  ```powershell
  Copy-Item -Recurse EX2/client EX3 -Exclude node_modules
  ```
- **Triệu chứng:** (1) `EX3` đã tồn tại → bị copy lồng thành `EX3\client\...`, `npm install` báo `ENOENT package.json`; (2) `-Exclude` trong PowerShell 5 không loại trừ thư mục con sâu → nguy cơ copy cả `node_modules`.
- **Nguyên nhân gốc:** AI không tính hành vi khác nhau của `Copy-Item` khi đích đã tồn tại và giới hạn của `-Exclude`.
- **Bản sửa:**
  ```powershell
  Remove-Item -Recurse -Force EX3\client
  robocopy EX2\client EX3 /E /XD node_modules
  ```
- **Cách kiểm chứng:** `Get-ChildItem -Force EX3` → có `package.json`, `src`, không có thư mục `client`.

---

### AI-005 — App bar EX1 lệch khỏi cột reel
- **Bài / File:** `EX1/client/src/styles/Reels.css`
- **Loại lỗi:** `OTHER`
- **Code sai:**
  ```css
  .app-bar { position: fixed; inset: 0 0 auto 0; }
  ```
- **Triệu chứng:** Trên desktop, cột reel rộng 480px ở giữa nhưng tiêu đề `#JusticeForHimassTanVuu` dính mép trái màn hình, bị cắt chữ.
- **Nguyên nhân gốc:** AI đặt app bar theo viewport thay vì theo cột nội dung.
- **Bản sửa:**
  ```css
  .app-bar {
    position: fixed; top: 0; left: 50%; transform: translateX(-50%);
    width: 100%; max-width: 480px;
  }
  ```
- **Cách kiểm chứng:** Ảnh chụp trước/sau — tiêu đề nằm gọn trên khung video.

---

### AI-006 — Bong bóng chat bị kéo giãn
- **Bài / File:** `EX2/client/src/styles/ChatWorkspace.css`
- **Loại lỗi:** `OTHER`
- **Code sai:**
  ```css
  .chat-list { display: flex; flex-direction: column; }
  .chat-bubble { max-width: min(75%, 560px); }   /* thiếu align-self */
  ```
- **Triệu chứng:** Tin của người khác chiếm gần hết chiều ngang (flex item mặc định `align-items: stretch`).
- **Nguyên nhân gốc:** AI chỉ đặt `align-self: flex-end` cho tin của mình, quên tin của người khác.
- **Bản sửa:**
  ```css
  .chat-bubble { align-self: flex-start; max-width: min(75%, 560px); }
  ```
- **Cách kiểm chứng:** Mở 2 cửa sổ (thường + ẩn danh), bong bóng co theo nội dung.

---

## Phần B — Homeworks

### AI-007 — voterHash theo contract slide 30 vừa yếu vừa phá idempotent
- **Bài / File:** `HW1/server/lib/voterHash.js`, `HW1/server/models/AppealSignature.js`
- **Loại lỗi:** `OTHER` (thiết kế bảo mật trong code contract)
- **Code theo contract (slide 30):**
  ```js
  voterHash = sha256(req.ip + req.user.uid);
  ```
- **Vấn đề:**
  1. IP nằm trong khoá idempotent → cùng 1 tài khoản đổi mạng (wifi ↔ 4G) ra hash khác → **ủng hộ được nhiều lần**.
  2. SHA-256 không có khoá bí mật → ai có danh sách uid/IP đều tính lại được hash → **lộ ai đã ủng hộ clip nào**.
- **Nguyên nhân gốc:** Contract gộp hai mục đích khác nhau (khoá idempotent theo người dùng và dấu vết chống lạm dụng theo IP) vào một hash, và bỏ qua pepper.
- **Bản sửa:**
  ```js
  // Khoá idempotent: 1 tài khoản = 1 hash, có pepper bí mật
  computeVoterHash(uid) = HMAC_SHA256(VOTER_HASH_SALT, `uid:${uid}`)
  // IP lưu riêng, chỉ để phát hiện lạm dụng
  computeIpHash(ip)     = HMAC_SHA256(VOTER_HASH_SALT, `ip:${ip}`)
  // Unique index giữ nguyên: { reelId: 1, voterHash: 1 }
  ```
  Kèm: kiểm tra `VOTER_HASH_SALT` ≥ 32 ký tự khi khởi động; `app.set('trust proxy', 1)` để `req.ip` đúng sau proxy;
  ghi `AppealSignature` + `$inc` trong cùng một **transaction** để không bao giờ có chữ ký mà thiếu lượt đếm.
- **Cách kiểm chứng:** `npm run stress -- <reelId> 50 5` →
  Test A (1 tài khoản × 50 request): Δ = 1, `{200: 1, 409: 49}`;
  Test B (5 tài khoản): Δ = 5; Test C (không token): 401 (`docs/hw1-idempotent-stress.png`).

---

### AI-008 — Import gói `@webmcp/runtime` không tồn tại
- **Bài / File:** `HW2/client/src/agent/modelContext.js`, `HW2/client/src/agent/draftCommunityAppeal.js`
- **Loại lỗi:** `DEAD-DEPENDENCY` (package hallucination)
- **Code theo contract (slide 31):**
  ```js
  import { client } from '@webmcp/runtime';
  // ...
  await client.requestUserInteraction({ reason: 'Generate & stage community appeal' });
  ```
- **Triệu chứng:** `npm view @webmcp/runtime` → `404 Not Found — '@webmcp/runtime@*' is not in this registry`.
  Copy theo slide → Vite báo lỗi *Failed to resolve import* ngay khi chạy.
- **Nguyên nhân gốc:** Tên gói được bịa ra cho hợp lý. Trong WebMCP, `client` là tham số thứ hai mà trình duyệt truyền vào
  `execute(input, client)`, không phải module import.
- **Bản sửa:**
  ```js
  execute: async (input = {}, client) => {
    // ...
    const confirmed = await requestConsent(client, buildConsentMessage(draft, user));
    // ...
  }
  // requestConsent dùng client.requestUserInteraction nếu có, nếu không thì hộp xác nhận của trang
  ```
- **Cách kiểm chứng:** `npm view @webmcp/runtime` (404); app chạy không cần gói ngoài; `__webmcp.call('draftCommunityAppeal', …)` hiện hộp xác nhận.

---

### AI-009 — Consent gate không kiểm tra kết quả
- **Bài / File:** `HW2/client/src/agent/draftCommunityAppeal.js`
- **Loại lỗi:** `UNGUARDED-AGENT`
- **Code theo contract (slide 31):**
  ```js
  await client.requestUserInteraction({ reason: 'Generate & stage community appeal' });
  return stageAppealPayload(reelId, verifiedData);   // chạy dù người dùng từ chối
  ```
- **Triệu chứng:** Kết quả consent bị bỏ qua → người dùng bấm *Từ chối* thì đơn vẫn được lưu. Consent chỉ còn là hình thức (Slide 29 mục 05).
- **Nguyên nhân gốc:** Contract coi lời gọi consent là đủ, không xử lý giá trị trả về.
- **Bản sửa:**
  ```js
  const confirmed = await requestConsent(client, buildConsentMessage(draft, user));
  if (!confirmed) {
    throw new Error('Action canceled by user');   // không có request nào được gửi
  }
  const saved = await createAppealDraft(draft, 'agent');
  ```
  Kèm: validate Zod + chặn link/prompt injection TRƯỚC consent; hộp xác nhận hiện nguyên văn nội dung; rate limit 10s.
- **Cách kiểm chứng:** Gọi tool hợp lệ → bấm Cancel → Console `Uncaught Error: Action canceled by user`, panel nhật ký "Người dùng huỷ",
  danh sách bản nháp không tăng (`docs/hw2-agent-log.png`, `docs/hw2-agent-draft.png`).

---

### AI-010 — Phiên bản `lucide-react` bịa
- **Bài / File:** `HW1/client/package.json`
- **Loại lỗi:** `OTHER` (version hallucination)
- **Code sai:**
  ```json
  "lucide-react": "^0.500.0"
  ```
- **Triệu chứng:** `npm view lucide-react version` → `1.89.0`. Range `^0.500.0` chỉ nhận 0.x, không bao giờ lên 1.x → kẹt ở bản cũ.
- **Nguyên nhân gốc:** AI đoán số phiên bản từ trí nhớ thay vì tra registry.
- **Bản sửa:** `npm install lucide-react@latest` (HW1), và từ HW2 tra `npm view <pkg> version` trước khi ghi `package.json`:
  ```json
  "lucide-react": "^1.89.0"
  ```
- **Cách kiểm chứng:** `npm ls lucide-react` hiển thị 1.x; app hiển thị icon bình thường.

---

### AI-011 — `aria-expanded` đặt trên drawer thay vì nút điều khiển
- **Bài / File:** `HW3/client/src/components/ChatRoom.jsx`, `HW3/client/src/components/RoomDrawer.jsx`, `HW3/client/src/styles/ChatWorkspace.css`
- **Loại lỗi:** `OTHER` (ARIA sai chỗ trong code contract)
- **Code theo contract (slide 32):**
  ```jsx
  <nav className="chat-drawer" aria-expanded={drawerOpen}>
    {/* danh sách phòng */}
  </nav>
  ```
- **Triệu chứng:** `aria-expanded` không hợp lệ trên landmark `<nav>`; screen reader không báo trạng thái mở/đóng khi người dùng
  focus vào nút ☰ — người dùng bàn phím/khiếm thị không biết bấm nút sẽ làm gì. Nút ☰ không có liên kết nào tới vùng nó điều khiển.
- **Nguyên nhân gốc:** Contract nhầm *phần tử được mở* với *phần tử điều khiển*. Theo WAI-ARIA APG (Disclosure pattern),
  `aria-expanded` + `aria-controls` thuộc về nút bấm.
- **Bản sửa:**
  ```jsx
  <button
    type="button"
    className="drawer-toggle"
    aria-expanded={drawerOpen}
    aria-controls="room-drawer"
    aria-label="Danh sách phòng"
    onClick={() => dispatch({ type: ActionTypes.TOGGLE_DRAWER })}
  >
    <Menu aria-hidden="true" />
  </button>

  <nav id="room-drawer" className="chat-drawer" data-open={drawerOpen} aria-label="Phòng chat">
    {/* aria-current="true" cho phòng đang chọn; Esc đóng drawer; chọn phòng tự đóng */}
  </nav>
  ```
  ```css
  /* Trạng thái hiển thị lấy từ data-open, không từ ARIA */
  @container chatWorkspace (max-width: 600px) {
    .chat-drawer { position: absolute; display: none; }
    .chat-drawer[data-open='true'] { display: flex; }
  }
  ```
- **Cách kiểm chứng:** DevTools 375px → nút ☰ hiện, bấm → drawer đè lên khung chat, Esc đóng, chọn phòng tự đóng
  (`docs/hw3-drawer.png`); Lighthouse Accessibility **96** (`docs/hw3-lighthouse.png`).

---

### AI-012 — Bản sửa AI-002 gỡ cả listener nội bộ của pusher-js
- **Bài / File:** `HW3/client/src/hooks/useRealtimeRoom.js` (kế thừa từ EX2/EX3)
- **Loại lỗi:** `REACTIVE-LOOP` (biến thể: cleanup phá tài nguyên của thư viện)
- **Code sai (bản sửa của AI-002):**
  ```js
  return () => {
    channel.unbind_all();
    if (pusher.connection.state === 'connected') {
      pusher.unsubscribe(channelName);   // vẫn gửi frame ngay trước disconnect
    }
    pusher.connection.unbind_all();      // xoá cả listener nội bộ (ping/pong, retry)
    pusher.disconnect();
  };
  ```
- **Triệu chứng:** Khi đổi phòng liên tục ở HW3, Console lại xuất hiện lỗi ping/`WebSocket is already in CLOSING or CLOSED state`.
  `state === 'connected'` chỉ đúng tại thời điểm kiểm tra — `disconnect()` ngay sau đó vẫn đóng socket trong lúc frame unsubscribe đang gửi.
- **Nguyên nhân gốc:** `connection.unbind_all()` không phân biệt listener của app và listener pusher-js tự gắn để duy trì kết nối;
  điều kiện `connected` không chặn được race với `disconnect()`.
- **Bản sửa (commit `f41c463`):** chỉ gỡ đúng handler của mình, không gửi frame lên socket sắp đóng:
  ```js
  const handleStateChange = ({ current }) => dispatch({ type: ActionTypes.SET_CONNECTION, payload: current });
  const handleMessage = (data) => dispatch({ type: ActionTypes.APPEND_MESSAGE, payload: data });
  // ...
  return () => {
    channel.unbind(MESSAGE_EVENT, handleMessage);
    pusher.connection.unbind('state_change', handleStateChange);
    pusher.disconnect();
  };
  ```
  (Thiết kế "mỗi phòng một client" này tiếp tục bị thay ở **AI-014**.)
- **Cách kiểm chứng:** Đổi phòng nhanh nhiều lần + F5 → Console 0 lỗi.

---

### AI-013 — Script `start` phụ thuộc file `.env` không tồn tại trên Render
- **Bài / File:** `HW3/server/package.json`, `HW3/server/lib/firebaseAdmin.js`
- **Loại lỗi:** `OTHER` (cấu hình deploy)
- **Code sai:**
  ```json
  "scripts": {
    "dev": "node --watch --env-file=.env server.js",
    "start": "node --env-file=.env server.js"
  }
  ```
  ```js
  // firebaseAdmin.js chỉ đọc file JSON
  const serviceAccount = JSON.parse(readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'));
  ```
- **Triệu chứng:** `.env` và `serviceAccount.json` bị `.gitignore` (đúng quy tắc bảo mật) → trên Render không có 2 file này →
  Node dừng ngay với `node: .env: not found`; Firebase Admin không khởi tạo được.
- **Nguyên nhân gốc:** AI dùng chung lệnh dev cho production, không tính tới việc host cấp biến môi trường trực tiếp chứ không qua file.
- **Bản sửa:**
  ```json
  "scripts": {
    "dev": "node --watch --env-file=.env server.js",
    "start": "node server.js"
  }
  ```
  ```js
  // Ưu tiên biến môi trường base64 (Render), fallback file (local)
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  const serviceAccount = b64
    ? JSON.parse(Buffer.from(b64, 'base64').toString('utf8'))
    : JSON.parse(readFileSync(resolve(ROOT, process.env.FIREBASE_SERVICE_ACCOUNT_PATH), 'utf8'));
  ```
  Kèm: `CLIENT_ORIGINS` nhận nhiều origin (localhost + domain Vercel); `trust proxy`; `/api/health` trả 503 khi Mongo chưa sẵn sàng.
- **Cách kiểm chứng:** Render log `[db] Replica set: atlas-…-shard-0 (PRIMARY)` → `[stream] Watching rooms […]` → `Your service is live`;
  `GET https://lab5-hw3-server.onrender.com/api/v2/rooms` trả 2 phòng.

---

### AI-014 — Mỗi lần đổi phòng tạo một Pusher client mới
- **Bài / File:** `HW3/client/src/hooks/useRealtimeRoom.js`
- **Loại lỗi:** `REACTIVE-LOOP` (biến thể: tài nguyên đắt tạo trong effect phụ thuộc state)
- **Code sai:**
  ```js
  useEffect(() => {
    const pusher = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER }); // socket mới mỗi lần roomId đổi
    const channel = pusher.subscribe(`room-${roomId}`);
    // ...
    return () => { /* ... */ pusher.disconnect(); };
  }, [roomId, dispatch]);
  ```
- **Triệu chứng:** Trên bản production (Vercel), DevTools → Network → Socket: **7 rồi 13** kết nối `ws-ap1.pusher.com` sau vài lần đổi phòng
  (chỉ 1 ở trạng thái Pending, còn lại đã đóng). Vi phạm yêu cầu "1 WebSocket cho toàn phiên"; mỗi lần đổi phòng mất ~200–600ms bắt tay lại.
- **Nguyên nhân gốc:** Gắn vòng đời *kết nối* vào vòng đời *phòng*. Tiêu chí kiểm chứng ở AI-002 chỉ đếm số socket **đang mở**
  nên không phát hiện được.
- **Bản sửa (commit `3be806a`):** một client dùng chung cấp module; đổi phòng chỉ subscribe/unsubscribe channel, không bao giờ `disconnect()`:
  ```js
  let pusherClient = null;
  function getPusher() {
    if (!pusherClient) pusherClient = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
    return pusherClient;
  }

  useEffect(() => {
    if (!roomId) return;
    const pusher = getPusher();
    const channelName = `room-${roomId}`;
    dispatch({ type: ActionTypes.SET_CONNECTION, payload: pusher.connection.state }); // socket có thể đã connected
    pusher.connection.bind('state_change', handleStateChange);
    const channel = pusher.subscribe(channelName);
    channel.bind(MESSAGE_EVENT, handleMessage);
    return () => {
      channel.unbind(MESSAGE_EVENT, handleMessage);
      pusher.unsubscribe(channelName);                 // an toàn: socket vẫn mở
      pusher.connection.unbind('state_change', handleStateChange);
    };
  }, [roomId, dispatch]);
  ```
- **Cách kiểm chứng:** Clear Network → Ctrl+F5 → đổi phòng 5–6 lần + gửi 20 tin → đúng **1** dòng websocket (Pending),
  initiator `index-CWTUB6Hg.js` (bản mới) (`docs/hw3-single-socket.png`); 2 cửa sổ vẫn nhận tin realtime (`docs/hw3-realtime.png`).

---

## Các mẫu hallucination trong Slide 29 đã chủ động phòng tránh

Không phát sinh lỗi vì đã áp dụng chuẩn ngay từ đầu (ghi lại để đối chiếu khi defense):

| Slide 29 | Mẫu sai thường gặp | Cách làm trong repo | File |
|---|---|---|---|
| 01 Reactive Loop | `useEffect(..., [roomId, messages])` | deps `[roomId, dispatch]` + `APPEND_MESSAGE` | `EX2/client/src/hooks/useRealtimeRoom.js` |
| 02 Firebase v8 | `firebase.initializeApp()`, `firebase.auth()` | `initializeApp` + `getAuth` modular | `EX2/client/src/lib/firebase.js`, `HW1/client/src/lib/firebase.js` |
| 03 Mongoose callbacks | `findById(id, (err, doc) => …)`, `useNewUrlParser` | `await` + Express 5 error handler | `EX1/server/db.js`, `HW1/server/routes/reels.js` |
| 04 Dead dependencies | `react-ticker`, `@material-ui/core`, `phosphor-react` | CSS `@keyframes marquee` + `translate3d`; `lucide-react` | `HW1/client/src/components/TelemetryTicker.jsx` |
| 05 Unguarded agent | Tool mutate không hỏi người dùng | `requestConsent()` + kiểm tra kết quả trước mọi network request | `EX3/src/agent/sendSupportMessage.js`, `HW2/client/src/agent/draftCommunityAppeal.js` |