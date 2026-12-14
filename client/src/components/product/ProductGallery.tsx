import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80';

export interface ProductGalleryProps {
  title: string;
  images: string[];
  thumbnail?: string;
}

export function ProductGallery({
  title,
  images,
  thumbnail,
}: ProductGalleryProps): React.ReactElement {
  const gallery = React.useMemo(() => {
    const unique = new Set<string>();
    if (thumbnail) unique.add(thumbnail);
    for (const img of images) {
      if (img) unique.add(img);
    }
    const list = Array.from(unique);
    return list.length > 0 ? list : [FALLBACK_IMAGE];
  }, [images, thumbnail]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const safeIndex = activeIndex < gallery.length ? activeIndex : 0;
  const activeSrc = gallery[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % gallery.length);
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
        <img
          src={activeSrc}
          alt={`${title} view ${safeIndex + 1}`}
          className={`h-full w-full object-cover transition-transform duration-300 ${
            zoomed ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'
          }`}
          onClick={() => setZoomed((prev) => !prev)}
        />

        <button
          type="button"
          onClick={() => setZoomed((prev) => !prev)}
          className="absolute right-3 top-3 rounded-lg bg-white/90 p-2 text-gray-700 shadow-sm hover:bg-white"
          aria-label={zoomed ? 'Zoom out product image' : 'Zoom in product image'}
        >
          {zoomed ? (
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-800 shadow hover:bg-white"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-800 shadow hover:bg-white"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5" role="list" aria-label="Product thumbnails">
          {gallery.map((src, idx) => {
            const selected = idx === safeIndex;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setZoomed(false);
                }}
                aria-label={`Select image ${idx + 1}`}
                aria-current={selected ? 'true' : undefined}
                className={`aspect-square overflow-hidden rounded-xl border-2 bg-gray-100 transition-all ${
                  selected
                    ? 'border-brand-600 ring-2 ring-brand-500/30'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
