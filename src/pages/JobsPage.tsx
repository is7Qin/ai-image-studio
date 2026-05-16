import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJobs, type JobBase, type JobStatus } from '../store/jobs';
import { BlobImage } from '../components/BlobImage';
import { ImageDetail } from '../components/ImageDetail';
import { deleteImage } from '../lib/db';
import type { GeneratedImage } from '../types';

const STATUS_COLOR: Record<JobStatus, string> = {
  queued: 'bg-canvas',
  running: 'bg-hyper text-pure-white',
  success: 'bg-signal text-pure-white',
  error: 'bg-alert text-pure-white',
  canceled: 'bg-black text-canvas',
};

export function JobsPage() {
  const { t } = useTranslation();
  const jobs = useJobs((s) => s.jobs);
  const concurrency = useJobs((s) => s.concurrency);
  const setConcurrency = useJobs((s) => s.setConcurrency);
  const retry = useJobs((s) => s.retry);
  const cancel = useJobs((s) => s.cancel);
  const remove = useJobs((s) => s.remove);
  const clearFinished = useJobs((s) => s.clearFinished);
  const [selected, setSelected] = useState<GeneratedImage | null>(null);

  const queued = jobs.filter((j) => j.status === 'queued').length;
  const running = jobs.filter((j) => j.status === 'running').length;
  const success = jobs.filter((j) => j.status === 'success').length;
  const failed = jobs.filter((j) => j.status === 'error').length;

  // Newest first
  const sorted = [...jobs].sort((a, b) => b.createdAt - a.createdAt);

  async function onDeleteImg(id: string) {
    await deleteImage(id);
    // Remove from any job result
    useJobs.setState((s) => ({
      jobs: s.jobs.map((j) => ({
        ...j,
        results: j.results.filter((r) => r.id !== id),
      })),
    }));
  }

  return (
    <div>
      <div className="grid grid-cols-12 gap-4 mb-8 items-end">
        <div className="col-span-12 md:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// {t('nav.jobs')}</p>
          <h1 className="font-display font-bold text-4xl sm:text-6xl leading-none mt-1">{t('jobs.title')}</h1>
          <div className="flex flex-wrap gap-2 mt-3 font-mono text-[11px] uppercase tracking-[0.18em]">
            <span className="chip bg-canvas">{t('jobs.queued', { n: queued })}</span>
            <span className="chip bg-hyper text-pure-white">{t('jobs.running', { n: running })}</span>
            <span className="chip bg-signal text-pure-white">{t('jobs.done', { n: success })}</span>
            {failed > 0 && <span className="chip bg-alert text-pure-white">{t('jobs.failed', { n: failed })}</span>}
          </div>
        </div>
        <div className="col-span-12 md:col-span-5 md:flex md:justify-end gap-2 flex-wrap">
          <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em]">{t('jobs.concurrency')}</span>
            <input
              type="number"
              min={1}
              max={10}
              value={concurrency}
              onChange={(e) => setConcurrency(Number(e.target.value) || 1)}
              className="w-12 font-mono text-sm text-center bg-transparent focus:outline-none"
            />
          </div>
          <button
            onClick={clearFinished}
            className="btn-swiss bg-white px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em]"
          >
            {t('jobs.clearFinished')}
          </button>
        </div>
      </div>

      {sorted.length === 0 && (
        <div className="card-swiss p-12 bg-canvas text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/60">{t('jobs.empty')}</p>
        </div>
      )}

      <div className="space-y-4">
        {sorted.map((job) => (
          <JobRow key={job.id} job={job} onRetry={retry} onCancel={cancel} onRemove={remove} onPick={setSelected} />
        ))}
      </div>

      <ImageDetail image={selected} onClose={() => setSelected(null)} onDelete={onDeleteImg} />
    </div>
  );
}

interface RowProps {
  job: JobBase;
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
  onRemove: (id: string) => void;
  onPick: (img: GeneratedImage) => void;
}

function JobRow({ job, onRetry, onCancel, onRemove, onPick }: RowProps) {
  const { t } = useTranslation();
  const dur = job.startedAt
    ? `${(((job.finishedAt ?? Date.now()) - job.startedAt) / 1000).toFixed(1)}s`
    : '';
  const statusLabel = t(`jobs.statuses.${job.status}`);

  return (
    <article className="card-swiss bg-white">
      <div className="grid grid-cols-12 gap-3 p-4">
        <div className="col-span-12 md:col-span-8">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`chip ${STATUS_COLOR[job.status]}`}>
              {job.status === 'running' && <span className="w-1.5 h-1.5 bg-current animate-pulse" />}
              {statusLabel}
            </span>
            <span className="chip bg-canvas">{job.mode}</span>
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
          <p className="font-mono text-[10px] text-black/50 mt-2 break-all">{job.model}</p>

          {job.error && (
            <div className="mt-3 border-2 border-alert bg-alert/10 text-alert font-mono text-[11px] p-2 break-words">
              {job.error}
            </div>
          )}
        </div>

        <div className="col-span-12 md:col-span-4 flex flex-col gap-2 md:items-end">
          <div className="flex gap-2 flex-wrap md:justify-end">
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
            {(job.status === 'success' ||
              job.status === 'error' ||
              job.status === 'canceled') && (
              <button
                onClick={() => onRemove(job.id)}
                className="btn-swiss bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em]"
              >
                ✕ {t('jobs.remove')}
              </button>
            )}
          </div>

          {job.results.length > 0 && (
            <div className="grid grid-cols-3 gap-1 w-full md:max-w-xs">
              {job.results.map((img) => (
                <button
                  key={img.id}
                  onClick={() => onPick(img)}
                  className="border-2 border-black aspect-square overflow-hidden bg-canvas hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                >
                  <BlobImage blob={img.blob} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
