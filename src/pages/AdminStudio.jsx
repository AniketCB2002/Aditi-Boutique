import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, getAdminToken, setAdminToken } from '../lib/api';
import {
  ALL_SIZES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  fileToDataUrl,
  fileToProductDataUrl,
  formatINR,
  getColorNameFromHex,
  isValidUpiId,
  validateImageFile,
} from '../lib/constants';
import { COURIER_NAMES, getOfficialTrackingUrl } from '../lib/couriers';

const DEFAULT_CATEGORIES = ['Outerwear', 'Knitwear', 'Tailoring', 'Accessories', 'Collections'];

const EMPTY_PRODUCT = {
  id: '',
  title: '',
  sku: '',
  price: '',
  discountPercent: '',
  saleLabel: '',
  saleColor: '#DC2626',
  stock: 15,
  isNew: true,
  category: 'Outerwear',
  subCategory: '',
  gender: 'Women',
  sizes: ['S', 'M', 'L'],
  colors: [{ name: 'Obsidian', hex: '#111111', images: ['', '', '', ''] }],
  fabric: '',
  description: '',
};

function normalizeColorForModal(c) {
  const imgs = Array.isArray(c.images) && c.images.length ? c.images : c.image ? [c.image] : [];
  return {
    name: c.name || getColorNameFromHex(c.hex || '#111111'),
    hex: c.hex || '#111111',
    images: [imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || ''],
  };
}

