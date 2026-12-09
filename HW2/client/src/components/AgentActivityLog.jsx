import { useSyncExternalStore } from 'react';
import { Activity, Lock, LockOpen, CheckCircle2, XCircle, Ban, AlertTriangle, Loader2 } from 'lucide-react';
import { subscribeAgentLog, getAgentLog } from '../agent/modelContext.js';

const STATUS = {
  running:  { label: 'Đang chạy',          Icon: Loader2,       tone: 'muted', spin: true },
  success:  { label: 'Thành công',         Icon: CheckCircle2,  tone: 'ok' },
  rejected: { label: 'Bị từ chối (input)', Icon: AlertTriangle, tone: 'warn' },
  canceled: { label: 'Người dùng huỷ',     Icon: Ban,           tone: 'warn' },
  error:    { label: 'Lỗi',                Icon: XCircle,       tone: 'bad' },
};

const timeFormat = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// Nhật ký mỗi lần AI agent gọi tool — đọc store ngoài React bằng useSyncExternalStore (không useEffect)
export default function AgentActivityLog() {
  const entries = useSyncExternalStore(subscribeAgentLog, getAgentLog);

  return (
    <section className="panel" aria-labelledby="agent-log-heading">
      <h2 id="agent-log-heading" className="panel__title">
        <Activity size={18} aria-hidden="true" /> Hoạt động của AI agent
      </h2>

      {entries.length === 0 ? (
        <p className="panel-message">
          Chưa có lần gọi tool nào. Thử trong Console: <code>__webmcp.call('queryEvidenceTelemetry', {'{'} player: 'Himass' {'}'})</code>
        </p>
      ) : (
        <ol className="agent-log" aria-live="polite" aria-relevant="additions">
          {entries.map((e) => {
            const s = STATUS[e.status] ?? STATUS.error;
            const AccessIcon = e.readOnly ? LockOpen : Lock;
            return (
              <li key={e.id} className={`agent-log__item tone-${s.tone}`}>
                <div className="agent-log__head">
                  <code className="agent-log__tool">{e.tool}</code>
                  <span className="agent-log__access">
                    <AccessIcon size={14} aria-hidden="true" />
                    {e.readOnly ? 'Chỉ đọc' : 'Ghi — cần xác nhận'}
                  </span>
                  <time dateTime={e.at}>{timeFormat.format(new Date(e.at))}</time>
                </div>
                <div className="agent-log__status">
                  <s.Icon size={14} aria-hidden="true" className={s.spin ? 'spin' : undefined} />
                  {s.label}
                  {typeof e.ms === 'number' && <small> · {e.ms} ms</small>}
                </div>
                <p className="agent-log__io"><span>input</span> <code>{e.input}</code></p>
                {e.output && <p className="agent-log__io"><span>output</span> <code>{e.output}</code></p>}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}