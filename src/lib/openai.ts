import type { ModelInfo, Quality, OutputFormat, Background } from '../types';

export interface ApiConfig {
  baseUrl: string;
  apiKey: string;
}

function buildEndpoint(baseUrl: string, path: string): string {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error(`Invalid baseUrl: ${baseUrl}`);
  }
  let basePath = url.pathname.replace(/\/+$/, '');
  if (!/\/v\d+$/.test(basePath)) basePath += '/v1';
  const tail = path.startsWith('/') ? path : `/${path}`;
  return `${url.origin}${basePath}${tail}`;
}

export function isGptImageModel(id: string): boolean {
  return /^(?:gpt-image|chatgpt-image)/i.test(id);
}
export function isDallE2(id: string): boolean {
  return /dall-?e-?2/i.test(id);
}
export function isDallE3(id: string): boolean {
  return /dall-?e-?3/i.test(id);
}

async function readError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const j = JSON.parse(text);
    return j.error?.message || j.message || text || res.statusText;
  } catch {
    return text || res.statusText;
  }
}

export async function listModels(cfg: ApiConfig): Promise<ModelInfo[]> {
  const res = await fetch(buildEndpoint(cfg.baseUrl, '/models'), {
    headers: { Authorization: `Bearer ${cfg.apiKey}` },
  });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  const arr: ModelInfo[] = (data?.data ?? data ?? []).map((m: any) => ({
    id: m.id ?? m.name,
    owned_by: m.owned_by,
  }));
  return arr.filter((m) => !!m.id);
}

export interface GenerateImageOptions {
  prompt: string;
  model: string;
  n?: number;
  size?: string;
  quality?: Quality;
  outputFormat?: OutputFormat;
  background?: Background;
  responseFormat?: 'b64_json' | 'url';
  negativePrompt?: string;
  seed?: number;
  extra?: Record<string, unknown>;
}

export interface GeneratedFrame {
  blob: Blob;
  url?: string;
}

async function urlToBlob(url: string): Promise<Blob> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`fetch image failed: ${r.status}`);
  return r.blob();
}

function b64ToBlob(b64: string, mime = 'image/png'): Blob {
  const byteChars = atob(b64);
  const len = byteChars.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = byteChars.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function mimeFor(format?: OutputFormat): string {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'webp') return 'image/webp';
  return 'image/png';
}

export async function generateImages(
  cfg: ApiConfig,
  opts: GenerateImageOptions,
): Promise<GeneratedFrame[]> {
  const isE3 = isDallE3(opts.model);
  const total = isE3 ? 1 : Math.max(1, opts.n ?? 1);

  // Many backends (esp. gpt-image-*) ignore n > 1 and only return one image.
  // Fan out into N parallel n=1 calls so we always get the requested count.
  if (total > 1) {
    const single = { ...opts, n: 1 };
    const batches = await Promise.all(
      Array.from({ length: total }, () => generateImagesSingle(cfg, single)),
    );
    return batches.flat();
  }
  return generateImagesSingle(cfg, { ...opts, n: 1 });
}

async function generateImagesSingle(
  cfg: ApiConfig,
  opts: GenerateImageOptions,
): Promise<GeneratedFrame[]> {
  const isGpt = isGptImageModel(opts.model);

  const body: Record<string, unknown> = {
    model: opts.model,
    prompt: opts.prompt,
    n: 1,
    size: opts.size ?? '1024x1024',
    ...(opts.extra ?? {}),
  };

  // response_format only valid for dall-e-2 / dall-e-3 — gpt-image always returns b64
  if (!isGpt) {
    body.response_format = opts.responseFormat ?? 'b64_json';
  }

  // quality — keep value, server validates
  if (opts.quality && opts.quality !== 'auto') {
    body.quality = opts.quality;
  }

  // gpt-image only options
  if (isGpt) {
    if (opts.outputFormat) body.output_format = opts.outputFormat;
    if (opts.background && opts.background !== 'auto') body.background = opts.background;
  }

  // best-effort for compatible proxies — OpenAI ignores
  if (opts.negativePrompt) body.negative_prompt = opts.negativePrompt;
  if (opts.seed !== undefined) body.seed = opts.seed;

  const res = await fetch(buildEndpoint(cfg.baseUrl, '/images/generations'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  const items = data?.data ?? [];
  const mime = mimeFor(opts.outputFormat);
  const frames: GeneratedFrame[] = [];
  for (const it of items) {
    if (it.b64_json) frames.push({ blob: b64ToBlob(it.b64_json, mime) });
    else if (it.url) frames.push({ blob: await urlToBlob(it.url), url: it.url });
  }
  return frames;
}

export interface EditImageOptions {
  prompt: string;
  model: string;
  image: Blob;
  mask?: Blob;
  n?: number;
  size?: string;
  quality?: Quality;
  outputFormat?: OutputFormat;
  background?: Background;
  responseFormat?: 'b64_json' | 'url';
}

export async function editImages(
  cfg: ApiConfig,
  opts: EditImageOptions,
): Promise<GeneratedFrame[]> {
  const total = Math.max(1, opts.n ?? 1);
  if (total > 1) {
    const single = { ...opts, n: 1 };
    const batches = await Promise.all(
      Array.from({ length: total }, () => editImagesSingle(cfg, single)),
    );
    return batches.flat();
  }
  return editImagesSingle(cfg, { ...opts, n: 1 });
}

async function editImagesSingle(
  cfg: ApiConfig,
  opts: EditImageOptions,
): Promise<GeneratedFrame[]> {
  const isGpt = isGptImageModel(opts.model);

  const fd = new FormData();
  fd.append('model', opts.model);
  fd.append('prompt', opts.prompt);
  fd.append('n', '1');
  fd.append('size', opts.size ?? '1024x1024');
  fd.append('image', opts.image, 'image.png');
  if (opts.mask) fd.append('mask', opts.mask, 'mask.png');

  if (!isGpt) {
    fd.append('response_format', opts.responseFormat ?? 'b64_json');
  }
  if (opts.quality && opts.quality !== 'auto') {
    fd.append('quality', opts.quality);
  }
  if (isGpt) {
    if (opts.outputFormat) fd.append('output_format', opts.outputFormat);
    if (opts.background && opts.background !== 'auto') fd.append('background', opts.background);
  }

  const res = await fetch(buildEndpoint(cfg.baseUrl, '/images/edits'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}` },
    body: fd,
  });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  const items = data?.data ?? [];
  const mime = mimeFor(opts.outputFormat);
  const frames: GeneratedFrame[] = [];
  for (const it of items) {
    if (it.b64_json) frames.push({ blob: b64ToBlob(it.b64_json, mime) });
    else if (it.url) frames.push({ blob: await urlToBlob(it.url), url: it.url });
  }
  return frames;
}

export function qualityOptionsFor(model: string): Quality[] {
  if (isDallE3(model)) return ['auto', 'standard', 'hd'];
  if (isDallE2(model)) return ['auto', 'standard'];
  return ['auto', 'low', 'medium', 'high'];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatComplete(
  cfg: ApiConfig,
  model: string,
  messages: ChatMessage[],
  opts?: { temperature?: number; max_tokens?: number },
): Promise<string> {
  const res = await fetch(buildEndpoint(cfg.baseUrl, '/chat/completions'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: opts?.temperature ?? 0.7,
      max_tokens: opts?.max_tokens ?? 600,
    }),
  });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}
