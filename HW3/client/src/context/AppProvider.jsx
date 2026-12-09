import { createContext, useEffect, useReducer } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase.js';
import { fetchRooms } from '../lib/api.js';
import { appReducer, initialState, ActionTypes } from './appReducer.js';

// Split Context (giữ nguyên kiến trúc EX0)
export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

// Render free tier có thể "ngủ" → thử lại tối đa ~70s trước khi báo lỗi
const RETRY_DELAYS_MS = [2000, 4000, 8000, 16000, 20000, 20000];

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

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

  // 3) Tải danh sách phòng — đồng thời "đánh thức" server Render; thử lại với backoff
  useEffect(() => {
    const controller = new AbortController();
    let timer = null;
    let attempt = 0;

    const load = () => {
      fetchRooms({ signal: controller.signal })
        .then((rooms) => dispatch({ type: ActionTypes.SET_ROOMS, payload: rooms }))
        .catch((err) => {
          if (err.name === 'AbortError') return;
          if (attempt < RETRY_DELAYS_MS.length) {
            dispatch({ type: ActionTypes.SET_SERVER_STATUS, payload: 'waking' });
            timer = setTimeout(load, RETRY_DELAYS_MS[attempt]);
            attempt += 1;
          } else {
            console.error('[rooms] server unreachable:', err);
            dispatch({ type: ActionTypes.SET_SERVER_STATUS, payload: 'down' });
          }
        });
    };

    load();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}