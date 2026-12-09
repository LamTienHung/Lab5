import { memo } from 'react';
import { Hash } from 'lucide-react';
import { useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';

// Ngăn kéo danh sách phòng (Adaptive Drawer)
// - Màn hình rộng: luôn hiển thị như cột bên trái
// - Container < 600px: ẩn, mở/đóng bằng nút có aria-expanded (trong ChatRoom)
// Trạng thái mở dùng data-open trên drawer; aria-expanded đặt trên NÚT điều khiển (đúng chuẩn ARIA).
function RoomDrawer({ rooms, activeRoom, open }) {
  const dispatch = useAppDispatch();

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') dispatch({ type: ActionTypes.CLOSE_DRAWER });
  };

  return (
    <nav
      id="room-drawer"
      className="chat-drawer"
      data-open={open}
      aria-label="Danh sách phòng chat"
      onKeyDown={handleKeyDown}
    >
      <h2 className="chat-drawer__title">Phòng</h2>
      <ul className="room-list">
        {rooms.map((room) => {
          const active = room.id === activeRoom;
          return (
            <li key={room.id}>
              <button
                type="button"
                className={active ? 'room-item room-item--active' : 'room-item'}
                aria-current={active ? 'true' : undefined}
                onClick={() => dispatch({ type: ActionTypes.SET_ROOM, payload: room.id })}
              >
                <Hash size={16} aria-hidden="true" />
                <span className="room-item__text">
                  <span className="room-item__name">{room.name}</span>
                  <span className="room-item__tag">{room.tag}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default memo(RoomDrawer);