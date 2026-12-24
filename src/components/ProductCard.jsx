import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ALL_SIZES, formatINR, getProductColorPhotos } from '../lib/constants';

export default function ProductCard({
  product,
  index,
  selectedColorIdx,
  siteSettings,
  onSelectColor,
  onOpenQuickView,
  onQuickAdd,
}) {
  const [imgIdx, setImgIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [imgContain, setImgContain] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const cardRef = useRef(null);
  const swipeStartX = useRef(0);
  const swiping = useRef(false);
  const suppressClick = useRef(false);
  const stockQty = Math.floor(Number(product.stock ?? 0));
  const outOfStock = stockQty <= 0;

  const colors = Array.isArray(product.colors) && product.colors.length
    ? product.colors
    : [{ name: 'Default', hex: '#111111' }];
  const safeColorIdx = Math.min(selectedColorIdx || 0, colors.length - 1);
  const selectedColor = colors[safeColorIdx] || colors[0];
  const cardPhotos = getProductColorPhotos(product, safeColorIdx);
  const safeImgIdx = cardPhotos.length ? ((imgIdx % cardPhotos.length) + cardPhotos.length) % cardPhotos.length : 0;
  const activePhoto = cardPhotos[safeImgIdx] || product.primaryImage;

  const hasColorPhotos = Boolean(
    selectedColor.image || (Array.isArray(selectedColor.images) && selectedColor.images.some(Boolean))
  );
  const showColorTint = !hasColorPhotos && safeColorIdx > 0;

  const isOnSale = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPct = isOnSale
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const saleLabel = product.saleLabel || siteSettings?.saleBadgeText || 'Sale';
  const saleColor = product.saleColor || siteSettings?.saleBadgeColor || '#DC2626';

  useEffect(() => {
    setImgIdx(0);
  }, [safeColorIdx]);

  useEffect(() => {
    setImgFailed(false);
  }, [activePhoto]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          obs.unobserve(el);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function stepPhoto(delta) {
    if (cardPhotos.length <= 1) return;
    setImgIdx((prev) => (prev + delta + cardPhotos.length) % cardPhotos.length);
  }

  function handlePointerDown(e) {
    if (e.target.closest('button')) return;
    swipeStartX.current = e.clientX;
    swiping.current = true;
  }

  function handlePointerUp(e) {
    if (!swiping.current) return;
    swiping.current = false;
    const dx = e.clientX - swipeStartX.current;
    if (Math.abs(dx) >= 28 && cardPhotos.length > 1) {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 200);
      stepPhoto(dx < 0 ? 1 : -1);
    }
  }

  return (
    <article
      ref={cardRef}
      style={{ transitionDelay: `${(index % 4) * 55}ms` }}
      className={`product-card group flex flex-col ${isVisible ? 'is-visible' : ''}`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`View ${product.title}`}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onOpenQuickView(product.id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenQuickView(product.id);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onTouchStart={(e) => {
          if (!e.target.closest('button') && e.touches?.[0]) {
            swipeStartX.current = e.touches[0].clientX;
            swiping.current = true;
          }
        }}
        onTouchEnd={(e) => {
          if (swiping.current && e.changedTouches?.[0]) {
            handlePointerUp({ clientX: e.changedTouches[0].clientX });
          }
        }}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F7F7] cursor-pointer rounded-[2px] border border-[#E5E5E5]/70 group-hover:border-[#111111]/30 select-none editorial-transition"
        style={{ aspectRatio: '3 / 4', touchAction: 'pan-y' }}
      >
        {imgFailed || !activePhoto ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#666666] bg-[#F7F7F7]">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#999999]">Aditi Boutique</span>
            <span className="text-[12px] mt-1">Photo unavailable</span>
          </div>
        ) : (
          <img
            src={activePhoto}
            alt={`${product.title} — ${selectedColor.name}`}
            draggable={false}
            loading="lazy"
            onError={() => setImgFailed(true)}
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              if (naturalWidth && naturalHeight) {
                const r = naturalWidth / naturalHeight;
                setImgContain(r < 0.68 || r > 0.82);
              }
            }}
            className={`w-full h-full ${imgContain ? 'object-contain' : 'object-cover'} object-center transition-all duration-300 ease-out group-hover:scale-[1.03] pointer-events-none select-none`}
          />
        )}

        {showColorTint && !imgFailed && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: selectedColor.hex, mixBlendMode: 'color', opacity: 0.34 }}
          />
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 pointer-events-none">
          {outOfStock ? (
            <span className="bg-[#111111] text-white text-[10px] font-medium tracking-[0.1em] uppercase px-2 py-0.5 rounded-[2px]">
              Out of Stock
            </span>
          ) : isOnSale ? (
            <span
              style={{ backgroundColor: saleColor }}
              className="text-white text-[10px] font-medium tracking-[0.1em] uppercase px-2 py-0.5 rounded-[2px]"
            >
              {saleLabel} · -{discountPct}%
            </span>
          ) : product.isNew ? (
            <span className="bg-white/95 backdrop-blur-sm text-[#111111] text-[10px] font-medium tracking-[0.1em] uppercase px-2 py-0.5 rounded-[2px] border border-[#E5E5E5]">
              New
            </span>
          ) : null}
          {!outOfStock && stockQty <= 5 && (
            <span className="bg-white/95 text-[#D97706] text-[10px] font-medium tracking-[0.06em] uppercase px-2 py-0.5 rounded-[2px] border border-[#FCD34D]">
              Only {stockQty} left
            </span>
          )}
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-1.5 py-1 bg-white/90 backdrop-blur-sm border border-[#E5E5E5] rounded-full pointer-events-none">
          {colors.map((c, cIdx) => (
            <span
              key={`${c.name}-${cIdx}`}
              className={`rounded-full transition-all duration-200 ${
                safeColorIdx === cIdx ? 'w-2.5 h-2.5 ring-1 ring-[#111111] ring-offset-1' : 'w-1.5 h-1.5 opacity-55'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        {cardPhotos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                stepPhoto(-1);
              }}
              className="opacity-85 md:opacity-0 md:group-hover:opacity-100 absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full flex items-center justify-center text-[#111111] editorial-transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                stepPhoto(1);
              }}
              className="opacity-85 md:opacity-0 md:group-hover:opacity-100 absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full flex items-center justify-center text-[#111111] editorial-transition"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <div className="quick-add-bar hidden sm:block absolute inset-x-2.5 bottom-2.5 bg-white/95 backdrop-blur-md border border-[#E5E5E5] rounded-[2px] p-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="hidden xl:inline text-[10px] uppercase tracking-wider text-[#666666] pl-1.5 font-medium">
              Quick Add
            </span>
            <div className="flex flex-1 items-center justify-end gap-0.5">
              {ALL_SIZES.map((size) => {
                const available = !outOfStock && Array.isArray(product.sizes) && product.sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    aria-label={`Quick add ${product.title} size ${size}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (available) onQuickAdd(product, size, selectedColor.name);
                    }}
                    className={`min-w-[26px] h-7 px-1.5 text-[11px] font-medium rounded-[2px] editorial-transition ${
                      available
                        ? 'text-[#111111] hover:bg-[#000000] hover:text-white'
                        : 'text-[#CCCCCC] line-through cursor-not-allowed'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-1.5">
        <span className="text-[10px] uppercase tracking-[0.12em] text-[#666666]">
          {product.gender} · {product.category}
        </span>
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickView(product.id)}
            className="text-left text-[13px] sm:text-[14px] leading-snug font-medium text-[#111111] whitespace-normal break-words hover:underline underline-offset-4 decoration-[#111111]/40"
          >
            {product.title}
          </button>
          <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums text-[13px] sm:text-[14px]">
            {isOnSale && (
              <span className="text-[#666666] line-through text-[11px] sm:text-[12px]">
                {formatINR(product.originalPrice)}
              </span>
            )}
            <span className={`font-semibold ${isOnSale ? 'text-[#DC2626]' : 'text-[#111111]'}`}>
              {formatINR(product.price)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5" role="group" aria-label={`Colors for ${product.title}`}>
          {colors.map((color, idx) => (
            <button
              key={`${color.name}-${idx}`}
              type="button"
              aria-label={`Select color ${color.name}`}
              aria-pressed={safeColorIdx === idx}
              title={color.name}
              onClick={(e) => {
                e.stopPropagation();
                onSelectColor(product.id, idx);
              }}
              className={`w-4 h-4 rounded-full border editorial-transition flex items-center justify-center ${
                safeColorIdx === idx
                  ? 'border-[#111111] ring-1 ring-[#111111] ring-offset-1 scale-110'
                  : 'border-[#E5E5E5] hover:border-[#666666]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full block" style={{ backgroundColor: color.hex }} />
            </button>
          ))}
          <span className="text-[12px] text-[#666666] ml-1">{selectedColor.name}</span>
        </div>
      </div>
    </article>
  );
}
