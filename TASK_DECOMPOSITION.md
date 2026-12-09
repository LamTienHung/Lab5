# Task Decomposition — UIT S3T Lab 5

> Trạng thái: ⬜ chưa làm · 🟨 đang làm · ✅ xong
> Cập nhật lần cuối: sau HW3.

## Tổng quan

| Phần | Nội dung | Thư mục | Trạng thái |
|---|---|---|---|
| Ex 0.1 + 0.2 | Split Context + Derived Pagination | `EX0/` | ✅ |
| Ex 1.1 + 1.2 | 60fps Reels + Mongoose 8 `$inc` | `EX1/` | ✅ |
| Ex 2.1 + 2.2 | WebSocket không leak, Change Streams, Firebase v10 | `EX2/` | ✅ |
| Ex 3.1 + 3.2 | WebMCP + Consent Gate + llms.txt + refactor | `EX3/` | ✅ |
| HW1 | Telemetry Reels + Idempotent Endorse | `HW1/` | ✅ |
| HW2 | Agentic WebMCP Evidence & Chat Copilot | `HW2/` | ✅ |
| HW3 | Multi-Room Chat & Production Deploy | `HW3/` | ✅ |

---

## EX0 — Split Context & Derived State

### Ex 0.1 — Pure useReducer & Split Context
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 0.1.1 | Khởi tạo Vite + React 19 | `npm run dev` chạy được | ✅ |
| 0.1.2 | `appReducer.js` thuần | Không side-effect; action lạ → trả nguyên state | ✅ |
| 0.1.3 | `AppProvider.jsx` tách 2 context | `AppStateContext` + `AppDispatchContext` riêng biệt | ✅ |
| 0.1.4 | Hooks `useAppState` / `useAppDispatch` | Throw lỗi nếu dùng ngoài Provider | ✅ |
| 0.1.5 | Đồng bộ `dataset.theme` | `useEffect([state.theme])`, toggle đúng chiều dark ↔ light | ✅ |
| 0.1.6 | `ThemeToggle`, `TabBar` | `className`; `aria-pressed`; WAI-ARIA Tabs; nút ≥ 44×44px | ✅ |

### Ex 0.2 — Zero-Effect Pagination & Container Queries
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 0.2.1 | Dữ liệu mẫu `clips.js` | Mỗi item có `_id` duy nhất | ✅ |
| 0.2.2 | `EvidenceGrid` derived | `totalPages`, `visibleItems` tính trong render; **0** useEffect | ✅ |
| 0.2.3 | `Pagination` | Disable Prev/Next ở biên; `aria-current="page"` | ✅ |
| 0.2.4 | Lọc theo player tag | Đổi filter → reset về trang 1 qua reducer | ✅ |
| 0.2.5 | CSS responsive | `100dvh`, `@container`, không có width cố định 800px | ✅ |

### Sprint 1 — Evidence Dashboard Shell
- [x] Ghép AppProvider + EvidenceGrid thành UI shell responsive
- [x] React DevTools Profiler: đổi trang → `ThemeToggle`, `TabBar` **"Did not render"** (`docs/sprint1-profiler-*.png`)
- [x] ≥ 2 commit nguyên tử

---

## EX1 — Reels & Atomic Counter

### Ex 1.2 — Express 5 + Mongoose 8 (server)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 1.2.1 | Kết nối Mongoose 8 | Không dùng `useNewUrlParser` / `useUnifiedTopology` | ✅ |
| 1.2.2 | Schema `EvidenceReel` | `endorsements: { type: Number, default: 0, min: 0 }`, `timestamps: true`, index | ✅ |
| 1.2.3 | `GET /api/v2/reels` | Trả danh sách, sort `createdAt: -1` | ✅ |
| 1.2.4 | `PATCH /api/v2/reels/:id/endorse` | `$inc` nguyên tử; 404 nếu không tồn tại; 400 nếu id sai | ✅ |
| 1.2.5 | Error middleware | Không try/catch thừa; trả JSON lỗi | ✅ |
| 1.2.6 | `seed.js` | Tạo dữ liệu mẫu có `videoUrl`, `fps`, `verticalRecoilDeg` | ✅ |

