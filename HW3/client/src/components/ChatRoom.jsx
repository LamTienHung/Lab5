import { useState } from 'react';
import { Menu, Send, Loader2, Wifi, WifiOff } from 'lucide-react';
import { useAppState, useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import { postMessage } from '../lib/api.js';
import RoomDrawer from './RoomDrawer.jsx';
import MessageList from './MessageList.jsx';

const CONNECTION_LABEL = {
  idle: 'Chưa kết nối',
  connecting: 'Đang kết nối…',
  connected: 'Đã kết nối realtime',
  unavailable: 'Mất kết nối — đang thử lại…',
  failed: 'Không kết nối được',
  disconnected: 'Đã ngắt kết nối',
};

// Ô soạn tin tách riêng → gõ phím chỉ render Composer
function Composer({ roomId, disabled }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const trimmed = text.trim();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!trimmed || sending) return;

    setSending(true);
    setError('');
    try {
      await postMessage(roomId, trimmed);
      setText(''); // tin sẽ hiện khi Pusher đẩy về (Change Stream)
    } catch (err) {
      setError(
        err.status === 401
          ? 'Phiên đăng nhập hết hạn, hãy đăng nhập lại.'
          : err.details?.[0]?.message || 'Gửi thất bại, thử lại.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <label htmlFor="chat-input" className="visually-hidden">Nội dung tin nhắn</label>
      <input
        id="chat-input"
        className="composer__input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={disabled ? 'Đăng nhập để gửi tin nhắn' : 'Nhập tin nhắn…'}
        maxLength={1000}
        autoComplete="off"
        disabled={disabled}
      />
      <button
        type="submit"
        className="btn btn--primary chat-send-btn"
        disabled={disabled || !trimmed || sending}
        aria-label={sending ? 'Đang gửi' : 'Gửi tin nhắn'}
        title="Gửi"
      >
        {sending ? <Loader2 size={20} aria-hidden="true" className="spin" /> : <Send size={20} aria-hidden="true" />}
      </button>
      {error && <p className="composer__error" role="alert">{error}</p>}
    </form>
  );
}

export default function ChatRoom() {
  const { rooms, activeRoom, messages, user, connection, drawerOpen, serverStatus } = useAppState();
  const dispatch = useAppDispatch();

  // 1 WebSocket cho phòng hiện tại — chỉ reconnect khi đổi phòng
  useRealtimeRoom(activeRoom);

  if (serverStatus === 'down') {
    return (
      <p className="chat-status" role="alert">
        Không kết nối được server. Kiểm tra server HW3 (local: cổng 4001, production: Render) rồi tải lại trang.
      </p>
    );
  }

  if (!activeRoom) {
    return (
      <p className="chat-status" role="status">
        <Loader2 size={18} aria-hidden="true" className="spin" /> Đang đánh thức server… (lần đầu có thể mất tới 1 phút)
      </p>
    );
  }

  const room = rooms.find((r) => r.id === activeRoom);
  const ConnIcon = connection === 'connected' ? Wifi : WifiOff;

  return (
    <div className="chat-workspace-container">
      <RoomDrawer rooms={rooms} activeRoom={activeRoom} open={drawerOpen} />

      <section className="chat" aria-labelledby="chat-heading">
        <header className="chat__header">
          <button
            type="button"
            className="icon-btn drawer-toggle"
            aria-expanded={drawerOpen}
            aria-controls="room-drawer"
            aria-label={drawerOpen ? 'Đóng danh sách phòng' : 'Mở danh sách phòng'}
            onClick={() => dispatch({ type: ActionTypes.TOGGLE_DRAWER })}
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <div className="chat__heading">
            <h2 id="chat-heading" className="chat__title">{room?.name}</h2>
            <p className="chat__desc">{room?.description}</p>
          </div>

          <p className={`conn conn--${connection}`} role="status">
            <ConnIcon size={14} aria-hidden="true" />
            {CONNECTION_LABEL[connection] ?? connection}
          </p>
        </header>

        <MessageList messages={messages} currentUid={user?.uid} />

        <Composer key={activeRoom} roomId={activeRoom} disabled={!user} />
      </section>
    </div>
  );
}