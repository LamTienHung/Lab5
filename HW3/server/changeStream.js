import { Message } from './models/Message.js';
import { pusher, roomChannel, MESSAGE_EVENT } from './lib/pusher.js';
import { ROOM_IDS } from './data/rooms.js';

// HW3 — SCOPED MongoDB Change Stream → Pusher broadcast
// Chỉ theo dõi: thao tác INSERT + roomId thuộc danh sách phòng hợp lệ.
// Có resume token + reconnect backoff khi stream lỗi.

const PIPELINE = [
  {
    $match: {
      operationType: 'insert',
      'fullDocument.roomId': { $in: [...ROOM_IDS] },
    },
  },
];

let stream = null;
let resumeToken = null;
let retryDelay = 1000;
let retryTimer = null;
let stopped = false;

function toPayload(doc) {
  return {
    _id: doc._id.toString(),           // key ổn định cho React
    roomId: doc.roomId,
    senderUid: doc.senderUid,
    senderName: doc.senderName,
    senderPhoto: doc.senderPhoto ?? null,
    role: doc.role,
    text: doc.text,
    createdAt: doc.createdAt,
  };
}

function open() {
  const options = resumeToken ? { resumeAfter: resumeToken } : {};

  stream = Message.watch(PIPELINE, options);
  console.log(`[stream] Watching rooms [${ROOM_IDS.join(', ')}]${resumeToken ? ' (resumed)' : ''}`);

  stream.on('change', async (change) => {
    resumeToken = change._id;
    retryDelay = 1000;

    const doc = change.fullDocument;
    try {
      await pusher.trigger(roomChannel(doc.roomId), MESSAGE_EVENT, toPayload(doc));
      console.log(`[stream] → ${roomChannel(doc.roomId)} ${doc._id}`);
    } catch (err) {
      console.error('[stream] Pusher trigger failed:', err.message);
    }
  });

  stream.on('error', (err) => {
    console.error('[stream] Error:', err.message);
    scheduleReconnect();
  });

  stream.on('close', () => {
    if (!stopped) scheduleReconnect();
  });
}

function scheduleReconnect() {
  if (stopped || retryTimer) return;

  stream?.removeAllListeners();
  stream?.close().catch(() => {});
  stream = null;

  console.warn(`[stream] Reconnecting in ${retryDelay / 1000}s...`);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    try {
      open();
    } catch (err) {
      console.error('[stream] Reopen failed:', err.message);
      scheduleReconnect();
    }
  }, retryDelay);

  retryDelay = Math.min(retryDelay * 2, 30_000);
}

export function startMessageStream() {
  stopped = false;
  open();
}

export async function stopMessageStream() {
  stopped = true;
  clearTimeout(retryTimer);
  retryTimer = null;
  if (stream) {
    stream.removeAllListeners();
    await stream.close().catch(() => {});
    stream = null;
  }
}