### Ex 1.1 — 60fps Vertical Reels (client)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 1.1.1 | `ReelFeed` | `height: 100dvh`, `scroll-snap-type: y mandatory` | ✅ |
| 1.1.2 | `ReelCard` + IntersectionObserver | `threshold: 0.75`; `play().catch()`; pause khi ra khỏi màn hình; `disconnect()` | ✅ |
| 1.1.3 | Video layout | `object-fit: cover`, CLS = 0 | ✅ |
| 1.1.4 | `TelemetryTicker` | `@keyframes` + `translate3d`; tắt khi `prefers-reduced-motion` | ✅ |
| 1.1.5 | Nút Endorse | Gọi PATCH, cập nhật số từ response server | ✅ |

### Sprint 2 — Handcam Reels & Atomic Petition
- [x] Cuộn nhanh: chỉ 1 video phát tại một thời điểm
- [x] Stress test: 50 request đồng thời → `endorsements` tăng đúng 50 (`docs/sprint2-stress-test.png`)
- [x] ≥ 2 commit nguyên tử

---

## EX2 — Real-Time Chat

### Ex 2.2 — Change Streams & Token Guard (server)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 2.2.0 | MongoDB replica set | `rs0` PRIMARY, URI có `?replicaSet=rs0` | ✅ |
| 2.2.1 | Schema `Message` | `roomId`, `senderUid`, `senderName`, `role`, `text`, `timestamps` | ✅ |
| 2.2.2 | `firebaseAdmin.js` | Modular `firebase-admin/app`, đọc credential từ `.env` | ✅ |
| 2.2.3 | `verifyFirebaseToken` | 401 khi thiếu/sai token; gắn `req.user` | ✅ |
| 2.2.4 | `POST /api/v2/rooms/:roomId/messages` | Có guard; validate text; **không** tự trigger Pusher | ✅ |
| 2.2.5 | `changeStream.js` | `watch` insert → `pusher.trigger` kèm `_id`; `error` + resume token + backoff | ✅ |
| 2.2.6 | `GET` lịch sử tin nhắn | Trả tối đa 100 tin gần nhất theo room | ✅ |

### Ex 2.1 — Leak-Free WebSocket & Firebase v10 (client)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 2.1.1 | `lib/firebase.js` | Modular SDK: `initializeApp`, `getAuth`, `GoogleAuthProvider` | ✅ |
| 2.1.2 | `LoginButton` | `signInWithPopup` / `signOut`; `onAuthStateChanged` có cleanup | ✅ |
| 2.1.3 | `useRealtimeRoom` | Deps `[roomId, dispatch]`; cleanup an toàn (RT2) | ✅ |
| 2.1.4 | Reducer `APPEND_MESSAGE` | Chống trùng theo `_id` | ✅ |
| 2.1.5 | `ChatRoom` / `MessageList` | `role="log"` + `aria-live="polite"`; key `_id`; `Authorization: Bearer` | ✅ |
| 2.1.6 | Env | Chỉ `VITE_*`; có `.env.example` | ✅ |

---

## EX3 — Agentic Web

### Ex 3.1 — WebMCP Read-Only Tool
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 3.1.1 | Lớp tương thích `modelContext.js` | `document.modelContext` → fallback `navigator`; dev mock `__webmcp` | ✅ |
| 3.1.2 | `searchEvidenceClips` | `inputSchema` + `annotations.readOnlyHint: true`; validate input | ✅ |
| 3.1.3 | Cleanup | AbortSignal + `unregisterTool` khi unmount | ✅ |
| 3.1.4 | Fallback UI | `McpStatus`: native / mock / unsupported | ✅ |

