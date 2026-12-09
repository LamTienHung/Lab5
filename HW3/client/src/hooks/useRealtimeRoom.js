import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { fetchMessages } from '../lib/api.js';

const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY;
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER;
const MESSAGE_EVENT = 'new-message';

/*
 * MỘT Pusher client cho toàn app = MỘT WebSocket.
 * Đổi phòng chỉ subscribe/unsubscribe channel trên socket đang mở,
 * không bao giờ disconnect → không mở socket mới, không race CLOSING.
 */
let pusherClient = null;

function getPusher() {
  if (!pusherClient) {
    pusherClient = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
  }
  return pusherClient;
}

export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  // Realtime: subscribe channel của phòng hiện tại trên socket dùng chung
  useEffect(() => {
    if (!roomId) return;

    if (!PUSHER_KEY || !PUSHER_CLUSTER) {
      console.error('[chat] Thiếu VITE_PUSHER_KEY / VITE_PUSHER_CLUSTER trong .env');
      dispatch({ type: ActionTypes.SET_CONNECTION, payload: 'failed' });
      return;
    }

    const pusher = getPusher();
    const channelName = `room-${roomId}`;

    const handleStateChange = ({ current }) =>
      dispatch({ type: ActionTypes.SET_CONNECTION, payload: current });
    const handleMessage = (data) =>
      dispatch({ type: ActionTypes.APPEND_MESSAGE, payload: data });

    // Socket có thể đã connected từ phòng trước → đồng bộ trạng thái hiện tại ngay
    dispatch({ type: ActionTypes.SET_CONNECTION, payload: pusher.connection.state });
    pusher.connection.bind('state_change', handleStateChange);

    const channel = pusher.subscribe(channelName);
    channel.bind(MESSAGE_EVENT, handleMessage);

    return () => {
      // Chỉ gỡ listener của mình + rời channel; socket vẫn mở cho phòng kế tiếp
      channel.unbind(MESSAGE_EVENT, handleMessage);
      pusher.unsubscribe(channelName);
      pusher.connection.unbind('state_change', handleStateChange);
    };
  }, [roomId, dispatch]);

  // Lịch sử: tải lại mỗi khi đổi phòng, hủy request cũ nếu đổi nhanh
  useEffect(() => {
    if (!roomId) return;
    const controller = new AbortController();

    fetchMessages(roomId, { signal: controller.signal })
      .then((messages) =>
        dispatch({ type: ActionTypes.SET_HISTORY, payload: { roomId, messages } }),
      )
      .catch((err) => {
        if (err.name !== 'AbortError') console.error('[chat] history failed:', err);
      });

    return () => controller.abort();
  }, [roomId, dispatch]);
}