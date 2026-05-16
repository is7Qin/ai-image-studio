import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings, classifyModels } from '../store/settings';
import { listModels } from '../lib/openai';
import { clearImages } from '../lib/db';

interface ModelPickerProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
  hint?: string;
}

function ModelPicker({ label, value, onChange, options, placeholder, hint }: ModelPickerProps) {
  const { t } = useTranslation();
  const hasOptions = options.length > 0;
  const valueInOptions = hasOptions && options.includes(value);
  const [manual, setManual] = useState<boolean>(!hasOptions || (!!value && !valueInOptions));

  useEffect(() => {
    if (!hasOptions) setManual(true);
    else if (value && !options.includes(value)) setManual(true);
  }, [hasOptions, value, options]);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="label-swiss">{label}</label>
        {hasOptions && (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setManual(false)}
              className={`btn-swiss px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] ${
                !manual ? 'bg-black text-canvas' : 'bg-white'
              }`}
            >
              {t('settings.useFetched')}
            </button>
            <button
              type="button"
              onClick={() => setManual(true)}
              className={`btn-swiss px-2 py-1 font-mono text-[10px] uppercase tracking-[0.15em] ${
                manual ? 'bg-black text-canvas' : 'bg-white'
              }`}
            >
              {t('settings.useManual')}
            </button>
          </div>
        )}
      </div>
      {!manual && hasOptions ? (
        <select
          className="input-swiss font-mono text-sm"
          value={valueInOptions ? value : ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" disabled>
            -- {placeholder} --
          </option>
          {options.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="input-swiss font-mono text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      )}
      {hint && <p className="font-mono text-[10px] text-black/50 mt-1">{hint}</p>}
    </div>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const s = useSettings();
  const [baseUrl, setBaseUrl] = useState(s.baseUrl);
  const [apiKey, setApiKey] = useState(s.apiKey);
  const [imageModel, setImageModel] = useState(s.imageModel);
  const [llmModel, setLlmModel] = useState(s.llmModel);
  const [showKey, setShowKey] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [err, setErr] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    setBaseUrl(s.baseUrl);
    setApiKey(s.apiKey);
    setImageModel(s.imageModel);
    setLlmModel(s.llmModel);
  }, [s.baseUrl, s.apiKey, s.imageModel, s.llmModel]);

  function save() {
    s.setSettings({
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
      imageModel: imageModel.trim(),
      llmModel: llmModel.trim(),
    });
    setSavedAt(Date.now());
  }

  async function fetchModels() {
    setErr('');
    setFetching(true);
    try {
      const list = await listModels({ baseUrl: baseUrl.trim(), apiKey: apiKey.trim() });
      s.setModels(list);
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    } finally {
      setFetching(false);
    }
  }

  async function clearAll() {
    if (!confirm(t('settings.clearConfirm'))) return;
    await clearImages();
    alert('OK');
  }

  const { imageModels, llmModels } = classifyModels(s.models);
  const imageOptions = imageModels.length ? imageModels.map((m) => m.id) : s.models.map((m) => m.id);
  const llmOptions = llmModels.length ? llmModels.map((m) => m.id) : s.models.map((m) => m.id);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// {t('settings.title')}</p>
        <h1 className="font-display font-bold text-4xl sm:text-5xl mt-1 leading-none">{t('settings.title')}</h1>
      </div>

      <div className="card-swiss p-4 bg-canvas">
        <p className="text-sm">{t('settings.intro')}</p>
      </div>

      <div className="card-swiss p-6 space-y-5">
        <div>
          <label className="label-swiss block mb-2">{t('settings.baseUrl')}</label>
          <input
            className="input-swiss font-mono text-sm"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.openai.com"
          />
          <p className="font-mono text-[10px] text-black/50 mt-1">{t('settings.baseUrlHint')}</p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label-swiss">{t('settings.apiKey')}</label>
            <a
              href="https://vi.r7z.net/keys"
              target="_blank"
              rel="noreferrer"
              className="btn-swiss bg-hyper text-pure-white px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em]"
            >
              {t('settings.getKey')}
            </a>
          </div>
          <div className="flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              className="input-swiss font-mono text-sm"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="btn-swiss bg-white px-3 font-mono text-[11px] uppercase whitespace-nowrap"
            >
              {showKey ? '○' : '●'}
            </button>
          </div>
          <p className="font-mono text-[10px] text-black/50 mt-1">{t('settings.apiKeyHint')}</p>
        </div>

        <div className="flex flex-wrap gap-2 items-center pt-2 border-t-2 border-black">
          <button
            onClick={fetchModels}
            disabled={fetching || !apiKey || !baseUrl}
            className="btn-swiss bg-hyper text-pure-white px-4 py-2 font-mono text-xs uppercase disabled:opacity-50"
          >
            {fetching ? t('common.loading') : `↓ ${t('settings.fetchModels')}`}
          </button>
          {s.models.length > 0 && (
            <span className="chip bg-signal text-pure-white">
              {t('settings.fetchSuccess', { count: s.models.length })}
            </span>
          )}
        </div>

        <ModelPicker
          label={t('settings.imageModel')}
          value={imageModel}
          onChange={setImageModel}
          options={imageOptions}
          placeholder="gpt-image-2 / dall-e-3 / flux-pro"
        />

        <ModelPicker
          label={t('settings.llmModel')}
          value={llmModel}
          onChange={setLlmModel}
          options={llmOptions}
          placeholder="gpt-5.4-mini / gpt-4o-mini / claude-3-5-sonnet"
          hint={t('settings.manualHint')}
        />

        {err && (
          <div className="border-2 border-alert bg-alert/10 text-alert font-mono text-xs p-3 break-words">
            {err}
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t-2 border-black">
          <button onClick={save} className="btn-swiss bg-black text-canvas px-6 py-3 font-mono text-xs uppercase tracking-[0.2em]">
            {t('common.save')}
          </button>
          {savedAt && (
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-signal self-center">
              ✓ {t('settings.saved')}
            </span>
          )}
        </div>
      </div>

      <div className="card-swiss p-6">
        <p className="label-swiss mb-3">⚠ Danger Zone</p>
        <button onClick={clearAll} className="btn-swiss bg-alert text-pure-white px-4 py-2 font-mono text-xs uppercase">
          {t('settings.clearAll')}
        </button>
      </div>
    </div>
  );
}
