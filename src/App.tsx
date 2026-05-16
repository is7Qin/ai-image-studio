import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text2ImgPage } from './pages/Text2ImgPage';
import { Img2ImgPage } from './pages/Img2ImgPage';
import { FlowPage } from './pages/FlowPage';
import { GalleryPage } from './pages/GalleryPage';
import { SettingsPage } from './pages/SettingsPage';
import { JobsPage } from './pages/JobsPage';
import { setLanguage } from './i18n';
import { useSettings } from './store/settings';
import { useJobs } from './store/jobs';
import { useTheme } from './store/theme';

type Tab = 'text2img' | 'img2img' | 'flow' | 'jobs' | 'gallery' | 'settings';

export default function App() {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const theme = useTheme((s) => s.theme);
  const toggleTheme = useTheme((s) => s.toggle);
  const [tab, setTab] = useState<Tab>(settings.isConfigured() ? 'text2img' : 'settings');
  const activeJobs = useJobs((s) =>
    s.jobs.filter((j) => j.status === 'queued' || j.status === 'running').length,
  );

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'text2img', label: t('nav.text2img') },
    { key: 'img2img', label: t('nav.img2img') },
    { key: 'flow', label: t('nav.flow') },
    { key: 'jobs', label: t('nav.jobs'), badge: activeJobs },
    { key: 'gallery', label: t('nav.gallery') },
    { key: 'settings', label: t('nav.settings') },
  ];

  function toggleLang() {
    setLanguage(i18n.language === 'zh' ? 'en' : 'zh');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b-2 border-black bg-canvas sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-black flex items-center justify-center relative shrink-0">
                <span className="text-canvas font-display font-bold">AI</span>
                <span className="absolute -right-1.5 -bottom-1.5 w-3 h-3 bg-alert border-2 border-black"></span>
              </div>
              <div className="leading-tight min-w-0">
                <p className="font-display font-bold text-base truncate">{t('app.title')}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-black/60 truncate">
                  {t('app.subtitle')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                className="btn-swiss bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em]"
              >
                {theme === 'dark' ? '☼' : '☾'}
              </button>
              <button
                onClick={toggleLang}
                className="btn-swiss bg-white px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em]"
              >
                {i18n.language === 'zh' ? 'EN' : '中'}
              </button>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1 -mb-[2px]">
            {tabs.map((tb) => (
              <button
                key={tb.key}
                onClick={() => setTab(tb.key)}
                className={`px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] border-2 border-b-0 border-black inline-flex items-center gap-2 ${
                  tab === tb.key
                    ? 'bg-black text-canvas relative -mb-[2px] z-10'
                    : 'bg-canvas hover:bg-black hover:text-canvas transition-colors'
                }`}
              >
                {tb.label}
                {tb.badge !== undefined && tb.badge > 0 && (
                  <span className="bg-hyper text-pure-white px-1.5 py-0.5 font-mono text-[9px] tabular-nums">
                    {tb.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {tab === 'text2img' && <Text2ImgPage />}
        {tab === 'img2img' && <Img2ImgPage />}
        {tab === 'flow' && <FlowPage />}
        {tab === 'jobs' && <JobsPage />}
        {tab === 'gallery' && <GalleryPage />}
        {tab === 'settings' && <SettingsPage />}
      </main>

      <footer className="border-t-2 border-black bg-[#000] text-[#F0F0E8] py-6">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-between gap-3 items-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em]">
            AI Image Studio · static · runs entirely in your browser
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F0F0E8]/60">
            no server · no telemetry
          </p>
        </div>
      </footer>
    </div>
  );
}
