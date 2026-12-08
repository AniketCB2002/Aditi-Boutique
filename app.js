(function () {
  'use strict';

  const CURRENCIES = {
    INR: { symbol: '₹', rate: 1 },
  };

  const CATEGORY_PILLS = [
    'All',
    'New Arrivals',
    'Women',
    'Men',
    'Outerwear',
    'Knitwear',
    'Tailoring',
    'Accessories',
  ];

  const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

  const COLOR_FILTERS = [
    { name: 'Obsidian', hex: '#111111' },
    { name: 'Camel', hex: '#C2A382' },
    { name: 'Ivory', hex: '#F2EFE9' },
    { name: 'Charcoal', hex: '#373737' },
    { name: 'Olive', hex: '#555D47' },
    { name: 'Indigo', hex: '#1E293B' },
  ];

  let PRODUCTS = [
    {
      id: 'ab-01',
      title: 'Double-Breasted Wool Trench Coat',
      category: 'Outerwear',
      gender: 'Women',
      isNew: true,
      price: 385,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Camel', hex: '#C2A382' },
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Stone', hex: '#D6D3CD' },
      ],
      fabric: '100% Italian Virgin Wool, Cupro lining. Dry clean only.',
      description: 'Architectural tailoring meets fluid drape in our signature storm-flap trench. Cut for a relaxed, layer-ready silhouette.',
      primaryImage: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-02',
      title: 'Relaxed Cashmere Crewneck Knit',
      category: 'Knitwear',
      gender: 'Women',
      isNew: true,
      price: 240,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Oatmeal', hex: '#E5DEC9' },
        { name: 'Charcoal', hex: '#373737' },
      ],
      fabric: '100% Grade-A Mongolian Cashmere, 12-gauge knit.',
      description: 'Featherweight warmth with dropped shoulders and ribbed cuffs. Designed for effortless daily layering.',
      primaryImage: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-03',
      title: 'Structured Merino Blazer',
      category: 'Tailoring',
      gender: 'Men',
      isNew: true,
      price: 320,
      originalPrice: null,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Slate', hex: '#4B5563' },
      ],
      fabric: '96% Superfine Merino Wool, 4% Elastane.',
      description: 'Clean-lined single-breasted blazer with soft shoulder construction, horn buttons, and welt pockets.',
      primaryImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-04',
      title: 'Pleated Wide-Leg Wool Trouser',
      category: 'Tailoring',
      gender: 'Women',
      isNew: false,
      price: 165,
      originalPrice: 210,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Espresso', hex: '#3E2F28' },
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Chalk', hex: '#EFECE6' },
      ],
      fabric: '100% Tropical Weight Wool Twill.',
      description: 'High-waisted silhouette with deep front pleats and an elongated full-length leg.',
      primaryImage: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-05',
      title: 'Heavyweight Organic Cotton Overshirt',
      category: 'Outerwear',
      gender: 'Men',
      isNew: true,
      price: 175,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Olive', hex: '#555D47' },
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Ecru', hex: '#E8E4D9' },
      ],
      fabric: '100% GOTS-Certified Organic Cotton Canvas (420gsm).',
      description: 'Boxy utility overshirt finished with corozo nut buttons and twin chest patch pockets.',
      primaryImage: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-06',
      title: 'Silk-Blend Bias Slip Dress',
      category: 'Collections',
      gender: 'Women',
      isNew: true,
      price: 260,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Champagne', hex: '#DECBB7' },
      ],
      fabric: '78% Mulberry Silk, 22% Acetate Satin.',
      description: 'Cut on the bias for a liquid drape with delicate rouleau straps and a clean midi hem.',
      primaryImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-07',
      title: 'Fine-Gauge Mock Neck Tee',
      category: 'Knitwear',
      gender: 'Men',
      isNew: false,
      price: 85,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'White', hex: '#F3F3F3' },
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Heather', hex: '#9CA3AF' },
      ],
      fabric: '100% Supima Cotton Jersey (260gsm).',
      description: 'Dense, silky-hand jersey with a structured mock collar that holds its shape wash after wash.',
      primaryImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-08',
      title: 'Sculpted Leather Crossbody Bag',
      category: 'Accessories',
      gender: 'Women',
      isNew: true,
      price: 295,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Cognac', hex: '#8B4513' },
      ],
      fabric: 'Full-grain vegetable-tanned Italian calfskin.',
      description: 'Minimalist architectural profile with concealed magnetic closure and adjustable crossbody strap.',
      primaryImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-09',
      title: 'Cropped Bouclé Wool Jacket',
      category: 'Outerwear',
      gender: 'Women',
      isNew: false,
      price: 225,
      originalPrice: 290,
      sizes: ['XS', 'S', 'M', 'L'],
      colors: [
        { name: 'Ivory', hex: '#F2EFE9' },
        { name: 'Obsidian', hex: '#111111' },
      ],
      fabric: '85% Virgin Wool, 15% Polyamide Bouclé.',
      description: 'Boxy cropped silhouette with clean concealed placket and textured tactile finish.',
      primaryImage: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-10',
      title: 'Selvedge Straight Denim',
      category: 'Collections',
      gender: 'Men',
      isNew: false,
      price: 195,
      originalPrice: null,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Indigo', hex: '#1E293B' },
        { name: 'Washed Black', hex: '#27272A' },
      ],
      fabric: '14oz Japanese Kurabo Selvedge Denim.',
      description: 'Mid-rise straight leg woven on vintage shuttle looms. Clean tonal stitching and matte hardware.',
      primaryImage: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-11',
      title: 'Ribbed Merino Cardigan',
      category: 'Knitwear',
      gender: 'Women',
      isNew: true,
      price: 185,
      originalPrice: null,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Sand', hex: '#D8CBB8' },
        { name: 'Obsidian', hex: '#111111' },
      ],
      fabric: '100% Extra-Fine Australian Merino Wool.',
      description: 'Full-needle rib knit with a clean V-neckline and tonal matte buttons.',
      primaryImage: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=85',
    },
    {
      id: 'ab-12',
      title: 'Poplin Relaxed Studio Shirt',
      category: 'Tailoring',
      gender: 'Men',
      isNew: false,
      price: 115,
      originalPrice: 145,
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Crisp White', hex: '#F5F5F5' },
        { name: 'Ice Blue', hex: '#CBD5E1' },
        { name: 'Obsidian', hex: '#111111' },
      ],
      fabric: '100% High-Density Egyptian Cotton Poplin.',
      description: 'Crisp, breathable poplin with a single chest pocket, mother-of-pearl buttons, and curved hem.',
      primaryImage: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85',
      secondaryImage: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85',
    },
  ];

  function getMaxCatalogPrice() {
    const highest = PRODUCTS.reduce((max, p) => Math.max(max, Number(p.price) || 0), 0);
    return Math.max(400, Math.ceil(highest / 50) * 50);
  }

  const state = {
    activeCategory: 'All',
    selectedSizes: [],
    selectedColors: [],
    maxPrice: Infinity,
    sortBy: 'featured',
    currency: 'INR',
    selectedColorsByProduct: {},
    cardImageIdxByProduct: {},
    suppressNextClick: false,
    cart: [
      {
        key: 'ab-02-M-Oatmeal',
        product: PRODUCTS[1],
        size: 'M',
        color: 'Oatmeal',
        qty: 1,
      },
    ],
    quickView: null,
    activeCustomer: null,
    lastOrderId: null,
    lastOrderStatus: null,
    orderPollTimer: null,
    toastTimer: null,
  };

  function formatPrice(amount) {
    const rounded = Math.round(Number(amount) || 0);
    return `₹${rounded.toLocaleString('en-IN')}`;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    if (!toast || !msgEl) return;
    msgEl.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.add('flex');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
      toast.classList.remove('flex');
    }, 2600);
  }

  // Animated Overlay Helpers (200ms cubic-bezier)
  function openOverlay(wrapperId, backdropId, panelId, closedTransformClass, displayClass = 'flex') {
    const wrapper = document.getElementById(wrapperId);
    const backdrop = document.getElementById(backdropId);
    const panel = document.getElementById(panelId);
    if (!wrapper || !backdrop || !panel) return;
    wrapper.classList.remove('hidden');
    wrapper.classList.add(displayClass);
    requestAnimationFrame(() => {
      backdrop.classList.remove('opacity-0');
      backdrop.classList.add('opacity-100');
      closedTransformClass.split(' ').forEach((cls) => panel.classList.remove(cls));
    });
  }

  function closeOverlay(wrapperId, backdropId, panelId, closedTransformClass, displayClass = 'flex') {
    const wrapper = document.getElementById(wrapperId);
    const backdrop = document.getElementById(backdropId);
    const panel = document.getElementById(panelId);
    if (!wrapper || !backdrop || !panel || wrapper.classList.contains('hidden')) return;
    backdrop.classList.remove('opacity-100');
    backdrop.classList.add('opacity-0');
    closedTransformClass.split(' ').forEach((cls) => panel.classList.add(cls));
    setTimeout(() => {
      wrapper.classList.add('hidden');
      wrapper.classList.remove(displayClass);
    }, 200);
  }

  function getFilteredProducts() {
    let list = PRODUCTS.filter((p) => {
      if (state.activeCategory === 'New Arrivals' && !p.isNew) return false;
      if (state.activeCategory === 'Women' && p.gender !== 'Women') return false;
      if (state.activeCategory === 'Men' && p.gender !== 'Men') return false;
      if (['Outerwear', 'Knitwear', 'Tailoring', 'Accessories'].includes(state.activeCategory) && p.category !== state.activeCategory) {
        return false;
      }
      if (state.selectedSizes.length > 0 && !state.selectedSizes.some((s) => p.sizes.includes(s))) {
        return false;
      }
      if (state.selectedColors.length > 0) {
        const pColorNames = p.colors.map((c) => c.name.toLowerCase());
        const matchesColor = state.selectedColors.some((sc) =>
          pColorNames.some((pc) => pc.includes(sc.toLowerCase()))
        );
        if (!matchesColor) return false;
      }
      if (p.price > state.maxPrice) return false;
      return true;
    });

    if (state.sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sortBy === 'newest') {
      list = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
    }
    return list;
  }

  function renderNavState() {
    document.querySelectorAll('.nav-cat-link').forEach((btn) => {
      const isMatch = btn.dataset.navCat === state.activeCategory;
      btn.classList.toggle('text-[#111111]', isMatch);
      btn.classList.toggle('border-[#111111]', isMatch);
      btn.classList.toggle('text-[#666666]', !isMatch);
      btn.classList.toggle('border-transparent', !isMatch);
    });
  }

  function renderCategoryPills() {
    const container = document.getElementById('category-pills');
    if (!container) return;
    container.innerHTML = CATEGORY_PILLS.map((cat) => {
      const active = state.activeCategory === cat;
      return `<button
        type="button"
        data-pill-cat="${cat}"
        aria-pressed="${active}"
        class="shrink-0 h-9 px-3.5 text-[13px] font-medium rounded-[2px] border editorial-transition ${active
          ? 'bg-[#000000] text-white border-[#000000]'
          : 'bg-white text-[#666666] border-[#E5E5E5] hover:border-[#111111] hover:text-[#111111]'
        }"
      >${cat}</button>`;
    }).join('');
  }

  function renderActiveFiltersBar() {
    const bar = document.getElementById('active-filters-bar');
    const badge = document.getElementById('filter-count-badge');
    const maxCeiling = getMaxCatalogPrice();
    const count = state.selectedSizes.length + state.selectedColors.length + (state.maxPrice < maxCeiling ? 1 : 0);

    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
      badge.classList.toggle('inline-flex', count > 0);
    }

    if (!bar) return;
    if (count === 0) {
      bar.classList.add('hidden');
      bar.classList.remove('flex');
      bar.innerHTML = '';
      return;
    }

    const chips = [
      ...state.selectedSizes.map(
        (s) => `<button type="button" data-remove-size="${s}" class="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]">Size: ${s} <i data-lucide="x" class="w-3 h-3"></i></button>`
      ),
      ...state.selectedColors.map(
        (c) => `<button type="button" data-remove-color="${c}" class="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]">Color: ${c} <i data-lucide="x" class="w-3 h-3"></i></button>`
      ),
      ...(state.maxPrice < maxCeiling
        ? [`<button type="button" data-reset-price="1" class="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]">Under ${formatPrice(state.maxPrice)} <i data-lucide="x" class="w-3 h-3"></i></button>`]
        : []),
    ];

    bar.innerHTML = `
      <span class="text-[12px] text-[#666666] mr-1">Active filters:</span>
      ${chips.join('')}
      <button type="button" id="clear-all-inline" class="text-[12px] font-medium text-[#111111] underline underline-offset-4 ml-2">Clear all</button>
    `;
    bar.classList.remove('hidden');
    bar.classList.add('flex');
  }

  function renderProducts() {
    const grid = document.getElementById('product-grid');
    const emptyState = document.getElementById('empty-state');
    const countLabel = document.getElementById('product-count-label');
    const filterApplyBtn = document.getElementById('filter-apply-btn');

    const list = getFilteredProducts();
    const labelText = `${list.length} ${list.length === 1 ? 'Piece' : 'Pieces'}`;
    if (countLabel) countLabel.textContent = labelText;
    if (filterApplyBtn) filterApplyBtn.textContent = `Show ${labelText}`;

    if (!grid || !emptyState) return;
    if (list.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      refreshIcons();
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = list
      .map((product) => {
        const hasChosenColor = state.selectedColorsByProduct[product.id] !== undefined;
        let selectedColorIdx = state.selectedColorsByProduct[product.id];
        if (selectedColorIdx === undefined && state.selectedColors.length > 0) {
          const matchIdx = product.colors.findIndex((c) =>
            state.selectedColors.some((sc) => c.name.toLowerCase().includes(sc.toLowerCase()))
          );
          selectedColorIdx = matchIdx >= 0 ? matchIdx : 0;
        }
        selectedColorIdx = selectedColorIdx || 0;
        const selectedColor = product.colors[selectedColorIdx] || product.colors[0];
        const cardPhotos = getProductColorPhotos(product, selectedColorIdx);
        const cardImgIdx = state.cardImageIdxByProduct[product.id] || 0;
        const activeCardPrimary = cardPhotos[((cardImgIdx % cardPhotos.length) + cardPhotos.length) % cardPhotos.length] || product.primaryImage;
        const hasColorPhotos = Boolean(selectedColor.image || (Array.isArray(selectedColor.images) && selectedColor.images.some(Boolean)));
        const showColorTint = !hasColorPhotos && selectedColorIdx > 0;
        const isOnSale = Boolean(product.originalPrice && product.originalPrice > product.price);
        const discountPct = isOnSale
          ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
          : 0;

        const saleLabel = product.saleLabel || state.siteSettings?.saleBadgeText || 'Sale';
        const saleColor = product.saleColor || state.siteSettings?.saleBadgeColor || '#DC2626';

        const badgeHtml = isOnSale
          ? `<span style="background-color: ${saleColor};" class="text-white text-[10px] font-medium tracking-[0.1em] uppercase px-2 py-0.5 rounded-[2px]">${saleLabel} · -${discountPct}%</span>`
          : product.isNew
            ? `<span class="bg-white/95 backdrop-blur-sm text-[#111111] text-[10px] font-medium tracking-[0.1em] uppercase px-2 py-0.5 rounded-[2px] border border-[#E5E5E5]">New</span>`
            : '';

        const quickAddSizesHtml = ALL_SIZES.map((size) => {
          const available = product.sizes.includes(size);
          return `<button
            type="button"
            ${available ? '' : 'disabled'}
            data-quick-add="${product.id}"
            data-size="${size}"
            aria-label="Quick add ${product.title} size ${size}"
            class="min-w-[26px] h-7 px-1.5 text-[11px] font-medium rounded-[2px] editorial-transition ${available
              ? 'text-[#111111] hover:bg-[#000000] hover:text-white'
              : 'text-[#CCCCCC] line-through cursor-not-allowed'
            }"
          >${size}</button>`;
        }).join('');

        const swatchesHtml = product.colors
          .map(
            (color, idx) => `<button
              type="button"
              data-swatch-product="${product.id}"
              data-swatch-idx="${idx}"
              aria-label="Select color ${color.name}"
              aria-pressed="${selectedColorIdx === idx}"
              title="${color.name}"
              class="w-4 h-4 rounded-full border editorial-transition flex items-center justify-center ${selectedColorIdx === idx ? 'border-[#111111] ring-1 ring-[#111111] ring-offset-1 scale-110' : 'border-[#E5E5E5] hover:border-[#666666]'
              }"
            >
              <span class="w-2.5 h-2.5 rounded-full block" style="background-color: ${color.hex};"></span>
            </button>`
          )
          .join('');

        return `
          <article class="product-card group flex flex-col">
            <div
              data-open-qv="${product.id}"
              data-swipe-product="${product.id}"
              role="button"
              tabindex="0"
              aria-label="View ${product.title}"
              class="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F7F7] cursor-pointer rounded-[2px] border border-[#E5E5E5]/70 group-hover:border-[#111111]/30 select-none editorial-transition"
              style="aspect-ratio: 3 / 4; touch-action: pan-y;"
            >
              <img data-card-img="${product.id}" draggable="false" src="${activeCardPrimary}" alt="${product.title} — ${selectedColor.name}" loading="lazy"
                onload="if(this.naturalWidth&&this.naturalHeight){const r=this.naturalWidth/this.naturalHeight;if(r<0.68||r>0.82){this.classList.remove('object-cover');this.classList.add('object-contain');}}"
                class="w-full h-full object-cover object-center transition-all duration-300 ease-out group-hover:scale-[1.03] pointer-events-none select-none" />
              <div data-card-tint="${product.id}" class="absolute inset-0 pointer-events-none ${showColorTint ? '' : 'hidden'}" style="background-color: ${selectedColor.hex}; mix-blend-mode: color; opacity: 0.34;"></div>
              <div class="absolute top-2.5 left-2.5 flex flex-col gap-1 pointer-events-none">${badgeHtml}</div>
              <div data-card-dots="${product.id}" class="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-1.5 py-1 bg-white/90 backdrop-blur-sm border border-[#E5E5E5] rounded-full pointer-events-none">
                ${product.colors.map((c, cIdx) => `<span class="rounded-full transition-all duration-200 ${selectedColorIdx === cIdx ? 'w-2.5 h-2.5 ring-1 ring-[#111111] ring-offset-1' : 'w-1.5 h-1.5 opacity-55'}" style="background-color: ${c.hex};"></span>`).join('')}
              </div>
              <button type="button" data-card-prev="${product.id}" aria-label="Previous photo"
                class="${cardPhotos.length > 1 ? 'flex' : 'hidden'} opacity-0 group-hover:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full items-center justify-center text-[#111111] editorial-transition">
                <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" data-card-next="${product.id}" aria-label="Next photo"
                class="${cardPhotos.length > 1 ? 'flex' : 'hidden'} opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/90 hover:bg-white border border-[#E5E5E5] rounded-full items-center justify-center text-[#111111] editorial-transition">
                <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
              </button>
              <div class="quick-add-bar absolute inset-x-2.5 bottom-2.5 bg-white/95 backdrop-blur-md border border-[#E5E5E5] rounded-[2px] p-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="hidden xl:inline text-[10px] uppercase tracking-wider text-[#666666] pl-1.5 font-medium">Quick Add</span>
                  <div class="flex flex-1 items-center justify-end gap-0.5">${quickAddSizesHtml}</div>
                </div>
              </div>
            </div>

            <div class="mt-3 flex flex-col gap-1.5">
              <span class="text-[10px] uppercase tracking-[0.12em] text-[#666666]">
                ${product.gender} · ${product.category}
              </span>
              <div class="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2">
                <button type="button" data-open-qv="${product.id}"
                  class="text-left text-[13px] sm:text-[14px] leading-snug font-medium text-[#111111] whitespace-normal break-words hover:underline underline-offset-4 decoration-[#111111]/40">
                  ${product.title}
                </button>
                <div class="flex items-baseline gap-1.5 shrink-0 tabular-nums text-[13px] sm:text-[14px]">
                  ${isOnSale ? `<span class="text-[#666666] line-through text-[11px] sm:text-[12px]">${formatPrice(product.originalPrice)}</span>` : ''}
                  <span class="font-semibold ${isOnSale ? 'text-[#DC2626]' : 'text-[#111111]'}">${formatPrice(product.price)}</span>
                </div>
              </div>
              <div class="flex items-center gap-1.5 pt-0.5" role="group" aria-label="Colors for ${product.title}">
                ${swatchesHtml}
                <span data-card-color-name="${product.id}" class="text-[12px] text-[#666666] ml-1">${selectedColor.name}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    refreshIcons();

    const cards = grid.querySelectorAll('.product-card');
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
      );
      cards.forEach((card, idx) => {
        card.style.transitionDelay = `${(idx % 4) * 55}ms`;
        obs.observe(card);
      });
    } else {
      cards.forEach((card) => card.classList.add('is-visible'));
    }
  }

  function renderFilterDrawerControls() {
    const sizeGrid = document.getElementById('filter-size-grid');
    const colorGrid = document.getElementById('filter-color-grid');
    const priceLabel = document.getElementById('filter-price-label');
    const priceMin = document.getElementById('filter-price-min');
    const priceMax = document.getElementById('filter-price-max');
    const priceRange = document.getElementById('filter-price-range');

    if (sizeGrid) {
      sizeGrid.innerHTML = ALL_SIZES.map((size) => {
        const active = state.selectedSizes.includes(size);
        return `<button
          type="button"
          data-filter-size="${size}"
          aria-pressed="${active}"
          class="h-11 text-[13px] font-medium border rounded-[2px] editorial-transition ${active ? 'bg-[#000000] text-white border-[#000000]' : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
          }"
        >${size}</button>`;
      }).join('');
    }

    if (colorGrid) {
      colorGrid.innerHTML = COLOR_FILTERS.map((color) => {
        const active = state.selectedColors.includes(color.name);
        return `<button
          type="button"
          data-filter-color="${color.name}"
          aria-pressed="${active}"
          class="h-11 px-3 flex items-center gap-2.5 border rounded-[2px] text-[13px] editorial-transition ${active ? 'border-[#000000] bg-[#F7F7F7] font-medium' : 'border-[#E5E5E5] hover:border-[#111111]'
          }"
        >
          <span class="w-4 h-4 rounded-full border border-[#E5E5E5] shrink-0" style="background-color: ${color.hex};"></span>
          <span>${color.name}</span>
        </button>`;
      }).join('');
    }

    const maxCeiling = getMaxCatalogPrice();
    const effectiveMax = Math.min(state.maxPrice, maxCeiling);
    if (priceRange) {
      priceRange.max = String(maxCeiling);
      priceRange.value = String(effectiveMax);
    }
    if (priceLabel) {
      priceLabel.textContent = effectiveMax >= maxCeiling ? 'All Prices' : `Up to ${formatPrice(effectiveMax)}`;
    }
    if (priceMin) priceMin.textContent = formatPrice(80);
    if (priceMax) priceMax.textContent = formatPrice(maxCeiling);
  }

  function renderCart() {
    const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotalUSD = state.cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
    const freeThreshold = state.freeShippingThresholdUSD || 250;
    const progress = Math.min(100, Math.round((subtotalUSD / freeThreshold) * 100));
    const remaining = Math.max(0, freeThreshold - subtotalUSD);

    const badge = document.getElementById('cart-badge');
    const mobileBadge = document.getElementById('mobile-cart-badge');
    const mobileDot = document.getElementById('mobile-actions-dot');
    const drawerTitle = document.getElementById('cart-drawer-title');
    const shippingText = document.getElementById('shipping-status-text');
    const shippingBar = document.getElementById('shipping-progress-bar');
    const itemsContainer = document.getElementById('cart-items-container');
    const cartFooter = document.getElementById('cart-footer');
    const subtotalEl = document.getElementById('cart-subtotal');
    const shippingLabel = document.getElementById('cart-shipping-label');
    const cartOpenBtn = document.getElementById('cart-open-btn');

    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
    }
    if (mobileBadge) {
      mobileBadge.textContent = String(count);
      mobileBadge.classList.toggle('hidden', count === 0);
    }
    if (mobileDot) {
      mobileDot.classList.toggle('hidden', count === 0);
    }
    if (cartOpenBtn) cartOpenBtn.setAttribute('aria-label', `Shopping bag with ${count} items`);
    if (drawerTitle) drawerTitle.textContent = `Shopping Bag (${count})`;

    if (shippingText) {
      shippingText.innerHTML =
        remaining > 0
          ? `Add <span class="font-semibold tabular-nums">${formatPrice(remaining)}</span> more for complimentary express shipping`
          : `<span class="text-[#16A34A] font-medium">You have unlocked complimentary express shipping.</span>`;
    }
    if (shippingBar) shippingBar.style.width = `${progress}%`;
    if (shippingLabel) shippingLabel.textContent = remaining === 0 ? 'Complimentary' : 'Calculated at checkout';
    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotalUSD);

    if (!itemsContainer || !cartFooter) return;

    function renderOrderStatusBanner() {
      if (!state.lastOrderId) return '';
      const status = state.lastOrderStatus || 'Pending Confirmation';
      if (status === 'Confirmed') {
        return `
          <div class="mb-3 p-3.5 bg-[#F7F7F7] border border-[#16A34A] rounded-[2px] flex items-start gap-3">
            <div class="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0 mt-0.5">
              <i data-lucide="check" class="w-3.5 h-3.5" stroke-width="2.2"></i>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-[13px] font-semibold text-[#111111]">Order #${state.lastOrderId} Confirmed</p>
              <p class="text-[12px] text-[#666666] mt-0.5">Confirmed by Aditi Boutique admin. Your dispatch is being prepared.</p>
            </div>
          </div>
        `;
      }
      if (status === 'Cancelled') {
        return `
          <div class="mb-3 p-3.5 bg-[#F7F7F7] border border-[#DC2626] rounded-[2px] flex items-start gap-3">
            <div class="w-6 h-6 rounded-full bg-[#DC2626] text-white flex items-center justify-center shrink-0 mt-0.5">
              <i data-lucide="x" class="w-3.5 h-3.5" stroke-width="2.2"></i>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-[13px] font-semibold text-[#111111]">Order #${state.lastOrderId} Cancelled</p>
              <p class="text-[12px] text-[#666666] mt-0.5">This order was cancelled. Please contact studio@aditiboutique.com for details.</p>
            </div>
          </div>
        `;
      }
      return `
        <div class="mb-3 p-3.5 bg-[#F7F7F7] border border-[#D97706] rounded-[2px] flex items-start gap-3">
          <div class="w-6 h-6 rounded-full border border-[#D97706] text-[#D97706] flex items-center justify-center shrink-0 mt-0.5">
            <i data-lucide="clock" class="w-3.5 h-3.5" stroke-width="2"></i>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-[13px] font-semibold text-[#111111]">Order #${state.lastOrderId} — Waiting for Confirmation</p>
            <p class="text-[12px] text-[#666666] mt-0.5">Pending admin approval. Status updates here automatically once confirmed.</p>
          </div>
        </div>
      `;
    }

    if (state.cart.length === 0) {
      cartFooter.classList.add('hidden');
      if (state.lastOrderId) {
        const status = state.lastOrderStatus || 'Pending Confirmation';
        const isConfirmed = status === 'Confirmed';
        const isCancelled = status === 'Cancelled';
        const iconHtml = isConfirmed
          ? `<div class="w-11 h-11 rounded-full border border-[#16A34A] flex items-center justify-center text-[#16A34A] mb-3"><i data-lucide="check" class="w-5 h-5" stroke-width="1.8"></i></div>`
          : isCancelled
            ? `<div class="w-11 h-11 rounded-full border border-[#DC2626] flex items-center justify-center text-[#DC2626] mb-3"><i data-lucide="x" class="w-5 h-5" stroke-width="1.8"></i></div>`
            : `<div class="w-11 h-11 rounded-full border border-[#D97706] flex items-center justify-center text-[#D97706] mb-3"><i data-lucide="clock" class="w-5 h-5" stroke-width="1.8"></i></div>`;

        const heading = isConfirmed
          ? `Order #${state.lastOrderId} Confirmed`
          : isCancelled
            ? `Order #${state.lastOrderId} Cancelled`
            : `Order #${state.lastOrderId} — Waiting for Confirmation`;

        const subtext = isConfirmed
          ? 'Confirmed by Aditi Boutique admin. Your dispatch is being prepared.'
          : isCancelled
            ? 'This order was cancelled by the admin.'
            : 'Your order is in queue and awaiting admin confirmation. This bag updates automatically once confirmed.';

        const adminPhone = (state.siteSettings?.adminWhatsApp || '').replace(/[^0-9]/g, '');
        const waText = encodeURIComponent(
          `New Order Alert — Aditi Boutique\nOrder: #${state.lastOrderId}\nClient: ${state.activeCustomer?.fullName || 'Guest'}${state.activeCustomer?.phone ? `\nPhone: ${state.activeCustomer.phone}` : ''}\nStatus: ${status}`
        );
        const waAdminHref = adminPhone ? `https://wa.me/${adminPhone}?text=${waText}` : `https://wa.me/?text=${waText}`;
        const waBtnHtml = !isConfirmed && !isCancelled
          ? `<a href="${waAdminHref}" target="_blank" rel="noopener" class="mt-4 h-10 px-5 border border-[#16A34A] text-[#16A34A] hover:bg-[#16A34A] hover:text-white text-[12px] font-medium rounded-[2px] inline-flex items-center gap-2 editorial-transition"><i data-lucide="message-circle" class="w-4 h-4"></i><span>Notify Admin on WhatsApp</span></a>`
          : '';

        itemsContainer.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12 px-2">
            ${iconHtml}
            <p class="text-[15px] font-semibold text-[#111111]">${heading}</p>
            <p class="text-[13px] text-[#666666] mt-1 max-w-xs">${subtext}</p>
            ${waBtnHtml}
            <button type="button" id="empty-cart-continue" class="mt-3 h-11 px-6 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px]">
              Continue Shopping
            </button>
          </div>
        `;
      } else {
        itemsContainer.innerHTML = `
          <div class="h-full flex flex-col items-center justify-center text-center py-12">
            <i data-lucide="shopping-bag" class="w-7 h-7 text-[#666666] mb-3" stroke-width="1.6"></i>
            <p class="text-[15px] font-medium text-[#111111]">Your bag is empty</p>
            <p class="text-[13px] text-[#666666] mt-1">Explore our latest arrivals and tailored essentials.</p>
            <button type="button" id="empty-cart-continue" class="mt-6 h-11 px-6 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px]">
              Continue Shopping
            </button>
          </div>
        `;
      }
      refreshIcons();
      return;
    }

    cartFooter.classList.remove('hidden');
    itemsContainer.innerHTML =
      renderOrderStatusBanner() +
      state.cart
        .map(
          (item) => `
      <div class="py-4 flex gap-4">
        <img src="${item.product.primaryImage}" alt="${item.product.title}" class="w-20 aspect-[3/4] object-cover bg-[#F7F7F7] rounded-[2px] border border-[#E5E5E5] shrink-0" />
        <div class="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2">
              <h3 class="text-[14px] font-medium text-[#111111] leading-snug">${item.product.title}</h3>
              <button type="button" data-cart-remove="${item.key}" aria-label="Remove ${item.product.title}" class="text-[#666666] hover:text-[#DC2626] p-1 -mr-1 editorial-transition">
                <i data-lucide="trash-2" class="w-[15px] h-[15px]" stroke-width="1.6"></i>
              </button>
            </div>
            <p class="text-[12px] text-[#666666] mt-0.5">${item.color} · Size ${item.size}</p>
          </div>
          <div class="flex items-center justify-between mt-3">
            <div class="inline-flex items-center border border-[#E5E5E5] rounded-[2px]">
              <button type="button" data-cart-delta="${item.key}" data-delta="-1" aria-label="Decrease quantity of ${item.product.title}" class="w-9 h-9 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7]">
                <i data-lucide="minus" class="w-3 h-3" stroke-width="1.6"></i>
              </button>
              <span class="w-8 text-center text-[13px] font-medium tabular-nums">${item.qty}</span>
              <button type="button" data-cart-delta="${item.key}" data-delta="1" aria-label="Increase quantity of ${item.product.title}" class="w-9 h-9 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7]">
                <i data-lucide="plus" class="w-3 h-3" stroke-width="1.6"></i>
              </button>
            </div>
            <span class="text-[14px] font-medium tabular-nums text-[#111111]">${formatPrice(item.product.price * item.qty)}</span>
          </div>
        </div>
      </div>
    `
        )
        .join('');

    refreshIcons();
  }

  function addToCart(product, size, color, openDrawer = true) {
    const chosenColor = color || product.colors[0].name;
    const key = `${product.id}-${size}-${chosenColor}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ key, product, size, color: chosenColor, qty: 1 });
    }
    const confirmedBanner = document.getElementById('checkout-confirmed-banner');
    const checkoutBtn = document.getElementById('checkout-btn');
    if (confirmedBanner) {
      confirmedBanner.classList.add('hidden');
      confirmedBanner.classList.remove('flex');
    }
    if (checkoutBtn) checkoutBtn.classList.remove('hidden');

    state.lastOrderId = null;
    if (window.AditiDB) window.AditiDB.saveCart(state.cart);
    renderCart();
    showToast(`Added ${product.title} (${size}) to bag`);
    if (openDrawer) {
      openOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full');
    }
  }

  function getProductColorPhotos(product, colorIdx) {
    const chosenColor = product.colors[colorIdx] || product.colors[0] || {};
    const colorImgs = Array.isArray(chosenColor.images) ? chosenColor.images.filter(Boolean) : [];
    if (colorImgs.length > 0) return colorImgs;
    const primary = chosenColor.image || product.primaryImage;
    const secondary = chosenColor.secondaryImage || (chosenColor.image ? chosenColor.image : product.secondaryImage);
    const extras = Array.isArray(product.galleryImages) ? product.galleryImages.filter(Boolean) : [];
    return [primary, secondary, ...extras].filter(Boolean);
  }

  function renderQuickView() {
    if (!state.quickView) return;
    const { product, colorIdx, size, imgIdx = 0, colorChosen = false } = state.quickView;
    const isOnSale = Boolean(product.originalPrice && product.originalPrice > product.price);

    const chosenColor = product.colors[colorIdx] || product.colors[0];
    const qvPhotos = getProductColorPhotos(product, colorIdx);
    const safeIdx = ((imgIdx % qvPhotos.length) + qvPhotos.length) % qvPhotos.length;
    const activePhoto = qvPhotos[safeIdx];
    const qvImgEl = document.getElementById('qv-img');
    qvImgEl.onload = () => {
      if (!qvImgEl.naturalWidth || !qvImgEl.naturalHeight) return;
      const r = qvImgEl.naturalWidth / qvImgEl.naturalHeight;
      if (r < 0.68 || r > 0.82) {
        qvImgEl.classList.remove('object-cover');
        qvImgEl.classList.add('object-contain');
      } else {
        qvImgEl.classList.remove('object-contain');
        qvImgEl.classList.add('object-cover');
      }
    };
    qvImgEl.src = activePhoto;
    qvImgEl.alt = `${product.title} — ${chosenColor.name}`;
    const qvTint = document.getElementById('qv-color-tint');
    const hasColorPhotos = Boolean(chosenColor.image || (Array.isArray(chosenColor.images) && chosenColor.images.some(Boolean)));
    if (qvTint) {
      if (!hasColorPhotos && colorIdx > 0) {
        qvTint.style.backgroundColor = chosenColor.hex;
        qvTint.style.opacity = '0.34';
        qvTint.classList.remove('hidden');
      } else {
        qvTint.classList.add('hidden');
      }
    }
    document.getElementById('qv-meta').textContent = `${product.gender} · ${product.category}`;
    document.getElementById('qv-title').textContent = product.title;

    const priceEl = document.getElementById('qv-price');
    priceEl.textContent = formatPrice(product.price);
    priceEl.className = `text-[18px] font-medium tabular-nums ${isOnSale ? 'text-[#DC2626]' : 'text-[#111111]'}`;

    const origEl = document.getElementById('qv-original-price');
    if (isOnSale) {
      origEl.textContent = formatPrice(product.originalPrice);
      origEl.classList.remove('hidden');
    } else {
      origEl.classList.add('hidden');
    }

    document.getElementById('qv-desc').textContent = product.description;
    document.getElementById('qv-fabric').textContent = product.fabric;
    document.getElementById('qv-color-label').textContent = `Color: ${product.colors[colorIdx].name}`;

    document.getElementById('qv-color-swatches').innerHTML = product.colors
      .map(
        (c, idx) => `<button type="button" data-qv-color="${idx}" aria-label="Color ${c.name}" class="w-7 h-7 rounded-full border flex items-center justify-center ${colorIdx === idx ? 'border-[#111111]' : 'border-[#E5E5E5]'
          }">
          <span class="w-5 h-5 rounded-full" style="background-color: ${c.hex};"></span>
        </button>`
      )
      .join('');

    document.getElementById('qv-size-grid').innerHTML = ALL_SIZES.map((s) => {
      const available = product.sizes.includes(s);
      const selected = size === s;
      return `<button type="button" ${available ? '' : 'disabled'} data-qv-size="${s}" class="h-11 text-[13px] font-medium border rounded-[2px] editorial-transition ${!available
        ? 'border-[#E5E5E5] text-[#CCCCCC] line-through cursor-not-allowed'
        : selected
          ? 'bg-[#000000] text-white border-[#000000]'
          : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
        }">${s}</button>`;
    }).join('');

    document.getElementById('qv-add-btn').textContent = `Add to Bag — ${formatPrice(product.price)}`;

    const qvPrevBtn = document.getElementById('qv-prev-img');
    const qvNextBtn = document.getElementById('qv-next-img');
    const hasMultiQv = qvPhotos.length > 1;
    if (qvPrevBtn) {
      qvPrevBtn.classList.toggle('hidden', !hasMultiQv);
      qvPrevBtn.classList.toggle('flex', hasMultiQv);
    }
    if (qvNextBtn) {
      qvNextBtn.classList.toggle('hidden', !hasMultiQv);
      qvNextBtn.classList.toggle('flex', hasMultiQv);
    }

    const qvThumbsEl = document.getElementById('qv-thumbs');
    if (qvThumbsEl) {
      const thumbPhotos = qvPhotos.slice(0, 4);
      if (thumbPhotos.length > 1) {
        qvThumbsEl.classList.remove('hidden');
        qvThumbsEl.classList.add('grid');
        qvThumbsEl.innerHTML = thumbPhotos
          .map(
            (url, tIdx) => `
            <button type="button" data-qv-thumb="${tIdx}" aria-label="View photo ${tIdx + 1}"
              class="aspect-[3/4] w-full overflow-hidden rounded-[2px] border editorial-transition ${safeIdx === tIdx ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#E5E5E5] opacity-70 hover:opacity-100'}">
              <img src="${url}" alt="${product.title} view ${tIdx + 1}" class="w-full h-full object-cover object-center pointer-events-none" />
            </button>`
          )
          .join('');
      } else {
        qvThumbsEl.classList.add('hidden');
        qvThumbsEl.classList.remove('grid');
        qvThumbsEl.innerHTML = '';
      }
    }
  }

  function stopQuickViewAutoSlide() {
    if (state.qvAutoTimer) {
      clearInterval(state.qvAutoTimer);
      state.qvAutoTimer = null;
    }
  }

  function startQuickViewAutoSlide() {
    stopQuickViewAutoSlide();
    if (!state.quickView) return;
    const total = getProductColorPhotos(state.quickView.product, state.quickView.colorIdx).length;
    if (total <= 1) return;
    state.qvAutoTimer = setInterval(() => {
      if (!state.quickView) {
        stopQuickViewAutoSlide();
        return;
      }
      const photosCount = getProductColorPhotos(state.quickView.product, state.quickView.colorIdx).length;
      if (photosCount <= 1) return;
      state.quickView.imgIdx = ((state.quickView.imgIdx || 0) + 1) % photosCount;
      renderQuickView();
    }, 3000);
  }

  function openQuickView(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const colorChosen = state.selectedColorsByProduct[product.id] !== undefined;
    const colorIdx = state.selectedColorsByProduct[product.id] || 0;
    const size = product.sizes.includes('M') ? 'M' : product.sizes[0];
    state.quickView = { product, colorIdx, size, imgIdx: 0, colorChosen };
    renderQuickView();
    openOverlay('quickview-modal', 'quickview-backdrop', 'quickview-panel', 'opacity-0 scale-[0.98]');
    startQuickViewAutoSlide();
  }

  function renderSearchResults(query) {
    const heading = document.getElementById('search-results-heading');
    const listEl = document.getElementById('search-results-list');
    const q = (query || '').trim().toLowerCase();
    const results = !q
      ? PRODUCTS.slice(0, 4)
      : PRODUCTS.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.gender.toLowerCase().includes(q)
      );

    if (heading) heading.textContent = q ? 'Matching Pieces' : 'Trending Essentials';
    if (!listEl) return;

    if (results.length === 0) {
      listEl.innerHTML = `<p class="px-2 py-8 text-center text-[14px] text-[#666666]">No pieces found for "${query}".</p>`;
      return;
    }

    listEl.innerHTML = results
      .map(
        (p) => `
      <button type="button" data-search-qv="${p.id}" class="w-full p-2 flex items-center gap-4 hover:bg-[#F7F7F7] rounded-[2px] text-left editorial-transition">
        <img src="${p.primaryImage}" alt="${p.title}" class="w-12 aspect-[3/4] object-cover bg-[#F7F7F7] rounded-[2px] border border-[#E5E5E5]" />
        <div class="flex-1 min-w-0">
          <p class="text-[14px] font-medium text-[#111111] truncate">${p.title}</p>
          <p class="text-[12px] text-[#666666]">${p.gender} · ${p.category}</p>
        </div>
        <span class="text-[13px] font-medium tabular-nums text-[#111111]">${formatPrice(p.price)}</span>
      </button>
    `
      )
      .join('');
  }

  function renderMobileNav() {
    const container = document.getElementById('mobile-nav-links');
    if (!container) return;
    const links = [
      { label: 'New Arrivals', cat: 'New Arrivals' },
      { label: 'Women', cat: 'Women' },
      { label: 'Men', cat: 'Men' },
      { label: 'Collections', cat: 'All' },
      { label: 'Outerwear', cat: 'Outerwear' },
      { label: 'Knitwear', cat: 'Knitwear' },
      { label: 'Tailoring', cat: 'Tailoring' },
    ];
    container.innerHTML = links
      .map(
        (item) => `<button type="button" data-mobile-cat="${item.cat}" class="h-12 px-2 text-left text-[16px] font-medium text-[#111111] border-b border-[#E5E5E5] flex items-center justify-between">
          <span>${item.label}</span>
          <i data-lucide="arrow-right" class="w-4 h-4 text-[#666666]" stroke-width="1.6"></i>
        </button>`
      )
      .join('');
    refreshIcons();
  }

  function clearAllFilters() {
    state.activeCategory = 'All';
    state.selectedSizes = [];
    state.selectedColors = [];
    state.maxPrice = getMaxCatalogPrice();
    state.sortBy = 'featured';
    const sortEl = document.getElementById('sort-select');
    if (sortEl) sortEl.value = 'featured';
    renderAll();
  }

  function renderAll() {
    renderNavState();
    renderCategoryPills();
    renderActiveFiltersBar();
    renderFilterDrawerControls();
    renderProducts();
    renderCart();
  }

  // Initialization & Event Delegation
  document.addEventListener('DOMContentLoaded', () => {
    renderMobileNav();
    renderAll();
    renderSearchResults('');
    refreshIcons();

    // Scroll listener for navbar blur + border
    const header = document.getElementById('site-header');
    window.addEventListener(
      'scroll',
      () => {
        if (!header) return;
        const scrolled = window.scrollY > 12;
        header.classList.toggle('bg-white/85', scrolled);
        header.classList.toggle('backdrop-blur-md', scrolled);
        header.classList.toggle('border-[#E5E5E5]', scrolled);
        header.classList.toggle('bg-white/95', !scrolled);
      },
      { passive: true }
    );

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3');
        setTimeout(() => document.getElementById('search-input')?.focus(), 60);
      }
      if (e.key === 'Escape') {
        const mobileMenu = document.getElementById('mobile-actions-menu');
        const mobileBtn = document.getElementById('mobile-actions-btn');
        if (mobileMenu) mobileMenu.classList.add('hidden');
        if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');
        closeOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full');
        closeOverlay('filter-drawer', 'filter-backdrop', 'filter-panel', 'translate-x-full');
        closeOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3');
        closeOverlay('quickview-modal', 'quickview-backdrop', 'quickview-panel', 'opacity-0 scale-[0.98]');
        closeOverlay('mobile-drawer', 'mobile-backdrop', 'mobile-panel', '-translate-x-full');
        closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
      }
    });

    // Global click delegation
    document.addEventListener('click', (e) => {
      if (state.suppressNextClick) {
        state.suppressNextClick = false;
        return;
      }
      const target = e.target;

      // Reset color selection back to normal when tapping outside color/card/quickview controls
      if (
        Object.keys(state.selectedColorsByProduct).length > 0 &&
        !target.closest('[data-swatch-product], [data-quick-add], [data-open-qv], #quickview-panel')
      ) {
        state.selectedColorsByProduct = {};
        renderProducts();
      }

      if (
        state.quickView &&
        state.quickView.colorChosen &&
        target.closest('#quickview-panel') &&
        !target.closest('[data-qv-color], [data-qv-size], #qv-add-btn, #qv-close-btn')
      ) {
        state.quickView.colorChosen = false;
        renderQuickView();
      }

      // Quick Add size button on card
      const quickAddBtn = target.closest('[data-quick-add]');
      if (quickAddBtn) {
        e.stopPropagation();
        const product = PRODUCTS.find((p) => p.id === quickAddBtn.dataset.quickAdd);
        const size = quickAddBtn.dataset.size;
        if (product && size) {
          const colorIdx = state.selectedColorsByProduct[product.id] || 0;
          addToCart(product, size, product.colors[colorIdx].name, true);
        }
        return;
      }

      // Card color swatch dot
      const swatchBtn = target.closest('[data-swatch-product]');
      if (swatchBtn) {
        e.stopPropagation();
        const pid = swatchBtn.dataset.swatchProduct;
        state.selectedColorsByProduct[pid] = Number(swatchBtn.dataset.swatchIdx);
        state.cardImageIdxByProduct[pid] = 0;
        updateCardColor(pid);
        return;
      }

      // Card Prev / Next swipe buttons
      const cardStepBtn = target.closest('[data-card-prev], [data-card-next]');
      if (cardStepBtn) {
        e.stopPropagation();
        const pid = cardStepBtn.dataset.cardPrev || cardStepBtn.dataset.cardNext;
        const step = cardStepBtn.dataset.cardNext ? 1 : -1;
        const prod = PRODUCTS.find((p) => p.id === pid);
        const colorIdx = state.selectedColorsByProduct[pid] || 0;
        const total = prod ? getProductColorPhotos(prod, colorIdx).length : 2;
        const cur = state.cardImageIdxByProduct[pid] || 0;
        state.cardImageIdxByProduct[pid] = (cur + step + total) % total;
        updateCardImage(pid);
        return;
      }

      // Open Quick View
      const qvTrigger = target.closest('[data-open-qv]');
      if (qvTrigger) {
        if (state.suppressNextClick) {
          state.suppressNextClick = false;
          return;
        }
        openQuickView(qvTrigger.dataset.openQv);
        return;
      }

      // Nav & Category Pills & Footer & Mobile links
      const navCat = target.closest('[data-nav-cat], [data-footer-cat], [data-mobile-cat]');
      if (navCat) {
        state.activeCategory = navCat.dataset.navCat || navCat.dataset.footerCat || navCat.dataset.mobileCat;
        closeOverlay('mobile-drawer', 'mobile-backdrop', 'mobile-panel', '-translate-x-full');
        renderAll();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const pillBtn = target.closest('[data-pill-cat]');
      if (pillBtn) {
        state.activeCategory = pillBtn.dataset.pillCat;
        renderAll();
        return;
      }

      // Filter drawer controls
      const fSize = target.closest('[data-filter-size]');
      if (fSize) {
        const val = fSize.dataset.filterSize;
        state.selectedSizes = state.selectedSizes.includes(val)
          ? state.selectedSizes.filter((s) => s !== val)
          : [...state.selectedSizes, val];
        renderAll();
        return;
      }

      const fColor = target.closest('[data-filter-color]');
      if (fColor) {
        const val = fColor.dataset.filterColor;
        state.selectedColors = state.selectedColors.includes(val)
          ? state.selectedColors.filter((c) => c !== val)
          : [...state.selectedColors, val];
        renderAll();
        return;
      }

      // Active filter chip removal
      const remSize = target.closest('[data-remove-size]');
      if (remSize) {
        state.selectedSizes = state.selectedSizes.filter((s) => s !== remSize.dataset.removeSize);
        renderAll();
        return;
      }
      const remColor = target.closest('[data-remove-color]');
      if (remColor) {
        state.selectedColors = state.selectedColors.filter((c) => c !== remColor.dataset.removeColor);
        renderAll();
        return;
      }
      if (target.closest('[data-reset-price]')) {
        state.maxPrice = getMaxCatalogPrice();
        renderAll();
        return;
      }
      if (target.closest('#clear-all-inline') || target.closest('#empty-reset-btn') || target.closest('#filter-clear-btn')) {
        clearAllFilters();
        return;
      }

      // Cart actions
      const cartDelta = target.closest('[data-cart-delta]');
      if (cartDelta) {
        const key = cartDelta.dataset.cartDelta;
        const delta = Number(cartDelta.dataset.delta);
        state.cart = state.cart
          .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
          .filter((item) => item.qty > 0);
        if (window.AditiDB) window.AditiDB.saveCart(state.cart);
        renderCart();
        return;
      }

      const cartRemove = target.closest('[data-cart-remove]');
      if (cartRemove) {
        state.cart = state.cart.filter((item) => item.key !== cartRemove.dataset.cartRemove);
        if (window.AditiDB) window.AditiDB.saveCart(state.cart);
        renderCart();
        return;
      }

      if (target.closest('#empty-cart-continue')) {
        closeOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full');
        return;
      }

      // Quick View modal controls
      const qvThumb = target.closest('[data-qv-thumb]');
      if (qvThumb && state.quickView) {
        state.quickView.imgIdx = Number(qvThumb.dataset.qvThumb);
        renderQuickView();
        startQuickViewAutoSlide();
        return;
      }

      const qvColor = target.closest('[data-qv-color]');
      if (qvColor && state.quickView) {
        state.quickView.colorIdx = Number(qvColor.dataset.qvColor);
        state.quickView.colorChosen = true;
        state.quickView.imgIdx = 0;
        renderQuickView();
        startQuickViewAutoSlide();
        return;
      }

      const qvSize = target.closest('[data-qv-size]');
      if (qvSize && state.quickView) {
        state.quickView.size = qvSize.dataset.qvSize;
        renderQuickView();
        return;
      }

      // Search result click
      const searchResult = target.closest('[data-search-qv]');
      if (searchResult) {
        closeOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3');
        openQuickView(searchResult.dataset.searchQv);
        return;
      }

      // Footer info toast
      const infoToast = target.closest('[data-info-toast]');
      if (infoToast) {
        showToast(infoToast.dataset.infoToast);
      }
    });

    // Direct bindings
    document.getElementById('brand-wordmark')?.addEventListener('click', (e) => {
      e.preventDefault();
      clearAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('hero-shop-btn')?.addEventListener('click', () => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.getElementById('sort-select')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });

    document.getElementById('filter-price-range')?.addEventListener('input', (e) => {
      state.maxPrice = Number(e.target.value);
      renderAll();
    });

    // Touch & pointer swipe for product images (Product Cards + Quick View)
    let swipeStartX = 0;
    let swipeCardId = null;
    let swipeInQuickView = false;

    function handleSwipeStart(target, clientX) {
      if (target.closest('[data-card-prev], [data-card-next], [data-swatch-product], [data-quick-add]')) {
        swipeCardId = null;
        swipeInQuickView = false;
        return;
      }
      const cardEl = target.closest('[data-swipe-product]');
      const qvImg = target.closest('#qv-img');
      if (cardEl) {
        swipeStartX = clientX;
        swipeCardId = cardEl.dataset.swipeProduct;
        swipeInQuickView = false;
      } else if (qvImg && state.quickView) {
        swipeStartX = clientX;
        swipeCardId = null;
        swipeInQuickView = true;
      } else {
        swipeCardId = null;
        swipeInQuickView = false;
      }
    }

    function updateCardColor(pid) {
      const prod = PRODUCTS.find((p) => p.id === pid);
      if (!prod) return;
      const colorIdx = state.selectedColorsByProduct[pid] || 0;
      const selectedColor = prod.colors[colorIdx] || prod.colors[0];
      if (!selectedColor) return;

      updateCardImage(pid);

      const hasColorPhotos = Boolean(selectedColor.image || (Array.isArray(selectedColor.images) && selectedColor.images.some(Boolean)));
      const showColorTint = !hasColorPhotos && colorIdx > 0;
      const tintEl = document.querySelector(`[data-card-tint="${pid}"]`);
      if (tintEl) {
        tintEl.style.backgroundColor = selectedColor.hex;
        tintEl.classList.toggle('hidden', !showColorTint);
      }

      const dotsEl = document.querySelector(`[data-card-dots="${pid}"]`);
      if (dotsEl) {
        dotsEl.innerHTML = prod.colors
          .map((c, cIdx) => `<span class="rounded-full transition-all duration-200 ${colorIdx === cIdx ? 'w-2.5 h-2.5 ring-1 ring-[#111111] ring-offset-1' : 'w-1.5 h-1.5 opacity-55'}" style="background-color: ${c.hex};"></span>`)
          .join('');
      }

      document.querySelectorAll(`[data-swatch-product="${pid}"]`).forEach((btn) => {
        const idx = Number(btn.dataset.swatchIdx);
        const active = idx === colorIdx;
        btn.setAttribute('aria-pressed', String(active));
        btn.className = `w-4 h-4 rounded-full border editorial-transition flex items-center justify-center ${active ? 'border-[#111111] ring-1 ring-[#111111] ring-offset-1 scale-110' : 'border-[#E5E5E5] hover:border-[#666666]'}`;
      });

      const nameEl = document.querySelector(`[data-card-color-name="${pid}"]`);
      if (nameEl) nameEl.textContent = selectedColor.name;

      const hasMulti = getProductColorPhotos(prod, colorIdx).length > 1;
      const prevBtn = document.querySelector(`[data-card-prev="${pid}"]`);
      const nextBtn = document.querySelector(`[data-card-next="${pid}"]`);
      if (prevBtn) {
        prevBtn.classList.toggle('hidden', !hasMulti);
        prevBtn.classList.toggle('flex', hasMulti);
      }
      if (nextBtn) {
        nextBtn.classList.toggle('hidden', !hasMulti);
        nextBtn.classList.toggle('flex', hasMulti);
      }
    }

    function updateCardImage(pid) {
      const prod = PRODUCTS.find((p) => p.id === pid);
      if (!prod) return;
      const imgEl = document.querySelector(`img[data-card-img="${pid}"]`);
      if (!imgEl) return;
      const colorIdx = state.selectedColorsByProduct[pid] || 0;
      const photos = getProductColorPhotos(prod, colorIdx);
      if (!photos.length) return;
      const cur = state.cardImageIdxByProduct[pid] || 0;
      const nextSrc = photos[((cur % photos.length) + photos.length) % photos.length];
      if (imgEl.getAttribute('src') !== nextSrc) {
        imgEl.style.opacity = '0.35';
        imgEl.src = nextSrc;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            imgEl.style.opacity = '1';
          });
        });
      }
    }

    function handleSwipeEnd(clientX) {
      if (!swipeCardId && !swipeInQuickView) return;
      const dx = clientX - swipeStartX;
      if (Math.abs(dx) >= 28) {
        state.suppressNextClick = true;
        setTimeout(() => { state.suppressNextClick = false; }, 200);
        if (swipeCardId) {
          const prod = PRODUCTS.find((p) => p.id === swipeCardId);
          const colorIdx = state.selectedColorsByProduct[swipeCardId] || 0;
          const total = prod ? getProductColorPhotos(prod, colorIdx).length : 2;
          const step = dx < 0 ? 1 : -1;
          const cur = state.cardImageIdxByProduct[swipeCardId] || 0;
          state.cardImageIdxByProduct[swipeCardId] = (cur + step + total) % total;
          updateCardImage(swipeCardId);
        } else if (swipeInQuickView && state.quickView) {
          const total = getProductColorPhotos(state.quickView.product, state.quickView.colorIdx).length;
          const step = dx < 0 ? 1 : -1;
          state.quickView.imgIdx = ((state.quickView.imgIdx || 0) + step + total) % total;
          renderQuickView();
        }
      }
      swipeCardId = null;
      swipeInQuickView = false;
    }

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') handleSwipeStart(e.target, e.clientX);
    });
    document.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse') handleSwipeEnd(e.clientX);
    });
    document.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) handleSwipeStart(e.target, e.touches[0].clientX);
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (e.changedTouches && e.changedTouches[0]) handleSwipeEnd(e.changedTouches[0].clientX);
    }, { passive: true });

    // Mobile three-dot actions menu toggle & outside-click close
    const mobileActionsBtn = document.getElementById('mobile-actions-btn');
    const mobileActionsMenu = document.getElementById('mobile-actions-menu');
    if (mobileActionsBtn && mobileActionsMenu) {
      mobileActionsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = mobileActionsMenu.classList.toggle('hidden');
        mobileActionsBtn.setAttribute('aria-expanded', String(!isHidden));
      });

      mobileActionsMenu.addEventListener('click', (e) => {
        const item = e.target.closest('[data-mobile-action]');
        if (!item) return;
        mobileActionsMenu.classList.add('hidden');
        mobileActionsBtn.setAttribute('aria-expanded', 'false');
        const action = item.dataset.mobileAction;
        if (action === 'search') {
          openOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3');
          setTimeout(() => document.getElementById('search-input')?.focus(), 60);
        } else if (action === 'account') {
          openOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
        } else if (action === 'cart') {
          syncLastOrderStatus();
          openOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full');
        }
      });

      document.addEventListener('click', (e) => {
        if (!mobileActionsMenu.classList.contains('hidden') && !mobileActionsMenu.contains(e.target) && !mobileActionsBtn.contains(e.target)) {
          mobileActionsMenu.classList.add('hidden');
          mobileActionsBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Overlay open/close triggers
    document.getElementById('cart-open-btn')?.addEventListener('click', () => {
      syncLastOrderStatus();
      openOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full');
    });
    document.getElementById('cart-close-btn')?.addEventListener('click', () => closeOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full'));
    document.getElementById('cart-backdrop')?.addEventListener('click', () => closeOverlay('cart-drawer', 'cart-backdrop', 'cart-panel', 'translate-x-full'));

    document.getElementById('filter-open-btn')?.addEventListener('click', () => openOverlay('filter-drawer', 'filter-backdrop', 'filter-panel', 'translate-x-full'));
    document.getElementById('filter-close-btn')?.addEventListener('click', () => closeOverlay('filter-drawer', 'filter-backdrop', 'filter-panel', 'translate-x-full'));
    document.getElementById('filter-apply-btn')?.addEventListener('click', () => closeOverlay('filter-drawer', 'filter-backdrop', 'filter-panel', 'translate-x-full'));
    document.getElementById('filter-backdrop')?.addEventListener('click', () => closeOverlay('filter-drawer', 'filter-backdrop', 'filter-panel', 'translate-x-full'));

    document.getElementById('search-open-btn')?.addEventListener('click', () => {
      openOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3');
      setTimeout(() => document.getElementById('search-input')?.focus(), 60);
    });
    document.getElementById('search-close-btn')?.addEventListener('click', () => closeOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3'));
    document.getElementById('search-backdrop')?.addEventListener('click', () => closeOverlay('search-modal', 'search-backdrop', 'search-panel', 'opacity-0 -translate-y-3'));
    document.getElementById('search-input')?.addEventListener('input', (e) => renderSearchResults(e.target.value));

    document.getElementById('qv-close-btn')?.addEventListener('click', () => {
      stopQuickViewAutoSlide();
      closeOverlay('quickview-modal', 'quickview-backdrop', 'quickview-panel', 'opacity-0 scale-[0.98]');
    });
    document.getElementById('qv-prev-img')?.addEventListener('click', () => {
      if (!state.quickView) return;
      const total = getProductColorPhotos(state.quickView.product, state.quickView.colorIdx).length;
      state.quickView.imgIdx = ((state.quickView.imgIdx || 0) - 1 + total) % total;
      renderQuickView();
      startQuickViewAutoSlide();
    });
    document.getElementById('qv-next-img')?.addEventListener('click', () => {
      if (!state.quickView) return;
      const total = getProductColorPhotos(state.quickView.product, state.quickView.colorIdx).length;
      state.quickView.imgIdx = ((state.quickView.imgIdx || 0) + 1) % total;
      renderQuickView();
      startQuickViewAutoSlide();
    });
    document.getElementById('quickview-backdrop')?.addEventListener('click', () => {
      stopQuickViewAutoSlide();
      closeOverlay('quickview-modal', 'quickview-backdrop', 'quickview-panel', 'opacity-0 scale-[0.98]');
    });
    document.getElementById('qv-add-btn')?.addEventListener('click', () => {
      if (!state.quickView) return;
      const { product, colorIdx, size } = state.quickView;
      stopQuickViewAutoSlide();
      closeOverlay('quickview-modal', 'quickview-backdrop', 'quickview-panel', 'opacity-0 scale-[0.98]');
      addToCart(product, size, product.colors[colorIdx].name, true);
    });

    document.getElementById('mobile-menu-open-btn')?.addEventListener('click', () => openOverlay('mobile-drawer', 'mobile-backdrop', 'mobile-panel', '-translate-x-full'));
    document.getElementById('mobile-menu-close-btn')?.addEventListener('click', () => closeOverlay('mobile-drawer', 'mobile-backdrop', 'mobile-panel', '-translate-x-full'));
    document.getElementById('mobile-backdrop')?.addEventListener('click', () => closeOverlay('mobile-drawer', 'mobile-backdrop', 'mobile-panel', '-translate-x-full'));

    document.getElementById('account-open-btn')?.addEventListener('click', () => {
      renderAccountModal();
      openOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
    });
    document.getElementById('account-close-btn')?.addEventListener('click', () => closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2'));
    document.getElementById('account-backdrop')?.addEventListener('click', () => closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2'));

    function switchAuthTab(mode) {
      const signinTab = document.getElementById('tab-signin');
      const signupTab = document.getElementById('tab-signup');
      const signinForm = document.getElementById('account-signin-form');
      const signupForm = document.getElementById('account-signup-form');
      const isSignup = mode === 'signup';

      if (signinForm) signinForm.classList.toggle('hidden', isSignup);
      if (signupForm) signupForm.classList.toggle('hidden', !isSignup);

      if (signinTab) {
        signinTab.className = `h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${!isSignup ? 'bg-white text-[#111111] border border-[#E5E5E5]' : 'text-[#666666] border border-transparent hover:text-[#111111]'
          }`;
      }
      if (signupTab) {
        signupTab.className = `h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${isSignup ? 'bg-white text-[#111111] border border-[#E5E5E5]' : 'text-[#666666] border border-transparent hover:text-[#111111]'
          }`;
      }
    }

    function renderAccountModal() {
      const titleEl = document.getElementById('account-modal-title');
      const authView = document.getElementById('account-auth-view');
      const profileView = document.getElementById('account-profile-view');
      if (!authView || !profileView) return;

      if (state.activeCustomer) {
        if (titleEl) titleEl.textContent = 'Client Profile';
        authView.classList.add('hidden');
        profileView.classList.remove('hidden');
        const c = state.activeCustomer;
        document.getElementById('profile-name').textContent = c.fullName || 'Client Member';
        document.getElementById('profile-email').textContent = c.email || '';
        document.getElementById('profile-phone').textContent = c.phone ? `Phone: ${c.phone}` : '';
        document.getElementById('profile-address').textContent = c.address ? `Address: ${c.address}` : '';
      } else {
        if (titleEl) titleEl.textContent = 'Welcome to Aditi Boutique';
        profileView.classList.add('hidden');
        authView.classList.remove('hidden');
      }
      refreshIcons();
    }

    document.getElementById('tab-signin')?.addEventListener('click', () => switchAuthTab('signin'));
    document.getElementById('tab-signup')?.addEventListener('click', () => switchAuthTab('signup'));

    document.getElementById('account-guest-btn')?.addEventListener('click', () => {
      try { window.sessionStorage.setItem('ab_guest_dismissed', '1'); } catch { }
      closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
    });

    document.getElementById('account-signin-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (document.getElementById('signin-email')?.value || '').trim();
      const password = document.getElementById('signin-pass')?.value || '';
      const errEl = document.getElementById('signin-error');
      if (errEl) errEl.classList.add('hidden');

      if (window.AditiDB) {
        const res = await window.AditiDB.authenticateCustomer(email, password);
        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }
        state.activeCustomer = res.customer;
      }
      renderAccountModal();
      closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
      showToast(`Welcome back, ${state.activeCustomer?.fullName || email}`);
    });

    document.getElementById('account-signup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = (document.getElementById('signup-name')?.value || '').trim();
      const email = (document.getElementById('signup-email')?.value || '').trim();
      const phone = (document.getElementById('signup-phone')?.value || '').trim();
      const address = (document.getElementById('signup-address')?.value || '').trim();
      const password = document.getElementById('signup-pass')?.value || '';
      const errEl = document.getElementById('signup-error');
      if (errEl) errEl.classList.add('hidden');

      if (window.AditiDB) {
        const res = await window.AditiDB.createCustomer({ fullName, email, phone, address, password });
        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }
        state.activeCustomer = res.customer;
        await window.AditiDB.exportClientsToExcel();
      }
      renderAccountModal();
      closeOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
      showToast(`Account created for ${fullName} & saved to Excel`);
    });

    document.getElementById('export-clients-xlsx-btn')?.addEventListener('click', async () => {
      if (!window.AditiDB) return;
      const res = await window.AditiDB.exportClientsToExcel();
      showToast(`Exported ${res.count} client(s) to .${res.format}`);
    });

    document.getElementById('account-signout-btn')?.addEventListener('click', async () => {
      if (window.AditiDB) await window.AditiDB.signOutCustomer();
      state.activeCustomer = null;
      renderAccountModal();
      showToast('Signed out');
    });

    async function syncLastOrderStatus() {
      if (!state.lastOrderId || !window.AditiDB || !window.AditiDB.getOrderById) return;
      const order = await window.AditiDB.getOrderById(state.lastOrderId);
      if (!order) return;
      const prevStatus = state.lastOrderStatus;
      state.lastOrderStatus = order.status;
      if (prevStatus !== order.status) {
        renderCart();
        if (prevStatus === 'Pending Confirmation' && order.status === 'Confirmed') {
          showToast(`Order #${order.orderId} confirmed by Aditi Boutique!`);
        }
      }
      if (order.status !== 'Pending Confirmation' && state.orderPollTimer) {
        clearInterval(state.orderPollTimer);
        state.orderPollTimer = null;
      }
    }

    function startOrderStatusPolling() {
      if (state.orderPollTimer) clearInterval(state.orderPollTimer);
      state.orderPollTimer = setInterval(() => {
        syncLastOrderStatus();
      }, 2500);
    }

    document.getElementById('checkout-btn')?.addEventListener('click', async () => {
      const subtotalUSD = state.cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
      let orderId = `AB-${Math.floor(100000 + Math.random() * 900000)}`;
      let status = 'Pending Confirmation';
      if (window.AditiDB && state.cart.length > 0) {
        const order = await window.AditiDB.createOrder({
          items: state.cart,
          subtotalUSD,
          currency: state.currency,
          customerEmail: state.activeCustomer?.email || null,
          customerPhone: state.activeCustomer?.phone || null,
          customerName: state.activeCustomer?.fullName || null,
        });
        orderId = order.orderId;
        status = order.status || 'Pending Confirmation';
        await window.AditiDB.setPreference('lastOrderId', orderId);
      }
      state.lastOrderId = orderId;
      state.lastOrderStatus = status;
      state.cart = [];
      renderCart();
      startOrderStatusPolling();
      showToast(`Order #${orderId} placed — waiting for admin confirmation`);
    });

    document.getElementById('newsletter-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletter-email');
      const feedback = document.getElementById('newsletter-feedback');
      const email = (input?.value || '').trim();
      if (!feedback) return;
      feedback.classList.remove('hidden', 'text-[#16A34A]', 'text-[#DC2626]');
      if (!email || !email.includes('@')) {
        feedback.textContent = 'Please enter a valid email address.';
        feedback.classList.add('text-[#DC2626]');
      } else {
        if (window.AditiDB) await window.AditiDB.subscribeNewsletter(email);
        feedback.textContent = 'Subscribed. Welcome to Aditi Boutique.';
        feedback.classList.add('text-[#16A34A]');
        if (input) input.value = '';
      }
    });

    function initHeroLookbookSlider(images, intervalMs = 5000) {
      const track = document.getElementById('hero-slider-track');
      const dotsEl = document.getElementById('hero-slider-dots');
      const labelEl = document.getElementById('hero-lookbook-label');
      if (!track) return;

      if (state.heroSliderTimer) {
        clearInterval(state.heroSliderTimer);
        state.heroSliderTimer = null;
      }

      const slides = (Array.isArray(images) ? images : []).map((u) => String(u || '').trim()).filter(Boolean);
      if (slides.length === 0) return;

      track.innerHTML = slides
        .map(
          (url, i) => `
          <div class="lookbook-slide ${i === 0 ? 'is-active' : ''} w-full h-full shrink-0 overflow-hidden">
            <img ${i === 0 ? 'id="hero-image"' : ''} src="${url}"
              alt="Aditi Boutique Editorial Lookbook ${i + 1}"
              class="w-full h-full object-cover object-center" />
          </div>`
        )
        .join('');

      let activeIdx = 0;

      function goToSlide(idx) {
        activeIdx = ((idx % slides.length) + slides.length) % slides.length;
        track.style.transform = `translateX(-${activeIdx * 100}%)`;
        track.querySelectorAll('.lookbook-slide').forEach((slideEl, sIdx) => {
          slideEl.classList.toggle('is-active', sIdx === activeIdx);
        });
        if (labelEl) {
          const num = String(activeIdx + 1).padStart(2, '0');
          labelEl.textContent = `${num} / Editorial Lookbook`;
        }
        if (dotsEl) {
          dotsEl.querySelectorAll('[data-hero-dot]').forEach((dot, dIdx) => {
            dot.classList.toggle('bg-[#111111]', dIdx === activeIdx);
            dot.classList.toggle('w-4', dIdx === activeIdx);
            dot.classList.toggle('bg-[#CCCCCC]', dIdx !== activeIdx);
            dot.classList.toggle('w-1.5', dIdx !== activeIdx);
          });
        }
      }

      if (dotsEl) {
        if (slides.length > 1) {
          dotsEl.classList.remove('hidden');
          dotsEl.classList.add('flex');
          dotsEl.innerHTML = slides
            .map(
              (_, i) =>
                `<button type="button" data-hero-dot="${i}" aria-label="Lookbook slide ${i + 1}" class="h-1.5 rounded-full transition-all duration-300 ${i === 0 ? 'w-4 bg-[#111111]' : 'w-1.5 bg-[#CCCCCC]'}"></button>`
            )
            .join('');
          dotsEl.querySelectorAll('[data-hero-dot]').forEach((btn) => {
            btn.addEventListener('click', () => {
              goToSlide(Number(btn.dataset.heroDot));
            });
          });
        } else {
          dotsEl.classList.add('hidden');
          dotsEl.classList.remove('flex');
          dotsEl.innerHTML = '';
        }
      }

      goToSlide(0);

      if (slides.length > 1) {
        const delay = Math.max(500, Number(intervalMs) || 5000);
        state.heroSliderTimer = setInterval(() => {
          goToSlide(activeIdx + 1);
        }, delay);
      }
    }

    function applySiteSettings(settings) {
      if (!settings) return;
      state.siteSettings = settings;
      if (settings.brandName) {
        document.title = `${settings.brandName} — Modern Editorial Apparel`;
      }
      const logoImg = document.getElementById('brand-logo-img');
      if (logoImg && settings.logoUrl) logoImg.src = settings.logoUrl;
      const lookbookList = Array.isArray(settings.heroImages) && settings.heroImages.length
        ? settings.heroImages
        : (settings.heroImage ? [settings.heroImage] : []);
      if (lookbookList.length) {
        initHeroLookbookSlider(lookbookList, settings.heroSwipeMs || 5000);
      }
      const heroEyebrow = document.getElementById('hero-eyebrow');
      if (heroEyebrow && settings.heroEyebrow) heroEyebrow.textContent = settings.heroEyebrow;
      const heroHeadline = document.getElementById('hero-headline');
      if (heroHeadline && settings.heroHeadline) heroHeadline.textContent = settings.heroHeadline;
      const heroSubcopy = document.getElementById('hero-subcopy');
      if (heroSubcopy && settings.heroSubcopy) heroSubcopy.textContent = settings.heroSubcopy;
      const heroCta = document.getElementById('hero-cta-text');
      if (heroCta && settings.heroCtaText) heroCta.textContent = settings.heroCtaText;
      const newsletterCopy = document.getElementById('footer-newsletter-copy');
      if (newsletterCopy && settings.newsletterCopy) newsletterCopy.textContent = settings.newsletterCopy;
      const copyrightEl = document.getElementById('footer-copyright');
      if (copyrightEl && settings.footerCopyright) copyrightEl.textContent = settings.footerCopyright;
      if (settings.freeShippingThresholdUSD !== undefined) {
        state.freeShippingThresholdUSD = Number(settings.freeShippingThresholdUSD);
      }
    }

    // Hydrate state from Backend / IndexedDB on load
    if (window.AditiDB) {
      window.AditiDB.init().then(async () => {
        const [dbProducts, siteSettings] = await Promise.all([
          window.AditiDB.getProducts(),
          window.AditiDB.getSettings ? window.AditiDB.getSettings() : Promise.resolve(null),
        ]);
        if (Array.isArray(dbProducts) && dbProducts.length) {
          PRODUCTS = dbProducts;
        }
        if (state.maxPrice === Infinity) {
          state.maxPrice = getMaxCatalogPrice();
        }
        applySiteSettings(siteSettings);

        state.currency = 'INR';
        state.cart = await window.AditiDB.getCart(PRODUCTS);
        state.activeCustomer = await window.AditiDB.getActiveCustomer();
        renderAll();
        renderAccountModal();

        let guestDismissed = false;
        try { guestDismissed = window.sessionStorage.getItem('ab_guest_dismissed') === '1'; } catch { }
        if (!state.activeCustomer && !guestDismissed) {
          switchAuthTab('signup');
          openOverlay('account-modal', 'account-backdrop', 'account-panel', 'opacity-0 translate-y-2');
        }
      });
    }
  });
})();
