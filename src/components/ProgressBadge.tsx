import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type Stage = 'idle' | 'queued' | 'encoding' | 'sampling' | 'decoding' | 'downloading' | 'done';

interface Props {
  stage: Stage;
  batchIndex?: number;
  batchTotal?: number;
  count?: number;
}

const ORDER: Stage[] = ['queued', 'encoding', 'sampling', 'decoding', 'downloading', 'done'];

export function ProgressBadge({ stage, batchIndex, batchTotal, count }: Props) {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (stage === 'idle' || stage === 'done') {
      setElapsed(0);
      return;
    }
    setElapsed(0);
    const start = performance.now();
    const id = window.setInterval(() => {
      setElapsed((performance.now() - start) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [stage, batchIndex]);

  if (stage === 'idle') return null;

  const idx = Math.max(0, ORDER.indexOf(stage));
  const pct = stage === 'done' ? 100 : Math.round(((idx + 0.5) / ORDER.length) * 100);

  return (
    <div className="card-swiss bg-canvas p-4 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-hyper inline-block animate-pulse"></span>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em]">
            {t(`gen.progress.${stage}`)}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
          {batchTotal && batchTotal > 1 && (
            <span className="text-black/60">
              {t('gen.progress.batch', { i: (batchIndex ?? 0) + 1, n: batchTotal })}
            </span>
          )}
          {count !== undefined && (
            <span className="text-black/60">{count} ✓</span>
          )}
          <span>{elapsed.toFixed(1)}s</span>
        </div>
      </div>

      <div className="h-1.5 bg-black/10 border border-black overflow-hidden">
        <div
          className="h-full bg-hyper transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-6 gap-1">
        {ORDER.map((s, i) => (
          <div
            key={s}
            className={`h-1 ${i <= idx ? 'bg-black' : 'bg-black/10'}`}
            title={t(`gen.progress.${s}`)}
          />
        ))}
      </div>
    </div>
  );
}
