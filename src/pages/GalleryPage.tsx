import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BlobImage } from '../components/BlobImage';
import { ImageDetail } from '../components/ImageDetail';
import { deleteImage, getAllImages } from '../lib/db';
import type { GeneratedImage } from '../types';

export function GalleryPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState<GeneratedImage[]>([]);
  const [filter, setFilter] = useState<'all' | 'text2img' | 'img2img' | 'flow'>('all');
  const [selected, setSelected] = useState<GeneratedImage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllImages().then((all) => {
      setItems(all);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.mode === filter);
  }, [items, filter]);

  async function onDelete(id: string) {
    await deleteImage(id);
    setItems((p) => p.filter((x) => x.id !== id));
  }

  const filters = [
    { key: 'all' as const, label: t('gallery.all') },
    { key: 'text2img' as const, label: t('gallery.text2img') },
    { key: 'img2img' as const, label: t('gallery.img2img') },
    { key: 'flow' as const, label: t('gallery.flow') },
  ];

  return (
    <div>
      <div className="grid grid-cols-12 gap-4 mb-8 items-end">
        <div className="col-span-12 md:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em]">// {t('gallery.title')}</p>
          <h1 className="font-display font-bold text-4xl sm:text-6xl leading-none mt-1">{t('gallery.title')}</h1>
          <p className="font-mono text-xs text-black/60 mt-3">{t('gallery.countLabel', { n: items.length })}</p>
        </div>
        <div className="col-span-12 md:col-span-5 md:flex md:justify-end">
          <div className="flex gap-2 flex-wrap">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`btn-swiss px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] ${
                  filter === f.key ? 'bg-black text-canvas' : 'bg-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && (
        <div className="card-swiss p-8 bg-canvas">
          <p className="font-mono text-xs uppercase tracking-[0.2em]">{t('common.loading')}</p>
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="card-swiss p-12 bg-canvas text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/60">{t('gallery.emptyHint')}</p>
        </div>
      )}

      <div className="masonry">
        {filtered.map((img) => (
          <button
            key={img.id}
            onClick={() => setSelected(img)}
            className="masonry-item card-swiss w-full block text-left overflow-hidden reveal"
          >
            <BlobImage blob={img.blob} className="w-full h-auto block" />
            <div className="p-3 border-t-2 border-black">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] truncate flex-1">{img.prompt}</p>
                <span className="chip bg-canvas">{img.mode}</span>
              </div>
              <p className="font-mono text-[10px] text-black/50 mt-1">{img.size} · {img.model}</p>
            </div>
          </button>
        ))}
      </div>

      <ImageDetail image={selected} onClose={() => setSelected(null)} onDelete={onDelete} />
    </div>
  );
}
