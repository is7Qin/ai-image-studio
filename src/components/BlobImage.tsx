import { useEffect, useState } from 'react';

interface Props {
  blob: Blob;
  className?: string;
  alt?: string;
}

export function BlobImage({ blob, className, alt }: Props) {
  const [url, setUrl] = useState<string>('');
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  if (!url) return <div className={`${className ?? ''} bg-canvas pulsing`} />;
  return <img src={url} alt={alt ?? ''} className={className} loading="lazy" />;
}
