import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PromptPanel, makeDefaultPromptValues, type PromptValues } from '../components/PromptPanel';
import { JobsInline } from '../components/JobsInline';
import { useSettings } from '../store/settings';
import { useJobs } from '../store/jobs';
import { computeSize } from '../lib/sizes';

export function Img2ImgPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  const enqueueMany = useJobs((s) => s.enqueueMany);
  const [values, setValues] = useState<PromptValues>(() => makeDefaultPromptValues(settings.imageModel));
  const [refImage, setRefImage] = useState<File | null>(null);
  const [refUrl, setRefUrl] = useState<string>('');
  const [err, setErr] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const prompts = useMemo(() => {
    if (values.batchMode) {
      return values.prompt.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    const trimmed = values.prompt.trim();
    return trimmed ? [trimmed] : [];
  }, [values.prompt, values.batchMode]);

  function pick() {
    fileRef.current?.click();
  }

  function acceptFile(f: File | null | undefined) {
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      setErr('Only image files are supported');
      return;
    }
    setErr('');
    if (refUrl) URL.revokeObjectURL(refUrl);
    setRefImage(f);
    setRefUrl(URL.createObjectURL(f));
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    acceptFile(e.target.files?.[0]);
  }

  useEffect(() => {
    function onPaste(ev: ClipboardEvent) {
      const items = ev.clipboardData?.items;
      if (!items) return;
      for (const it of items) {
        if (it.kind === 'file' && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) {
            acceptFile(f);
            ev.preventDefault();
            break;
          }
        }
      }
    }
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onDragEnter(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (Array.from(e.dataTransfer.types).includes('Files')) setDragActive(true);
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
  }
  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    acceptFile(e.dataTransfer.files?.[0]);
  }

  function submit() {
    if (prompts.length === 0) {
      setErr(t('gen.clipboardEmpty'));
      return;
    }
    if (!refImage) {
      setErr(t('gen.uploadImage'));
      return;
    }
    if (!values.model.trim() || !settings.isConfigured()) {
      setErr(t('gen.notConfigured'));
      return;
    }
    setErr('');
    const size = computeSize(values.aspect, values.resolution);
    enqueueMany(
      prompts.map((prompt) => ({
        mode: 'img2img' as const,
        prompt,
        negative: values.negative || undefined,
        model: values.model,
        size,
        quality: values.quality,
        outputFormat: values.outputFormat,
        background: values.background,
        count: values.count,
        refImage,
      })),
    );
  }

  return (
    <div
      className="grid grid-cols-12 gap-6"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <section className="col-span-12 lg:col-span-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// 01</p>
        <h1 className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1 mb-6">{t('nav.img2img')}</h1>

        <div className="card-swiss p-6 space-y-5">
          <div>
            <label className="label-swiss block mb-2">{t('gen.refImage')}</label>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />
            {refUrl ? (
              <div className="card-swiss bg-canvas overflow-hidden">
                <img src={refUrl} alt="reference" className="w-full max-h-72 object-contain" />
                <div className="p-3 border-t-2 border-black flex justify-between items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] truncate">{refImage?.name}</span>
                  <button onClick={pick} className="btn-swiss bg-white px-3 py-1 font-mono text-[11px] uppercase">
                    {t('gen.replaceImage')}
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={pick}
                className={`btn-swiss w-full p-8 cursor-pointer text-center transition-colors ${
                  dragActive ? 'bg-hyper text-pure-white' : 'bg-canvas'
                }`}
                style={{ borderStyle: 'dashed' }}
              >
                <p className="font-display font-bold text-2xl">+ {t('gen.uploadImage')}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] mt-2 opacity-70">
                  {dragActive ? t('gen.dropActive') : t('gen.dropHint')}
                </p>
              </div>
            )}
          </div>

          <PromptPanel values={values} onChange={setValues} showSeed={false} />

          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-black/60">
            {prompts.length > 1 && t('jobs.nLines', { n: prompts.length })}
          </div>

          <button
            onClick={submit}
            className="btn-swiss bg-black text-canvas px-6 py-3 font-display font-bold text-base uppercase tracking-wider w-full"
          >
            {prompts.length > 1
              ? `${t('jobs.submit', { n: prompts.length })} →`
              : `${t('gen.generate')} →`}
          </button>

          {err && (
            <div className="border-2 border-alert bg-alert/10 text-alert font-mono text-xs p-3 break-words">
              {err}
            </div>
          )}
        </div>
      </section>

      <section className="col-span-12 lg:col-span-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// 02</p>
        <h2 className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1 mb-6">{t('jobs.title')}</h2>
        <JobsInline modeFilter="img2img" />
      </section>

      {dragActive && (
        <div className="fixed inset-0 z-30 pointer-events-none border-[6px] border-hyper border-dashed bg-hyper/10 flex items-center justify-center">
          <div className="card-swiss bg-hyper text-pure-white px-6 py-4 font-display font-bold text-2xl">
            ↓ {t('gen.dropActive')}
          </div>
        </div>
      )}
    </div>
  );
}
