// Pure reducer — HW3 (mở rộng từ EX2)
// Thêm: rooms lấy từ server, drawer (ngăn kéo danh sách phòng), trạng thái server.

export const ActionTypes = Object.freeze({
  TOGGLE_THEME: 'TOGGLE_THEME',
  SET_USER: 'SET_USER',
  SET_SERVER_STATUS: 'SET_SERVER_STATUS',
  SET_ROOMS: 'SET_ROOMS',
  SET_ROOM: 'SET_ROOM',
  SET_HISTORY: 'SET_HISTORY',
  APPEND_MESSAGE: 'APPEND_MESSAGE',
  SET_CONNECTION: 'SET_CONNECTION',
  TOGGLE_DRAWER: 'TOGGLE_DRAWER',
  CLOSE_DRAWER: 'CLOSE_DRAWER',
});

const MAX_MESSAGES = 200;

export const initialState = Object.freeze({
  theme: 'dark',
  user: null,                // { uid, name, photo } | null
  authReady: false,
  serverStatus: 'waking',    // waking | ready | down
  rooms: [],                 // [{ id, name, tag, description }] — từ GET /api/v2/rooms
  activeRoom: null,          // id phòng đang mở (null cho tới khi có rooms)
  messages: [],              // chỉ tin của activeRoom
  connection: 'idle',        // idle | connecting | connected | unavailable | failed | disconnected
  drawerOpen: false,         // ngăn kéo danh sách phòng (màn hình hẹp)
});

function mergeMessages(current, incoming) {
  const byId = new Map(current.map((m) => [m._id, m]));
  for (const m of incoming) byId.set(m._id, m);
  return [...byId.values()]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-MAX_MESSAGES);
}

export function appReducer(state, action) {
  switch (action.type) {
    case ActionTypes.TOGGLE_THEME:
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };

    case ActionTypes.SET_USER:
      return { ...state, user: action.payload, authReady: true };

    case ActionTypes.SET_SERVER_STATUS:
      if (action.payload === state.serverStatus) return state;
      return { ...state, serverStatus: action.payload };

    case ActionTypes.SET_ROOMS: {
      const rooms = Array.isArray(action.payload) ? action.payload : [];
      const stillValid = rooms.some((r) => r.id === state.activeRoom);
      return {
        ...state,
        rooms,
        serverStatus: 'ready',
        // Mở phòng đầu tiên nếu chưa chọn (hoặc phòng cũ không còn tồn tại)
        activeRoom: stillValid ? state.activeRoom : rooms[0]?.id ?? null,
      };
    }

    case ActionTypes.SET_ROOM:
      if (!state.rooms.some((r) => r.id === action.payload)) return state;
      if (action.payload === state.activeRoom) {
        return state.drawerOpen ? { ...state, drawerOpen: false } : state;
      }
      // Đổi phòng → xoá tin phòng cũ + đóng drawer (màn hình hẹp)
      return { ...state, activeRoom: action.payload, messages: [], drawerOpen: false };

    case ActionTypes.SET_HISTORY: {
      const { roomId, messages } = action.payload;
      if (roomId !== state.activeRoom) return state; // response trễ của phòng cũ
      return { ...state, messages: mergeMessages(state.messages, messages) };
    }

    case ActionTypes.APPEND_MESSAGE: {
      const msg = action.payload;
      if (msg.roomId !== state.activeRoom) return state;
      if (state.messages.some((m) => m._id === msg._id)) return state;
      return { ...state, messages: mergeMessages(state.messages, [msg]) };
    }

    case ActionTypes.SET_CONNECTION:
      if (action.payload === state.connection) return state;
      return { ...state, connection: action.payload };

    case ActionTypes.TOGGLE_DRAWER:
      return { ...state, drawerOpen: !state.drawerOpen };

    case ActionTypes.CLOSE_DRAWER:
      if (!state.drawerOpen) return state;
      return { ...state, drawerOpen: false };

    default:
      return state;
  }
}