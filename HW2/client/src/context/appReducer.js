// Pure reducer — HW2 (Agentic Copilot)
// Dùng chung cho giao diện người dùng; agent ghi dữ liệu qua tool → callback → dispatch.

export const ActionTypes = Object.freeze({
  TOGGLE_THEME: 'TOGGLE_THEME',
  SET_USER: 'SET_USER',
  SET_REELS_STATUS: 'SET_REELS_STATUS',
  SET_REELS: 'SET_REELS',
  SET_CASE: 'SET_CASE',
  SELECT_REEL: 'SELECT_REEL',
  SET_DRAFTS: 'SET_DRAFTS',
  ADD_DRAFT: 'ADD_DRAFT',
});

export const initialState = Object.freeze({
  theme: 'dark',
  user: null,               // { uid, name, photo } | null
  authReady: false,
  reels: [],
  reelsStatus: 'loading',   // loading | ready | error
  caseInfo: null,           // { title, disclaimer, timeline }
  selectedReelId: null,     // reel đang xem trong TimelineCompare
  drafts: [],               // bản nháp kháng nghị của người dùng (mới nhất trước)
});

export function appReducer(state, action) {
  switch (action.type) {
    case ActionTypes.TOGGLE_THEME:
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };

    case ActionTypes.SET_USER:
      // Đăng xuất → xoá bản nháp của người trước khỏi màn hình
      return {
        ...state,
        user: action.payload,
        authReady: true,
        drafts: action.payload ? state.drafts : [],
      };

    case ActionTypes.SET_REELS_STATUS:
      if (action.payload === state.reelsStatus) return state;
      return { ...state, reelsStatus: action.payload };

    case ActionTypes.SET_REELS: {
      const reels = Array.isArray(action.payload) ? action.payload : [];
      return {
        ...state,
        reels,
        reelsStatus: 'ready',
        // Chọn sẵn reel đầu tiên để TimelineCompare có dữ liệu ngay
        selectedReelId: state.selectedReelId ?? reels[0]?._id ?? null,
      };
    }

    case ActionTypes.SET_CASE:
      return { ...state, caseInfo: action.payload };

    case ActionTypes.SELECT_REEL:
      if (action.payload === state.selectedReelId) return state;
      if (!state.reels.some((r) => r._id === action.payload)) return state;
      return { ...state, selectedReelId: action.payload };

    case ActionTypes.SET_DRAFTS:
      return { ...state, drafts: Array.isArray(action.payload) ? action.payload : [] };

    case ActionTypes.ADD_DRAFT: {
      const draft = action.payload;
      if (!draft?._id || state.drafts.some((d) => d._id === draft._id)) return state;
      return { ...state, drafts: [draft, ...state.drafts] };
    }

    default:
      return state;
  }
}