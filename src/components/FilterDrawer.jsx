import React from 'react';
import { X } from 'lucide-react';
import { ALL_SIZES, COLOR_FILTERS, formatINR } from '../lib/constants';

export default function FilterDrawer({
  open,
  selectedSizes,
  selectedColors,
  maxPrice,
  maxCeiling,
  filteredCount,
  onClose,
  onToggleSize,
  onToggleColor,
  onChangeMaxPrice,
  onClearAll,
}) {
  if (!open) return null;

  const effectiveMax = Math.min(maxPrice, maxCeiling);
  const labelText = `${filteredCount} ${filteredCount === 1 ? 'Piece' : 'Pieces'}`;

  return (
    <div role="dialog" aria-modal="true" aria-label="Filter Products" className="fixed inset-0 z-50">
      <div onClick={onClose} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div className="fixed top-0 right-0 bottom-0 w-full max-w-[380px] bg-white border-l border-[#E5E5E5] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E5E5E5] flex items-center justify-between">
          <h2 className="heading-tight text-[18px] font-semibold text-[#111111]">Filter</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-10 h-10 -mr-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-3">Size</h3>
            <div className="grid grid-cols-5 gap-2">
              {ALL_SIZES.map((size) => {
                const active = selectedSizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleSize(size)}
                    className={`h-11 text-[13px] font-medium border rounded-[2px] editorial-transition ${
                      active
                        ? 'bg-[#000000] text-white border-[#000000]'
                        : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-3">Color</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {COLOR_FILTERS.map((color) => {
                const active = selectedColors.includes(color.name);
                return (
                  <button
                    key={color.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleColor(color.name)}
                    className={`h-11 px-3 flex items-center gap-2.5 border rounded-[2px] text-[13px] editorial-transition ${
                      active
                        ? 'border-[#000000] bg-[#F7F7F7] font-medium'
                        : 'border-[#E5E5E5] hover:border-[#111111]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#E5E5E5] shrink-0"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111]">Max Price</h3>
              <span className="text-[13px] font-medium tabular-nums text-[#111111]">
                {effectiveMax >= maxCeiling ? 'All Prices' : `Up to ${formatINR(effectiveMax)}`}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max={maxCeiling}
              step={maxCeiling >= 5000 ? 250 : 50}
              value={effectiveMax}
              aria-label="Maximum price"
              onChange={(e) => onChangeMaxPrice(Number(e.target.value))}
              className="w-full accent-black cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#666666] tabular-nums mt-1">
              <span>{formatINR(0)}</span>
              <span>{formatINR(maxCeiling)}</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-[#E5E5E5] flex gap-3">
          <button
            type="button"
            onClick={onClearAll}
            className="flex-1 h-12 border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-[13px] font-medium rounded-[2px] editorial-transition"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-[1.5] h-12 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] editorial-transition"
          >
            Show {labelText}
          </button>
        </div>
      </div>
    </div>
  );
}
