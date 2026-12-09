import { useEffect } from 'react';
import { useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { registerTool } from '../agent/modelContext.js';
import { queryEvidenceTelemetryTool } from '../agent/queryEvidenceTelemetry.js';
import { compareBanTimelineTool } from '../agent/compareBanTimeline.js';
import { createDraftCommunityAppealTool } from '../agent/draftCommunityAppeal.js';

// HW2 — Đăng ký bộ 3 tool WebMCP
// - 2 tool READ-ONLY: luôn có
// - 1 tool MUTATION: chỉ khi đã đăng nhập; đăng xuất / unmount → gỡ ngay (zero ghost tool)
export function useWebMcpRegistry(isSignedIn) {
  const dispatch = useAppDispatch();

  // Read-only tools — đăng ký 1 lần
  useEffect(() => {
    const cleanups = [
      registerTool(queryEvidenceTelemetryTool),
      registerTool(compareBanTimelineTool),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  // Mutation tool — phụ thuộc trạng thái đăng nhập
  useEffect(() => {
    if (!isSignedIn) return;

    const tool = createDraftCommunityAppealTool({
      onDrafted: (draft) => dispatch({ type: ActionTypes.ADD_DRAFT, payload: draft }),
    });
    return registerTool(tool);
  }, [isSignedIn, dispatch]);
}