import { createContext, useEffect, useReducer } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase.js';
import { fetchReels, fetchCase, fetchMyEndorsements } from '../lib/api.js';
import { appReducer, initialState, ActionTypes } from './appReducer.js';

// Split Context (giữ nguyên kiến trúc EX0)
export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const uid = state.user?.uid ?? null;

  // 1) Theme → DOM
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  // 2) Trạng thái đăng nhập Firebase → reducer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      dispatch({
        type: ActionTypes.SET_USER,
        payload: firebaseUser
          ? { uid: firebaseUser.uid, name: firebaseUser.displayName || firebaseUser.email, photo: firebaseUser.photoURL }
          : null,
      });
    });
    return unsubscribe;
  }, []);

  // 3) Tải reels + dữ liệu vụ việc 1 lần (AbortController teardown)
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchReels({ signal })
      .then((reels) => dispatch({ type: ActionTypes.SET_REELS, payload: reels }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.error('[reels] fetch failed:', err);
        dispatch({ type: ActionTypes.SET_REELS_STATUS, payload: 'error' });
      });

    fetchCase({ signal })
      .then((info) => dispatch({ type: ActionTypes.SET_CASE, payload: info }))
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('[case] fetch failed:', err);
      });

    return () => controller.abort();
  }, []);

  // 4) Đăng nhập (đổi uid) → tải danh sách reel đã ủng hộ
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();

    fetchMyEndorsements({ signal: controller.signal })
      .then(({ reelIds }) => dispatch({ type: ActionTypes.SET_ENDORSED_IDS, payload: reelIds }))
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('[me] endorsements failed:', err);
      });

    return () => controller.abort();
  }, [uid]);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}