export default function AdminStudio({ onNavigateStorefront }) {
  const [adminUser, setAdminUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [hasRegisteredAdmin, setHasRegisteredAdmin] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', email: '', password: '', studioKey: '' });
  const [forgotForm, setForgotForm] = useState({ usernameOrEmail: '', studioKey: '', newPassword: '' });
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState({});
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [storageInfo, setStorageInfo] = useState({ mode: 'local', persistent: true, label: 'Persistent Local Disk (/uploads)' });
  const [adminStats, setAdminStats] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('All');
  const [uploadingSlot, setUploadingSlot] = useState('');
  const [brokenImgIds, setBrokenImgIds] = useState({});
  const [orderDrafts, setOrderDrafts] = useState({});
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'percent', value: '', minOrder: '' });

  // Product modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    brandName: 'Aditi Boutique',
    freeShippingThresholdUSD: 2500,
    shippingChargeINR: 149,
    gstPercent: 5,
    gstInclusive: true,
    codEnabled: true,
    upiId: '',
    upiMerchantName: 'Aditi Boutique',
    coupons: [],
    logoUrl: '',
    heroEyebrow: '',
    heroCtaText: '',
    heroHeadline: '',
    heroSubcopy: '',
    heroImages: [],
    heroSwipeMs: 5000,
    builtinCategories: ['All', 'New Arrivals', 'Women', 'Men'],
    categories: DEFAULT_CATEGORIES,
    categoryMenus: {},
    adminWhatsApp: '',
    newsletterCopy: '',
    footerCopyright: '',
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [activeMenuCat, setActiveMenuCat] = useState('Women');
  const [newSubItemName, setNewSubItemName] = useState('');
  const [nestedInputByIdx, setNestedInputByIdx] = useState({});

  function toast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2600);
  }

  async function loadAll() {
    setLoadError('');
    try {
      const [pList, sObj, cList, oList, uRes, stats] = await Promise.all([
        api.getProducts(),
        api.getSettings(),
        api.getCustomers(),
        api.getOrders(),
        api.getUploads(),
        api.adminStats(),
      ]);
      const uList = Array.isArray(uRes) ? uRes : uRes?.uploads || [];
      setProducts(pList);
      setSettings(sObj);
      setCustomers(cList);
      setOrders(oList);
      setUploads(uList);
      setBrokenImgIds({});
      if (uRes?.storage) setStorageInfo(uRes.storage);
      if (stats) setAdminStats(stats);

      const slides =
        Array.isArray(sObj.heroImages) && sObj.heroImages.length
          ? sObj.heroImages
          : sObj.heroImage
            ? [sObj.heroImage]
            : [];
      const hasSavedCats = Array.isArray(sObj.categories);
      const productCats = (Array.isArray(pList) ? pList : [])
        .map((p) => String(p?.category || '').trim())
        .filter(Boolean);
      const mergedCategories = hasSavedCats
        ? sObj.categories.filter(Boolean)
        : Array.from(
            new Set(['Outerwear', 'Knitwear', 'Tailoring', 'Accessories', ...productCats])
          ).filter((c) => c && !['All', 'New Arrivals', 'Women', 'Men', 'Collections'].includes(c));
      setSettingsForm({
        brandName: sObj.brandName || '',
        freeShippingThresholdUSD: sObj.freeShippingThresholdUSD ?? 2500,
        shippingChargeINR: sObj.shippingChargeINR ?? 149,
        gstPercent: sObj.gstPercent ?? 5,
        gstInclusive: sObj.gstInclusive !== false,
        codEnabled: sObj.codEnabled !== false,
        upiId: sObj.upiId || '',
        upiMerchantName: sObj.upiMerchantName || sObj.brandName || 'Aditi Boutique',
        coupons: Array.isArray(sObj.coupons) ? sObj.coupons : [],
        logoUrl: sObj.logoUrl || '',
        heroEyebrow: sObj.heroEyebrow || '',
        heroCtaText: sObj.heroCtaText || '',
        heroHeadline: sObj.heroHeadline || '',
        heroSubcopy: sObj.heroSubcopy || '',
        heroImages: slides,
        heroSwipeMs: sObj.heroSwipeMs ?? 5000,
        builtinCategories: Array.isArray(sObj.builtinCategories)
          ? sObj.builtinCategories
          : ['All', 'New Arrivals', 'Women', 'Men'],
        categories: mergedCategories,
        categoryMenus: sObj.categoryMenus && typeof sObj.categoryMenus === 'object' ? sObj.categoryMenus : {},
        adminWhatsApp: sObj.adminWhatsApp || '',
        newsletterCopy: sObj.newsletterCopy || '',
        footerCopyright: sObj.footerCopyright || '',
      });
    } catch (err) {
      if (err?.status === 401) {
        setAdminToken('');
        setAdminUser(null);
        setLoginError('Session expired. Please sign in again.');
        return;
      }
      const msg = err?.message || 'Failed to load Studio CMS data.';
      setLoadError(msg);
      toast(msg);
    }
  }

  useEffect(() => {
    document.title = 'Aditi Boutique — Studio CMS';
    async function checkAuth() {
      try {
        const status = await api.adminStatus();
        const registered = Boolean(status?.hasRegisteredAdmin);
        setHasRegisteredAdmin(registered);
        if (!registered) {
          setLoginForm((prev) => (prev.username ? prev : { ...prev, username: 'admin' }));
        }
      } catch {
        setHasRegisteredAdmin(null);
      }
      const token = getAdminToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const res = await api.adminVerify();
        if (res?.ok) {
          setAdminUser(res.username || 'admin');
          await loadAll();
        }
      } catch {
        setAdminToken('');
        setAdminUser(null);
      } finally {
        setAuthChecking(false);
      }
    }
    checkAuth();
  }, []);

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');
    try {
      const res = await api.adminLogin(loginForm.username, loginForm.password);
      if (res.ok && res.token) {
        setAdminToken(res.token);
        setAdminUser(res.username || 'admin');
        setLoginForm({ username: '', password: '' });
        await loadAll();
      }
    } catch (err) {
      setLoginError(err.message || 'Login failed.');
    }
  }

  async function handleAdminRegister(e) {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');
    try {
      const res = await api.adminRegister(registerForm);
      if (res.ok && res.token) {
        setHasRegisteredAdmin(true);
        setAdminToken(res.token);
        setAdminUser(res.username);
        setRegisterForm({ username: '', email: '', password: '', studioKey: '' });
        setLoginForm({ username: '', password: '' });
        await loadAll();
        toast('Admin account registered — default login disabled');
      }
    } catch (err) {
      setLoginError(err.message || 'Registration failed.');
    }
  }

  async function handleAdminForgotPassword(e) {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');
    try {
      await api.adminForgotPassword(forgotForm);
      setForgotForm({ usernameOrEmail: '', studioKey: '', newPassword: '' });
      setAuthMode('login');
      setLoginSuccess('Password reset successful. You can sign in now.');
    } catch (err) {
      setLoginError(err.message || 'Password reset failed.');
    }
  }

  function handleAdminLogout() {
    setAdminToken('');
    setAdminUser(null);
    toast('Signed out of Studio CMS');
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    try {
      await api.adminChangePassword(pwForm.currentPassword, pwForm.newPassword);
      setPwForm({ currentPassword: '', newPassword: '' });
      toast('Admin password updated');
    } catch (err) {
      toast(err.message || 'Failed to update password');
    }
  }

  function openProductModal(p = null) {
    if (!p) {
      const defaultCat =
        Array.isArray(settings.categories) && settings.categories.length
          ? settings.categories[0]
          : DEFAULT_CATEGORIES[0];
      setForm({
        ...EMPTY_PRODUCT,
        category: defaultCat,
        saleColor: settings.saleBadgeColor || '#DC2626',
        colors: [{ name: 'Obsidian', hex: '#111111', images: ['', '', '', ''] }],
      });
      setModalOpen(true);
      return;
    }
    const hasDiscount = Boolean(p.originalPrice && p.originalPrice > p.price);
    const displayPrice = hasDiscount ? p.originalPrice : p.price;
    const pct = hasDiscount ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : '';
    setForm({
      id: p.id,
      title: p.title || '',
      sku: p.sku || '',
      price: Math.round(displayPrice),
      discountPercent: pct,
      saleLabel: p.saleLabel || '',
      saleColor: p.saleColor || settings.saleBadgeColor || '#DC2626',
      stock: p.stock ?? 15,
      isNew: Boolean(p.isNew),
      category: p.category || 'Outerwear',
      subCategory: p.subCategory || '',
      gender: p.gender || 'Women',
      sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['S', 'M', 'L'],
      colors:
        Array.isArray(p.colors) && p.colors.length
          ? p.colors.map(normalizeColorForModal)
          : [{ name: 'Obsidian', hex: '#111111', images: ['', '', '', ''] }],
      fabric: p.fabric || '',
      description: p.description || '',
    });
    setModalOpen(true);
  }

  async function handleProductSubmit(e) {
    e.preventDefault();
    const cleanedColors = form.colors.map((c) => {
      const imgs = (c.images || []).map((u) => u.trim()).filter(Boolean).slice(0, 4);
      return {
        name: (c.name || '').trim() || getColorNameFromHex(c.hex),
        hex: /^#[0-9A-Fa-f]{6}$/.test(c.hex) ? c.hex : '#111111',
        ...(imgs.length ? { image: imgs[0], images: imgs } : {}),
      };
    });
    const existingProd = form.id ? products.find((p) => p.id === form.id) : null;
    const firstColorImg = cleanedColors.find((c) => c.image)?.image || existingProd?.primaryImage || '';
    const secondColorImg =
      cleanedColors.find((c) => Array.isArray(c.images) && c.images[1])?.images[1] || firstColorImg;

    if (!firstColorImg) {
      toast('Please add at least one color photo');
      return;
    }

    const basePrice = Number(form.price);
    const pct = Math.min(95, Math.max(0, Number(form.discountPercent || 0)));
    const finalPrice = pct > 0 ? Math.round(basePrice * (1 - pct / 100)) : basePrice;
    const finalOriginal = pct > 0 ? basePrice : null;

    const payload = {
      title: form.title,
      sku: form.sku,
      price: finalPrice,
      originalPrice: finalOriginal,
      saleLabel: form.saleLabel.trim() || null,
      saleColor: form.saleColor || '#DC2626',
      stock: Number(form.stock || 0),
      isNew: form.isNew,
      category: form.category,
      subCategory: (form.subCategory || '').trim(),
      gender: form.gender,
      primaryImage: firstColorImg,
      secondaryImage: secondColorImg,
      galleryImages: [],
      sizes: form.sizes.length ? form.sizes : ['M'],
      colors: cleanedColors.length ? cleanedColors : [{ name: 'Obsidian', hex: '#111111' }],
      fabric: form.fabric,
      description: form.description,
    };

    setSavingProduct(true);
    try {
      if (form.id) {
        await api.updateProduct(form.id, payload);
        toast('Product updated in database');
      } else {
        await api.createProduct(payload);
        toast('Product saved to database');
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      toast(err.message || 'Save failed');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(p) {
    if (!window.confirm('Delete this product from the catalog?')) return;
    setDeletingProductId(p.id);
    try {
      await api.deleteProduct(p.id);
      toast('Product deleted from database');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Delete failed');
    } finally {
      setDeletingProductId('');
    }
  }

  async function handleColorSlotUpload(colorIdx, slotIdx, file) {
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      toast(validationErr);
      return;
    }
    const key = `${colorIdx}-${slotIdx}`;
    setUploadingSlot(key);
    try {
      const dataUrl = await fileToProductDataUrl(file, 900, 1200);
      const data = await api.uploadImage(file.name, dataUrl);
      if (data.ok && data.url) {
        setForm((prev) => ({
          ...prev,
          colors: prev.colors.map((c, idx) => {
            if (idx !== colorIdx) return c;
            const nextImgs = [...c.images];
            nextImgs[slotIdx] = data.url;
            return { ...c, images: nextImgs };
          }),
        }));
        api.getUploads()
          .then((res) => {
            setUploads(Array.isArray(res) ? res : res?.uploads || []);
            if (res?.storage) setStorageInfo(res.storage);
          })
          .catch(() => {});
        toast(
          data.storage === 'cloudinary'
            ? 'Color photo uploaded to Cloudinary'
            : data.persistent === false
              ? 'Uploaded to temporary storage (/tmp)'
              : 'Color photo fitted (900 × 1200) & saved'
        );
      } else {
        toast(data.error || 'Photo upload failed');
      }
    } catch (err) {
      toast(err.message || 'Photo upload failed');
    } finally {
      setUploadingSlot('');
    }
  }

  async function handleDirectLibraryUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let uploadedCount = 0;
    for (const file of files) {
      const validationErr = validateImageFile(file);
      if (validationErr) {
        toast(`${file.name}: ${validationErr}`);
        continue;
      }
      try {
        const dataUrl = await fileToDataUrl(file);
        const data = await api.uploadImage(file.name, dataUrl);
        if (data.ok && data.url) uploadedCount += 1;
      } catch (err) {
        toast(err.message || `Upload failed for ${file.name}`);
      }
    }
    if (uploadedCount > 0) {
      toast(`${uploadedCount} photo(s) uploaded`);
      loadAll();
    }
  }

  async function handleSettingsSubmit(e) {
    e.preventDefault();
    if (!isValidUpiId(settingsForm.upiId)) {
      toast('Invalid UPI ID format (example: aditiboutique@upi)');
      return;
    }
    const cleanedSlides = settingsForm.heroImages.map((u) => u.trim()).filter(Boolean);
    const cleanedCategories = settingsForm.categories
      .map((c) => c.trim())
      .filter(Boolean);
    const cleanedMenus = {};
    Object.entries(settingsForm.categoryMenus || {}).forEach(([k, arr]) => {
      const items = (Array.isArray(arr) ? arr : [])
        .map((x) => {
          if (typeof x === 'string') {
            const label = x.trim();
            return label ? { label, children: [] } : null;
          }
          const label = String(x?.label || '').trim();
          if (!label) return null;
          const children = Array.isArray(x?.children)
            ? x.children.map((c) => String(c || '').trim()).filter(Boolean)
            : [];
          return { label, children };
        })
        .filter(Boolean);
      if (items.length) cleanedMenus[k] = items;
    });
    const payload = {
      brandName: settingsForm.brandName,
      freeShippingThresholdUSD: Number(settingsForm.freeShippingThresholdUSD || 0),
      shippingChargeINR: Number(settingsForm.shippingChargeINR || 0),
      gstPercent: Number(settingsForm.gstPercent || 0),
      gstInclusive: Boolean(settingsForm.gstInclusive),
      codEnabled: Boolean(settingsForm.codEnabled),
      upiId: String(settingsForm.upiId || '').trim(),
      upiMerchantName: String(settingsForm.upiMerchantName || settingsForm.brandName || 'Aditi Boutique').trim(),
      coupons: Array.isArray(settingsForm.coupons) ? settingsForm.coupons : [],
      logoUrl: settingsForm.logoUrl,
      heroEyebrow: settingsForm.heroEyebrow,
      heroHeadline: settingsForm.heroHeadline,
      heroSubcopy: settingsForm.heroSubcopy,
      heroCtaText: settingsForm.heroCtaText,
      heroImage: cleanedSlides[0] || '',
      heroImages: cleanedSlides,
      heroSwipeMs: Math.max(500, Number(settingsForm.heroSwipeMs || 5000)),
      builtinCategories: settingsForm.builtinCategories,
      categories: cleanedCategories,
      categoryMenus: cleanedMenus,
      adminWhatsApp: settingsForm.adminWhatsApp,
      newsletterCopy: settingsForm.newsletterCopy,
      footerCopyright: settingsForm.footerCopyright,
    };
    setSavingSettings(true);
    try {
      await api.saveSettings(payload);
      toast('Website settings saved to database');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleHeroSlidesUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const uploaded = [];
    for (const file of files) {
      const validationErr = validateImageFile(file);
      if (validationErr) {
        toast(`${file.name}: ${validationErr}`);
        continue;
      }
      try {
        const dataUrl = await fileToDataUrl(file);
        const data = await api.uploadImage(file.name, dataUrl);
        if (data.ok && data.url) uploaded.push(data.url);
      } catch (err) {
        toast(err.message || `Failed to upload ${file.name}`);
      }
    }
    if (uploaded.length) {
      setSettingsForm((prev) => ({
        ...prev,
        heroImages: [...prev.heroImages, ...uploaded],
      }));
      toast(`${uploaded.length} lookbook slide(s) uploaded — click Save Website Settings`);
    }
  }

  async function handleOrderUpdate(order, patch, openWhatsApp = false) {
    setUpdatingOrderId(order.orderId);
    try {
      await api.updateOrderStatus(order.orderId, patch);
      toast(`Order #${order.orderId} saved`);
      if (openWhatsApp) {
        window.open(buildClientWhatsAppUrl(order), '_blank', 'noopener');
      }
      await loadAll();
    } catch (err) {
      toast(err.message || 'Order update failed');
    } finally {
      setUpdatingOrderId('');
    }
  }

  function buildClientWhatsAppUrl(order) {
    const clientPhone = (order.customerPhone || order.shippingAddress?.phone || '').replace(/[^0-9]/g, '');
    const itemsSummary = (order.items || []).map((i) => `${i.qty}x ${i.title} (${i.size})`).join(', ');
    const totalAmt = order.total ?? order.subtotalUSD ?? 0;
    const text = encodeURIComponent(
      [
        'Aditi Boutique — Order Update',
        order.customerName ? `Hello ${order.customerName},` : 'Hello,',
        `Your order #${order.orderId} status: ${order.status}`,
        `Items: ${itemsSummary}`,
        `Total: ${formatINR(totalAmt)}`,
        order.trackingNumber ? `Tracking: ${order.courierName || 'Courier'} (${order.trackingNumber})` : '',
        'Thank you for shopping with Aditi Boutique.',
      ]
        .filter(Boolean)
        .join('\n')
    );
    return clientPhone ? `https://wa.me/${clientPhone}?text=${text}` : `https://wa.me/?text=${text}`;
  }

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-[#666666] text-[13px]">
        Verifying Studio CMS session...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7F7] px-4 py-10 text-[#111111]">
        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-[2px] p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#666666]">
                <Lock className="w-3.5 h-3.5" />
                <span>Studio Security</span>
              </span>
              <h1 className="heading-tight text-[22px] font-semibold mt-1">
                {authMode === 'login'
                  ? 'Admin Sign In'
                  : authMode === 'register'
                    ? 'Register Admin'
                    : 'Reset Password'}
              </h1>
              <p className="text-[13px] text-[#666666] mt-0.5">
                {authMode === 'login'
                  ? 'Enter your administrator credentials to access Aditi Boutique CMS.'
                  : authMode === 'register'
                    ? hasRegisteredAdmin
                      ? 'Create a new Studio CMS admin account using your Studio Setup Key.'
                      : 'Registering replaces the default admin login (admin / aditi@2026) with your own credentials.'
                    : 'Verify your Studio Setup Key to set a new admin password.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 border border-[#E5E5E5] rounded-[2px] p-1 bg-[#F7F7F7]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
                setLoginSuccess('');
              }}
              className={`h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${authMode === 'login' || authMode === 'forgot'
                ? 'bg-white text-[#111111] border border-[#E5E5E5]'
                : 'text-[#666666]'
                }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setLoginError('');
                setLoginSuccess('');
              }}
              className={`h-9 text-[13px] font-medium rounded-[2px] editorial-transition ${authMode === 'register'
                ? 'bg-white text-[#111111] border border-[#E5E5E5]'
                : 'text-[#666666]'
                }`}
            >
              Register
            </button>
          </div>

          {loginError && (
            <p className="px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[12px] rounded-[2px]">
              {loginError}
            </p>
          )}
          {loginSuccess && (
            <p className="px-3 py-2 bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] text-[12px] rounded-[2px]">
              {loginSuccess}
            </p>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium mb-1">Admin Username or Email</label>
                <input
                  type="text"
                  required
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder={hasRegisteredAdmin ? 'Enter registered username or email' : 'admin'}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[12px] font-medium">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setLoginError('');
                      setLoginSuccess('');
                    }}
                    className="text-[11px] font-medium text-[#666666] hover:text-[#111111] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="Enter admin password"
                    className="w-full h-11 pl-3 pr-10 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#111111] p-1"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
              >
                Sign In to Studio CMS
              </button>
            </form>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleAdminRegister} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium mb-1">Username</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={registerForm.username}
                  onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                  placeholder="aditi_admin"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  placeholder="admin@aditiboutique.com"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Studio Setup Key</label>
                <input
                  type="text"
                  required
                  value={registerForm.studioKey}
                  onChange={(e) => setRegisterForm({ ...registerForm, studioKey: e.target.value })}
                  placeholder="ADITI-STUDIO-2026"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
              >
                Create Admin Account
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleAdminForgotPassword} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium mb-1">Admin Username or Email</label>
                <input
                  type="text"
                  required
                  value={forgotForm.usernameOrEmail}
                  onChange={(e) => setForgotForm({ ...forgotForm, usernameOrEmail: e.target.value })}
                  placeholder={hasRegisteredAdmin ? 'Registered username or email' : 'admin or email'}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Studio Setup Key</label>
                <input
                  type="text"
                  required
                  value={forgotForm.studioKey}
                  onChange={(e) => setForgotForm({ ...forgotForm, studioKey: e.target.value })}
                  placeholder="ADITI-STUDIO-2026"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={forgotForm.newPassword}
                  onChange={(e) => setForgotForm({ ...forgotForm, newPassword: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setLoginError('');
                  }}
                  className="flex-1 h-11 border border-[#E5E5E5] hover:border-[#111111] text-[13px] font-medium rounded-[2px]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-[2] h-11 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
                >
                  Reset Password
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-[#E5E5E5] flex items-center justify-between gap-2 text-[12px] text-[#666666]">
            <span>
              {hasRegisteredAdmin === false
                ? 'Default: admin / aditi@2026'
                : hasRegisteredAdmin === true
                  ? 'Default login disabled — use your registered account'
                  : 'Studio CMS Access'}
            </span>
            <a
              href="/"
              onClick={(e) => {
                if (onNavigateStorefront) {
                  e.preventDefault();
                  onNavigateStorefront();
                }
              }}
              className="font-medium text-[#111111] hover:underline inline-flex items-center gap-1"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E5E5] h-16">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="heading-tight text-[14px] sm:text-[16px] font-semibold tracking-[0.14em] uppercase truncate">
              Aditi Boutique
            </span>
            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider px-2 py-0.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[#666666] shrink-0">
              Studio CMS
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigateStorefront) {
                  e.preventDefault();
                  onNavigateStorefront();
                }
              }}
              className="h-9 sm:h-10 px-3 sm:px-4 border border-[#E5E5E5] hover:border-[#111111] text-[12px] sm:text-[13px] font-medium rounded-[2px] inline-flex items-center gap-1.5 sm:gap-2 shrink-0"
            >
              <span className="hidden sm:inline">View Storefront</span>
              <span className="sm:hidden">Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="h-9 sm:h-10 px-3 border border-[#E5E5E5] hover:border-[#DC2626] hover:text-[#DC2626] text-[12px] sm:text-[13px] font-medium rounded-[2px] inline-flex items-center gap-1.5 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="border-b border-[#E5E5E5] bg-[#F7F7F7]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-16 flex items-center gap-2 overflow-x-auto no-scrollbar py-3">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'products', label: `Products (${products.length})` },
            { id: 'settings', label: 'Website Settings' },
            { id: 'clients', label: `Clients (${customers.length})` },
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'uploads', label: `Uploaded Photos (${uploads.length})` },
          ].map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`h-9 px-4 text-[13px] font-medium rounded-[2px] border shrink-0 ${active
                  ? 'bg-[#000000] text-white border-[#000000]'
                  : 'bg-white text-[#666666] border-[#E5E5E5] hover:text-[#111111]'
                  }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-16 py-6 sm:py-8">
        {loadError && (
          <div className="mb-6 p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px] rounded-[2px] flex items-center justify-between gap-3">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadAll}
              className="px-3 h-8 border border-[#DC2626] text-[12px] font-medium rounded-[2px] shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="heading-tight text-[22px] font-semibold">Sales &amp; Boutique Overview</h1>
                <p className="text-[13px] text-[#666666] mt-0.5">
                  Live metrics calculated directly from your database.
                </p>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="h-9 px-4 border border-[#E5E5E5] hover:border-[#111111] text-[12px] font-medium rounded-[2px] self-start"
              >
                Refresh Metrics
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 border border-[#E5E5E5] bg-white rounded-[2px]">
                <span className="text-[11px] uppercase tracking-wider text-[#666666]">Total Sales (Active)</span>
                <p className="heading-tight text-[24px] font-semibold mt-1 tabular-nums">
                  {formatINR(adminStats?.totalRevenue ?? 0)}
                </p>
              </div>
              <div className="p-5 border border-[#E5E5E5] bg-white rounded-[2px]">
                <span className="text-[11px] uppercase tracking-wider text-[#666666]">Orders</span>
                <p className="heading-tight text-[24px] font-semibold mt-1 tabular-nums">
                  {adminStats?.totalOrders ?? orders.length}
                </p>
                <p className="text-[11px] text-[#666666] mt-1 tabular-nums">
                  {adminStats?.pendingOrders ?? 0} pending · {adminStats?.deliveredOrders ?? 0} delivered
                </p>
              </div>
              <div className="p-5 border border-[#E5E5E5] bg-white rounded-[2px]">
                <span className="text-[11px] uppercase tracking-wider text-[#666666]">Inventory</span>
                <p className="heading-tight text-[24px] font-semibold mt-1 tabular-nums">
                  {adminStats?.totalProducts ?? products.length}
                </p>
                <p className="text-[11px] text-[#666666] mt-1 tabular-nums">
                  {adminStats?.lowStockCount ?? 0} low stock · {adminStats?.outOfStockCount ?? 0} out of stock
                </p>
              </div>
              <div className="p-5 border border-[#E5E5E5] bg-white rounded-[2px]">
                <span className="text-[11px] uppercase tracking-wider text-[#666666]">Registered Clients</span>
                <p className="heading-tight text-[24px] font-semibold mt-1 tabular-nums">
                  {adminStats?.totalCustomers ?? customers.length}
                </p>
                <p className="text-[11px] text-[#666666] mt-1 tabular-nums">
                  {adminStats?.newsletterCount ?? 0} newsletter subscriber(s)
                </p>
              </div>
            </div>

            <div
              className={`p-4 border rounded-[2px] flex items-start gap-3 text-[13px] ${
                storageInfo.persistent
                  ? 'bg-[#F7F7F7] border-[#E5E5E5] text-[#111111]'
                  : 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]'
              }`}
            >
              {!storageInfo.persistent && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
              <div>
                <p className="font-medium">
                  Database: {adminStats?.database?.label || 'Checking...'} · Image Storage: {storageInfo.label}
                </p>
                <p className="text-[12px] text-[#666666] mt-0.5">
                  {storageInfo.mode === 'cloudinary'
                    ? 'Uploads are stored permanently in Cloudinary cloud storage.'
                    : storageInfo.mode === 'neon-postgres'
                      ? 'All products, settings, orders, and uploaded images are stored permanently in Neon PostgreSQL.'
                      : storageInfo.persistent
                        ? 'Uploads are saved permanently on local disk in /uploads. Set DATABASE_URL to connect Neon PostgreSQL.'
                        : 'Serverless disk is temporary. Link DATABASE_URL (Neon PostgreSQL) before publishing live changes.'}
                </p>
              </div>
            </div>

            <div className="p-4 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">India Checkout Status</p>
                <p className="text-[12px] text-[#666666] mt-0.5">
                  COD: {settings.codEnabled !== false ? 'Enabled' : 'Disabled'} · UPI:{' '}
                  {settings.upiId ? `Enabled (${settings.upiId})` : 'Not configured (configure UPI ID in Website Settings)'} ·
                  GST: {settings.gstPercent ?? 5}% ({settings.gstInclusive !== false ? 'inclusive' : 'added at checkout'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="h-9 px-3.5 border border-[#E5E5E5] hover:border-[#111111] text-[12px] font-medium rounded-[2px]"
              >
                Configure Settings
              </button>
            </div>
          </section>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (() => {
          const allAdminCats = Array.from(
            new Set([
              'All',
              ...(Array.isArray(settings.categories) ? settings.categories : []),
              ...products.map((p) => p.category).filter(Boolean),
            ])
          );
          const pq = productSearch.trim().toLowerCase();
          const filteredAdminProducts = products.filter((p) => {
            if (productCatFilter !== 'All' && p.category !== productCatFilter) return false;
            if (
              pq &&
              !String(p.title || '').toLowerCase().includes(pq) &&
              !String(p.sku || '').toLowerCase().includes(pq) &&
              !String(p.category || '').toLowerCase().includes(pq)
            ) {
              return false;
            }
            return true;
          });
          return (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="heading-tight text-[22px] font-semibold">Products, Photos &amp; Pricing</h1>
                <p className="text-[13px] text-[#666666] mt-0.5">
                  Upload up to 4 photos per color, manage stock, adjust INR prices, or add new garments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openProductModal(null)}
                className="h-11 px-5 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] inline-flex items-center gap-2 self-start"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>

            {products.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by title, SKU, or category..."
                    className="w-full h-10 pl-9 pr-3 border border-[#E5E5E5] rounded-[2px] text-[13px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  className="h-10 px-3 border border-[#E5E5E5] rounded-[2px] bg-white text-[13px]"
                >
                  {allAdminCats.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filteredAdminProducts.length === 0 ? (
              <div className="py-14 text-center border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px]">
                <p className="text-[15px] font-medium text-[#111111]">
                  {products.length === 0 ? 'No products in database yet.' : 'No products match your search.'}
                </p>
                <p className="text-[13px] text-[#666666] mt-1">
                  {products.length === 0
                    ? 'Click "Add New Product" to create your first garment.'
                    : 'Try clearing the search or category filter.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredAdminProducts.map((p) => {
                  const stockQty = Math.floor(Number(p.stock ?? 0));
                  const imgMissing = Boolean(brokenImgIds[p.id]);
                  return (
                  <div key={p.id} className="border border-[#E5E5E5] rounded-[2px] bg-white overflow-hidden flex flex-col">
                    <div className="aspect-[3/4] w-full bg-[#F7F7F7] relative overflow-hidden">
                      {imgMissing || !p.primaryImage ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#666666]">
                          <AlertTriangle className="w-6 h-6 mb-2 text-[#D97706]" />
                          <p className="text-[12px] font-medium text-[#111111]">Image file missing</p>
                          <p className="text-[11px] mt-0.5">Click Edit to upload a new photo.</p>
                        </div>
                      ) : (
                        <img
                          src={p.primaryImage}
                          alt={p.title}
                          onError={() => setBrokenImgIds((prev) => ({ ...prev, [p.id]: true }))}
                          className="w-full h-full object-cover object-center"
                        />
                      )}
                      {p.originalPrice && p.originalPrice > p.price ? (
                        <span
                          style={{ backgroundColor: p.saleColor || '#DC2626' }}
                          className="absolute top-2.5 left-2.5 px-2 py-0.5 text-white text-[10px] uppercase tracking-wider font-medium rounded-[2px]"
                        >
                          {p.saleLabel || 'Sale'} · -{Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)}%
                        </span>
                      ) : p.isNew ? (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-white border border-[#E5E5E5] text-[10px] uppercase tracking-wider font-medium rounded-[2px]">
                          New
                        </span>
                      ) : null}
                      {stockQty <= 0 ? (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-[#DC2626] text-white text-[10px] uppercase tracking-wider font-medium rounded-[2px]">
                          Out of Stock
                        </span>
                      ) : stockQty <= 5 ? (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-[#D97706] text-white text-[10px] uppercase tracking-wider font-medium rounded-[2px]">
                          Low Stock
                        </span>
                      ) : null}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#666666]">
                          <span className="truncate pr-2">
                            {p.gender} · {p.category}
                          </span>
                          <span className={`tabular-nums shrink-0 ${stockQty <= 0 ? 'text-[#DC2626] font-semibold' : stockQty <= 5 ? 'text-[#D97706] font-semibold' : ''}`}>
                            Stock: {stockQty}
                          </span>
                        </div>
                        <h3 className="text-[15px] font-medium text-[#111111] mt-1">{p.title}</h3>
                        <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                          <span className="text-[15px] font-semibold">{formatINR(p.price)}</span>
                          {p.originalPrice && (
                            <span className="text-[12px] text-[#666666] line-through">{formatINR(p.originalPrice)}</span>
                          )}
                        </div>
                        <div className="flex items-center flex-wrap gap-1.5 mt-2">
                          {(p.colors || []).map((c, idx) => (
                            <span
                              key={`${c.name}-${idx}`}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#E5E5E5] rounded-[2px] text-[11px] text-[#666666]"
                              title={c.hex}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#E5E5E5]"
                                style={{ backgroundColor: c.hex }}
                              />
                              <span>{c.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#E5E5E5]">
                        <button
                          type="button"
                          onClick={() => openProductModal(p)}
                          className="flex-1 h-9 border border-[#E5E5E5] hover:border-[#111111] text-[12px] font-medium rounded-[2px]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingProductId === p.id}
                          onClick={() => handleDeleteProduct(p)}
                          className="h-9 px-3 border border-[#E5E5E5] hover:border-[#DC2626] hover:text-[#DC2626] disabled:opacity-50 text-[12px] font-medium rounded-[2px]"
                        >
                          {deletingProductId === p.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </section>
          );
        })()}

        {/* Website Settings Tab */}
        {activeTab === 'settings' && (
          <section className="max-w-3xl space-y-6">
            <div>
              <h1 className="heading-tight text-[22px] font-semibold">Website &amp; Hero Customization</h1>
              <p className="text-[13px] text-[#666666] mt-0.5">
                Customize your brand name, logo, Lookbook auto-swipe gallery, shipping threshold, and footer.
              </p>
            </div>

            <form onSubmit={handleSettingsSubmit} className="space-y-6 border border-[#E5E5E5] rounded-[2px] p-6 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={settingsForm.brandName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">Free Shipping Threshold (INR ₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={settingsForm.freeShippingThresholdUSD}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, freeShippingThresholdUSD: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Brand Logo URL (or Upload)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settingsForm.logoUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, logoUrl: e.target.value })}
                    className="flex-1 h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                  <label className="h-11 px-4 border border-[#E5E5E5] hover:border-[#111111] rounded-[2px] inline-flex items-center gap-2 cursor-pointer text-[13px] font-medium bg-[#F7F7F7]">
                    <Upload className="w-4 h-4" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const err = validateImageFile(file);
                        if (err) {
                          toast(err);
                          return;
                        }
                        try {
                          const dataUrl = await fileToDataUrl(file);
                          const data = await api.uploadImage(file.name, dataUrl);
                          if (data.ok && data.url) {
                            setSettingsForm((prev) => ({ ...prev, logoUrl: data.url }));
                            await api.saveSettings({ logoUrl: data.url });
                            await loadAll();
                            toast('Logo updated & saved');
                          } else {
                            toast(data.error || 'Logo upload failed');
                          }
                        } catch (uploadErr) {
                          toast(uploadErr.message || 'Logo upload failed');
                        }
                      }}
                    />
                  </label>
                </div>
                {settingsForm.logoUrl && (
                  <div className="mt-2.5 p-2 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] inline-flex items-center gap-3">
                    <img
                      src={
                        settingsForm.logoUrl.startsWith('Assets/')
                          ? `/${settingsForm.logoUrl}`
                          : settingsForm.logoUrl
                      }
                      alt="Brand Logo Preview"
                      className="h-12 w-auto object-contain"
                    />
                    <span className="text-[11px] text-[#666666]">Current Logo Preview</span>
                  </div>
                )}
              </div>

              <hr className="border-[#E5E5E5]" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Hero Eyebrow</label>
                  <input
                    type="text"
                    value={settingsForm.heroEyebrow}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroEyebrow: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">Hero CTA Button Text</label>
                  <input
                    type="text"
                    value={settingsForm.heroCtaText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroCtaText: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={settingsForm.heroHeadline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroHeadline: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Hero Subcopy</label>
                <input
                  type="text"
                  value={settingsForm.heroSubcopy}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroSubcopy: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                />
              </div>

              <div className="p-4 border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-[#111111]">Lookbook Auto-Swipe Gallery</h3>
                    <p className="text-[11px] text-[#666666]">
                      Add multiple photos to swipe automatically in the hero Lookbook frame.
                    </p>
                    <p className="text-[11px] font-medium text-[#111111] mt-1">
                      Recommended Photo Size: <span className="tabular-nums">960 × 1200 px</span> (or{' '}
                      <span className="tabular-nums">1200 × 1500 px</span>) ·{' '}
                      <span className="tabular-nums">4:5</span> Portrait Ratio (Min:{' '}
                      <span className="tabular-nums">480 × 600 px</span>)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="h-9 px-3 border border-[#E5E5E5] hover:border-[#111111] bg-white rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer text-[12px] font-medium">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Slide(s)</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleHeroSlidesUpload(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm((prev) => ({ ...prev, heroImages: [...prev.heroImages, ''] }))
                      }
                      className="h-9 px-3 border border-[#E5E5E5] hover:border-[#111111] bg-white rounded-[2px] text-[12px] font-medium"
                    >
                      + Add URL
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {settingsForm.heroImages.length === 0 ? (
                    <p className="text-[12px] text-[#666666] py-2">
                      No lookbook slides added yet. Click "+ Add URL" or "Upload Slide(s)".
                    </p>
                  ) : (
                    settingsForm.heroImages.map((url, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2 bg-white border border-[#E5E5E5] rounded-[2px]"
                      >
                        <img
                          src={url || ''}
                          alt={`Slide ${idx + 1}`}
                          className="w-10 h-12 object-cover bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] shrink-0"
                        />
                        <input
                          type="text"
                          value={url}
                          placeholder="https://... or /uploads/..."
                          onChange={(e) => {
                            const val = e.target.value;
                            setSettingsForm((prev) => ({
                              ...prev,
                              heroImages: prev.heroImages.map((u, i) => (i === idx ? val : u)),
                            }));
                          }}
                          className="flex-1 min-w-0 h-9 px-2.5 border border-[#E5E5E5] rounded-[2px] text-[12px]"
                        />
                        <button
                          type="button"
                          aria-label="Remove slide"
                          onClick={() =>
                            setSettingsForm((prev) => ({
                              ...prev,
                              heroImages: prev.heroImages.filter((_, i) => i !== idx),
                            }))
                          }
                          className="w-9 h-9 flex items-center justify-center text-[#666666] hover:text-[#DC2626] rounded-[2px] shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-[#E5E5E5] flex items-center justify-between gap-4">
                  <label className="text-[12px] font-medium text-[#111111]">
                    Swipe Interval (ms) <span className="text-[#666666] font-normal">— 3000 ms = 3 seconds</span>
                  </label>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    value={settingsForm.heroSwipeMs}
                    onChange={(e) => setSettingsForm({ ...settingsForm, heroSwipeMs: e.target.value })}
                    className="w-28 h-9 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px] tabular-nums"
                  />
                </div>
              </div>

              <hr className="border-[#E5E5E5]" />

              <div className="p-4 border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px] space-y-3">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#111111]">Product Categories</h3>
                  <p className="text-[11px] text-[#666666]">
                    All active storefront categories appear below. Add, rename, or remove categories and their hover dropdowns.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#666666]">
                  <span className="font-medium text-[#111111] mr-1">Built-in:</span>
                  {settingsForm.builtinCategories.map((bCat) => (
                    <span
                      key={bCat}
                      className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 bg-white border border-[#E5E5E5] rounded-[2px] text-[#111111]"
                    >
                      <span>{bCat}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${bCat}`}
                        onClick={() =>
                          setSettingsForm((prev) => ({
                            ...prev,
                            builtinCategories: prev.builtinCategories.filter((x) => x !== bCat),
                          }))
                        }
                        className="text-[#666666] hover:text-[#DC2626]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {settingsForm.builtinCategories.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          builtinCategories: ['All', 'New Arrivals', 'Women', 'Men'],
                        }))
                      }
                      className="text-[11px] text-[#111111] underline underline-offset-2 ml-1"
                    >
                      Restore Built-ins
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const name = newCategoryName.trim();
                        if (!name) return;
                        if (settingsForm.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
                          toast('Category already exists');
                          return;
                        }
                        setSettingsForm((prev) => ({ ...prev, categories: [...prev.categories, name] }));
                        setNewCategoryName('');
                      }
                    }}
                    placeholder="New category name (e.g. Dresses, Kurti, Sarees)"
                    className="flex-1 h-9 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const name = newCategoryName.trim();
                      if (!name) return;
                      if (settingsForm.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
                        toast('Category already exists');
                        return;
                      }
                      setSettingsForm((prev) => ({ ...prev, categories: [...prev.categories, name] }));
                      setNewCategoryName('');
                    }}
                    className="h-9 px-3.5 bg-[#000000] hover:bg-[#262626] text-white text-[12px] font-medium rounded-[2px] shrink-0"
                  >
                    + Add Category
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {settingsForm.categories.map((cat, idx) => (
                    <div
                      key={`${cat}-${idx}`}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 h-8 bg-white border border-[#E5E5E5] rounded-[2px] text-[12px]"
                    >
                      <input
                        type="text"
                        value={cat}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSettingsForm((prev) => ({
                            ...prev,
                            categories: prev.categories.map((item, i) => (i === idx ? val : item)),
                          }));
                        }}
                        className="w-24 sm:w-28 bg-transparent text-[12px] font-medium focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${cat}`}
                        onClick={() => {
                          setSettingsForm((prev) => ({
                            ...prev,
                            categories: prev.categories.filter((_, i) => i !== idx),
                          }));
                        }}
                        className="w-5 h-5 flex items-center justify-center text-[#666666] hover:text-[#DC2626]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Per-Category Hover Dropdown Items */}
                <div className="pt-3 border-t border-[#E5E5E5] space-y-2.5">
                  <div>
                    <h4 className="text-[12px] font-semibold text-[#111111]">
                      Hover Dropdown Items per Category
                    </h4>
                    <p className="text-[11px] text-[#666666]">
                      Select a category below to add or edit items that appear when hovering over it on the storefront.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      new Set([
                        ...settingsForm.builtinCategories,
                        ...settingsForm.categories.map((c) => c.trim()).filter(Boolean),
                      ])
                    ).map((cat) => {
                      const count = (settingsForm.categoryMenus?.[cat] || []).length;
                      const isSelected = activeMenuCat === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setActiveMenuCat(cat)}
                          className={`h-8 px-2.5 text-[12px] font-medium rounded-[2px] border inline-flex items-center gap-1.5 ${isSelected
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                            }`}
                        >
                          <span>{cat}</span>
                          {count > 0 && (
                            <span
                              className={`text-[10px] px-1 rounded-full tabular-nums ${isSelected ? 'bg-white/20 text-white' : 'bg-[#F7F7F7] text-[#666666]'
                                }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSubItemName}
                      onChange={(e) => setNewSubItemName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const sub = newSubItemName.trim();
                          if (!sub) return;
                          setSettingsForm((prev) => {
                            const existing = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                              typeof it === 'string' ? { label: it, children: [] } : it
                            );
                            if (existing.some((x) => x.label.toLowerCase() === sub.toLowerCase())) return prev;
                            return {
                              ...prev,
                              categoryMenus: {
                                ...(prev.categoryMenus || {}),
                                [activeMenuCat]: [...existing, { label: sub, children: [] }],
                              },
                            };
                          });
                          setNewSubItemName('');
                        }
                      }}
                      placeholder={`Add dropdown item under "${activeMenuCat}"...`}
                      className="flex-1 h-9 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const sub = newSubItemName.trim();
                        if (!sub) return;
                        setSettingsForm((prev) => {
                          const existing = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                            typeof it === 'string' ? { label: it, children: [] } : it
                          );
                          if (existing.some((x) => x.label.toLowerCase() === sub.toLowerCase())) {
                            toast('Item already exists');
                            return prev;
                          }
                          return {
                            ...prev,
                            categoryMenus: {
                              ...(prev.categoryMenus || {}),
                              [activeMenuCat]: [...existing, { label: sub, children: [] }],
                            },
                          };
                        });
                        setNewSubItemName('');
                      }}
                      className="h-9 px-3 bg-[#000000] hover:bg-[#262626] text-white text-[12px] font-medium rounded-[2px] shrink-0"
                    >
                      + Add Item
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(settingsForm.categoryMenus?.[activeMenuCat] || []).length === 0 ? (
                      <p className="text-[11px] text-[#666666]">
                        No dropdown items for "{activeMenuCat}" yet.
                      </p>
                    ) : (
                      (settingsForm.categoryMenus?.[activeMenuCat] || []).map((rawItem, sIdx) => {
                        const item =
                          typeof rawItem === 'string'
                            ? { label: rawItem, children: [] }
                            : { label: rawItem?.label || '', children: Array.isArray(rawItem?.children) ? rawItem.children : [] };
                        const nestedDraft = nestedInputByIdx[sIdx] || '';
                        return (
                          <div
                            key={sIdx}
                            className="p-2.5 bg-white border border-[#E5E5E5] rounded-[2px] space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSettingsForm((prev) => {
                                    const list = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                                      typeof it === 'string' ? { label: it, children: [] } : it
                                    );
                                    return {
                                      ...prev,
                                      categoryMenus: {
                                        ...(prev.categoryMenus || {}),
                                        [activeMenuCat]: list.map((it, i) =>
                                          i === sIdx ? { ...it, label: val } : it
                                        ),
                                      },
                                    };
                                  });
                                }}
                                className="flex-1 h-8 px-2 border border-[#E5E5E5] rounded-[2px] text-[12px] font-medium"
                              />
                              <button
                                type="button"
                                aria-label={`Remove ${item.label}`}
                                onClick={() => {
                                  setSettingsForm((prev) => ({
                                    ...prev,
                                    categoryMenus: {
                                      ...(prev.categoryMenus || {}),
                                      [activeMenuCat]: (prev.categoryMenus?.[activeMenuCat] || []).filter(
                                        (_, i) => i !== sIdx
                                      ),
                                    },
                                  }));
                                }}
                                className="w-8 h-8 flex items-center justify-center text-[#666666] hover:text-[#DC2626]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Nested Sub-Dropdown Items */}
                            <div className="pl-3 border-l-2 border-[#E5E5E5] space-y-1.5">
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={nestedDraft}
                                  onChange={(e) =>
                                    setNestedInputByIdx((prev) => ({ ...prev, [sIdx]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const child = nestedDraft.trim();
                                      if (!child) return;
                                      setSettingsForm((prev) => {
                                        const list = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                                          typeof it === 'string' ? { label: it, children: [] } : it
                                        );
                                        return {
                                          ...prev,
                                          categoryMenus: {
                                            ...(prev.categoryMenus || {}),
                                            [activeMenuCat]: list.map((it, i) =>
                                              i === sIdx && !it.children.includes(child)
                                                ? { ...it, children: [...it.children, child] }
                                                : it
                                            ),
                                          },
                                        };
                                      });
                                      setNestedInputByIdx((prev) => ({ ...prev, [sIdx]: '' }));
                                    }
                                  }}
                                  placeholder={`Add nested dropdown under "${item.label}"...`}
                                  className="flex-1 h-7 px-2 border border-[#E5E5E5] rounded-[2px] text-[11px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const child = nestedDraft.trim();
                                    if (!child) return;
                                    setSettingsForm((prev) => {
                                      const list = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                                        typeof it === 'string' ? { label: it, children: [] } : it
                                      );
                                      return {
                                        ...prev,
                                        categoryMenus: {
                                          ...(prev.categoryMenus || {}),
                                          [activeMenuCat]: list.map((it, i) =>
                                            i === sIdx && !it.children.includes(child)
                                              ? { ...it, children: [...it.children, child] }
                                              : it
                                          ),
                                        },
                                      };
                                    });
                                    setNestedInputByIdx((prev) => ({ ...prev, [sIdx]: '' }));
                                  }}
                                  className="h-7 px-2.5 bg-[#F7F7F7] hover:bg-[#111111] hover:text-white border border-[#E5E5E5] text-[11px] font-medium rounded-[2px] shrink-0"
                                >
                                  + Sub-item
                                </button>
                              </div>

                              {item.children.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {item.children.map((child, cIdx) => (
                                    <div
                                      key={cIdx}
                                      className="inline-flex items-center gap-1 pl-2 pr-1 h-6 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[11px]"
                                    >
                                      <input
                                        type="text"
                                        value={child}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setSettingsForm((prev) => {
                                            const list = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                                              typeof it === 'string' ? { label: it, children: [] } : it
                                            );
                                            return {
                                              ...prev,
                                              categoryMenus: {
                                                ...(prev.categoryMenus || {}),
                                                [activeMenuCat]: list.map((it, i) =>
                                                  i === sIdx
                                                    ? {
                                                      ...it,
                                                      children: it.children.map((ch, j) => (j === cIdx ? val : ch)),
                                                    }
                                                    : it
                                                ),
                                              },
                                            };
                                          });
                                        }}
                                        className="w-20 bg-transparent text-[11px] focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        aria-label={`Remove ${child}`}
                                        onClick={() => {
                                          setSettingsForm((prev) => {
                                            const list = (prev.categoryMenus?.[activeMenuCat] || []).map((it) =>
                                              typeof it === 'string' ? { label: it, children: [] } : it
                                            );
                                            return {
                                              ...prev,
                                              categoryMenus: {
                                                ...(prev.categoryMenus || {}),
                                                [activeMenuCat]: list.map((it, i) =>
                                                  i === sIdx
                                                    ? {
                                                      ...it,
                                                      children: it.children.filter((_, j) => j !== cIdx),
                                                    }
                                                    : it
                                                ),
                                              },
                                            };
                                          });
                                        }}
                                        className="text-[#666666] hover:text-[#DC2626]"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <hr className="border-[#E5E5E5]" />

              {/* India Commerce, GST, Shipping & Payments */}
              <div className="p-4 border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px] space-y-4">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#111111]">India Shipping, GST &amp; Payment Methods</h3>
                  <p className="text-[11px] text-[#666666]">
                    UPI checkout is enabled automatically only when a valid Merchant UPI ID is configured below.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Shipping Charge (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.shippingChargeINR}
                      onChange={(e) => setSettingsForm({ ...settingsForm, shippingChargeINR: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">GST (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      step="0.5"
                      value={settingsForm.gstPercent}
                      onChange={(e) => setSettingsForm({ ...settingsForm, gstPercent: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px] tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col justify-end pb-2">
                    <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsForm.gstInclusive}
                        onChange={(e) => setSettingsForm({ ...settingsForm, gstInclusive: e.target.checked })}
                        className="w-4 h-4 accent-black"
                      />
                      <span>Prices inclusive of GST</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E5E5E5]">
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Merchant UPI ID (Optional)</label>
                    <input
                      type="text"
                      placeholder="aditiboutique@upi"
                      value={settingsForm.upiId}
                      onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">UPI Display Name</label>
                    <input
                      type="text"
                      placeholder="Aditi Boutique"
                      value={settingsForm.upiMerchantName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, upiMerchantName: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsForm.codEnabled}
                    onChange={(e) => setSettingsForm({ ...settingsForm, codEnabled: e.target.checked })}
                    className="w-4 h-4 accent-black"
                  />
                  <span>Enable Cash on Delivery (COD)</span>
                </label>
              </div>

              {/* Discount / Coupon Codes */}
              <div className="p-4 border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px] space-y-3">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#111111]">Discount / Coupon Codes</h3>
                  <p className="text-[11px] text-[#666666]">
                    Create codes validated directly by the server during checkout (e.g. WELCOME10).
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input
                    type="text"
                    placeholder="CODE"
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    className="h-9 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px] uppercase font-mono"
                  />
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                    className="h-9 px-2 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px]"
                  >
                    <option value="percent">% Off</option>
                    <option value="flat">₹ Flat</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    placeholder="Value"
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                    className="h-9 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px] tabular-nums"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    value={newCoupon.minOrder}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })}
                    className="h-9 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const code = newCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                      const value = Number(newCoupon.value);
                      if (code.length < 3) {
                        toast('Coupon code must be at least 3 characters');
                        return;
                      }
                      if (!Number.isFinite(value) || value <= 0) {
                        toast('Enter a valid discount value');
                        return;
                      }
                      if ((settingsForm.coupons || []).some((c) => c.code === code)) {
                        toast('Coupon code already exists');
                        return;
                      }
                      setSettingsForm((prev) => ({
                        ...prev,
                        coupons: [
                          ...(prev.coupons || []),
                          {
                            code,
                            type: newCoupon.type,
                            value: newCoupon.type === 'percent' ? Math.min(90, value) : Math.round(value),
                            minOrder: Math.max(0, Math.round(Number(newCoupon.minOrder || 0))),
                            active: true,
                          },
                        ],
                      }));
                      setNewCoupon({ code: '', type: 'percent', value: '', minOrder: '' });
                    }}
                    className="col-span-2 sm:col-span-1 h-9 px-3 bg-[#000000] hover:bg-[#262626] text-white text-[12px] font-medium rounded-[2px]"
                  >
                    + Add
                  </button>
                </div>

                {(settingsForm.coupons || []).length === 0 ? (
                  <p className="text-[11px] text-[#666666]">No coupon codes created yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {(settingsForm.coupons || []).map((cp, idx) => (
                      <div
                        key={cp.code}
                        className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-[#E5E5E5] rounded-[2px] text-[12px]"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-semibold text-[#111111]">{cp.code}</span>
                          <span className="text-[#666666]">
                            {cp.type === 'percent' ? `${cp.value}% off` : `${formatINR(cp.value)} off`}
                            {cp.minOrder > 0 ? ` · min ${formatINR(cp.minOrder)}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsForm((prev) => ({
                                ...prev,
                                coupons: prev.coupons.map((x, i) =>
                                  i === idx ? { ...x, active: !x.active } : x
                                ),
                              }))
                            }
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-[2px] border ${
                              cp.active !== false
                                ? 'border-[#16A34A] text-[#16A34A]'
                                : 'border-[#E5E5E5] text-[#666666]'
                            }`}
                          >
                            {cp.active !== false ? 'Active' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${cp.code}`}
                            onClick={() =>
                              setSettingsForm((prev) => ({
                                ...prev,
                                coupons: prev.coupons.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-[#666666] hover:text-[#DC2626]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <hr className="border-[#E5E5E5]" />

              <div>
                <label className="block text-[12px] font-medium mb-1">
                  Admin WhatsApp Number (with country code, e.g. 919876543210)
                </label>
                <input
                  type="tel"
                  placeholder="919876543210"
                  value={settingsForm.adminWhatsApp}
                  onChange={(e) => setSettingsForm({ ...settingsForm, adminWhatsApp: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Footer Newsletter Copy</label>
                <input
                  type="text"
                  value={settingsForm.newsletterCopy}
                  onChange={(e) => setSettingsForm({ ...settingsForm, newsletterCopy: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Footer Copyright</label>
                <input
                  type="text"
                  value={settingsForm.footerCopyright}
                  onChange={(e) => setSettingsForm({ ...settingsForm, footerCopyright: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="h-11 px-6 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[13px] font-medium rounded-[2px]"
              >
                {savingSettings ? 'Saving Settings...' : 'Save Website Settings'}
              </button>
            </form>

            {/* Admin Security: Change Password */}
            <form onSubmit={handleChangePassword} className="space-y-4 border border-[#E5E5E5] rounded-[2px] p-6 bg-white">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111111]">Admin Security</h2>
                <p className="text-[12px] text-[#666666] mt-0.5">
                  Change your Studio CMS login password (minimum 6 characters).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="h-10 px-5 border border-[#111111] hover:bg-[#111111] hover:text-white text-[#111111] text-[13px] font-medium rounded-[2px] editorial-transition"
              >
                Update Admin Password
              </button>
            </form>
          </section>
        )}

        {/* Clients Tab */}
        {activeTab === 'clients' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="heading-tight text-[22px] font-semibold">Registered Clients &amp; Excel Database</h1>
                <p className="text-[13px] text-[#666666] mt-0.5">
                  All client signups sync to <code>data/Aditi_Boutique_Clients.xlsx</code>.
                </p>
              </div>
              <a
                href={`/api/customers/export.xlsx?token=${encodeURIComponent(getAdminToken())}`}
                download="Aditi_Boutique_Clients.xlsx"
                className="h-11 px-5 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] inline-flex items-center gap-2 self-start"
              >
                <Download className="w-4 h-4" />
                <span>Download Excel (.xlsx)</span>
              </a>
            </div>

            <div className="border border-[#E5E5E5] rounded-[2px] overflow-x-auto bg-white">
              <table className="w-full min-w-[640px] text-left border-collapse text-[13px]">
                <thead className="bg-[#F7F7F7] border-b border-[#E5E5E5] text-[11px] uppercase tracking-wider text-[#666666]">
                  <tr>
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">City / Address</th>
                    <th className="py-3 px-4">Last Login</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#666666]">
                        No registered clients yet.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.customerId}>
                        <td className="py-3 px-4 tabular-nums font-medium">{c.customerId}</td>
                        <td className="py-3 px-4">{c.fullName}</td>
                        <td className="py-3 px-4">{c.email}</td>
                        <td className="py-3 px-4 tabular-nums">{c.phone}</td>
                        <td className="py-3 px-4">{c.address}</td>
                        <td className="py-3 px-4 text-[#666666] tabular-nums">
                          {new Date(c.lastLoginAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="heading-tight text-[22px] font-semibold">Orders &amp; Fulfillment</h1>
                <p className="text-[13px] text-[#666666] mt-0.5">
                  Verify payments, update order status, assign courier company &amp; AWB tracking number, and notify clients.
                </p>
              </div>
              <div className="text-[11px] px-3 py-1.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[#666666] self-start">
                Live Courier API:{' '}
                <strong className="text-[#111111]">
                  {Array.isArray(adminStats?.liveTrackingProviders) && adminStats.liveTrackingProviders.length > 0
                    ? adminStats.liveTrackingProviders.join(', ')
                    : 'Not configured (official portal links active)'}
                </strong>
              </div>
            </div>
            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="py-8 text-center text-[#666666] border border-[#E5E5E5] rounded-[2px]">
                  No orders placed yet.
                </p>
              ) : (
                orders
                  .slice()
                  .reverse()
                  .map((o) => {
                    const isDelivered = o.status === 'Delivered';
                    const isConfirmed = o.status === 'Confirmed';
                    const isCancelled = o.status === 'Cancelled';
                    const statusColor = isDelivered || isConfirmed
                      ? 'text-[#16A34A]'
                      : isCancelled
                        ? 'text-[#DC2626]'
                        : 'text-[#D97706]';
                    const totalAmt = o.total ?? o.subtotalUSD ?? 0;
                    const storedCourier = o.courierName || '';
                    const isPresetCourier = !storedCourier || COURIER_NAMES.includes(storedCourier);
                    const draft = orderDrafts[o.orderId] || {
                      courierSelect: isPresetCourier ? storedCourier : '__custom__',
                      courierCustom: isPresetCourier ? '' : storedCourier,
                      trackingNumber: o.trackingNumber || '',
                      trackingUrl: o.trackingUrl || '',
                    };
                    const effectiveCourier =
                      draft.courierSelect === '__custom__' ? draft.courierCustom.trim() : draft.courierSelect;
                    const previewTrackUrl =
                      o.officialTrackingUrl ||
                      getOfficialTrackingUrl(effectiveCourier, draft.trackingNumber, draft.trackingUrl);
                    return (
                      <div
                        key={o.orderId}
                        className="p-4 sm:p-5 border border-[#E5E5E5] bg-white rounded-[2px] space-y-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold tabular-nums">#{o.orderId}</span>
                              <span className={`text-[11px] font-medium uppercase tracking-wider ${statusColor}`}>
                                {o.status}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[#111111]">
                                {o.paymentMethod || 'COD'} · {o.paymentStatus || 'Pending'}
                              </span>
                              <span className="text-[12px] text-[#666666]">
                                {new Date(o.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {(o.customerEmail || o.customerPhone || o.customerName) && (
                              <p className="text-[12px] text-[#666666]">
                                Client: {[o.customerName, o.customerEmail, o.customerPhone].filter(Boolean).join(' · ')}
                              </p>
                            )}
                            {o.shippingAddress && (
                              <p className="text-[12px] text-[#666666]">
                                Ship To: {o.shippingAddress.fullName}, {o.shippingAddress.addressLine},{' '}
                                {o.shippingAddress.city}, {o.shippingAddress.state} — {o.shippingAddress.pinCode}
                              </p>
                            )}
                            {o.upiReference && (
                              <p className="text-[12px] text-[#111111] font-mono">
                                UPI Ref (UTR): {o.upiReference}
                              </p>
                            )}
                            <p className="text-[13px] text-[#111111] pt-1">
                              {(o.items || []).map((i) => `${i.qty}× ${i.title} (${i.size}${i.color ? `, ${i.color}` : ''})`).join(', ')}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#666666] tabular-nums">
                              <span>Subtotal: {formatINR(o.subtotal ?? totalAmt)}</span>
                              {o.discountAmount > 0 && (
                                <span className="text-[#16A34A]">
                                  Discount ({o.discountCode}): -{formatINR(o.discountAmount)}
                                </span>
                              )}
                              <span>Shipping: {o.shippingCharge > 0 ? formatINR(o.shippingCharge) : 'Free'}</span>
                              {o.gstPercent > 0 && (
                                <span>
                                  GST ({o.gstPercent}% {o.gstInclusive !== false ? 'incl.' : 'added'}): {formatINR(o.gstAmount || 0)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col sm:items-end gap-2 shrink-0">
                            <span className="font-semibold tabular-nums text-[17px]">
                              {formatINR(totalAmt)}
                            </span>
                            <div className="flex items-center gap-2 flex-wrap">
                              <select
                                aria-label={`Order status for ${o.orderId}`}
                                value={o.status}
                                onChange={(e) => handleOrderUpdate(o, { status: e.target.value })}
                                className="h-9 px-2.5 border border-[#E5E5E5] rounded-[2px] bg-white text-[12px] font-medium"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label={`Payment status for ${o.orderId}`}
                                value={o.paymentStatus || 'Pending on Delivery'}
                                onChange={(e) => handleOrderUpdate(o, { paymentStatus: e.target.value })}
                                className="h-9 px-2.5 border border-[#E5E5E5] rounded-[2px] bg-white text-[12px]"
                              >
                                {PAYMENT_STATUSES.map((pst) => (
                                  <option key={pst} value={pst}>
                                    {pst}
                                  </option>
                                ))}
                              </select>
                              <a
                                href={buildClientWhatsAppUrl(o)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-3 border border-[#16A34A] text-[#16A34A] hover:bg-[#16A34A] hover:text-white text-[12px] font-medium rounded-[2px] inline-flex items-center gap-1.5"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                            <select
                              aria-label={`Courier company for ${o.orderId}`}
                              value={draft.courierSelect}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [o.orderId]: { ...draft, courierSelect: e.target.value },
                                }))
                              }
                              className="h-9 px-2.5 border border-[#E5E5E5] rounded-[2px] bg-white text-[12px]"
                            >
                              <option value="">Select Courier Company</option>
                              {COURIER_NAMES.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                              <option value="__custom__">Other / Custom Courier</option>
                            </select>

                            {draft.courierSelect === '__custom__' && (
                              <input
                                type="text"
                                placeholder="Enter courier name"
                                value={draft.courierCustom}
                                onChange={(e) =>
                                  setOrderDrafts((prev) => ({
                                    ...prev,
                                    [o.orderId]: { ...draft, courierCustom: e.target.value },
                                  }))
                                }
                                className="h-9 px-3 border border-[#E5E5E5] rounded-[2px] text-[12px]"
                              />
                            )}

                            <input
                              type="text"
                              placeholder="Actual AWB tracking number"
                              value={draft.trackingNumber}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [o.orderId]: { ...draft, trackingNumber: e.target.value },
                                }))
                              }
                              className="h-9 px-3 border border-[#E5E5E5] rounded-[2px] text-[12px] font-mono"
                            />

                            <input
                              type="url"
                              placeholder="Custom official URL (optional)"
                              value={draft.trackingUrl}
                              onChange={(e) =>
                                setOrderDrafts((prev) => ({
                                  ...prev,
                                  [o.orderId]: { ...draft, trackingUrl: e.target.value },
                                }))
                              }
                              className="h-9 px-3 border border-[#E5E5E5] rounded-[2px] text-[12px]"
                            />

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={updatingOrderId === o.orderId}
                                onClick={() =>
                                  handleOrderUpdate(o, {
                                    courierName: effectiveCourier,
                                    trackingNumber: draft.trackingNumber,
                                    trackingUrl: draft.trackingUrl,
                                  })
                                }
                                className="flex-1 h-9 px-3.5 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[12px] font-medium rounded-[2px] shrink-0"
                              >
                                {updatingOrderId === o.orderId ? 'Saving...' : 'Save Tracking'}
                              </button>
                              {previewTrackUrl && (
                                <a
                                  href={previewTrackUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open official courier tracking link"
                                  className="h-9 px-2.5 border border-[#E5E5E5] hover:border-[#111111] rounded-[2px] inline-flex items-center justify-center shrink-0"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                          {(o.trackingUpdatedAt || o.shippedAt) && (
                            <p className="text-[11px] text-[#666666] tabular-nums">
                              {o.shippedAt
                                ? `Shipped: ${new Date(o.shippedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} · `
                                : ''}
                              {o.trackingUpdatedAt
                                ? `Tracking last saved: ${new Date(o.trackingUpdatedAt).toLocaleString('en-IN')}`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </section>
        )}

        {/* Uploaded Photos Tab */}
        {activeTab === 'uploads' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="heading-tight text-[22px] font-semibold">Uploaded Photos</h1>
                <p className="text-[13px] text-[#666666] mt-0.5">
                  Storage: <strong>{storageInfo.label}</strong>. JPG, JPEG, PNG, and WebP up to 5 MB.
                </p>
              </div>
              <label className="h-11 px-5 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px] inline-flex items-center gap-2 cursor-pointer self-start">
                <Upload className="w-4 h-4" />
                <span>Upload Photo(s)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleDirectLibraryUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {!storageInfo.persistent && (
              <div className="p-3.5 bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-[12px] rounded-[2px]">
                Warning: Serverless /tmp storage is temporary. Set Cloudinary environment variables for permanent cloud uploads.
              </div>
            )}
            {uploads.length === 0 ? (
              <p className="py-12 text-center text-[#666666] border border-[#E5E5E5] rounded-[2px]">
                No uploaded photos yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {uploads.map((u) => (
                  <div
                    key={u.url}
                    className="border border-[#E5E5E5] rounded-[2px] bg-white overflow-hidden flex flex-col"
                  >
                    <div className="relative bg-[#F7F7F7]">
                      <img src={u.url} alt={u.filename} className="aspect-[3/4] w-full object-cover" />
                      <span
                        className={`absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider rounded-[2px] ${
                          u.inUse ? 'bg-[#111111] text-white' : 'bg-white/95 border border-[#E5E5E5] text-[#666666]'
                        }`}
                      >
                        {u.inUse ? 'In Use' : 'Unused'}
                      </span>
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <p className="text-[12px] font-medium text-[#111111] truncate" title={u.filename}>
                          {u.filename}
                        </p>
                        <p className="text-[11px] text-[#666666] tabular-nums">{u.sizeKB} KB</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(u.url);
                              toast('Photo URL copied');
                            } catch {
                              toast('Could not copy automatically — URL: ' + u.url);
                            }
                          }}
                          className="flex-1 h-8 border border-[#E5E5E5] hover:border-[#111111] text-[11px] font-medium rounded-[2px]"
                        >
                          Copy URL
                        </button>
                        <button
                          type="button"
                          aria-label="Delete photo"
                          onClick={async () => {
                            const msg = u.inUse
                              ? 'This photo is currently used by a product or site setting. Delete it anyway?'
                              : 'Delete this uploaded photo permanently?';
                            if (!window.confirm(msg)) return;
                            try {
                              await api.deleteUpload(u.url);
                              toast('Uploaded photo deleted');
                              loadAll();
                            } catch (err) {
                              toast(err.message || 'Delete failed');
                            }
                          }}
                          className="w-8 h-8 border border-[#E5E5E5] hover:border-[#DC2626] hover:text-[#DC2626] flex items-center justify-center rounded-[2px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={() => setModalOpen(false)} className="fixed inset-0 bg-black/40" />
          <div className="relative z-10 w-full max-w-2xl bg-white border border-[#E5E5E5] rounded-t-[4px] sm:rounded-[2px] p-4 sm:p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="heading-tight text-[18px] font-semibold">
                {form.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 flex items-center justify-center hover:bg-[#F7F7F7] rounded-[2px]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4 text-[13px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="AB-OUT-013"
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Price (INR ₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] tabular-nums"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[13px] font-medium">
                    <input
                      type="checkbox"
                      checked={form.isNew}
                      onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                      className="w-4 h-4 accent-black"
                    />
                    <span>Mark as New</span>
                  </label>
                </div>
              </div>

              {/* Sale & Discount Customization */}
              <div className="p-3.5 border border-[#E5E5E5] bg-[#F7F7F7] rounded-[2px] space-y-2.5">
                <span className="block text-[12px] font-semibold text-[#111111]">
                  Sale &amp; Discount Customization
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Discount (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="95"
                      placeholder="e.g. 20"
                      value={form.discountPercent}
                      onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] tabular-nums text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Sale Badge Label</label>
                    <input
                      type="text"
                      placeholder="Sale"
                      value={form.saleLabel}
                      onChange={(e) => setForm({ ...form, saleLabel: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] bg-white rounded-[2px] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">Sale Badge Color</label>
                    <div className="flex items-center gap-2 h-10 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px]">
                      <input
                        type="color"
                        value={form.saleColor}
                        onChange={(e) => setForm({ ...form, saleColor: e.target.value })}
                        className="w-7 h-7 border-0 p-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[12px] font-mono text-[#666666] uppercase">
                        {form.saleColor}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] bg-white"
                  >
                    {Array.from(
                      new Set([
                        ...(Array.isArray(settings.categories) && settings.categories.length
                          ? settings.categories
                          : DEFAULT_CATEGORIES),
                        ...(form.category ? [form.category] : []),
                      ])
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] bg-white"
                  >
                    <option>Women</option>
                    <option>Men</option>
                  </select>
                </div>
              </div>

              {(() => {
                const allMenus =
                  settingsForm?.categoryMenus && Object.keys(settingsForm.categoryMenus).length > 0
                    ? settingsForm.categoryMenus
                    : settings.categoryMenus || {};
                const normalizeCols = (arr) =>
                  (Array.isArray(arr) ? arr : [])
                    .map((it) =>
                      typeof it === 'string'
                        ? { label: it.trim(), children: [] }
                        : {
                            label: (it?.label || '').trim(),
                            children: Array.isArray(it?.children)
                              ? it.children.map((c) => String(c || '').trim()).filter(Boolean)
                              : [],
                          }
                    )
                    .filter((c) => c.label);

                const prioritizedCats = Array.from(
                  new Set([
                    form.category,
                    form.gender,
                    ...Object.keys(allMenus),
                  ].filter(Boolean))
                );
                const menuEntries = prioritizedCats
                  .map((catName) => ({ catName, cols: normalizeCols(allMenus[catName]) }))
                  .filter((entry) => entry.cols.length > 0);

                const allKnownValues = new Set(
                  menuEntries.flatMap((e) => e.cols.flatMap((c) => [c.label, ...c.children]))
                );
                const primaryCols = normalizeCols(allMenus[form.category]);

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[12px] font-medium">
                        Dropdown Sub-Category <span className="text-[#666666] font-normal">(Optional)</span>
                      </label>
                      {form.subCategory && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, subCategory: '' })}
                          className="text-[11px] text-[#666666] hover:text-[#111111] underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <select
                      value={form.subCategory}
                      onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                      className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] bg-white text-[13px]"
                    >
                      <option value="">— None —</option>
                      {form.subCategory && !allKnownValues.has(form.subCategory) && (
                        <option value={form.subCategory}>{form.subCategory} (Custom)</option>
                      )}
                      {menuEntries.map(({ catName, cols }) =>
                        cols.map((col, cIdx) => (
                          <optgroup key={`${catName}-${cIdx}`} label={`${catName} · ${col.label}`}>
                            <option value={col.label}>{col.label} (Column Heading)</option>
                            {col.children.map((child, chIdx) => (
                              <option key={chIdx} value={child}>
                                ↳ {child}
                              </option>
                            ))}
                          </optgroup>
                        ))
                      )}
                    </select>

                    {primaryCols.length > 0 ? (
                      <div className="p-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded-[2px] space-y-2">
                        <p className="text-[11px] text-[#666666]">
                          Quick-select from <span className="font-medium text-[#111111]">{form.category}</span> menu:
                        </p>
                        <div className="space-y-1.5">
                          {primaryCols.map((col, cIdx) => {
                            const colSelected = form.subCategory === col.label;
                            return (
                              <div key={cIdx} className="p-2 bg-white border border-[#E5E5E5] rounded-[2px] space-y-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm({ ...form, subCategory: colSelected ? '' : col.label })
                                  }
                                  className={`px-2 py-1 text-[11px] font-semibold rounded-[2px] border transition-colors ${
                                    colSelected
                                      ? 'bg-[#111111] text-white border-[#111111]'
                                      : 'bg-[#FAFAFA] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                                  }`}
                                >
                                  {col.label}
                                </button>
                                {col.children.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pl-2">
                                    {col.children.map((child, chIdx) => {
                                      const childSelected = form.subCategory === child;
                                      return (
                                        <button
                                          key={chIdx}
                                          type="button"
                                          onClick={() =>
                                            setForm({ ...form, subCategory: childSelected ? '' : child })
                                          }
                                          className={`px-2 py-0.5 text-[11px] rounded-[2px] border transition-colors ${
                                            childSelected
                                              ? 'bg-[#111111] text-white border-[#111111]'
                                              : 'bg-white text-[#555555] border-[#E5E5E5] hover:border-[#111111] hover:text-[#111111]'
                                          }`}
                                        >
                                          {child}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#666666]">
                        No dropdown items configured for &ldquo;{form.category}&rdquo; in Website Edit yet.
                      </p>
                    )}
                  </div>
                );
              })()}

              <div>
                <span className="block text-[12px] font-medium mb-1.5">Available Sizes</span>
                <div className="flex flex-wrap gap-2">
                  {ALL_SIZES.map((s) => (
                    <label
                      key={s}
                      className="inline-flex items-center gap-1.5 px-3 h-9 border border-[#E5E5E5] rounded-[2px] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={form.sizes.includes(s)}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            sizes: e.target.checked
                              ? [...prev.sizes, s]
                              : prev.sizes.filter((x) => x !== s),
                          }));
                        }}
                        className="accent-black"
                      />
                      <span>{s}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Color Choices (4 photos per color) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div>
                    <span className="block text-[12px] font-medium">
                      Color Choices &amp; 4 Photos per Color (900 × 1200 px)
                    </span>
                    <span className="text-[11px] text-[#666666]">
                      Pick a color hex to auto-fill the name, and upload up to 4 photos per color.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        colors: [
                          ...prev.colors,
                          { name: 'Camel', hex: '#C2A382', images: ['', '', '', ''] },
                        ],
                      }))
                    }
                    className="h-7 px-2.5 border border-[#E5E5E5] hover:border-[#111111] text-[11px] font-medium rounded-[2px] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Color</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {form.colors.map((c, cIdx) => (
                    <div
                      key={cIdx}
                      className="flex flex-col gap-2 p-2.5 border border-[#E5E5E5] rounded-[2px] bg-[#F7F7F7]"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={c.hex}
                          onChange={(e) => {
                            const hex = e.target.value.toUpperCase();
                            setForm((prev) => ({
                              ...prev,
                              colors: prev.colors.map((item, i) =>
                                i === cIdx ? { ...item, hex, name: getColorNameFromHex(hex) } : item
                              ),
                            }));
                          }}
                          className="w-8 h-8 p-0 border border-[#E5E5E5] rounded-[2px] cursor-pointer bg-white shrink-0"
                        />
                        <input
                          type="text"
                          value={c.hex}
                          maxLength={7}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              colors: prev.colors.map((item, i) => {
                                if (i !== cIdx) return item;
                                return /^#[0-9A-Fa-f]{6}$/.test(val.trim())
                                  ? { ...item, hex: val.trim(), name: getColorNameFromHex(val.trim()) }
                                  : { ...item, hex: val };
                              }),
                            }));
                          }}
                          className="w-24 h-8 px-2 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px] font-mono uppercase shrink-0"
                        />
                        <input
                          type="text"
                          required
                          value={c.name}
                          placeholder="Color name"
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              colors: prev.colors.map((item, i) =>
                                i === cIdx ? { ...item, name: val } : item
                              ),
                            }));
                          }}
                          className="flex-1 min-w-0 h-8 px-2 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px]"
                        />
                        <button
                          type="button"
                          aria-label="Remove color"
                          onClick={() => {
                            if (form.colors.length <= 1) {
                              toast('At least one color is required');
                              return;
                            }
                            setForm((prev) => ({
                              ...prev,
                              colors: prev.colors.filter((_, i) => i !== cIdx),
                            }));
                          }}
                          className="w-8 h-8 flex items-center justify-center text-[#666666] hover:text-[#DC2626] rounded-[2px] shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {[0, 1, 2, 3].map((sIdx) => {
                          const url = c.images?.[sIdx] || '';
                          const isUploading = uploadingSlot === `${cIdx}-${sIdx}`;
                          return (
                            <div key={sIdx} className="flex items-center gap-1.5">
                              {url ? (
                                <img
                                  src={url}
                                  alt={`Color ${cIdx + 1} photo ${sIdx + 1}`}
                                  className="w-6 h-8 object-cover bg-white border border-[#E5E5E5] rounded-[2px] shrink-0"
                                />
                              ) : (
                                <div className="w-6 h-8 bg-white border border-[#E5E5E5] rounded-[2px] shrink-0" />
                              )}
                              <input
                                type="text"
                                value={url}
                                placeholder={`Photo ${sIdx + 1} URL or Upload`}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm((prev) => ({
                                    ...prev,
                                    colors: prev.colors.map((item, i) => {
                                      if (i !== cIdx) return item;
                                      const nextImgs = [...item.images];
                                      nextImgs[sIdx] = val;
                                      return { ...item, images: nextImgs };
                                    }),
                                  }));
                                }}
                                className="flex-1 min-w-0 h-8 px-2 border border-[#E5E5E5] bg-white rounded-[2px] text-[11px]"
                              />
                              <label className={`h-8 px-2 border border-[#E5E5E5] hover:border-[#111111] bg-white rounded-[2px] inline-flex items-center gap-1 cursor-pointer text-[11px] font-medium shrink-0 ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                                <Upload className="w-3 h-3" />
                                <span>{isUploading ? '...' : 'Upload'}</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleColorSlotUpload(cIdx, sIdx, e.target.files?.[0]);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {url && (
                                <button
                                  type="button"
                                  aria-label={`Remove photo ${sIdx + 1}`}
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      colors: prev.colors.map((item, i) => {
                                        if (i !== cIdx) return item;
                                        const nextImgs = [...item.images];
                                        nextImgs[sIdx] = '';
                                        return { ...item, images: nextImgs };
                                      }),
                                    }))
                                  }
                                  className="w-7 h-8 border border-[#E5E5E5] hover:border-[#DC2626] hover:text-[#DC2626] bg-white rounded-[2px] inline-flex items-center justify-center shrink-0"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Fabric &amp; Care</label>
                <input
                  type="text"
                  value={form.fabric}
                  onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                  className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-3 border border-[#E5E5E5] rounded-[2px]"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full h-11 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[13px] font-medium rounded-[2px]"
              >
                {savingProduct ? 'Saving Product...' : 'Save Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="toast-animate fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-[#111111] text-white text-[13px] font-medium rounded-[2px] flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
