import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { formatINR } from '../lib/constants';

export default function SearchModal({ open, products, onClose, onSelectProduct }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const results = !q
    ? products.slice(0, 4)
    : products.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.gender?.toLowerCase().includes(q)
      );

  return (
    <div role="dialog" aria-modal="true" aria-label="Search Products" className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-2xl bg-white border border-[#E5E5E5] rounded-[2px] overflow-hidden">
        <div className="flex items-center px-5 border-b border-[#E5E5E5]">
          <Search className="w-[18px] h-[18px] text-[#666666] shrink-0" strokeWidth={1.6} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search outerwear, cashmere, tailoring..."
            aria-label="Search catalog"
            className="w-full h-14 px-4 text-[15px] text-[#111111] placeholder-[#666666] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-10 h-10 -mr-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#666666] mb-3">
            {q ? 'Matching Pieces' : 'Trending Essentials'}
          </p>
          {results.length === 0 ? (
            <p className="px-2 py-8 text-center text-[14px] text-[#666666]">
              No pieces found for "{query}".
            </p>
          ) : (
            <div className="space-y-2">
              {results.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(p.id);
                  }}
                  className="w-full p-2 flex items-center gap-4 hover:bg-[#F7F7F7] rounded-[2px] text-left editorial-transition"
                >
                  <img
                    src={p.primaryImage}
                    alt={p.title}
                    className="w-12 aspect-[3/4] object-cover bg-[#F7F7F7] rounded-[2px] border border-[#E5E5E5]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-[#111111] truncate">{p.title}</p>
                    <p className="text-[12px] text-[#666666]">
                      {p.gender} · {p.category}
                    </p>
                  </div>
                  <span className="text-[14px] font-medium tabular-nums text-[#111111]">
                    {formatINR(p.price)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
