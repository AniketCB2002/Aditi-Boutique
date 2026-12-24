import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Menu,
  MoreVertical,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/constants';
import ProductCard from '../components/ProductCard';
import QuickViewModal from '../components/QuickViewModal';
import CartDrawer from '../components/CartDrawer';
import FilterDrawer from '../components/FilterDrawer';
import SearchModal from '../components/SearchModal';
import AccountModal from '../components/AccountModal';
import OrderTrackingModal from '../components/OrderTrackingModal';

const DEFAULT_HERO_IMAGES = [
  'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85',
];

export default function Storefront({ onNavigateAdmin, onNavigateTrackOrder }) {
  const [products, setProducts] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSubCategory, setActiveSubCategory] = useState('');
  const [hoveredCat, setHoveredCat] = useState(null);
  const hoverCloseTimerRef = useRef(null);
  const catalogSectionRef = useRef(null);

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimerRef.current = setTimeout(() => {
      setHoveredCat(null);
    }, 120);
  };

  useEffect(() => {
    return () => cancelHoverClose();
  }, []);

  useEffect(() => {
    if (!hoveredCat) return;
    const onOutsidePointerDown = (e) => {
      if (catalogSectionRef.current && !catalogSectionRef.current.contains(e.target)) {
        cancelHoverClose();
        setHoveredCat(null);
      }
    };
    document.addEventListener('pointerdown', onOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', onOutsidePointerDown);
  }, [hoveredCat]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [maxPrice, setMaxPrice] = useState(Infinity);
  const [sortBy, setSortBy] = useState('featured');
  const [selectedColorsByProduct, setSelectedColorsByProduct] = useState({});

  const [scrolled, setScrolled] = useState(false);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [qvProductId, setQvProductId] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeCustomer, setActiveCustomer] = useState(() => {
    try {
      const raw = localStorage.getItem('ab_active_customer');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [lastOrderId, setLastOrderId] = useState(null);
  const [lastOrderStatus, setLastOrderStatus] = useState(null);
  const [pendingOrderCheckout, setPendingOrderCheckout] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef(null);

  function showToast(msg) {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  }

  // Initial load from Express backend
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [dbProducts, settings] = await Promise.all([api.getProducts(), api.getSettings()]);
        if (cancelled) return;
        setProducts(Array.isArray(dbProducts) ? dbProducts : []);
        setSiteSettings(settings || {});
        if (settings?.brandName) {
          document.title = `${settings.brandName} — Modern Editorial Apparel`;
        }
        const loadedCart = await api.getCart(dbProducts || []);
        if (!cancelled) setCart(loadedCart);
      } catch {
        // Keep empty state gracefully if offline
      }
      if (!cancelled) {
        let guestDismissed = false;
        try {
          guestDismissed = window.sessionStorage.getItem('ab_guest_dismissed') === '1';
        } catch { }
        if (!activeCustomer && !guestDismissed) {
          setAccountOpen(true);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Scroll listener for navbar blur
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setCartOpen(false);
        setFilterOpen(false);
        setSearchOpen(false);
        setQvProductId(null);
        setAccountOpen(false);
        setTrackingOpen(false);
        setMobileDrawerOpen(false);
        setMobileMenuOpen(false);
        setHoveredCat(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Lookbook slides & auto-swipe timer
  const lookbookSlides = useMemo(() => {
    if (Array.isArray(siteSettings.heroImages) && siteSettings.heroImages.filter(Boolean).length > 0) {
      return siteSettings.heroImages.filter(Boolean);
    }
    if (siteSettings.heroImage) return [siteSettings.heroImage];
    return DEFAULT_HERO_IMAGES;
  }, [siteSettings]);

  const heroSwipeMs = Math.max(500, Number(siteSettings.heroSwipeMs) || 5000);

  useEffect(() => {
    setHeroSlideIdx(0);
  }, [lookbookSlides.length]);

  useEffect(() => {
    if (lookbookSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % lookbookSlides.length);
    }, heroSwipeMs);
    return () => clearInterval(timer);
  }, [lookbookSlides.length, heroSwipeMs]);

  // Poll active order status if pending (passes customer email/phone for verified lookup)
  useEffect(() => {
    if (!lastOrderId || lastOrderStatus !== 'Pending Confirmation') return undefined;
    if (!activeCustomer?.email && !activeCustomer?.phone) return undefined;
    const timer = setInterval(async () => {
      try {
        const order = await api.getOrderById(
          lastOrderId,
          activeCustomer?.email || '',
          activeCustomer?.phone || ''
        );
        if (order && order.status !== lastOrderStatus) {
          setLastOrderStatus(order.status);
          if (order.status === 'Confirmed') {
            showToast(`Order #${order.orderId} confirmed by Aditi Boutique!`);
          }
        }
      } catch {
        // ignore transient polling errors
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [lastOrderId, lastOrderStatus, activeCustomer]);

  const maxCeiling = useMemo(() => {
    const highest = products.reduce((max, p) => Math.max(max, Number(p.price) || 0), 0);
    return Math.max(1000, Math.ceil(highest / 500) * 500);
  }, [products]);

  const effectiveMaxPrice = maxPrice === Infinity ? maxCeiling : maxPrice;

  const builtinCategories = useMemo(() => {
    return Array.isArray(siteSettings.builtinCategories)
      ? siteSettings.builtinCategories
      : ['All', 'New Arrivals'];
  }, [siteSettings.builtinCategories]);

  const customCategories = useMemo(() => {
    const raw = Array.isArray(siteSettings.categories)
      ? siteSettings.categories
      : ['Outerwear', 'Knitwear'];
    return raw.filter((c) => c && !['All', 'New Arrivals'].includes(c));
  }, [siteSettings.categories]);

  const categoryPills = useMemo(
    () => Array.from(new Set([...builtinCategories, ...customCategories])),
    [builtinCategories, customCategories]
  );

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      if (activeCategory === 'New Arrivals' && !p.isNew) return false;
      if (activeCategory === 'Women' && p.gender !== 'Women') return false;
      if (activeCategory === 'Men' && p.gender !== 'Men') return false;
      if (
        !['All', 'New Arrivals', 'Women', 'Men'].includes(activeCategory) &&
        p.category !== activeCategory
      ) {
        return false;
      }
      if (activeSubCategory) {
        const subLower = activeSubCategory.toLowerCase();
        const matchesSub =
          (p.subCategory || '').toLowerCase() === subLower ||
          (p.category || '').toLowerCase() === subLower ||
          (p.title || '').toLowerCase().includes(subLower);
        if (!matchesSub) return false;
      }
      if (selectedSizes.length > 0 && !selectedSizes.some((s) => (p.sizes || []).includes(s))) {
        return false;
      }
      if (selectedColors.length > 0) {
        const pColorNames = (p.colors || []).map((c) => c.name.toLowerCase());
        const matches = selectedColors.some((sc) => pColorNames.some((pc) => pc.includes(sc.toLowerCase())));
        if (!matches) return false;
      }
      if (p.price > effectiveMaxPrice) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === 'newest') {
      list = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
    }
    return list;
  }, [products, activeCategory, activeSubCategory, selectedSizes, selectedColors, effectiveMaxPrice, sortBy]);

  const activeFilterCount =
    selectedSizes.length +
    selectedColors.length +
    (effectiveMaxPrice < maxCeiling ? 1 : 0) +
    (activeSubCategory ? 1 : 0);

  function selectCategory(cat) {
    const nextCat = cat === 'Collections' ? 'All' : cat;
    setActiveCategory(nextCat);
    setActiveSubCategory('');
    const gridEl = document.getElementById('product-catalog-grid');
    if (gridEl) {
      const rect = gridEl.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.65) {
        gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function clearAllFilters() {
    setActiveCategory('All');
    setActiveSubCategory('');
    setSelectedSizes([]);
    setSelectedColors([]);
    setMaxPrice(maxCeiling);
    setSortBy('featured');
  }

  async function handleAddToCart(product, size, color) {
    const stockQty = Math.floor(Number(product.stock ?? 0));
    if (stockQty <= 0) {
      showToast(`${product.title} is currently out of stock`);
      return;
    }
    const chosenColor = color || product.colors?.[0]?.name || 'Default';
    const key = `${product.id}-${size}-${chosenColor}`;
    const currentTotalForProd = cart
      .filter((i) => i.product.id === product.id)
      .reduce((sum, i) => sum + i.qty, 0);
    if (currentTotalForProd + 1 > stockQty) {
      showToast(`Only ${stockQty} unit(s) of ${product.title} available`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      const next = existing
        ? prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { key, product, size, color: chosenColor, qty: 1 }];
      api.saveCart(next).catch(() => {});
      return next;
    });
    showToast(`Added ${product.title} (${size}) to bag`);
    setCartOpen(true);
  }

  function handleUpdateQty(key, delta) {
    setCart((prev) => {
      const target = prev.find((i) => i.key === key);
      if (!target) return prev;
      if (delta > 0) {
        const stockQty = Math.floor(Number(target.product.stock ?? 0));
        const totalForProd = prev
          .filter((i) => i.product.id === target.product.id)
          .reduce((sum, i) => sum + i.qty, 0);
        if (totalForProd + delta > stockQty) {
          showToast(`Only ${stockQty} unit(s) available in stock`);
          return prev;
        }
      }
      const next = prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
      api.saveCart(next).catch(() => {});
      return next;
    });
  }

  function handleRemoveCartItem(key) {
    setCart((prev) => {
      const next = prev.filter((i) => i.key !== key);
      api.saveCart(next).catch(() => {});
      return next;
    });
  }

  async function handlePlaceOrder(checkoutDetails = {}) {
    if (!cart.length || !activeCustomer?.email) return false;
    const serializedItems = cart.map((i) => ({
      productId: i.product.id,
      title: i.product.title,
      size: i.size,
      color: i.color,
      qty: i.qty,
    }));
    try {
      const order = await api.createOrder({
        items: serializedItems,
        currency: 'INR',
        customerEmail: activeCustomer.email,
        customerPhone: activeCustomer.phone,
        customerName: activeCustomer.fullName,
        shippingAddress: checkoutDetails.shippingAddress,
        paymentMethod: checkoutDetails.paymentMethod || 'COD',
        upiReference: checkoutDetails.upiReference || '',
        couponCode: checkoutDetails.couponCode || '',
      });
      setLastOrderId(order.orderId);
      setLastOrderStatus(order.status || 'Pending Confirmation');
      setCart([]);
      setCartOpen(true);
      api.getProducts().then((p) => Array.isArray(p) && setProducts(p)).catch(() => {});
      showToast(`Order #${order.orderId} placed successfully`);
      return true;
    } catch (err) {
      showToast(err.message || 'Order placement failed');
      return false;
    }
  }

  async function handleNewsletterSubmit(e) {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !email.includes('@')) {
      setNewsletterMsg('Please enter a valid email address.');
      return;
    }
    try {
      await api.subscribeNewsletter(email);
      setNewsletterEmail('');
      setNewsletterMsg('Welcome to Aditi Boutique. Your invitation is confirmed.');
      showToast('Subscribed to Aditi Boutique');
    } catch (err) {
      setNewsletterMsg(err.message || 'Subscription failed.');
    }
  }

  const totalBagCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const qvProduct = products.find((p) => p.id === qvProductId) || null;
  const qvInitialColorIdx = qvProduct ? selectedColorsByProduct[qvProduct.id] || 0 : 0;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Sticky Navigation Bar */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 border-b editorial-transition ${scrolled ? 'bg-white/85 backdrop-blur-md border-[#E5E5E5]' : 'bg-white/95 border-transparent'
          }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 h-16 sm:h-[72px] grid grid-cols-3 lg:grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-11 h-11 -ml-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px] editorial-transition"
            >
              <Menu className="w-[22px] h-[22px]" strokeWidth={1.6} />
            </button>

            <nav aria-label="Primary categories" className="hidden lg:flex items-center lg:gap-4 xl:gap-6">
              {['New Arrivals', 'Women', 'Men', 'Collections'].map((cat) => {
                const targetCat = cat === 'Collections' ? 'All' : cat;
                const isActive = activeCategory === targetCat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    className={`text-[13px] font-medium tracking-wide pb-0.5 border-b whitespace-nowrap editorial-transition ${isActive
                      ? 'text-[#111111] border-[#111111]'
                      : 'text-[#666666] hover:text-[#111111] border-transparent'
                      }`}
                  >
                    {cat}
                  </button>
                );
              })}
              <a
                href="/track-order"
                onClick={(e) => {
                  if (onNavigateTrackOrder) {
                    e.preventDefault();
                    onNavigateTrackOrder(lastOrderId || '', activeCustomer?.phone || '');
                  }
                }}
                className="text-[13px] font-medium tracking-wide pb-0.5 border-b border-transparent text-[#666666] hover:text-[#111111] hover:border-[#111111] whitespace-nowrap editorial-transition"
              >
                Track My Order
              </a>
            </nav>
          </div>
          {/* Add Logo Image */}
          <div className="flex justify-center">
            <a href="/" aria-label={siteSettings.brandName || 'Aditi Boutique Home'} className="inline-flex items-center justify-center shrink-0">
              <img
                src={
                  siteSettings.logoUrl
                    ? siteSettings.logoUrl.startsWith('Assets/')
                      ? `/${siteSettings.logoUrl}`
                      : siteSettings.logoUrl
                    : '/Assets/Brand Logo.png'
                }
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/Assets/Brand Logo.png';
                }}
                alt={siteSettings.brandName || 'Aditi Boutique'}
                className="h-14 sm:h-16 md:h-[56px] w-auto max-w-[100px] sm:max-w-[150px] object-contain"
              />
            </a>
          </div>

          <div className="hidden md:flex items-center justify-end gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              className="w-11 h-11 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px] editorial-transition"
            >
              <Search className="w-[20px] h-[20px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Client account"
              className="relative w-11 h-11 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px] editorial-transition"
            >
              <User className="w-[20px] h-[20px]" strokeWidth={1.6} />
              {activeCustomer && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#16A34A]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="relative w-11 h-11 -mr-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px] editorial-transition"
            >
              <ShoppingBag className="w-[20px] h-[20px]" strokeWidth={1.6} />
              <span className="absolute top-2 right-1.5 min-w-[16px] h-4 px-1 bg-[#000000] text-white text-[10px] font-medium tabular-nums rounded-full flex items-center justify-center">
                {totalBagCount}
              </span>
            </button>
          </div>

          <div className="md:hidden relative flex items-center justify-end">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open actions menu"
              className="relative w-11 h-11 -mr-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
            >
              <MoreVertical className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {totalBagCount > 0 && <span className="absolute top-2.5 right-2 w-2 h-2 bg-[#000000] rounded-full" />}
            </button>

            {mobileMenuOpen && (
              <div className="absolute right-0 top-12 w-52 bg-white border border-[#E5E5E5] rounded-[2px] py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSearchOpen(true);
                  }}
                  className="w-full h-11 px-4 flex items-center gap-3 text-[13px] font-medium text-[#111111] hover:bg-[#F7F7F7] text-left"
                >
                  <Search className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                  <span>Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAccountOpen(true);
                  }}
                  className="w-full h-11 px-4 flex items-center gap-3 text-[13px] font-medium text-[#111111] hover:bg-[#F7F7F7] text-left"
                >
                  <User className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                  <span>Account</span>
                </button>
                <a
                  href="/track-order"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (onNavigateTrackOrder) {
                      e.preventDefault();
                      onNavigateTrackOrder(lastOrderId || '', activeCustomer?.phone || '');
                    }
                  }}
                  className="w-full h-11 px-4 flex items-center gap-3 text-[13px] font-medium text-[#111111] hover:bg-[#F7F7F7] text-left"
                >
                  <ArrowRight className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                  <span>Track My Order</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setCartOpen(true);
                  }}
                  className="w-full h-11 px-4 flex items-center justify-between text-[13px] font-medium text-[#111111] hover:bg-[#F7F7F7] text-left border-t border-[#E5E5E5]"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingBag className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                    <span>Bag</span>
                  </span>
                  <span className="min-w-[20px] h-5 px-1.5 bg-[#000000] text-white text-[11px] font-medium tabular-nums rounded-full flex items-center justify-center">
                    {totalBagCount}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 pt-16 sm:pt-[72px]">
        {/* Modern Split Editorial Hero */}
        <section className="w-full bg-white border-b border-[#E5E5E5]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 py-6 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col items-start order-2 lg:order-1">
              <span className="hero-reveal inline-flex items-center px-2.5 py-1 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[11px] font-medium uppercase tracking-[0.14em] text-[#666666] mb-4 sm:mb-5">
                {siteSettings.heroEyebrow || 'Autumn / Winter 2026'}
              </span>
              <h1 className="hero-reveal hero-delay-1 heading-tight text-[#111111] text-[30px] sm:text-[46px] xl:text-[56px] font-medium leading-[1.06] tracking-[-0.03em] max-w-xl">
                {siteSettings.heroHeadline || 'Architectural Form, Quietly Tailored.'}
              </h1>
              <p className="hero-reveal hero-delay-2 text-[#666666] text-[14px] sm:text-[15px] md:text-[16px] mt-3.5 sm:mt-4 max-w-md leading-relaxed">
                {siteSettings.heroSubcopy || 'Precision-cut outerwear and fine-gauge knitwear crafted from natural fibers.'}
              </p>

              <div className="hero-reveal hero-delay-3 mt-6 sm:mt-7 w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="h-12 px-8 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] inline-flex items-center justify-center gap-2.5 editorial-transition group"
                >
                  <span>{siteSettings.heroCtaText || 'Shop Collection'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={() => selectCategory('New Arrivals')}
                  className="h-12 px-5 border border-[#E5E5E5] hover:border-[#111111] bg-white text-[#111111] text-[13px] font-medium tracking-wide uppercase rounded-[2px] inline-flex items-center justify-center gap-2 editorial-transition"
                >
                  <span>New Arrivals</span>
                </button>
              </div>

              <div className="hero-reveal hero-delay-4 mt-8 sm:mt-10 pt-5 sm:pt-6 border-t border-[#E5E5E5] w-full grid grid-cols-2 sm:grid-cols-3 gap-4 text-[12px]">
                <div>
                  <span className="block font-semibold text-[#111111]">Natural Fibers</span>
                  <span className="text-[#666666]">Wool, Silk &amp; Cashmere</span>
                </div>
                <div>
                  <span className="block font-semibold text-[#111111]">Small-Batch</span>
                  <span className="text-[#666666]">Architectural Tailoring</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block font-semibold text-[#111111]">Express Dispatch</span>
                  <span className="text-[#666666]">
                    Complimentary {formatINR(siteSettings.freeShippingThresholdUSD ?? 2500)}+
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Framed Lookbook Photography */}
            <div className="hero-reveal hero-delay-2 lg:col-span-6 order-1 lg:order-2">
              <div className="relative w-full aspect-[4/5] max-h-[460px] sm:max-h-[540px] lg:max-h-[600px] bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] overflow-hidden">
                <div
                  className="lookbook-track flex w-full h-full"
                  style={{ transform: `translateX(-${heroSlideIdx * 100}%)` }}
                >
                  {lookbookSlides.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className={`lookbook-slide ${heroSlideIdx === idx ? 'is-active' : ''} w-full h-full shrink-0 overflow-hidden`}
                    >
                      <img
                        src={url}
                        alt={`Aditi Boutique Editorial Lookbook ${idx + 1}`}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                  ))}
                </div>
                <div className="absolute top-3 left-3 px-3 py-1.5 bg-white/90 backdrop-blur-sm border border-[#E5E5E5] rounded-[2px] text-[11px] font-medium tracking-wider uppercase text-[#111111]">
                  {String(heroSlideIdx + 1).padStart(2, '0')} / Editorial Lookbook
                </div>
                {lookbookSlides.length > 1 && (
                  <div className="flex absolute bottom-3 left-1/2 -translate-x-1/2 items-center gap-1.5 px-2.5 py-1.5">
                    {lookbookSlides.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Lookbook slide ${i + 1}`}
                        onClick={() => setHeroSlideIdx(i)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${heroSlideIdx === i ? 'w-4 bg-[#111111]' : 'w-1.5 bg-[#CCCCCC]'
                          }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Filter & Sort Sub-Bar + Meesho-style Hover Mega-Menu */}
        <section
          id="catalog-section"
          ref={catalogSectionRef}
          aria-label="Product filters and sorting"
          onMouseLeave={() => {
            cancelHoverClose();
            setHoveredCat(null);
          }}
          className="sticky top-[64px] sm:top-[72px] z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E5E5]"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div
              onMouseLeave={scheduleHoverClose}
              className="flex items-center gap-2 overflow-x-auto md:overflow-visible no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0"
            >
              {categoryPills.map((cat) => {
                const active = activeCategory === cat;
                const rawItems = Array.isArray(siteSettings.categoryMenus?.[cat])
                  ? siteSettings.categoryMenus[cat]
                  : [];
                const hasMenu = rawItems.some((it) =>
                  typeof it === 'string' ? it.trim() : String(it?.label || '').trim()
                );
                const isOpen = hoveredCat === cat && hasMenu;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    aria-haspopup={hasMenu ? 'menu' : undefined}
                    aria-expanded={hasMenu ? isOpen : undefined}
                    onMouseEnter={() => {
                      cancelHoverClose();
                      if (hasMenu) setHoveredCat(cat);
                      else setHoveredCat(null);
                    }}
                    onClick={() => {
                      cancelHoverClose();
                      setActiveCategory(cat);
                      setActiveSubCategory('');
                      setHoveredCat(hasMenu ? cat : null);
                    }}
                    className={`shrink-0 h-9 px-3.5 text-[13px] font-medium rounded-[2px] border inline-flex items-center gap-1.5 editorial-transition ${active
                        ? 'bg-[#000000] text-white border-[#000000]'
                        : isOpen
                          ? 'bg-[#F7F7F7] text-[#111111] border-[#111111]'
                          : 'bg-white text-[#666666] border-[#E5E5E5] hover:border-[#111111] hover:text-[#111111]'
                      }`}
                  >
                    <span>{cat}</span>
                    {active && activeSubCategory && (
                      <span className="text-[11px] font-normal text-white/80 hidden sm:inline">
                        · {activeSubCategory}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
              <span className="text-[12px] text-[#666666] tabular-nums hidden sm:inline">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
              </span>

              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                aria-label="Open filters"
                className="h-11 md:h-9 px-3.5 border border-[#E5E5E5] hover:border-[#111111] bg-white text-[#111111] text-[13px] font-medium rounded-[2px] inline-flex items-center gap-2 editorial-transition"
              >
                <SlidersHorizontal className="w-[15px] h-[15px]" strokeWidth={1.6} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 bg-[#000000] text-white text-[11px] rounded-full inline-flex items-center justify-center tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="relative">
                <label htmlFor="sort-select" className="sr-only">Sort products</label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none h-11 md:h-9 pl-3.5 pr-9 border border-[#E5E5E5] hover:border-[#111111] bg-white text-[#111111] text-[13px] font-medium rounded-[2px] cursor-pointer editorial-transition"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="newest">Sort: Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#666666]" strokeWidth={1.6} />
              </div>
            </div>
          </div>

          {/* Meesho-style Full-Width Multi-Column Mega-Menu */}
          {(() => {
            if (!hoveredCat) return null;
            const raw = Array.isArray(siteSettings.categoryMenus?.[hoveredCat])
              ? siteSettings.categoryMenus[hoveredCat]
              : [];
            const columns = raw
              .map((it) =>
                typeof it === 'string'
                  ? { label: it.trim(), children: [] }
                  : {
                    label: String(it?.label || '').trim(),
                    children: Array.isArray(it?.children)
                      ? it.children.map((c) => String(c || '').trim()).filter(Boolean)
                      : [],
                  }
              )
              .filter((it) => it.label);
            if (!columns.length) return null;

            return (
              <div
                role="menu"
                aria-label={`${hoveredCat} mega menu`}
                className="block absolute left-0 right-0 top-full z-40"
              >
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16">
                  <div
                    onMouseEnter={cancelHoverClose}
                    onTouchStart={cancelHoverClose}
                    onPointerDown={cancelHoverClose}
                    onMouseLeave={() => {
                      cancelHoverClose();
                      setHoveredCat(null);
                    }}
                    className="dropdown-reveal editorial-menu-shadow bg-white border border-t-0 border-[#E5E5E5] rounded-b-[3px] max-h-[65vh] md:max-h-[75vh] overflow-y-auto overscroll-contain"
                  >
                    <div className="sticky top-0 z-10 px-4 sm:px-5 py-2.5 bg-[#FAFAFA] border-b border-[#E5E5E5] flex items-center justify-between gap-3">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#666666] truncate">
                        {hoveredCat}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCategory(hoveredCat);
                            setActiveSubCategory('');
                            setHoveredCat(null);
                          }}
                          className="text-[12px] font-medium text-[#111111] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          View All {hoveredCat} →
                        </button>
                        <button
                          type="button"
                          aria-label="Close category menu"
                          onClick={() => {
                            cancelHoverClose();
                            setHoveredCat(null);
                          }}
                          className="md:hidden w-7 h-7 -mr-1 inline-flex items-center justify-center rounded-[2px] text-[#666666] hover:text-[#111111] hover:bg-[#EFEFEF]"
                        >
                          <X className="w-4 h-4" strokeWidth={1.8} />
                        </button>
                      </div>
                    </div>
                    <div
                      className={`grid ${
                        columns.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'
                      } md:flex md:flex-wrap`}
                    >
                      {columns.map((col, idx) => {
                        const colActive = activeCategory === hoveredCat && activeSubCategory === col.label;
                        const isLastCol = idx === columns.length - 1;
                        return (
                          <div
                            key={col.label}
                            className={`p-3.5 sm:p-4 border-b border-[#F0F0F0] md:border-b-0 ${
                              isLastCol ? '' : 'border-r border-[#F0F0F0]'
                            } ${
                              columns.length > 1 && idx % 2 === 1 ? 'max-sm:border-r-0' : ''
                            } ${
                              columns.length > 1 && idx % 3 === 2 ? 'sm:max-md:border-r-0' : ''
                            } md:min-w-[170px] md:max-w-[240px] md:flex-1 ${
                              idx % 2 === 1 ? 'bg-[#FAFAFA]/70' : 'bg-white'
                            }`}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setActiveCategory(hoveredCat);
                                setActiveSubCategory(col.label);
                                setHoveredCat(null);
                              }}
                              className={`block w-full text-left text-[13px] font-semibold pb-2 mb-2 border-b border-[#F0F0F0] transition-colors ${colActive ? 'text-[#000000] underline underline-offset-4' : 'text-[#111111] hover:text-[#666666]'
                                }`}
                            >
                              {col.label}
                            </button>
                            {col.children.length > 0 && (
                              <ul className="space-y-0.5 md:space-y-1.5">
                                {col.children.map((child) => {
                                  const childActive = activeCategory === hoveredCat && activeSubCategory === child;
                                  return (
                                    <li key={child}>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setActiveCategory(hoveredCat);
                                          setActiveSubCategory(child);
                                          setHoveredCat(null);
                                        }}
                                        className={`w-full text-left text-[13px] md:text-[12.5px] py-1.5 md:py-0.5 transition-all duration-150 ${childActive
                                            ? 'text-[#111111] font-semibold underline underline-offset-2'
                                            : 'text-[#666666] hover:text-[#111111] hover:translate-x-0.5'
                                          }`}
                                      >
                                        {child}
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>

        {/* Product Listing Grid */}
        <section id="product-catalog-grid" className="scroll-mt-[132px] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 py-8 sm:py-10 md:py-14">
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-[12px] text-[#666666] mr-1">Active filters:</span>
              {activeSubCategory && (
                <button
                  type="button"
                  onClick={() => setActiveSubCategory('')}
                  className="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]"
                >
                  {activeCategory}: {activeSubCategory} <X className="w-3 h-3" />
                </button>
              )}
              {selectedSizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSizes((prev) => prev.filter((x) => x !== s))}
                  className="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]"
                >
                  Size: {s} <X className="w-3 h-3" />
                </button>
              ))}
              {selectedColors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColors((prev) => prev.filter((x) => x !== c))}
                  className="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]"
                >
                  Color: {c} <X className="w-3 h-3" />
                </button>
              ))}
              {effectiveMaxPrice < maxCeiling && (
                <button
                  type="button"
                  onClick={() => setMaxPrice(maxCeiling)}
                  className="h-7 px-2.5 bg-[#F7F7F7] border border-[#E5E5E5] text-[12px] text-[#111111] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#111111]"
                >
                  Under {formatINR(effectiveMaxPrice)} <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[12px] font-medium text-[#111111] underline underline-offset-4 ml-2"
              >
                Clear all
              </button>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px]">
              <p className="heading-tight text-[18px] font-medium text-[#111111]">
                {products.length === 0
                  ? 'No products in catalog yet. Add products from Studio CMS.'
                  : 'No pieces match your current selection.'}
              </p>
              <p className="text-[14px] text-[#666666] mt-1">
                {products.length === 0
                  ? 'Upload products and color photos in /admin to display them here.'
                  : 'Try adjusting your size, color, or price filters.'}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 h-11 px-6 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] editorial-transition"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8 sm:gap-y-10">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  selectedColorIdx={selectedColorsByProduct[product.id] || 0}
                  siteSettings={siteSettings}
                  onSelectColor={(pid, cIdx) =>
                    setSelectedColorsByProduct((prev) => ({ ...prev, [pid]: cIdx }))
                  }
                  onOpenQuickView={(pid) => setQvProductId(pid)}
                  onQuickAdd={handleAddToCart}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Minimalist 4-Column Footer */}
      <footer className="border-t border-[#E5E5E5] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 py-10 sm:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
            <div>
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-4">Shop</h2>
              <ul className="space-y-2.5 text-[14px] text-[#666666]">
                {['New Arrivals', 'Women', 'Men', ...customCategories.slice(0, 3)].map((cat) => (
                  <li key={cat}>
                    <button type="button" onClick={() => selectCategory(cat)} className="hover:text-[#111111] editorial-transition">
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-4">Support</h2>
              <ul className="space-y-2.5 text-[14px] text-[#666666]">
                <li>
                  <a
                    href="/track-order"
                    onClick={(e) => {
                      if (onNavigateTrackOrder) {
                        e.preventDefault();
                        onNavigateTrackOrder(lastOrderId || '', activeCustomer?.phone || '');
                      }
                    }}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Track My Order
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast(`Shipping & Returns — Complimentary express shipping over ${formatINR(Number(siteSettings.freeShippingThresholdUSD ?? 2500))}`)}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Shipping &amp; Returns
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Size & Fit Guide — True to editorial tailored fit')}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Size &amp; Fit Guide
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Garment Care — Natural fiber care instructions')}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Garment Care
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Contact Studio — studio@aditiboutique.com')}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Contact Studio
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-4">Boutique</h2>
              <ul className="space-y-2.5 text-[14px] text-[#666666]">
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Aditi Boutique — Founded 2026')}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Our Philosophy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Responsible Natural Materials')}
                    className="hover:text-[#111111] editorial-transition"
                  >
                    Materials &amp; Craft
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111] mb-4">Unlock 10% Off Your First Order</h2>
              <p className="text-[14px] text-[#666666] mb-4 leading-relaxed">
                {siteSettings.newsletterCopy || 'Subscribe for early access to limited-edition collections, festive launches, and private sales at Aditi Boutique.'}
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="flex-1 h-11 px-3.5 bg-white border border-[#E5E5E5] rounded-[2px] text-[14px] text-[#111111] placeholder-[#666666] focus:border-[#111111] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 px-5 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] whitespace-nowrap editorial-transition"
                >
                  Claim Offer
                </button>
              </form>
              {newsletterMsg && <p className="text-[12px] text-[#16A34A] mt-2">{newsletterMsg}</p>}
            </div>
          </div>

          <div className="mt-14 pt-6 border-t border-[#E5E5E5] flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#666666]">
            <p>{siteSettings.footerCopyright || '© 2026 Aditi Boutique. All rights reserved.'}</p>
            <div className="flex items-center gap-6">
              <button type="button" onClick={() => showToast('Privacy Policy')} className="hover:text-[#111111]">
                Privacy
              </button>
              <button type="button" onClick={() => showToast('Terms of Service')} className="hover:text-[#111111]">
                Terms
              </button>
              <button type="button" onClick={() => showToast('Accessibility Statement')} className="hover:text-[#111111]">
                Accessibility
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Nav Drawer */}
      {mobileDrawerOpen && (
        <div role="dialog" aria-modal="true" aria-label="Mobile Navigation" className="fixed inset-0 z-50">
          <div onClick={() => setMobileDrawerOpen(false)} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />
          <div className="fixed top-0 left-0 bottom-0 w-72 bg-white border-r border-[#E5E5E5] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-8">
                <span className="heading-tight text-[15px] font-semibold tracking-[0.14em] uppercase">Aditi Boutique</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 -mr-2 flex items-center justify-center text-[#111111]"
                >
                  <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
                </button>
              </div>
              <nav className="flex flex-col space-y-1">
                {['New Arrivals', 'Women', 'Men', ...customCategories, 'All'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        selectCategory(cat);
                      }}
                      className="h-12 px-2 text-left text-[16px] font-medium text-[#111111] border-b border-[#E5E5E5] flex items-center justify-between"
                    >
                      <span>{cat === 'All' ? 'Collections' : cat}</span>
                      <ArrowRight className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                    </button>
                  )
                )}
                <a
                  href="/track-order"
                  onClick={(e) => {
                    setMobileDrawerOpen(false);
                    if (onNavigateTrackOrder) {
                      e.preventDefault();
                      onNavigateTrackOrder(lastOrderId || '', activeCustomer?.phone || '');
                    }
                  }}
                  className="h-12 px-2 text-left text-[16px] font-medium text-[#111111] border-b border-[#E5E5E5] flex items-center justify-between"
                >
                  <span>Track My Order</span>
                  <ArrowRight className="w-4 h-4 text-[#666666]" strokeWidth={1.6} />
                </a>
              </nav>
            </div>
            <p className="text-[12px] text-[#666666]">
              Complimentary express shipping over {formatINR(Number(siteSettings.freeShippingThresholdUSD ?? 2500))}.
            </p>
          </div>
        </div>
      )}

      {/* Overlays */}
      <CartDrawer
        open={cartOpen}
        cart={cart}
        siteSettings={siteSettings}
        activeCustomer={activeCustomer}
        lastOrderId={lastOrderId}
        lastOrderStatus={lastOrderStatus}
        adminWhatsApp={siteSettings.adminWhatsApp || ''}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onRequireAuth={() => {
          setPendingOrderCheckout(true);
          setCartOpen(false);
          setAccountOpen(true);
          showToast('Please sign in or register to complete checkout');
        }}
        onTrackOrder={(oid) => {
          setCartOpen(false);
          if (onNavigateTrackOrder) {
            onNavigateTrackOrder(oid || lastOrderId || '', activeCustomer?.phone || '');
          } else {
            setTrackingOpen(true);
          }
        }}
        onToast={showToast}
      />

      <OrderTrackingModal
        open={trackingOpen}
        initialOrderId={lastOrderId || ''}
        initialPhone={activeCustomer?.phone || ''}
        onClose={() => setTrackingOpen(false)}
        onOpenFullPage={onNavigateTrackOrder}
      />

      <FilterDrawer
        open={filterOpen}
        selectedSizes={selectedSizes}
        selectedColors={selectedColors}
        maxPrice={effectiveMaxPrice}
        maxCeiling={maxCeiling}
        filteredCount={filteredProducts.length}
        onClose={() => setFilterOpen(false)}
        onToggleSize={(s) =>
          setSelectedSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
        }
        onToggleColor={(c) =>
          setSelectedColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
        }
        onChangeMaxPrice={(val) => setMaxPrice(val)}
        onClearAll={clearAllFilters}
      />

      <SearchModal
        open={searchOpen}
        products={products}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={(pid) => setQvProductId(pid)}
      />

      <QuickViewModal
        product={qvProduct}
        initialColorIdx={qvInitialColorIdx}
        onClose={() => setQvProductId(null)}
        onAddToBag={handleAddToCart}
      />

      <AccountModal
        open={accountOpen}
        activeCustomer={activeCustomer}
        requireForOrder={pendingOrderCheckout}
        onClose={() => {
          try {
            window.sessionStorage.setItem('ab_guest_dismissed', '1');
          } catch { }
          setPendingOrderCheckout(false);
          setAccountOpen(false);
        }}
        onAuthSuccess={async (customer) => {
          setActiveCustomer(customer);
          try {
            localStorage.setItem('ab_active_customer', JSON.stringify(customer));
          } catch { }
          if (pendingOrderCheckout) {
            setPendingOrderCheckout(false);
            setCartOpen(true);
          }
        }}
        onSignOut={() => {
          setActiveCustomer(null);
          try {
            localStorage.removeItem('ab_active_customer');
          } catch { }
          showToast('Signed out');
        }}
        onToast={showToast}
      />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="toast-animate fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#111111] text-white text-[13px] font-medium rounded-[2px] border border-[#262626] flex items-center gap-2 whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={2} />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
