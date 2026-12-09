// Lớp tương thích WebMCP (từ EX3) + NHẬT KÝ HOẠT ĐỘNG AGENT
// - Chuẩn mới: document.modelContext, inputSchema, annotations, gỡ bằng AbortSignal
// - Chuẩn cũ (slide): navigator.modelContext, unregisterTool(name)
// - Không hỗ trợ + đang dev → mock: window.__webmcp
// - Mỗi lần agent gọi tool → ghi log (UI đọc qua useSyncExternalStore)
// Lưu ý: KHÔNG có gói '@webmcp/runtime' (slide 31) — `client` được truyền vào execute(input, client).

export function getModelContext() {
  if (typeof document !== 'undefined' && document.modelContext) return document.modelContext;
  if (typeof navigator !== 'undefined' && 'modelContext' in navigator) return navigator.modelContext;
  return null;
}

export function isNativeWebMcp() {
  const mc = getModelContext();
  return Boolean(mc && !mc.__isMock);
}

// ---------- Agent activity log (external store) ----------
const MAX_LOG = 30;
let logEntries = [];
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

export function subscribeAgentLog(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAgentLog() {
  return logEntries; // tham chiếu chỉ đổi khi có log mới → an toàn cho useSyncExternalStore
}

function addLog(entry) {
  logEntries = [entry, ...logEntries].slice(0, MAX_LOG);
  emit();
}

function updateLog(id, patch) {
  logEntries = logEntries.map((e) => (e.id === id ? { ...e, ...patch } : e));
  emit();
}

function summarize(value) {
  try {
    const text = JSON.stringify(value);
    return text.length > 160 ? `${text.slice(0, 160)}…` : text;
  } catch {
    return String(value);
  }
}

// Bọc execute để ghi log: running → success | rejected | canceled | error
function withActivityLog(tool) {
  return async (input, client) => {
    const id = crypto.randomUUID();
    const startedAt = performance.now();

    addLog({
      id,
      tool: tool.name,
      readOnly: Boolean(tool.annotations?.readOnlyHint),
      input: summarize(input),
      status: 'running',
      at: new Date().toISOString(),
    });

    try {
      const result = await tool.execute(input, client);
      updateLog(id, {
        status: result?.ok === false ? 'rejected' : 'success',
        output: summarize(result?.ok === false ? result.error ?? result.errors : result),
        ms: Math.round(performance.now() - startedAt),
      });
      return result;
    } catch (err) {
      updateLog(id, {
        status: err?.message === 'Action canceled by user' ? 'canceled' : 'error',
        output: err?.message ?? String(err),
        ms: Math.round(performance.now() - startedAt),
      });
      throw err;
    }
  };
}

// ---------- Đăng ký tool: trả về hàm cleanup cho useEffect ----------
export function registerTool(tool) {
  const mc = getModelContext();
  if (!mc) return () => {};

  const wrapped = { ...tool, execute: withActivityLog(tool) };
  const controller = new AbortController();

  Promise.resolve(mc.registerTool(wrapped, { signal: controller.signal })).catch((err) => {
    if (err?.name !== 'AbortError') console.error(`[webmcp] register "${tool.name}" failed:`, err);
  });

  return () => {
    controller.abort();                                     // chuẩn mới
    if (typeof mc.unregisterTool === 'function') {          // chuẩn cũ (slide)
      try { mc.unregisterTool(tool.name); } catch { /* đã gỡ */ }
    }
  };
}

// ---------- Consent gate ----------
// Trả về true/false. Tool mutate PHẢI kiểm tra kết quả và dừng nếu false.
export async function requestConsent(client, message) {
  const ask = () => window.confirm(`🤖 AI agent yêu cầu:\n\n${message}\n\nBạn có đồng ý không?`);

  if (client && typeof client.requestUserInteraction === 'function') {
    return Boolean(await client.requestUserInteraction(async () => ask()));
  }
  return ask();
}

// ---------- Mock cho môi trường dev ----------
export function installDevMock() {
  if (getModelContext() || !import.meta.env.DEV) return;

  const tools = new Map();
  const mock = {
    __isMock: true,
    async registerTool(tool, { signal } = {}) {
      if (tools.has(tool.name)) throw new Error(`Tool "${tool.name}" already registered`);
      tools.set(tool.name, tool);
      signal?.addEventListener('abort', () => tools.delete(tool.name), { once: true });
    },
    unregisterTool(name) {
      tools.delete(name);
    },
  };

  Object.defineProperty(document, 'modelContext', { value: mock, configurable: true });

  // Đóng vai "AI agent" trong DevTools Console
  window.__webmcp = {
    list: () =>
      [...tools.values()].map((t) => ({
        name: t.name,
        readOnly: Boolean(t.annotations?.readOnlyHint),
        untrustedContent: Boolean(t.annotations?.untrustedContentHint),
        description: t.description,
      })),
    schema: (name) => tools.get(name)?.inputSchema,
    call: async (name, input = {}) => {
      const tool = tools.get(name);
      if (!tool) throw new Error(`Tool "${name}" chưa được đăng ký`);
      const client = { requestUserInteraction: async (cb) => cb() };
      return tool.execute(input, client);
    },
  };

  console.info('[webmcp] Dev mock active — thử: __webmcp.list(), __webmcp.schema("draftCommunityAppeal")');
}