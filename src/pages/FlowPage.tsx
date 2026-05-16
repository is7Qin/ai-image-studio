import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PromptPanel, makeDefaultPromptValues, type PromptValues } from '../components/PromptPanel';
import { BlobImage } from '../components/BlobImage';
import { ImageDetail } from '../components/ImageDetail';
import { useSettings } from '../store/settings';
import { generateImages } from '../lib/openai';
import { saveImages, deleteImage } from '../lib/db';
import { computeSize } from '../lib/sizes';
import { uid } from '../lib/uid';
import type { GeneratedImage } from '../types';

export function FlowPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  const [values, setValues] = useState<PromptValues>(() => makeDefaultPromptValues(settings.imageModel, 2));
  const [running, setRunning] = useState(false);
  const [items, setItems] = useState<GeneratedImage[]>([]);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState<GeneratedImage | null>(null);
  const [activeWorkers, setActiveWorkers] = useState(0);
  const stopRef = useRef(false);
  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(() => {
    return () => {
      stopRef.current = true;
    };
  }, []);

  function pickPrompt(): string {
    const v = valuesRef.current;
    if (v.batchMode) {
      const lines = v.prompt.split('\n').map((s) => s.trim()).filter(Boolean);
      return lines[Math.floor(Math.random() * lines.length)] ?? '';
    }
    return v.prompt.trim();
  }

  async function worker() {
    setActiveWorkers((n) => n + 1);
    try {
      while (!stopRef.current) {
        const v = valuesRef.current;
        const prompt = pickPrompt();
        if (!prompt) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        const size = computeSize(v.aspect, v.resolution);
        try {
          const frames = await generateImages(
            { baseUrl: settings.baseUrl, apiKey: settings.apiKey },
            {
              prompt,
              model: v.model,
              n: 1,
              size,
              quality: v.quality,
              outputFormat: v.outputFormat,
              background: v.background,
              negativePrompt: v.negative || undefined,
            },
          );
          if (stopRef.current) break;
          const batch: GeneratedImage[] = frames.map((f) => ({
            id: uid(),
            blob: f.blob,
            prompt,
            negativePrompt: v.negative || undefined,
            model: v.model,
            size,
            quality: v.quality,
            outputFormat: v.outputFormat,
            background: v.background,
            mode: 'flow',
            createdAt: Date.now(),
          }));
          await saveImages(batch);
          setItems((prev) => [...batch, ...prev]);
        } catch (e: any) {
          setErr(String(e?.message ?? e));
          // brief backoff so we don't hammer a failing endpoint
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    } finally {
      setActiveWorkers((n) => n - 1);
    }
  }

  function start() {
    if (!values.prompt.trim()) {
      setErr(t('gen.clipboardEmpty'));
      return;
    }
    if (!values.model.trim() || !settings.isConfigured()) {
      setErr(t('gen.notConfigured'));
      return;
    }
    setErr('');
    stopRef.current = false;
    setRunning(true);
    const concurrency = Math.max(1, Math.min(10, values.count || 1));
    for (let i = 0; i < concurrency; i++) worker();
  }

  function stop() {
    stopRef.current = true;
    setRunning(false);
  }

  async function onDelete(id: string) {
    await deleteImage(id);
    setItems((p) => p.filter((x) => x.id !== id));
  }

  return (
    <div className="grid grid-cols-12 gap-6">
      <section className="col-span-12 lg:col-span-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// 01</p>
        <h1 className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1 mb-3">{t('nav.flow')}</h1>
        <p className="text-sm text-black/70 mb-6">{t('gen.floodHint')}</p>

        <div className="card-swiss p-6 space-y-5 sticky top-32">
          <PromptPanel
            values={values}
            onChange={setValues}
            showSeed={false}
            countLabelKey="gen.concurrency"
          />

          <div className="flex gap-3">
            {!running ? (
              <button
                onClick={start}
                className="btn-swiss bg-black text-canvas px-6 py-3 font-display font-bold uppercase tracking-wider flex-1"
              >
                ▶ {t('gen.startFlood')}
              </button>
            ) : (
              <button
                onClick={stop}
                className="btn-swiss bg-alert text-pure-white px-6 py-3 font-display font-bold uppercase tracking-wider flex-1"
              >
                ■ {t('gen.stopFlood')}
              </button>
            )}
          </div>

          <div className="flex justify-between items-center font-mono text-[11px] uppercase tracking-[0.18em] text-black/60">
            <span>
              {running
                ? t('gen.floodRunning', { n: items.length })
                : t('gen.floodIdle', { n: items.length })}
            </span>
            {activeWorkers > 0 && (
              <span className="chip bg-hyper text-pure-white">
                <span className="w-1.5 h-1.5 bg-current animate-pulse" />
                {activeWorkers}
              </span>
            )}
          </div>

          {err && (
            <div className="border-2 border-alert bg-alert/10 text-alert font-mono text-xs p-3 break-words">
              {err}
            </div>
          )}
        </div>
      </section>

      <section className="col-span-12 lg:col-span-9">
        {items.length === 0 ? (
          <div className="card-swiss p-12 bg-canvas text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/50">
              {running ? t('gen.generating') : t('common.empty')}
            </p>
          </div>
        ) : (
          <FloodWall items={items} onPick={setSelected} />
        )}
      </section>

      <ImageDetail image={selected} onClose={() => setSelected(null)} onDelete={onDelete} />
    </div>
  );
}

interface WallProps {
  items: GeneratedImage[];
  onPick: (img: GeneratedImage) => void;
}

function FloodWall({ items, onPick }: WallProps) {
  return (
    <div
      className="grid gap-1"
      style={{
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gridAutoRows: '180px',
      }}
    >
      {items.map((img) => (
        <button
          key={img.id}
          onClick={() => onPick(img)}
          className="block w-full h-full overflow-hidden bg-canvas border border-black/40 hover:border-hyper hover:z-10 transition-colors reveal"
          title={img.prompt}
        >
          <BlobImage blob={img.blob} className="w-full h-full object-cover block" />
        </button>
      ))}
    </div>
  );
}
