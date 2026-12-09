import { memo } from 'react';
import { Filter } from 'lucide-react';
import { useAppDispatch } from '../context/hooks.js';
import { ActionTypes, PLAYER_FILTERS, STAGE_FILTERS } from '../context/appReducer.js';

const PLAYER_LABELS = { all: 'Tất cả', Himass: 'Himass', TanVuu: 'TanVuu' };
const STAGE_LABELS = {
  all: 'Mọi vòng',
  'Group Stage': 'Group',
  'Semi Final': 'Semi',
  'Grand Final': 'Final',
  Scrim: 'Scrim',
};

// Dispatch-only + prop primitive + memo → không render lại khi reels/endorse thay đổi
function FilterBar({ playerFilter, stageFilter, resultCount, totalCount }) {
  const dispatch = useAppDispatch();

  return (
    <nav className="filter-bar" aria-label="Lọc bằng chứng">
      <div className="filter-row" role="group" aria-label="Lọc theo tuyển thủ">
        <Filter size={16} aria-hidden="true" className="filter-icon" />
        {PLAYER_FILTERS.map((p) => (
          <button
            key={p}
            type="button"
            className={p === playerFilter ? 'chip chip--active' : 'chip'}
            aria-pressed={p === playerFilter}
            onClick={() => dispatch({ type: ActionTypes.SET_PLAYER_FILTER, payload: p })}
          >
            {PLAYER_LABELS[p]}
          </button>
        ))}
      </div>

      <div className="filter-row" role="group" aria-label="Lọc theo vòng đấu">
        {STAGE_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            className={s === stageFilter ? 'chip chip--active' : 'chip'}
            aria-pressed={s === stageFilter}
            onClick={() => dispatch({ type: ActionTypes.SET_STAGE_FILTER, payload: s })}
          >
            {STAGE_LABELS[s]}
          </button>
        ))}
      </div>

      <p className="filter-count" role="status" aria-live="polite">
        {resultCount} / {totalCount} clip
      </p>
    </nav>
  );
}

export default memo(FilterBar);