### Ex 3.2 — Consent Gate, llms.txt & Refactor
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| 3.2.1 | `sendSupportMessage` | Consent trước POST; Cancel → throw, không request | ✅ |
| 3.2.2 | Validate input agent | `enum` roomId, ≤ 500 ký tự, bỏ ký tự điều khiển, rate limit 5s | ✅ |
| 3.2.3 | `public/llms.txt` | Tool, endpoint, rate limit, safety policy | ✅ |
| 3.2.4 | `public/robots.txt` | Chặn `/api/`, AI crawler chỉ đọc `/` và `llms.txt` | ✅ |
| 3.2.5 | Refactor UI | `lucide-react` + CSS Modules (`LoginButton.module.css`) | ✅ |
| 3.2.6 | Tool ghi theo đăng nhập | Chỉ đăng ký khi đã đăng nhập; đăng xuất → gỡ | ✅ |

### Sprint 3 — Real-Time Agentic Chat Workspace
- [x] Ghép `useRealtimeRoom` + Firebase Auth + Change Stream + `sendSupportMessage`
- [x] DevTools → Network → Socket: đúng **1** kết nối qua 20 tin nhắn (`docs/sprint3-single-websocket.png`)
- [x] Agent gửi tin → hộp xác nhận → chỉ gửi khi người dùng đồng ý; tin hiện nhãn Agent
- [x] ≥ 2 commit nguyên tử

> Ghi chú: ở HW3 tiêu chí được siết lại thành "1 kết nối **cho cả phiên**, kể cả khi đổi phòng" — xem `AI_FAILURE_AUDIT.md` AI-014.

---

## HW1 — Telemetry Reels Platform

### Backend
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H1.1 | Dữ liệu vụ việc | Mốc 23/09/2026 theo đề, ghi nguồn + disclaimer | ✅ |
| H1.2 | `EvidenceReel` mở rộng | `stage`, `zone`, `syncOffsetMs`, `recordedAt`; index `{ player, stage }` | ✅ |
| H1.3 | `AppealSignature` | Unique index `{ reelId, voterHash }` | ✅ |
| H1.4 | `voterHash` | HMAC-SHA256 với `VOTER_HASH_SALT`; IP hash riêng | ✅ |
| H1.5 | `PATCH /:id/endorse` | Transaction (chữ ký + `$inc`); E11000 → **409** kèm số hiện tại | ✅ |
| H1.6 | `GET /api/v2/me/endorsements` | Trả `reelIds` đã ủng hộ (cần token) | ✅ |
| H1.7 | `GET /api/v2/case` | Trả meta + timeline | ✅ |
| H1.8 | Stress test | 1 người × 50 → Δ1 (1×200, 49×409); 5 người → Δ5; không token → 401 | ✅ |

### Frontend
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H1.9 | Reels feed | 100dvh, scroll-snap, IntersectionObserver 0.75, `play().catch()` | ✅ |
| H1.10 | `RecoilTelemetryHud` | fps / recoil (vs zone) / sync; badge NOMINAL / MARGINAL / DESYNC | ✅ |
| H1.11 | Ticker | CSS marquee `translate3d`, reduced-motion | ✅ |
| H1.12 | Derived filtering | Player × stage bằng `useMemo`; 0 useEffect; reset bằng `key` | ✅ |
| H1.13 | AbortController | Fetch reels / case / me có teardown | ✅ |
| H1.14 | Endorse UI | `aria-pressed`, 200/409 → `MARK_ENDORSED`; giữ trạng thái sau F5 | ✅ |
| H1.15 | Case timeline | `<details>` + `<time>`, không useState | ✅ |

### Bằng chứng
- [x] `docs/hw1-idempotent-stress.png`
- [x] `docs/hw1-hud-desync.png`
- [x] `docs/hw1-endorse-persisted.png`
- [x] ~10 commit nguyên tử

