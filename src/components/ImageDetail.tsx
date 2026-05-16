import { useEffect } from 'react';
import { BlobImage } from './BlobImage';
import type { GeneratedImage } from '../types';
import { useTranslation } from 'react-i18next';

interface Props {
  image: GeneratedImage | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
}

export function ImageDetail({ image, onClose, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!image) return null;

  function download() {
    if (!image) return;
    const url = URL.createObjectURL(image.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${image.id}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyPrompt() {
    if (!image) return;
    navigator.clipboard.writeText(image.prompt).catch(() => {});
  }

  const dateStr = new Date(image.createdAt).toLocaleString(
    i18n.language === 'zh' ? 'zh-CN' : 'en-US',
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="card-swiss bg-canvas max-w-5xl w-full max-h-[92vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-5">
          <div className="md:col-span-3 border-b-2 md:border-b-0 md:border-r-2 border-black bg-white">
            <BlobImage blob={image.blob} className="w-full h-auto block" />
          </div>
          <div className="md:col-span-2 p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="label-swiss">{t('detail.mode')}</p>
                <p className="font-display font-bold text-xl">{image.mode}</p>
              </div>
              <button onClick={onClose} className="btn-swiss bg-white px-3 py-1 font-mono text-xs uppercase">
                ✕
              </button>
            </div>
            <div>
              <p className="label-swiss mb-1">{t('detail.prompt')}</p>
              <p className="text-sm break-words">{image.prompt}</p>
            </div>
            {image.negativePrompt && (
              <div>
                <p className="label-swiss mb-1">{t('detail.negative')}</p>
                <p className="text-sm break-words text-black/70">{image.negativePrompt}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t-2 border-black">
              <div>
                <p className="label-swiss">{t('detail.model')}</p>
                <p className="font-mono text-xs break-all">{image.model}</p>
              </div>
              <div>
                <p className="label-swiss">{t('detail.size')}</p>
                <p className="font-mono text-xs">{image.size}</p>
              </div>
              {image.quality && (
                <div>
                  <p className="label-swiss">{t('gen.quality')}</p>
                  <p className="font-mono text-xs">{image.quality}</p>
                </div>
              )}
              {image.outputFormat && (
                <div>
                  <p className="label-swiss">{t('gen.outputFormat')}</p>
                  <p className="font-mono text-xs">{image.outputFormat}</p>
                </div>
              )}
              {image.seed !== undefined && (
                <div>
                  <p className="label-swiss">{t('detail.seed')}</p>
                  <p className="font-mono text-xs">{image.seed}</p>
                </div>
              )}
              <div>
                <p className="label-swiss">{t('detail.createdAt')}</p>
                <p className="font-mono text-xs">{dateStr}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-3">
              <button onClick={download} className="btn-swiss bg-hyper text-pure-white px-3 py-2 font-mono text-xs uppercase">
                {t('common.download')}
              </button>
              <button onClick={copyPrompt} className="btn-swiss bg-white px-3 py-2 font-mono text-xs uppercase">
                {t('common.copy')} Prompt
              </button>
              {onDelete && (
                <button
                  onClick={() => {
                    onDelete(image.id);
                    onClose();
                  }}
                  className="btn-swiss bg-alert text-pure-white px-3 py-2 font-mono text-xs uppercase"
                >
                  {t('common.delete')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
