import { create } from 'zustand';
import type { Quality, OutputFormat, Background, GeneratedImage } from '../types';
import { useSettings } from './settings';
import { generateImages, editImages } from '../lib/openai';
import { saveImages } from '../lib/db';
import { uid } from '../lib/uid';

export type JobStatus = 'queued' | 'running' | 'success' | 'error' | 'canceled';
export type JobMode = 'text2img' | 'img2img' | 'flow';

export interface JobBase {
  id: string;
  mode: JobMode;
  prompt: string;
  negative?: string;
  model: string;
  size: string;
  quality?: Quality;
  outputFormat?: OutputFormat;
  background?: Background;
  count: number;
  seed?: number;
  refImage?: File;
  status: JobStatus;
  error?: string;
  attempts: number;
  results: GeneratedImage[]; // saved images
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
}

interface JobsState {
  jobs: JobBase[];
  concurrency: number;
  enqueue: (input: Omit<JobBase, 'id' | 'status' | 'attempts' | 'results' | 'createdAt'>) => string;
  enqueueMany: (
    inputs: Array<Omit<JobBase, 'id' | 'status' | 'attempts' | 'results' | 'createdAt'>>,
  ) => string[];
  retry: (id: string) => void;
  cancel: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
  setConcurrency: (n: number) => void;
  _setStatus: (id: string, patch: Partial<JobBase>) => void;
}

export const useJobs = create<JobsState>((set) => ({
  jobs: [],
  concurrency: 2,
  enqueue: (input) => {
    const job: JobBase = {
      ...input,
      id: uid(),
      status: 'queued',
      attempts: 0,
      results: [],
      createdAt: Date.now(),
    };
    set((s) => ({ jobs: [...s.jobs, job] }));
    schedule();
    return job.id;
  },
  enqueueMany: (inputs) => {
    const ids: string[] = [];
    const newJobs: JobBase[] = inputs.map((input) => {
      const job: JobBase = {
        ...input,
        id: uid(),
        status: 'queued',
        attempts: 0,
        results: [],
        createdAt: Date.now(),
      };
      ids.push(job.id);
      return job;
    });
    set((s) => ({ jobs: [...s.jobs, ...newJobs] }));
    schedule();
    return ids;
  },
  retry: (id) => {
    set((s) => ({
      jobs: s.jobs.map((j) =>
        j.id === id ? { ...j, status: 'queued', error: undefined, finishedAt: undefined } : j,
      ),
    }));
    schedule();
  },
  cancel: (id) => {
    set((s) => ({
      jobs: s.jobs.map((j) =>
        j.id === id && (j.status === 'queued' || j.status === 'running')
          ? { ...j, status: 'canceled', finishedAt: Date.now() }
          : j,
      ),
    }));
  },
  remove: (id) => {
    set((s) => ({ jobs: s.jobs.filter((j) => j.id !== id) }));
  },
  clearFinished: () => {
    set((s) => ({
      jobs: s.jobs.filter((j) => j.status === 'queued' || j.status === 'running'),
    }));
  },
  setConcurrency: (n) => {
    set({ concurrency: Math.max(1, Math.min(10, n)) });
    schedule();
  },
  _setStatus: (id, patch) => {
    set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) }));
  },
}));

let scheduling = false;
function schedule() {
  if (scheduling) return;
  scheduling = true;
  queueMicrotask(() => {
    scheduling = false;
    pump();
  });
}

function pump() {
  const { jobs, concurrency, _setStatus } = useJobs.getState();
  const running = jobs.filter((j) => j.status === 'running').length;
  const slots = concurrency - running;
  if (slots <= 0) return;
  const queued = jobs.filter((j) => j.status === 'queued').slice(0, slots);
  for (const job of queued) {
    _setStatus(job.id, { status: 'running', startedAt: Date.now(), attempts: job.attempts + 1 });
    runJob(job.id).finally(() => schedule());
  }
}

async function runJob(id: string): Promise<void> {
  const job = useJobs.getState().jobs.find((j) => j.id === id);
  if (!job) return;
  // Already canceled before start
  if (job.status !== 'running' as JobStatus) return;

  const settings = useSettings.getState();
  if (!settings.isConfigured()) {
    useJobs.getState()._setStatus(id, {
      status: 'error',
      error: 'Not configured',
      finishedAt: Date.now(),
    });
    return;
  }

  try {
    const cfg = { baseUrl: settings.baseUrl, apiKey: settings.apiKey };
    const common = {
      prompt: job.prompt,
      model: job.model,
      n: job.count,
      size: job.size,
      quality: job.quality,
      outputFormat: job.outputFormat,
      background: job.background,
      negativePrompt: job.negative || undefined,
    };

    let frames;
    if (job.mode === 'img2img') {
      if (!job.refImage) throw new Error('reference image missing');
      frames = await editImages(cfg, { ...common, image: job.refImage });
    } else {
      frames = await generateImages(cfg, { ...common, seed: job.seed });
    }

    // Re-check cancel after await
    const latest = useJobs.getState().jobs.find((j) => j.id === id);
    if (!latest || latest.status === 'canceled') return;

    const items: GeneratedImage[] = frames.map((f) => ({
      id: uid(),
      blob: f.blob,
      prompt: job.prompt,
      negativePrompt: job.negative || undefined,
      model: job.model,
      size: job.size,
      quality: job.quality,
      outputFormat: job.outputFormat,
      background: job.background,
      seed: job.seed,
      mode: job.mode,
      createdAt: Date.now(),
    }));
    await saveImages(items);

    useJobs.getState()._setStatus(id, {
      status: 'success',
      results: items,
      finishedAt: Date.now(),
      error: undefined,
    });
  } catch (e: any) {
    const latest = useJobs.getState().jobs.find((j) => j.id === id);
    if (!latest || latest.status === 'canceled') return;
    useJobs.getState()._setStatus(id, {
      status: 'error',
      error: String(e?.message ?? e),
      finishedAt: Date.now(),
    });
  }
}
