import { useMemo } from 'react';
import { useAppState } from '../context/hooks.js';
import FilterBar from './FilterBar.jsx';
import ReelCard from './ReelCard.jsx';

// HW1 — Zero-Effect Derived Filtering
// KHÔNG có useState lưu mảng đã lọc, KHÔNG có useEffect đồng bộ.
// Danh sách hiển thị = f(reels, playerFilter, stageFilter) — tính trong render.
export default function ReelFeed() {
  const { reels, reelsStatus, playerFilter, stageFilter, endorsedIds, user } = useAppState();

  const visibleReels = useMemo(
    () =>
      reels.filter(
        (r) =>
          (playerFilter === 'all' || r.player === playerFilter) &&
          (stageFilter === 'all' || r.stage === stageFilter)
      ),
    [reels, playerFilter, stageFilter]
  );

  // Set → tra cứu O(1) cho từng card
  const endorsedSet = useMemo(() => new Set(endorsedIds), [endorsedIds]);
  const isSignedIn = Boolean(user);

  if (reelsStatus === 'loading') {
    return <p className="feed-message" role="status">Đang tải bằng chứng…</p>;
  }

  if (reelsStatus === 'error') {
    return (
      <p className="feed-message" role="alert">
        Không tải được reels. Kiểm tra server HW1 (cổng 4000) đã chạy chưa.
      </p>
    );
  }

  return (
    <>
      <FilterBar
        playerFilter={playerFilter}
        stageFilter={stageFilter}
        resultCount={visibleReels.length}
        totalCount={reels.length}
      />

      {visibleReels.length === 0 ? (
        <p className="feed-message">Không có clip nào khớp bộ lọc.</p>
      ) : (
        // key theo bộ lọc → đổi lọc thì feed mount lại: cuộn về đầu, observer tạo mới — không cần useEffect
        <main className="reel-feed" aria-label="Handcam evidence reels" key={`${playerFilter}|${stageFilter}`}>
          {visibleReels.map((reel) => (
            <ReelCard
              key={reel._id}
              reel={reel}
              isEndorsed={endorsedSet.has(reel._id)}
              isSignedIn={isSignedIn}
            />
          ))}
        </main>
      )}
    </>
  );
}