// Pure reducer — HW1 (kết hợp EX0 filter + EX1 reels + EX2 auth)
// Không side-effect, không gọi API. Action không hợp lệ → trả nguyên state.

export const ActionTypes = Object.freeze({
  TOGGLE_THEME: 'TOGGLE_THEME',
  SET_USER: 'SET_USER',
  SET_REELS_STATUS: 'SET_REELS_STATUS',
  SET_REELS: 'SET_REELS',
  SET_CASE: 'SET_CASE',
  SET_PLAYER_FILTER: 'SET_PLAYER_FILTER',
  SET_STAGE_FILTER: 'SET_STAGE_FILTER',
  SET_ENDORSED_IDS: 'SET_ENDORSED_IDS',
  MARK_ENDORSED: 'MARK_ENDORSED',
});

export const PLAYER_FILTERS = Object.freeze(['all', 'Himass', 'TanVuu']);
export const STAGE_FILTERS = Object.freeze(['all', 'Group Stage', 'Semi Final', 'Grand Final', 'Scrim']);

export const initialState = Object.freeze({
  theme: 'dark',
  user: null,               // { uid, name, photo } | null
  authReady: false,
  reels: [],                // [] — dữ liệu gốc từ server, KHÔNG lưu bản đã lọc
  reelsStatus: 'loading',   // loading | ready | error
  caseInfo: null,           // { title, disclaimer, timeline: [...] }
  playerFilter: 'all',
  stageFilter: 'all',
  endorsedIds: [],          // _id các reel người dùng đã ủng hộ
});

export function appReducer(state, action) {
  switch (action.type) {
    case ActionTypes.TOGGLE_THEME:
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };

    case ActionTypes.SET_USER:
      // Đăng xuất → xoá trạng thái "đã ủng hộ" của người trước
      return {
        ...state,
        user: action.payload,
        authReady: true,
        endorsedIds: action.payload ? state.endorsedIds : [],
      };

    case ActionTypes.SET_REELS_STATUS:
      if (action.payload === state.reelsStatus) return state;
      return { ...state, reelsStatus: action.payload };

    case ActionTypes.SET_REELS:
      return {
        ...state,
        reels: Array.isArray(action.payload) ? action.payload : [],
        reelsStatus: 'ready',
      };

    case ActionTypes.SET_CASE:
      return { ...state, caseInfo: action.payload };

    case ActionTypes.SET_PLAYER_FILTER:
      if (!PLAYER_FILTERS.includes(action.payload) || action.payload === state.playerFilter) return state;
      return { ...state, playerFilter: action.payload };

    case ActionTypes.SET_STAGE_FILTER:
      if (!STAGE_FILTERS.includes(action.payload) || action.payload === state.stageFilter) return state;
      return { ...state, stageFilter: action.payload };

    case ActionTypes.SET_ENDORSED_IDS:
      return { ...state, endorsedIds: Array.isArray(action.payload) ? action.payload : [] };

    case ActionTypes.MARK_ENDORSED: {
      const { reelId, endorsements } = action.payload;
      const endorsedIds = state.endorsedIds.includes(reelId) ? state.endorsedIds : [...state.endorsedIds, reelId];
      const reels =
        typeof endorsements === 'number'
          ? state.reels.map((r) =>
              // Chỉ nhận giá trị lớn hơn (response có thể về sai thứ tự)
              r._id === reelId && endorsements > r.endorsements ? { ...r, endorsements } : r
            )
          : state.reels;
      return { ...state, endorsedIds, reels };
    }

    default:
      return state;
  }
}