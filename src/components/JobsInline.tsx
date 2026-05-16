import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs, type JobMode, type JobStatus, type JobBase } from '../store/jobs';
import { BlobImage } from './BlobImage';
import { ImageDetail } from './ImageDetail';
import { deleteImage } from '../lib/db';
import type { GeneratedImage } from '../types';

const STATUS_COLOR: Record<JobStatus, string> = {
  queued: 'bg-canvas',
  running: 'bg-hyper text-pure-white',
  success: 'bg-signal text-pure-white',
  error: 'bg-alert text-pure-white',
  canceled: 'bg-black text-canvas',
};

interface Props {
  modeFilter?: JobMode;
  limit?: number;
}

export function JobsInline({ modeFilter, limit = 50 }: Props) {
  const { t } = useTranslation();
  const jobs = useJobs((s) => s.jobs);
  const retry = useJobs((s) => s.retry);
  const cancel = useJobs((s) => s.cancel);
  const remove = useJobs((s) => s.remove);
  const [selected, setSelected] = useState<GeneratedImage | null>(null);

  const filtered = jobs
    .filter((j) => (modeFilter ? j.mode === modeFilter : true))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);

  async function onDeleteImg(id: string) {
    await deleteImage(id);
    useJobs.setState((s) => ({
      jobs: s.jobs.map((j) => ({ ...j, results: j.results.filter((r) => r.id !== id) })),
    }));
  }

  if (filtered.length === 0) {
    return (
      <div className="card-swiss p-8 bg-canvas">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/50">{t('jobs.empty')}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {filtered.map((job) => (
          <Row key={job.id} job={job} onRetry={retry} onCancel={cancel} onRemove={remove} onPick={setSelected} />
        ))}
      </div>
      <ImageDetail image={selected} onClose={() => setSelected(null)} onDelete={onDeleteImg} />
    </>
  );
}

interface RowProps {
  job: JobBase;
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
  onRemove: (id: string) => void;
  onPick: (img: GeneratedImage) => void;
}

function Row({ job, onRetry, onCancel, onRemove, onPick }: RowProps) {
  const { t } = useTranslation();
  const dur = job.startedAt
    ? `${(((job.finishedAt ?? Date.now()) - job.startedAt) / 1000).toFixed(1)}s`
    : '';

  return (
    <article className="card-swiss bg-white p-3">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className={`chip ${STATUS_COLOR[job.status]}`}>
          {job.status === 'running' && <span className="w-1.5 h-1.5 bg-current animate-pulse" />}
          {t(`jobs.statuses.${job.status}`)}
        </span>
        <span className="chip bg-canvas">{job.size}</span>
        <span className="chip bg-canvas">×{job.count}</span>
        {job.attempts > 1 && (
          <span className="chip bg-alert/20 text-alert border-alert">
            {t('jobs.attempts')} {job.attempts}
          </span>
        )}
        {dur && <span className="font-mono text-[10px] text-black/50 ml-auto">{dur}</span>}
      </div>
      <p className="text-sm break-words line-clamp-2">{job.prompt}</p>

      {job.error && (
        <div className="mt-2 border-2 border-alert bg-alert/10 text-alert font-mono text-[11px] p-2 break-words">
          {job.error}
        </div>
      )}

      <div className="mt-3 flex items-start gap-3 flex-wrap">
        {job.results.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {job.results.map((img) => (
              <button
                key={img.id}
                onClick={() => onPick(img)}
                className="border-2 border-black w-20 h-20 overflow-hidden bg-canvas hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
              >
                <BlobImage blob={img.blob} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2 flex-wrap ml-auto">
          {job.status === 'error' && (
            <button
              onClick={() => onRetry(job.id)}
              className="btn-swiss bg-hyper text-pure-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em]"
            >
              ↻ {t('jobs.retry')}
            </button>
          )}
          {(job.status === 'queued' || job.status === 'running') && (
            <button
              onClick={() => onCancel(job.id)}
              className="btn-swiss bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em]"
            >
              {t('jobs.cancel')}
            </button>
          )}
          {(job.status === 'success' || job.status === 'error' || job.status === 'canceled') && (
            <button
              onClick={() => onRemove(job.id)}
              className="btn-swiss bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em]"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
