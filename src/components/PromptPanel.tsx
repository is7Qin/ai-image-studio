import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { stylePresets, optimizeSystemPrompt } from '../lib/styles';
import { useSettings, classifyModels } from '../store/settings';
import { chatComplete, isGptImageModel, isDallE3, qualityOptionsFor } from '../lib/openai';
import { ASPECTS, RESOLUTIONS, computeSize, type AspectId, type ResolutionId } from '../lib/sizes';
import type { Quality, OutputFormat, Background } from '../types';

export interface PromptValues {
  prompt: string;
  negative: string;
  aspect: AspectId;
  resolution: ResolutionId;
  count: number;
  seed: string;
  styleId: string;
  model: string;
  quality: Quality;
  outputFormat: OutputFormat;
  background: Background;
  batchMode: boolean;
}

interface Props {
  values: PromptValues;
  onChange: (v: PromptValues) => void;
  showCount?: boolean;
  showSeed?: boolean;
  showModel?: boolean;
  countLabelKey?: string;
}

export function PromptPanel({
  values,
  onChange,
  showCount = true,
  showSeed = true,
  showModel = true,
  countLabelKey = 'gen.count',
}: Props) {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const [optimizing, setOptimizing] = useState(false);
  const [err, setErr] = useState('');

  function set<K extends keyof PromptValues>(key: K, v: PromptValues[K]) {
    onChange({ ...values, [key]: v });
  }

  function applyStyle(id: string) {
    const preset = stylePresets.find((p) => p.id === id);
    if (!preset) {
      set('styleId', '');
      return;
    }
    onChange({
      ...values,
      styleId: id,
      prompt: stripStyle(values.prompt) + (values.prompt.trim() ? ', ' : '') + preset.prompt,
      negative: preset.negative
        ? values.negative
          ? `${values.negative}, ${preset.negative}`
          : preset.negative
        : values.negative,
    });
  }

  function stripStyle(s: string): string {
    let out = s;
    for (const p of stylePresets) {
      if (out.endsWith(', ' + p.prompt)) out = out.slice(0, -p.prompt.length - 2);
      else if (out === p.prompt) out = '';
    }
    return out;
  }

  async function optimize() {
    if (!values.prompt.trim()) {
      setErr(t('gen.clipboardEmpty'));
      return;
    }
    if (!settings.isConfigured()) {
      setErr(t('gen.notConfigured'));
      return;
    }
    setErr('');
    setOptimizing(true);
    try {
      const out = await chatComplete(
        { baseUrl: settings.baseUrl, apiKey: settings.apiKey },
        settings.llmModel,
        [
          { role: 'system', content: optimizeSystemPrompt },
          { role: 'user', content: values.prompt },
        ],
        { temperature: 0.6, max_tokens: 400 },
      );
      const trimmed = out.trim().replace(/^["'`]|["'`]$/g, '');
      onChange({ ...values, prompt: trimmed });
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    } finally {
      setOptimizing(false);
    }
  }

  const { imageModels } = classifyModels(settings.models);
  const modelOptions = imageModels.length ? imageModels.map((m) => m.id) : settings.models.map((m) => m.id);
  const valueInOptions = modelOptions.includes(values.model);

  const isGpt = isGptImageModel(values.model);
  const isE3 = isDallE3(values.model);
  const qualityOpts = qualityOptionsFor(values.model);
  const computed = computeSize(values.aspect, values.resolution);
  const maxCount = isE3 ? 1 : 10;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
          <label className="label-swiss">{t('gen.prompt')}</label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => set('batchMode', !values.batchMode)}
              title={t('gen.batchHint')}
              className={`btn-swiss px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] ${
                values.batchMode ? 'bg-hyper text-pure-white' : 'bg-white'
              }`}
            >
              ☰ {t('gen.batchMode')}
            </button>
            <button
              onClick={optimize}
              disabled={optimizing}
              className="btn-swiss bg-canvas px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] disabled:opacity-50"
            >
              ✦ {optimizing ? t('gen.optimizing') : t('gen.optimize')}
            </button>
          </div>
        </div>
        <textarea
          className="input-swiss h-28 resize-none"
          placeholder={values.batchMode ? t('gen.promptPhBatch') : t('gen.promptPh')}
          value={values.prompt}
          onChange={(e) => set('prompt', e.target.value)}
        />
        {values.batchMode && (
          <p className="font-mono text-[10px] text-hyper mt-1">{t('gen.batchActive')}</p>
        )}
      </div>

      <div>
        <label className="label-swiss block mb-2">{t('gen.negative')}</label>
        <input
          className="input-swiss"
          placeholder={t('gen.negativePh')}
          value={values.negative}
          onChange={(e) => set('negative', e.target.value)}
        />
      </div>

      {showModel && (
        <div>
          <label className="label-swiss block mb-2">{t('gen.model')}</label>
          {modelOptions.length > 0 ? (
            <select
              className="input-swiss font-mono text-sm"
              value={valueInOptions ? values.model : ''}
              onChange={(e) => set('model', e.target.value)}
            >
              {!valueInOptions && (
                <option value="" disabled>
                  -- {values.model || 'pick a model'} --
                </option>
              )}
              {modelOptions.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="input-swiss font-mono text-sm"
              value={values.model}
              onChange={(e) => set('model', e.target.value)}
              placeholder="gpt-image-2"
            />
          )}
          {modelOptions.length === 0 && (
            <p className="font-mono text-[10px] text-black/50 mt-1">{t('settings.modelNotFetched')}</p>
          )}
        </div>
      )}

      <div>
        <label className="label-swiss block mb-2">{t('gen.style')}</label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => applyStyle('')}
            className={`btn-swiss px-2.5 py-1.5 font-mono text-[11px] uppercase ${
              !values.styleId ? 'bg-black text-canvas' : 'bg-white'
            }`}
          >
            {t('gen.noStyle')}
          </button>
          {stylePresets.map((p) => (
            <button
              key={p.id}
              onClick={() => applyStyle(p.id)}
              className={`btn-swiss px-2.5 py-1.5 font-mono text-[11px] uppercase ${
                values.styleId === p.id ? 'bg-hyper text-pure-white' : 'bg-white'
              }`}
            >
              {i18n.language === 'zh' ? p.nameZh : p.nameEn}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="label-swiss">{t('gen.aspect')}</label>
          <span className="font-mono text-[10px] text-black/50">{computed}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {ASPECTS.map((a) => (
            <button
              key={a.id}
              onClick={() => set('aspect', a.id)}
              className={`btn-swiss px-3 py-1.5 font-mono text-[11px] uppercase ${
                values.aspect === a.id ? 'bg-black text-canvas' : 'bg-white'
              }`}
            >
              <AspectGlyph w={a.w} h={a.h} />
              <span className="ml-1.5">{a.id}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label-swiss block mb-2">{t('gen.resolution')}</label>
        <div className="grid grid-cols-3 gap-2">
          {RESOLUTIONS.map((r) => (
            <button
              key={r.id}
              onClick={() => set('resolution', r.id)}
              className={`btn-swiss py-2 font-mono text-[11px] uppercase ${
                values.resolution === r.id ? 'bg-hyper text-pure-white' : 'bg-white'
              }`}
            >
              {r.id.toUpperCase()} <span className="opacity-60">· {r.long}px</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label-swiss block mb-2">{t('gen.quality')}</label>
          <select
            className="input-swiss font-mono text-sm"
            value={values.quality}
            onChange={(e) => set('quality', e.target.value as Quality)}
          >
            {qualityOpts.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>
        {showCount && (
          <div>
            <label className="label-swiss block mb-2">{t(countLabelKey)}</label>
            <input
              type="number"
              min={1}
              max={maxCount}
              className="input-swiss font-mono text-sm"
              value={values.count}
              onChange={(e) =>
                set('count', Math.max(1, Math.min(maxCount, Number(e.target.value) || 1)))
              }
            />
          </div>
        )}
      </div>

      {isGpt && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label-swiss block mb-2">{t('gen.outputFormat')}</label>
            <select
              className="input-swiss font-mono text-sm"
              value={values.outputFormat}
              onChange={(e) => set('outputFormat', e.target.value as OutputFormat)}
            >
              <option value="png">png</option>
              <option value="jpeg">jpeg</option>
              <option value="webp">webp</option>
            </select>
          </div>
          <div>
            <label className="label-swiss block mb-2">{t('gen.background')}</label>
            <select
              className="input-swiss font-mono text-sm"
              value={values.background}
              onChange={(e) => set('background', e.target.value as Background)}
            >
              <option value="auto">auto</option>
              <option value="opaque">opaque</option>
              <option value="transparent">transparent</option>
            </select>
          </div>
        </div>
      )}

      {showSeed && (
        <div>
          <label className="label-swiss block mb-2">{t('gen.seed')}</label>
          <input
            className="input-swiss font-mono text-sm"
            placeholder={t('gen.seedPh')}
            value={values.seed}
            onChange={(e) => set('seed', e.target.value.replace(/[^0-9]/g, ''))}
          />
        </div>
      )}

      {err && (
        <div className="border-2 border-alert bg-alert/10 text-alert font-mono text-xs p-3 break-words">
          {err}
        </div>
      )}
    </div>
  );
}

function AspectGlyph({ w, h }: { w: number; h: number }) {
  const max = Math.max(w, h);
  const ww = (w / max) * 14;
  const hh = (h / max) * 14;
  return (
    <span
      aria-hidden
      className="inline-block align-middle border-2 border-current"
      style={{ width: `${ww}px`, height: `${hh}px` }}
    />
  );
}

export function makeDefaultPromptValues(model: string, count = 2): PromptValues {
  return {
    prompt: '',
    negative: '',
    aspect: '1:1',
    resolution: '1k',
    count,
    seed: '',
    styleId: '',
    model,
    quality: 'auto',
    outputFormat: 'png',
    background: 'auto',
    batchMode: false,
  };
}