---

## HW2 — Agentic WebMCP Evidence & Chat Copilot

### Backend
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H2.1 | Server HW2 từ HW1 | DB `lab5_hw2`, giữ endorse idempotent | ✅ |
| H2.2 | Rate limit đọc | 100 req/min/IP, 429 + `Retry-After` + `RateLimit-*` | ✅ |
| H2.3 | `GET /reels/:id/telemetry` | fps, `frameDeltaMs`, recoil, sync | ✅ |
| H2.4 | `AppealDraft` | `status` chỉ `draft`; `origin` human/agent; 1–5 reel; tóm tắt 20–1000 | ✅ |
| H2.5 | `POST /api/v2/appeals` | Token + Zod + bỏ HTML + cấm link + reel tồn tại + 10 bản nháp/giờ | ✅ |
| H2.6 | `GET /api/v2/appeals/mine` | 20 bản nháp gần nhất, không trả `authorHash` | ✅ |

### Agent (WebMCP)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H2.7 | Schema Zod dùng chung | `z.toJSONSchema` → `inputSchema`; `.strict()` → `additionalProperties: false` | ✅ |
| H2.8 | `queryEvidenceTelemetry` | `readOnlyHint` + `untrustedContentHint`; kết quả bọc `untrustedContent` | ✅ |
| H2.9 | `compareBanTimeline` | Read-only; quan sát khách quan, không phán quyết | ✅ |
| H2.10 | `draftCommunityAppeal` | Zod → chặn link/injection → consent (kiểm tra kết quả) → POST | ✅ |
| H2.11 | Lifecycle | Đăng ký trong `useEffect`; tool ghi chỉ khi đăng nhập; cleanup AbortSignal | ✅ |
| H2.12 | Nhật ký agent | `useSyncExternalStore`; trạng thái success/rejected/canceled/error | ✅ |
| H2.13 | `llms.txt` + `robots.txt` | Trong `client/public/`, khớp 3 tool & rate limit | ✅ |

### Giao diện người dùng (dual-interface)
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H2.14 | `EvidenceTable` | `<caption>`, `<th scope>`, badge chữ, nút so sánh `aria-pressed` | ✅ |
| H2.15 | `TimelineCompare` | Cùng hàm `compareWithTimeline`, derived bằng `useMemo` | ✅ |
| H2.16 | `AppealComposer` | Cùng schema Zod; `fieldset/legend`, `aria-invalid`, `aria-describedby` | ✅ |
| H2.17 | `AppealDrafts` | Nhãn nguồn 🤖 agent / 👤 người dùng; trạng thái nháp | ✅ |

### Bằng chứng
- [x] `docs/hw2-rate-limit.png` (200 × 99–100, 429 × 5–6)
- [x] `docs/hw2-console-tests.png` (10 bước gọi tool)
- [x] `docs/hw2-agent-log.png`
- [x] `docs/hw2-agent-draft.png`
- [x] ~9 commit nguyên tử

---

## HW3 — Multi-Room Real-Time Chat & Production Deploy

**Production:**
- Client (Vercel): https://lab5-ebon.vercel.app
- Server (Render): https://lab5-hw3-server.onrender.com — health: `/api/health`
- Database: MongoDB Atlas M0 (Singapore), DB `lab5_hw3`

