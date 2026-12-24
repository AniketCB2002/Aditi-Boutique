import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ALL_SIZES, formatINR, getProductColorPhotos } from '../lib/constants';

export default function QuickViewModal({
  product,
  initialColorIdx = 0,
  onClose,
  onAddToBag,
}) {
  const [colorIdx, setColorIdx] = useState(initialColorIdx);
  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState(() => {
    if (!product) return 'M';
    return product.sizes?.includes('M') ? 'M' : product.sizes?.[0] || 'M';
  });
  const [imgContain, setImgContain] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const swipeStartX = React.useRef(0);

  useEffect(() => {
    if (!product) return;
    setColorIdx(initialColorIdx);
    setImgIdx(0);
    setSize(product.sizes?.includes('M') ? 'M' : product.sizes?.[0] || 'M');
  }, [product, initialColorIdx]);

  const colors = Array.isArray(product?.colors) && product.colors.length
    ? product.colors
    : [{ name: 'Default', hex: '#111111' }];
  const safeColorIdx = Math.min(colorIdx, colors.length - 1);
  const chosenColor = colors[safeColorIdx] || colors[0];
  const qvPhotos = product ? getProductColorPhotos(product, safeColorIdx) : [];
  const safeImgIdx = qvPhotos.length ? ((imgIdx % qvPhotos.length) + qvPhotos.length) % qvPhotos.length : 0;
  const activePhoto = qvPhotos[safeImgIdx] || product?.primaryImage || '';

  // 3-second auto-slide for color photos
  useEffect(() => {
    setImgFailed(false);
  }, [activePhoto]);

  useEffect(() => {
    if (!product || qvPhotos.length <= 1) return undefined;
    const timer = setInterval(() => {
      setImgIdx((prev) => (prev + 1) % qvPhotos.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [product, safeColorIdx, qvPhotos.length, imgIdx]);

  if (!product) return null;

  const stockQty = Math.floor(Number(product.stock ?? 0));
  const outOfStock = stockQty <= 0;
  const isOnSale = Boolean(product.originalPrice && product.originalPrice > product.price);
  const hasColorPhotos = Boolean(
    chosenColor.image || (Array.isArray(chosenColor.images) && chosenColor.images.some(Boolean))
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qv-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-3xl bg-white border border-[#E5E5E5] rounded-t-[4px] sm:rounded-[2px] overflow-y-auto md:overflow-hidden flex flex-col md:grid md:grid-cols-2 max-h-[92vh] md:max-h-[90vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="md:hidden fixed top-3 right-3 z-20 w-10 h-10 bg-white/95 border border-[#E5E5E5] rounded-[2px] flex items-center justify-center text-[#111111]"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </button>

        <div className="w-full bg-[#F7F7F7] flex flex-col justify-between shrink-0">
          <div
            className="w-full aspect-[4/5] md:aspect-[3/4] max-h-[50vh] md:max-h-none relative overflow-hidden select-none"
            style={{ touchAction: 'pan-y' }}
            onTouchStart={(e) => {
              if (e.touches?.[0]) swipeStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (!e.changedTouches?.[0] || qvPhotos.length <= 1) return;
              const dx = e.changedTouches[0].clientX - swipeStartX.current;
              if (Math.abs(dx) >= 28) {
                setImgIdx((prev) => (prev + (dx < 0 ? 1 : -1) + qvPhotos.length) % qvPhotos.length);
              }
            }}
          >
            {imgFailed || !activePhoto ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#666666]">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#999999]">Aditi Boutique</span>
                <span className="text-[13px] mt-1">Photo unavailable</span>
              </div>
            ) : (
              <img
                src={activePhoto}
                alt={`${product.title} — ${chosenColor.name}`}
                draggable={false}
                onError={() => setImgFailed(true)}
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth && naturalHeight) {
                    const r = naturalWidth / naturalHeight;
                    setImgContain(r < 0.68 || r > 0.82);
                  }
                }}
                className={`w-full h-full ${imgContain ? 'object-contain' : 'object-cover'} object-center block transition-opacity duration-300 select-none`}
              />
            )}
            {!hasColorPhotos && safeColorIdx > 0 && !imgFailed && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: chosenColor.hex, mixBlendMode: 'color', opacity: 0.34 }}
              />
            )}
            {qvPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous product photo"
                  onClick={() => setImgIdx((prev) => (prev - 1 + qvPhotos.length) % qvPhotos.length)}
                  className="flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full items-center justify-center text-[#111111] editorial-transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next product photo"
                  onClick={() => setImgIdx((prev) => (prev + 1) % qvPhotos.length)}
                  className="flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full items-center justify-center text-[#111111] editorial-transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {qvPhotos.length > 1 && (
            <div className="grid grid-cols-4 gap-2 p-2.5 bg-white border-t border-[#E5E5E5]">
              {qvPhotos.slice(0, 4).map((url, tIdx) => (
                <button
                  key={`${url}-${tIdx}`}
                  type="button"
                  aria-label={`View photo ${tIdx + 1}`}
                  onClick={() => setImgIdx(tIdx)}
                  className={`aspect-[3/4] w-full overflow-hidden rounded-[2px] border editorial-transition ${
                    safeImgIdx === tIdx
                      ? 'border-[#111111] ring-1 ring-[#111111]'
                      : 'border-[#E5E5E5] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${product.title} view ${tIdx + 1}`}
                    className="w-full h-full object-cover object-center pointer-events-none"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 md:p-8 flex flex-col justify-between md:overflow-y-auto">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#666666]">
                  {product.gender} · {product.category}
                </span>
                <h2 id="qv-title" className="heading-tight text-[18px] sm:text-[20px] md:text-[22px] font-semibold text-[#111111] mt-1 leading-snug">
                  {product.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="hidden md:flex w-10 h-10 -mr-2 -mt-2 items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px] shrink-0"
              >
                <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex items-center gap-3 mt-2.5 md:mt-3 flex-wrap">
              <span className={`text-[16px] md:text-[18px] font-medium tabular-nums ${isOnSale ? 'text-[#DC2626]' : 'text-[#111111]'}`}>
                {formatINR(product.price)}
              </span>
              {isOnSale && (
                <span className="text-[14px] text-[#666666] line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              <span className={`text-[11px] font-medium uppercase tracking-wider ${outOfStock ? 'text-[#DC2626]' : stockQty <= 5 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                {outOfStock ? 'Out of Stock' : stockQty <= 5 ? `Only ${stockQty} left` : 'In Stock'}
              </span>
            </div>

            <p className="text-[13px] md:text-[14px] text-[#666666] mt-3 md:mt-4 leading-relaxed">
              {product.description}
            </p>
            {product.fabric && (
              <p className="text-[12px] text-[#666666] mt-2.5 pt-2.5 border-t border-[#E5E5E5]">
                {product.fabric}
              </p>
            )}

            <div className="mt-5">
              <span className="block text-[12px] font-medium text-[#111111] mb-2">
                Color: {chosenColor.name}
              </span>
              <div className="flex items-center gap-2.5">
                {colors.map((c, idx) => (
                  <button
                    key={`${c.name}-${idx}`}
                    type="button"
                    aria-label={`Color ${c.name}`}
                    onClick={() => {
                      setColorIdx(idx);
                      setImgIdx(0);
                    }}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                      safeColorIdx === idx ? 'border-[#111111]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full" style={{ backgroundColor: c.hex }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-medium text-[#111111]">Select Size</span>
                <span className="text-[11px] text-[#666666]">True to size</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {ALL_SIZES.map((s) => {
                  const available = Array.isArray(product.sizes) && product.sizes.includes(s);
                  const selected = size === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={!available}
                      onClick={() => setSize(s)}
                      className={`h-11 text-[13px] font-medium border rounded-[2px] editorial-transition ${
                        !available
                          ? 'border-[#E5E5E5] text-[#CCCCCC] line-through cursor-not-allowed'
                          : selected
                            ? 'bg-[#000000] text-white border-[#000000]'
                            : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              if (outOfStock) return;
              onAddToBag(product, size, chosenColor.name);
              onClose();
            }}
            className="w-full h-12 mt-6 bg-[#000000] hover:bg-[#262626] disabled:bg-[#CCCCCC] disabled:cursor-not-allowed text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
          >
            {outOfStock ? 'Out of Stock' : `Add to Bag — ${formatINR(product.price)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
