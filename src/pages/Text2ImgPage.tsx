import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PromptPanel, makeDefaultPromptValues, type PromptValues } from '../components/PromptPanel';
import { useSettings } from '../store/settings';
import { useJobs } from '../store/jobs';
import { computeSize } from '../lib/sizes';
import { JobsInline } from '../components/JobsInline';

export function Text2ImgPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  const enqueueMany = useJobs((s) => s.enqueueMany);
  const [values, setValues] = useState<PromptValues>(() => makeDefaultPromptValues(settings.imageModel));
  const [err, setErr] = useState('');

  const prompts = useMemo(() => {
    if (values.batchMode) {
      return values.prompt.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    const trimmed = values.prompt.trim();
    return trimmed ? [trimmed] : [];
  }, [values.prompt, values.batchMode]);

  function submit() {
    if (prompts.length === 0) {
      setErr(t('gen.clipboardEmpty'));
      return;
    }
    if (!values.model.trim() || !settings.isConfigured()) {
      setErr(t('gen.notConfigured'));
      return;
    }
    setErr('');
    const size = computeSize(values.aspect, values.resolution);
    const seed = values.seed ? Number(values.seed) : undefined;
    enqueueMany(
      prompts.map((prompt) => ({
        mode: 'text2img' as const,
        prompt,
        negative: values.negative || undefined,
        model: values.model,
        size,
        quality: values.quality,
        outputFormat: values.outputFormat,
        background: values.background,
        count: values.count,
        seed,
      })),
    );
  }

  return (
    <div className="grid grid-cols-12 gap-6">
      <section className="col-span-12 lg:col-span-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// 01</p>
        <h1 className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1 mb-6">{t('nav.text2img')}</h1>
        <div className="card-swiss p-6">
          <PromptPanel values={values} onChange={setValues} />

          <div className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-black/60">
            {prompts.length > 1 && t('jobs.nLines', { n: prompts.length })}
          </div>

          <div className="mt-2 flex gap-3">
            <button
              onClick={submit}
              className="btn-swiss bg-black text-canvas px-6 py-3 font-display font-bold text-base uppercase tracking-wider flex-1"
            >
              {prompts.length > 1
                ? `${t('jobs.submit', { n: prompts.length })} →`
                : `${t('gen.generate')} →`}
            </button>
          </div>

          {err && (
            <div className="mt-4 border-2 border-alert bg-alert/10 text-alert font-mono text-xs p-3 break-words">
              {err}
            </div>
          )}
        </div>
      </section>

      <section className="col-span-12 lg:col-span-7">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// 02</p>
        <h2 className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1 mb-6">{t('jobs.title')}</h2>
        <JobsInline modeFilter="text2img" />
      </section>
    </div>
  );
}