### Backend
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H3.1 | Server HW3 từ EX2 | `robocopy /XD node_modules`; DB `lab5_hw3` | ✅ |
| H3.2 | Danh sách phòng cố định | `data/rooms.js` (frozen): Room A *Community Appeal Hub* `#JusticeForHimassTanVuu`, Room B *Hẹn Hò Nhưng Không Yêu* `#TacticalRoom`; `GET /api/v2/rooms` | ✅ |
| H3.3 | Validate `roomId` | Phòng không tồn tại → **404** trước mọi truy vấn | ✅ |
| H3.4 | `GET /rooms/:roomId/messages` | `limit` 1–100, projection gọn, trả theo thứ tự thời gian | ✅ |
| H3.5 | Token guard | `POST /rooms/:roomId/messages` → **401** trước khi ghi MongoDB; `role` luôn `user` | ✅ |
| H3.6 | Change Stream đa phòng | `$match: { operationType: 'insert', 'fullDocument.roomId': { $in: ROOM_IDS } }`; resume token + backoff 1s → 30s; trigger channel `room-<id>` | ✅ |
| H3.7 | Sẵn sàng production | CORS nhiều origin (`CLIENT_ORIGINS`), `trust proxy`, `/api/health` 200/503, SIGTERM shutdown | ✅ |
| H3.8 | Secret không qua file | `start` = `node server.js` (không `--env-file`); service account qua `FIREBASE_SERVICE_ACCOUNT_BASE64` (AI-013) | ✅ |

### Frontend
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H3.9 | Reducer đa phòng | `SET_ROOMS`, `SET_ROOM` (đóng drawer), `SET_HISTORY`, `APPEND_MESSAGE` chống trùng `_id` + giới hạn 200 | ✅ |
| H3.10 | Cold start Render | `fetchRooms` retry backoff 2s → 20s; trạng thái "Đang đánh thức server…" / lỗi | ✅ |
| H3.11 | 1 WebSocket cho cả phiên | 1 Pusher client cấp module; đổi phòng chỉ subscribe/unsubscribe; không `disconnect()` (AI-014) | ✅ |
| H3.12 | Lịch sử theo phòng | Fetch có `AbortController`, đổi phòng nhanh không lẫn dữ liệu | ✅ |
| H3.13 | Container query drawer | `@container chatWorkspace (max-width: 600px)` → drawer overlay; nút ☰ `aria-expanded` + `aria-controls`; drawer `data-open`; Esc đóng; `aria-current` (AI-011) | ✅ |
| H3.14 | API base URL | `VITE_API_BASE_URL` (rỗng ở local dùng proxy Vite; URL Render ở production) | ✅ |

### Deploy
| # | Task | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| H3.15 | MongoDB Atlas | M0 Singapore; user quyền *readWrite*; IP `0.0.0.0/0`; replica set `atlas-…-shard-0` PRIMARY → Change Streams chạy | ✅ |
| H3.16 | Server → Render | Root `HW3/server`, `npm install` / `npm start`, Node 22, Free, health check `/api/health` → *Live* | ✅ |
| H3.17 | Client → Vercel | Root `HW3/client`, preset Vite, 7 biến `VITE_*`, auto-deploy khi push `main` | ✅ |
| H3.18 | Kết nối các dịch vụ | `CLIENT_ORIGINS` có domain Vercel; Firebase *Authorized domains* có `lab5-ebon.vercel.app` | ✅ |

### Bằng chứng
- [x] `docs/hw3-realtime.png` — 2 cửa sổ (đăng nhập + ẩn danh) nhận tin realtime trên production
- [x] `docs/hw3-single-socket.png` — đúng **1** WebSocket sau Ctrl+F5, đổi phòng nhiều lần, 20 tin
- [x] `docs/hw3-drawer.png` — 375px, drawer overlay đang mở
- [x] `docs/hw3-lighthouse.png` — Accessibility **96**
- [x] Commit nguyên tử (bootstrap → drawer → fix cleanup → single connection → docs)

---

## Live Defense Checklist (Slide 28)
- [ ] A — Chứng minh Split Context: nút dispatch-only không làm sibling re-render
- [ ] B — Refactor 2 useEffect lọc/phân trang → 1 `useMemo`, key `_id`
- [ ] C — Sửa leak trong `useRealtimeRoom`, ổn định với 50 tin / 2 giây
- [ ] D — Thêm tool `mutateReelTelemetry` có consent gate + cleanup khi unmount