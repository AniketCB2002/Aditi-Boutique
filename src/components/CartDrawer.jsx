import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock, Copy, Trash2, MessageCircle, X } from 'lucide-react';
import { api } from '../lib/api';
import {
  INDIAN_STATES,
  buildUpiDeepLink,
  formatINR,
  isValidIndianPhone,
  isValidPinCode,
  normalizeIndianPhone,
} from '../lib/constants';

export default function CartDrawer({
  open,
  cart,
  siteSettings = {},
  activeCustomer = null,
  lastOrderId,
  lastOrderStatus,
  adminWhatsApp = '',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onRequireAuth,
  onTrackOrder,
  onToast,
}) {
  const [step, setStep] = useState('bag');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [shipping, setShipping] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    city: '',
    state: 'West Bengal',
    pinCode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [upiReference, setUpiReference] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const freeShippingThreshold = Math.max(0, Number(siteSettings.freeShippingThresholdUSD ?? 2500));
  const flatShipping = Math.max(0, Math.round(Number(siteSettings.shippingChargeINR ?? 149)));
  const gstPercent = Math.min(28, Math.max(0, Number(siteSettings.gstPercent ?? 5)));
  const gstInclusive = siteSettings.gstInclusive !== false;
  const codEnabled = siteSettings.codEnabled !== false;
  const upiId = String(siteSettings.upiId || '').trim();
  const upiEnabled = Boolean(upiId);
  const upiMerchantName = siteSettings.upiMerchantName || siteSettings.brandName || 'Aditi Boutique';

  useEffect(() => {
    if (!open) {
      setStep('bag');
      setCheckoutError('');
      return;
    }
    if (activeCustomer) {
      setShipping((prev) => ({
        ...prev,
        fullName: prev.fullName || activeCustomer.fullName || '',
        phone: prev.phone || normalizeIndianPhone(activeCustomer.phone || ''),
        addressLine: prev.addressLine || activeCustomer.address || '',
      }));
    }
    if (!codEnabled && upiEnabled) {
      setPaymentMethod('UPI');
    } else if (codEnabled && !upiEnabled) {
      setPaymentMethod('COD');
    }
  }, [open, activeCustomer, codEnabled, upiEnabled]);

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);

  // Re-validate coupon if subtotal drops below minOrder or cart empties
  useEffect(() => {
    if (appliedCoupon && subtotal === 0) {
      setAppliedCoupon(null);
      return;
    }
    if (appliedCoupon && subtotal < Number(appliedCoupon.minOrder || 0)) {
      setAppliedCoupon(null);
      setCouponError(`Coupon removed — minimum order ${formatINR(appliedCoupon.minOrder)}.`);
    }
  }, [subtotal, appliedCoupon]);

  if (!open) return null;

  const discountAmount = appliedCoupon
    ? appliedCoupon.type === 'flat'
      ? Math.min(subtotal, Math.round(Number(appliedCoupon.value || 0)))
      : Math.min(subtotal, Math.round((subtotal * Number(appliedCoupon.value || 0)) / 100))
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const progress = freeShippingThreshold > 0
    ? Math.min(100, Math.round((discountedSubtotal / freeShippingThreshold) * 100))
    : 100;
  const remaining = Math.max(0, freeShippingThreshold - discountedSubtotal);
  const shippingCharge = discountedSubtotal === 0 || remaining === 0 ? 0 : flatShipping;
  const gstAmount =
    gstPercent <= 0
      ? 0
      : gstInclusive
        ? Math.round((discountedSubtotal * gstPercent) / (100 + gstPercent))
        : Math.round((discountedSubtotal * gstPercent) / 100);
  const total = gstInclusive
    ? discountedSubtotal + shippingCharge
    : discountedSubtotal + gstAmount + shippingCharge;

  const cleanWa = adminWhatsApp.replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `Hello Aditi Boutique, I placed Order #${lastOrderId}. Please confirm my order.`
  );
  const waHref = cleanWa ? `https://wa.me/${cleanWa}?text=${waText}` : `https://wa.me/?text=${waText}`;
  const upiHref = upiEnabled
    ? buildUpiDeepLink({
        upiId,
        merchantName: upiMerchantName,
        amount: total,
        note: `Aditi Boutique Order`,
      })
    : '';

  async function handleApplyCoupon(e) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Enter a coupon code.');
      return;
    }
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await api.validateCoupon(code, subtotal);
      const meta = res.coupon;
      setAppliedCoupon(
        meta
          ? {
              code: meta.code,
              type: meta.type,
              value: meta.value,
              minOrder: meta.minOrder || 0,
            }
          : {
              code: res.discountCode,
              type: 'flat',
              value: res.discountAmount,
              minOrder: 0,
            }
      );
      setCouponInput('');
      onToast?.(`Coupon ${res.discountCode} applied`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  }

  function handleProceedToCheckout() {
    if (!cart.length) return;
    if (!activeCustomer) {
      onRequireAuth?.();
      return;
    }
    if (!codEnabled && !upiEnabled) {
      setCheckoutError('No payment method is currently enabled by the store.');
      return;
    }
    setCheckoutError('');
    setStep('checkout');
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    setCheckoutError('');
    if (!activeCustomer) {
      onRequireAuth?.();
      return;
    }
    if (!shipping.fullName.trim()) {
      setCheckoutError('Please enter recipient full name.');
      return;
    }
    if (!isValidIndianPhone(shipping.phone)) {
      setCheckoutError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (shipping.addressLine.trim().length < 5) {
      setCheckoutError('Please enter your complete street address.');
      return;
    }
    if (!shipping.city.trim() || !shipping.state.trim()) {
      setCheckoutError('City and State are required.');
      return;
    }
    if (!isValidPinCode(shipping.pinCode)) {
      setCheckoutError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (paymentMethod === 'COD' && !codEnabled) {
      setCheckoutError('Cash on Delivery is disabled.');
      return;
    }
    if (paymentMethod === 'UPI' && !upiEnabled) {
      setCheckoutError('UPI is not configured yet.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onPlaceOrder({
        shippingAddress: {
          fullName: shipping.fullName.trim(),
          phone: normalizeIndianPhone(shipping.phone),
          addressLine: shipping.addressLine.trim(),
          city: shipping.city.trim(),
          state: shipping.state.trim(),
          pinCode: shipping.pinCode.trim(),
        },
        paymentMethod,
        upiReference: paymentMethod === 'UPI' ? upiReference.trim() : '',
        couponCode: appliedCoupon?.code || '',
      });
      if (ok) {
        setAppliedCoupon(null);
        setCouponInput('');
        setUpiReference('');
        setStep('bag');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Shopping Bag" className="fixed inset-0 z-50">
      <div onClick={onClose} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div className="fixed top-0 right-0 bottom-0 w-full max-w-[440px] bg-white border-l border-[#E5E5E5] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E5E5E5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                aria-label="Back to bag"
                onClick={() => setStep('bag')}
                className="w-8 h-8 -ml-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="heading-tight text-[18px] font-semibold text-[#111111]">
              {step === 'checkout' ? 'Checkout' : 'Shopping Bag'}
            </h2>
            {step === 'bag' && (
              <span className="text-[13px] text-[#666666] tabular-nums">({totalCount})</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 -mr-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        </div>

        {step === 'bag' && (
          <>
            <div className="px-6 py-3 bg-[#F7F7F7] border-b border-[#E5E5E5]">
              <p className="text-[12px] text-[#111111] mb-2">
                {remaining > 0 ? (
                  <>
                    Add <strong className="font-semibold">{formatINR(remaining)}</strong> more for complimentary express shipping.
                  </>
                ) : (
                  <span className="text-[#16A34A] font-medium">You have unlocked complimentary express shipping.</span>
                )}
              </p>
              <div className="w-full h-1 bg-[#E5E5E5] rounded-full overflow-hidden">
                <div className="h-full bg-[#000000] editorial-transition" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {lastOrderId && (
                <div
                  className={`p-3.5 bg-[#F7F7F7] border rounded-[2px] flex items-start gap-3 ${
                    lastOrderStatus === 'Confirmed' || lastOrderStatus === 'Delivered'
                      ? 'border-[#16A34A]'
                      : lastOrderStatus === 'Cancelled'
                        ? 'border-[#DC2626]'
                        : 'border-[#D97706]'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      lastOrderStatus === 'Confirmed' || lastOrderStatus === 'Delivered'
                        ? 'bg-[#16A34A] text-white'
                        : lastOrderStatus === 'Cancelled'
                          ? 'bg-[#DC2626] text-white'
                          : 'border border-[#D97706] text-[#D97706]'
                    }`}
                  >
                    {lastOrderStatus === 'Confirmed' || lastOrderStatus === 'Delivered' ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                    ) : lastOrderStatus === 'Cancelled' ? (
                      <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                    ) : (
                      <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-[#111111]">
                      Order #{lastOrderId} — {lastOrderStatus}
                    </p>
                    <p className="text-[12px] text-[#666666] mt-0.5">
                      {lastOrderStatus === 'Delivered'
                        ? 'Your order has been delivered. Thank you for shopping with Aditi Boutique.'
                        : lastOrderStatus === 'Confirmed'
                          ? 'Confirmed by Aditi Boutique. Your dispatch is being prepared.'
                          : lastOrderStatus === 'Cancelled'
                            ? 'This order was cancelled and stock has been released.'
                            : 'Order saved. Status updates automatically as Aditi Boutique processes it.'}
                    </p>
                    <div className="mt-2 flex items-center gap-4 flex-wrap">
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#16A34A] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Message on WhatsApp</span>
                      </a>
                      {onTrackOrder && (
                        <button
                          type="button"
                          onClick={() => onTrackOrder(lastOrderId)}
                          className="text-[12px] font-medium text-[#111111] underline underline-offset-4"
                        >
                          Track My Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {cart.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-[15px] font-medium text-[#111111]">Your shopping bag is empty.</p>
                  <p className="text-[13px] text-[#666666] mt-1">Explore our seasonal pieces and add them to your bag.</p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 h-11 px-6 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium rounded-[2px]"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => {
                  const maxStock = Math.max(0, Math.floor(Number(item.product.stock ?? 0)));
                  return (
                    <div key={item.key} className="flex gap-4 pb-5 border-b border-[#E5E5E5] last:border-b-0">
                      <img
                        src={item.product.primaryImage}
                        alt={item.product.title}
                        className="w-20 aspect-[3/4] object-cover bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[14px] font-medium text-[#111111] leading-snug">{item.product.title}</h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.key)}
                              aria-label={`Remove ${item.product.title}`}
                              className="text-[#666666] hover:text-[#DC2626] p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-[12px] text-[#666666] mt-0.5">
                            {item.color} · Size {item.size}
                          </p>
                          {maxStock <= 5 && (
                            <p className="text-[11px] text-[#D97706] mt-0.5">
                              {maxStock <= 0 ? 'Out of stock' : `Only ${maxStock} in stock`}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#E5E5E5] rounded-[2px]">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7]"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-[13px] tabular-nums">{item.qty}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={item.qty >= maxStock}
                              onClick={() => onUpdateQty(item.key, 1)}
                              className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-[14px] font-medium tabular-nums">
                            {formatINR(item.product.price * item.qty)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#E5E5E5] bg-white space-y-3.5">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code (optional)"
                    aria-label="Coupon code"
                    className="flex-1 h-9 px-3 border border-[#E5E5E5] rounded-[2px] text-[12px] uppercase font-mono focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="h-9 px-3.5 border border-[#111111] hover:bg-[#111111] hover:text-white text-[12px] font-medium rounded-[2px] editorial-transition"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </form>
                {couponError && <p className="text-[11px] text-[#DC2626]">{couponError}</p>}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-[12px] text-[#16A34A]">
                    <span>Code <strong>{appliedCoupon.code}</strong> applied</span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="text-[#666666] hover:text-[#111111] underline"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1 text-[13px] pt-1 border-t border-[#F0F0F0]">
                  <div className="flex justify-between text-[#666666]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Discount</span>
                      <span className="tabular-nums">-{formatINR(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#666666]">
                    <span>Shipping</span>
                    <span className="tabular-nums">{shippingCharge === 0 ? 'Complimentary' : formatINR(shippingCharge)}</span>
                  </div>
                  {gstPercent > 0 && (
                    <div className="flex justify-between text-[#666666] text-[12px]">
                      <span>GST ({gstPercent}% {gstInclusive ? 'incl.' : 'added'})</span>
                      <span className="tabular-nums">{formatINR(gstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[15px] font-semibold text-[#111111] pt-1.5 border-t border-[#E5E5E5]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatINR(total)}</span>
                  </div>
                </div>
                {checkoutError && <p className="text-[12px] text-[#DC2626]">{checkoutError}</p>}
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full h-12 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-[13px]">
              {checkoutError && (
                <p className="px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[12px] rounded-[2px]">
                  {checkoutError}
                </p>
              )}

              <div className="space-y-3">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111]">
                  Shipping Address (India)
                </h3>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Recipient Full Name</label>
                  <input
                    type="text"
                    required
                    value={shipping.fullName}
                    onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                    placeholder="Full name"
                    className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">10-Digit Mobile Number (+91)</label>
                  <input
                    type="tel"
                    required
                    value={shipping.phone}
                    onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] tabular-nums focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">Street Address / Flat / Landmark</label>
                  <textarea
                    required
                    rows={2}
                    value={shipping.addressLine}
                    onChange={(e) => setShipping({ ...shipping, addressLine: e.target.value })}
                    placeholder="House no., street, area, landmark"
                    className="w-full p-2.5 border border-[#E5E5E5] rounded-[2px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={shipping.city}
                      onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                      placeholder="Kolkata"
                      className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">PIN Code</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={shipping.pinCode}
                      onChange={(e) => setShipping({ ...shipping, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      placeholder="700001"
                      className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] tabular-nums focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium mb-1">State</label>
                  <select
                    value={shipping.state}
                    onChange={(e) => setShipping({ ...shipping, state: e.target.value })}
                    className="w-full h-10 px-3 border border-[#E5E5E5] rounded-[2px] bg-white focus:border-[#111111] focus:outline-none"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E5E5] space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111]">
                  Payment Method
                </h3>
                {codEnabled && (
                  <label
                    className={`flex items-start gap-2.5 p-3 border rounded-[2px] cursor-pointer ${
                      paymentMethod === 'COD' ? 'border-[#111111] bg-[#F7F7F7]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                      className="mt-0.5 accent-black"
                    />
                    <div>
                      <span className="font-medium text-[#111111]">Cash on Delivery (COD)</span>
                      <p className="text-[11px] text-[#666666]">Pay in cash or UPI upon delivery.</p>
                    </div>
                  </label>
                )}

                {upiEnabled ? (
                  <div
                    className={`p-3 border rounded-[2px] space-y-2.5 ${
                      paymentMethod === 'UPI' ? 'border-[#111111] bg-[#F7F7F7]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'UPI'}
                        onChange={() => setPaymentMethod('UPI')}
                        className="mt-0.5 accent-black"
                      />
                      <div>
                        <span className="font-medium text-[#111111]">UPI Payment</span>
                        <p className="text-[11px] text-[#666666]">
                          Pay to <strong className="font-mono text-[#111111]">{upiId}</strong> and enter your UTR reference for admin verification.
                        </p>
                      </div>
                    </label>
                    {paymentMethod === 'UPI' && (
                      <div className="pl-6 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <a
                            href={upiHref}
                            className="h-8 px-3 bg-[#111111] text-white text-[11px] font-medium rounded-[2px] inline-flex items-center"
                          >
                            Pay {formatINR(total)} via UPI App
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(upiId);
                                onToast?.('UPI ID copied');
                              } catch {
                                onToast?.(upiId);
                              }
                            }}
                            className="h-8 px-2.5 border border-[#E5E5E5] bg-white text-[11px] font-medium rounded-[2px] inline-flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy UPI ID</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={upiReference}
                          onChange={(e) => setUpiReference(e.target.value)}
                          placeholder="UPI Transaction / UTR Reference (optional)"
                          className="w-full h-9 px-2.5 border border-[#E5E5E5] bg-white rounded-[2px] text-[12px] font-mono"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#666666]">
                    Online UPI payments will appear here once configured in Studio CMS.
                  </p>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-[#E5E5E5] bg-white space-y-3">
              <div className="flex justify-between text-[14px] font-semibold text-[#111111]">
                <span>Order Total ({totalCount} item{totalCount === 1 ? '' : 's'})</span>
                <span className="tabular-nums">{formatINR(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
              >
                {submitting ? 'Placing Order...' : `Place Order — ${formatINR(total)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
