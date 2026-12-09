import { memo, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, ThumbsUp, Loader2 } from 'lucide-react';
import { useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { endorseReel } from '../lib/api.js';
import TelemetryTicker from './TelemetryTicker.jsx';
import RecoilTelemetryHud from './RecoilTelemetryHud.jsx';

// HW1 — 60fps Vertical Reel + HUD + Idempotent Endorse
// - IntersectionObserver threshold 0.75: vào khung → play, ra khung → pause
// - play().catch(): trình duyệt chặn autoplay → tắt tiếng rồi thử lại
// - Endorse: 200 hoặc 409 đều → MARK_ENDORSED (nút aria-pressed=true)
function ReelCard({ reel, isEndorsed, isSignedIn }) {
  const dispatch = useAppDispatch();
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  // ---------- Viewport auto-play engine ----------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        if (!video) return;

        if (entry.isIntersecting) {
          video.play().catch((err) => {
            console.debug('Autoplay blocked', err.name);
            video.muted = true;
            setMuted(true);
            video.play().catch(() => {});
          });
        } else {
          video.pause(); // giải phóng bộ giải mã phần cứng
        }
      },
      { threshold: 0.75 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  // ---------- Idempotent endorse ----------
  const handleEndorse = async () => {
    if (!isSignedIn) {
      setMessage('Đăng nhập Google để ủng hộ kháng nghị.');
      return;
    }
    if (isEndorsed || pending) return;

    setPending(true);
    setMessage('');
    try {
      const result = await endorseReel(reel._id);
      dispatch({
        type: ActionTypes.MARK_ENDORSED,
        payload: { reelId: reel._id, endorsements: result.endorsements },
      });
      setMessage(result.status === 'already' ? 'Bạn đã ủng hộ reel này trước đó.' : 'Cảm ơn bạn đã ủng hộ!');
    } catch (err) {
      setMessage(err.status === 401 ? 'Phiên đăng nhập hết hạn, hãy đăng nhập lại.' : 'Không gửi được, thử lại.');
    } finally {
      setPending(false);
    }
  };

  const titleId = `reel-title-${reel._id}`;
  const PlayIcon = isPlaying ? Pause : Play;
  const MuteIcon = muted ? VolumeX : Volume2;

  return (
    <article ref={containerRef} className="reel" aria-labelledby={titleId}>
      <video
        ref={videoRef}
        className="reel__video"
        src={reel.videoUrl}
        poster={reel.posterUrl}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div className="reel__overlay">
        <TelemetryTicker reel={reel} />

        <div className="reel__bottom">
          <div className="reel__info">
            <span className={`player-tag player-tag--${reel.player.toLowerCase()}`}>{reel.player}</span>
            <h2 id={titleId} className="reel__title">{reel.title}</h2>
            <p className="reel__stage">
              {reel.stage} · {reel.zone}
            </p>

            <RecoilTelemetryHud
              telemetry={{ fps: reel.fps, verticalRecoilDeg: reel.verticalRecoilDeg, syncOffsetMs: reel.syncOffsetMs }}
              zone={reel.zone}
            />
          </div>

          <div className="reel__actions">
            <button
              type="button"
              className="reel-btn"
              aria-pressed={isPlaying}
              aria-label="Bật/tắt phát reel"
              onClick={togglePlay}
            >
              <PlayIcon size={20} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="reel-btn"
              aria-pressed={!muted}
              aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
              onClick={toggleMute}
            >
              <MuteIcon size={20} aria-hidden="true" />
            </button>

            <button
              type="button"
              className={isEndorsed ? 'reel-btn reel-btn--endorse reel-btn--active' : 'reel-btn reel-btn--endorse'}
              aria-pressed={isEndorsed}
              aria-busy={pending}
              aria-label={
                isEndorsed
                  ? `Đã ủng hộ kháng nghị, tổng ${reel.endorsements} lượt`
                  : `Ủng hộ kháng nghị, hiện có ${reel.endorsements} lượt`
              }
              onClick={handleEndorse}
            >
              {pending ? (
                <Loader2 size={20} aria-hidden="true" className="spin" />
              ) : (
                <ThumbsUp size={20} aria-hidden="true" fill={isEndorsed ? 'currentColor' : 'none'} />
              )}
              <span className="reel-btn__count">{reel.endorsements}</span>
            </button>
          </div>
        </div>

        <p className="reel__message" role="status" aria-live="polite">{message}</p>
      </div>
    </article>
  );
}

export default memo(ReelCard);