export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const COLOR_FILTERS = [
  { name: 'Obsidian', hex: '#111111' },
  { name: 'Camel', hex: '#C2A382' },
  { name: 'Ivory', hex: '#F2EFE9' },
  { name: 'Charcoal', hex: '#373737' },
  { name: 'Olive', hex: '#555D47' },
  { name: 'Indigo', hex: '#1E293B' },
];

export const NAMED_COLORS = [
  { name: 'Obsidian', hex: '#111111' },
  { name: 'Crisp White', hex: '#FFFFFF' },
  { name: 'Ivory', hex: '#F2EFE9' },
  { name: 'Oatmeal', hex: '#E5DEC9' },
  { name: 'Sand', hex: '#D8CBB8' },
  { name: 'Camel', hex: '#C2A382' },
  { name: 'Stone', hex: '#D6D3CD' },
  { name: 'Charcoal', hex: '#373737' },
  { name: 'Slate', hex: '#4B5563' },
  { name: 'Olive', hex: '#555D47' },
  { name: 'Indigo', hex: '#1E293B' },
  { name: 'Burgundy', hex: '#5C1F26' },
  { name: 'Crimson', hex: '#DC2626' },
  { name: 'Sage', hex: '#9CAF88' },
  { name: 'Navy', hex: '#1E3A8A' },
  { name: 'Espresso', hex: '#3E2723' },
  { name: 'Blush', hex: '#E8C5C0' },
  { name: 'Terracotta', hex: '#C05A3C' },
];

export const ORDER_STATUSES = [
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Pending Confirmation',
];

export const PAYMENT_STATUSES = [
  'Pending on Delivery',
  'Pending UPI Verification',
  'Paid',
  'Refunded',
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  const mime = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  const extOk = /\.(jpe?g|png|webp)$/.test(name);
  if (!ALLOWED_IMAGE_MIME.includes(mime) && !extOk) {
    return 'Only JPG, JPEG, PNG, and WebP images are supported.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 5 MB or smaller.';
  }
  return '';
}

export function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isValidIndianPhone(raw) {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone(raw));
}

export function isValidPinCode(raw) {
  return /^[1-9]\d{5}$/.test(String(raw || '').trim());
}

export function isValidUpiId(raw) {
  const val = String(raw || '').trim();
  return !val || /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(val);
}

export function buildUpiDeepLink({ upiId, merchantName = 'Aditi Boutique', amount, note = 'Aditi Boutique Order' }) {
  if (!upiId) return '';
  const params = new URLSearchParams({
    pa: upiId,
    pn: merchantName,
    am: String(Math.max(1, Math.round(Number(amount || 0)))),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export function formatINR(amount) {
  const rounded = Math.round(Number(amount) || 0);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function getProductColorPhotos(product, colorIdx = 0) {
  const colors = Array.isArray(product?.colors) ? product.colors : [];
  const chosenColor = colors[colorIdx] || colors[0] || {};
  const colorImgs = Array.isArray(chosenColor.images) ? chosenColor.images.filter(Boolean) : [];
  if (colorImgs.length > 0) return colorImgs;
  const primary = chosenColor.image || product?.primaryImage;
  const secondary = chosenColor.secondaryImage || (chosenColor.image ? chosenColor.image : product?.secondaryImage);
  const extras = Array.isArray(product?.galleryImages) ? product.galleryImages.filter(Boolean) : [];
  return [primary, secondary, ...extras].filter(Boolean);
}

export function getColorNameFromHex(hex) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return 'Custom';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  let best = NAMED_COLORS[0];
  let minDist = Infinity;
  for (const item of NAMED_COLORS) {
    const ir = parseInt(item.hex.slice(1, 3), 16);
    const ig = parseInt(item.hex.slice(3, 5), 16);
    const ib = parseInt(item.hex.slice(5, 7), 16);
    const dist = (r - ir) ** 2 + (g - ig) ** 2 + (b - ib) ** 2;
    if (dist < minDist) {
      minDist = dist;
      best = item;
    }
  }
  return best.name;
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function fileToProductDataUrl(file, targetW = 900, targetH = 1200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const rawUrl = reader.result;
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) return resolve(rawUrl);
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#F7F7F7';
        ctx.fillRect(0, 0, targetW, targetH);

        const srcRatio = img.naturalWidth / img.naturalHeight;
        const dstRatio = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (srcRatio > dstRatio) {
          sw = img.naturalHeight * dstRatio;
          sx = (img.naturalWidth - sw) / 2;
        } else if (srcRatio < dstRatio) {
          sh = img.naturalWidth / dstRatio;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
