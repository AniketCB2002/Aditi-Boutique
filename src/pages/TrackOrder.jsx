import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Package,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, isValidIndianPhone, normalizeIndianPhone } from '../lib/constants';
import {
  TRACKING_MILESTONES,
  findCourierProvider,
  getMilestoneIndex,
  getMilestoneTimestamp,
  getOfficialTrackingUrl,
} from '../lib/couriers';

function getInitialQuery() {
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      orderId: (params.get('orderId') || '').trim().toUpperCase(),
      phone: normalizeIndianPhone(params.get('phone') || ''),
    };
  } catch {
    return { orderId: '', phone: '' };
  }
}

export default function TrackOrder({ onNavigateStorefront }) {
  const initial = getInitialQuery();
  const [siteSettings, setSiteSettings] = useState({});
  const [orderIdInput, setOrderIdInput] = useState(initial.orderId);
  const [phoneInput, setPhoneInput] = useState(initial.phone);
  const [activeLookup, setActiveLookup] = useState(
    initial.orderId && isValidIndianPhone(initial.phone)
      ? { orderId: initial.orderId, phone: initial.phone }
      : null
  );

  const [order, setOrder] = useState(null);
  const [liveTracking, setLiveTracking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copiedMsg, setCopiedMsg] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const autoSearchRan = useRef(false);

  useEffect(() => {
    document.title = 'Track My Order — Aditi Boutique';
    api.getSettings()
      .then((s) => {
        setSiteSettings(s || {});
        if (s?.brandName) {
          document.title = `Track My Order — ${s.brandName}`;
        }
      })
      .catch(() => {});
  }, []);

  const fetchTracking = useCallback(async (oid, phone, silent = false) => {
    if (silent) setRefreshing(true);
    else {
      setLoading(true);
      setError('');
    }
    try {
      const res = await api.trackOrder(oid, phone);
      setOrder(res.order || null);
      setLiveTracking(res.liveTracking || null);
      setLastSyncedAt(new Date());
      setError('');
    } catch (err) {
      if (!silent) {
        setOrder(null);
        setLiveTracking(null);
        setError(err.message || 'No order found matching that Order ID and registered phone number.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Auto-run lookup if URL arrived with ?orderId=...&phone=...
  useEffect(() => {
    if (autoSearchRan.current) return;
    if (activeLookup) {
      autoSearchRan.current = true;
      fetchTracking(activeLookup.orderId, activeLookup.phone, false);
    }
  }, [activeLookup, fetchTracking]);

  // Auto-refresh every 5 seconds while order is active so admin updates appear automatically
  useEffect(() => {
    if (!activeLookup || !order) return undefined;
    if (order.status === 'Delivered' || order.status === 'Cancelled') return undefined;
    const timer = setInterval(() => {
      fetchTracking(activeLookup.orderId, activeLookup.phone, true);
    }, 5000);
    return () => clearInterval(timer);
  }, [activeLookup, order, fetchTracking]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanId = orderIdInput.trim().toUpperCase();
    const cleanPhone = normalizeIndianPhone(phoneInput);
    if (!cleanId) {
      setError('Please enter your Order ID (for example AB-762450).');
      return;
    }
    if (!isValidIndianPhone(cleanPhone)) {
      setError('Please enter your valid 10-digit registered Indian mobile number.');
      return;
    }
    setActiveLookup({ orderId: cleanId, phone: cleanPhone });
    try {
      const qs = new URLSearchParams({ orderId: cleanId, phone: cleanPhone });
      window.history.replaceState({}, '', `/track-order?${qs.toString()}`);
    } catch {}
    fetchTracking(cleanId, cleanPhone, false);
  }

  async function handleCopyAwb() {
    if (!order?.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(order.trackingNumber);
      setCopiedMsg('AWB copied');
    } catch {
      setCopiedMsg(order.trackingNumber);
    }
    setTimeout(() => setCopiedMsg(''), 2200);
  }

  const brandName = siteSettings.brandName || 'Aditi Boutique';
  const logoSrc = siteSettings.logoUrl
    ? siteSettings.logoUrl.startsWith('Assets/')
      ? `/${siteSettings.logoUrl}`
      : siteSettings.logoUrl
    : '/Assets/Brand Logo.png';

  const isCancelled = order?.status === 'Cancelled';
  const activeMilestoneIdx = order ? getMilestoneIndex(order.status) : -1;
  const officialUrl = order
    ? order.officialTrackingUrl || getOfficialTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl)
    : '';
  const courierMeta = order ? findCourierProvider(order.courierName) : null;
  const statusHistory = Array.isArray(order?.statusHistory) ? order.statusHistory : [];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Minimalist Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E5E5] h-16 sm:h-[72px]">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-16 grid grid-cols-3 items-center">
          <div className="flex items-center">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigateStorefront) {
                  e.preventDefault();
                  onNavigateStorefront();
                }
              }}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-[#111111] hover:text-[#666666] editorial-transition"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
              <span className="hidden sm:inline">Back to Boutique</span>
              <span className="sm:hidden">Shop</span>
            </a>
          </div>
          <div className="flex justify-center">
            <a
              href="/"
              aria-label={`${brandName} Home`}
              onClick={(e) => {
                if (onNavigateStorefront) {
                  e.preventDefault();
                  onNavigateStorefront();
                }
              }}
              className="inline-flex items-center justify-center shrink-0"
            >
              <img
                src={logoSrc}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/Assets/Brand Logo.png';
                }}
                alt={brandName}
                className="h-12 sm:h-14 w-auto max-w-[140px] object-contain"
              />
            </a>
          </div>
          <div className="flex justify-end">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#666666] hidden sm:inline">
              Track Order
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Heading */}
        <div className="text-center space-y-2.5 max-w-xl mx-auto">
          <span className="inline-flex items-center px-2.5 py-1 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[11px] font-medium uppercase tracking-[0.14em] text-[#666666]">
            Order Concierge
          </span>
          <h1 className="heading-tight text-[28px] sm:text-[38px] font-medium tracking-[-0.03em] text-[#111111]">
            Track My Order
          </h1>
          <p className="text-[14px] text-[#666666] leading-relaxed">
            Enter your unique Order ID and registered mobile number to check your latest fulfillment status, courier partner, and AWB tracking details.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5E5E5] rounded-[2px] p-5 sm:p-7 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-order-id" className="block text-[12px] font-medium text-[#111111] mb-1.5">
                Order ID
              </label>
              <input
                id="track-order-id"
                type="text"
                required
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value.toUpperCase())}
                placeholder="AB-762450"
                className="w-full h-12 px-3.5 border border-[#E5E5E5] rounded-[2px] text-[14px] uppercase font-mono tracking-wide focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="track-order-phone" className="block text-[12px] font-medium text-[#111111] mb-1.5">
                Registered Phone Number (+91)
              </label>
              <input
                id="track-order-phone"
                type="tel"
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="9876543210"
                className="w-full h-12 px-3.5 border border-[#E5E5E5] rounded-[2px] text-[14px] tabular-nums focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px] rounded-[2px]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto h-12 px-8 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] inline-flex items-center justify-center gap-2 editorial-transition"
          >
            <Search className="w-4 h-4" strokeWidth={1.6} />
            <span>{loading ? 'Searching Order...' : 'Track Order'}</span>
          </button>
        </form>

        {/* Tracking Result */}
        {order && (
          <div className="space-y-6">
            {/* Summary Banner */}
            <section className="border border-[#E5E5E5] rounded-[2px] bg-white overflow-hidden">
              <div className="p-5 sm:p-7 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAFAFA]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="heading-tight text-[20px] sm:text-[22px] font-semibold tabular-nums">
                      Order #{order.orderId}
                    </h2>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[0.1em] px-2.5 py-0.5 rounded-[2px] border ${
                        isCancelled
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                          : order.status === 'Delivered' || order.status === 'Confirmed'
                            ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                            : 'bg-white border-[#E5E5E5] text-[#111111]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#666666] tabular-nums">
                    Placed {new Date(order.createdAt).toLocaleString('en-IN')}
                    {order.trackingUpdatedAt
                      ? ` · Updated ${new Date(order.trackingUpdatedAt).toLocaleString('en-IN')}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                    <span className="text-[11px] text-[#666666] hidden md:inline">
                      Auto-syncs every 5s
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => activeLookup && fetchTracking(activeLookup.orderId, activeLookup.phone, true)}
                    disabled={refreshing}
                    className="h-9 px-3.5 border border-[#E5E5E5] hover:border-[#111111] bg-white text-[12px] font-medium rounded-[2px] inline-flex items-center gap-1.5 editorial-transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                    <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
                  </button>
                </div>
              </div>

              {/* Status Stepper */}
              <div className="p-5 sm:p-7 border-b border-[#E5E5E5]">
                {order.status === 'Pending Confirmation' && (
                  <p className="text-[12px] text-[#D97706] mb-4 font-medium">
                    Your order has been received and is awaiting confirmation from Aditi Boutique.
                  </p>
                )}

                {isCancelled ? (
                  <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-[2px] flex items-center gap-3 text-[#DC2626] text-[13px]">
                    <X className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-semibold">This order was cancelled.</p>
                      <p className="text-[12px] text-[#7F1D1D] mt-0.5">
                        Please contact Aditi Boutique support if you have any questions regarding this order.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 sm:gap-2">
                    {TRACKING_MILESTONES.map((step, idx) => {
                      const done = activeMilestoneIdx >= idx;
                      const current = activeMilestoneIdx === idx;
                      const ts = getMilestoneTimestamp(order, step);
                      return (
                        <div key={step} className="flex sm:flex-col items-start sm:items-center gap-3 sm:gap-2 text-left sm:text-center relative">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border editorial-transition ${
                              current
                                ? 'bg-[#000000] border-[#000000] text-white ring-2 ring-[#111111] ring-offset-2'
                                : done
                                  ? 'bg-[#000000] border-[#000000] text-white'
                                  : 'bg-white border-[#E5E5E5] text-[#999999]'
                            }`}
                          >
                            {done ? (
                              <Check className="w-4 h-4" strokeWidth={2.2} />
                            ) : (
                              <Clock className="w-3.5 h-3.5" strokeWidth={1.8} />
                            )}
                          </div>
                          <div>
                            <p
                              className={`text-[12px] leading-snug ${
                                current
                                  ? 'font-semibold text-[#111111]'
                                  : done
                                    ? 'font-medium text-[#111111]'
                                    : 'text-[#666666]'
                              }`}
                            >
                              {step}
                            </p>
                            {current && (
                              <span className="inline-block mt-0.5 text-[9px] uppercase tracking-[0.12em] font-semibold text-[#111111]">
                                Current
                              </span>
                            )}
                            {ts && (
                              <p className="text-[10px] text-[#666666] tabular-nums mt-0.5">
                                {new Date(ts).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Courier & AWB Shipment Block */}
              <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-7 space-y-3">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#666666]">
                    <Truck className="w-4 h-4 text-[#111111]" strokeWidth={1.6} />
                    <span>Shipment Details</span>
                  </div>

                  {order.courierName || order.trackingNumber || order.shippedAt ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px]">
                        <span className="block text-[11px] uppercase tracking-wider text-[#666666]">
                          Courier Company
                        </span>
                        <span className="block text-[14px] font-semibold text-[#111111] mt-1">
                          {order.courierName || 'Not assigned'}
                        </span>
                      </div>
                      <div className="p-3.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-wider text-[#666666]">
                            AWB / Tracking No.
                          </span>
                          <span className="block text-[13px] font-mono font-semibold text-[#111111] mt-1 truncate">
                            {order.trackingNumber || 'Pending'}
                          </span>
                        </div>
                        {order.trackingNumber && (
                          <button
                            type="button"
                            onClick={handleCopyAwb}
                            aria-label="Copy AWB number"
                            className="h-8 px-2 border border-[#E5E5E5] hover:border-[#111111] bg-white rounded-[2px] text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedMsg || 'Copy'}</span>
                          </button>
                        )}
                      </div>
                      <div className="p-3.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px]">
                        <span className="block text-[11px] uppercase tracking-wider text-[#666666]">
                          Shipment Date
                        </span>
                        <span className="block text-[13px] font-semibold text-[#111111] mt-1 tabular-nums">
                          {order.shippedAt
                            ? new Date(order.shippedAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'Pending dispatch'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px] text-[13px] text-[#666666]">
                      Awaiting dispatch — courier company and AWB tracking number will appear here automatically once assigned by Aditi Boutique.
                    </div>
                  )}

                  {courierMeta && !courierMeta.autoPrefill && order.trackingNumber && (
                    <p className="text-[11px] text-[#666666]">
                      Copy your AWB number above and paste it on {courierMeta.name}&rsquo;s official tracking portal.
                    </p>
                  )}
                </div>

                <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col gap-2.5 md:items-end">
                  {officialUrl ? (
                    <a
                      href={officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full md:w-auto h-12 px-7 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] inline-flex items-center justify-center gap-2 editorial-transition"
                    >
                      <span>Track Shipment</span>
                      <ExternalLink className="w-4 h-4" strokeWidth={1.6} />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full md:w-auto h-12 px-7 bg-[#F7F7F7] border border-[#E5E5E5] text-[#999999] text-[13px] font-medium tracking-wider uppercase rounded-[2px] cursor-not-allowed"
                    >
                      Track Shipment Unavailable
                    </button>
                  )}
                  {lastSyncedAt && (
                    <span className="text-[11px] text-[#666666] tabular-nums">
                      Checked {lastSyncedAt.toLocaleTimeString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Live Courier Scans (real API only — zero fake events) */}
            <section className="border border-[#E5E5E5] rounded-[2px] bg-white p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#111111]" strokeWidth={1.6} />
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[#111111]">
                    Courier Scan Updates
                  </h3>
                </div>
                {liveTracking?.available && liveTracking?.provider && (
                  <span className="text-[11px] px-2 py-0.5 bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] rounded-[2px] font-medium">
                    Live via {liveTracking.provider} API
                  </span>
                )}
              </div>

              {liveTracking?.available && Array.isArray(liveTracking.events) && liveTracking.events.length > 0 ? (
                <div className="space-y-3 border-l border-[#E5E5E5] pl-4 ml-1">
                  {liveTracking.events.map((ev, idx) => (
                    <div key={idx} className="relative">
                      <span
                        className={`w-2.5 h-2.5 rounded-full absolute -left-[21.5px] top-1.5 ${
                          idx === 0 ? 'bg-[#111111]' : 'bg-[#CCCCCC]'
                        }`}
                      />
                      <p className="text-[13px] font-medium text-[#111111]">{ev.status}</p>
                      <p className="text-[12px] text-[#666666]">
                        {[ev.location, ev.timestamp].filter(Boolean).join(' · ')}
                      </p>
                      {ev.instructions && <p className="text-[11px] text-[#666666] mt-0.5">{ev.instructions}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#666666] leading-relaxed">
                  {liveTracking?.error
                    ? `Live courier API note: ${liveTracking.error}`
                    : liveTracking?.message ||
                      'Live scan events will appear automatically when a courier tracking API is connected. Use the Track Shipment button above to verify directly on the courier website.'}
                </p>
              )}
            </section>

            {/* Order Items, Summary & History */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <section className="md:col-span-7 border border-[#E5E5E5] rounded-[2px] bg-white p-5 sm:p-6 space-y-4">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111]">
                  Order Summary
                </h3>
                <div className="divide-y divide-[#F0F0F0]">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between gap-3 text-[13px]">
                      <div>
                        <p className="font-medium text-[#111111]">{item.title}</p>
                        <p className="text-[12px] text-[#666666]">
                          Qty {item.qty} · Size {item.size}
                          {item.color ? ` · ${item.color}` : ''}
                        </p>
                      </div>
                      <span className="font-medium tabular-nums">
                        {formatINR((item.unitPriceUSD || 0) * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#E5E5E5] space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-[#666666]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(order.subtotal ?? order.total ?? 0)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Discount ({order.discountCode})</span>
                      <span className="tabular-nums">-{formatINR(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#666666]">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {order.shippingCharge > 0 ? formatINR(order.shippingCharge) : 'Complimentary'}
                    </span>
                  </div>
                  {order.gstPercent > 0 && (
                    <div className="flex justify-between text-[#666666] text-[12px]">
                      <span>GST ({order.gstPercent}% {order.gstInclusive !== false ? 'incl.' : 'added'})</span>
                      <span className="tabular-nums">{formatINR(order.gstAmount || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[15px] font-semibold text-[#111111] pt-2 border-t border-[#E5E5E5]">
                    <span>Total ({order.paymentMethod || 'COD'})</span>
                    <span className="tabular-nums">{formatINR(order.total ?? order.subtotalUSD ?? 0)}</span>
                  </div>
                  <p className="text-[11px] text-[#666666]">Payment status: {order.paymentStatus || 'Pending'}</p>
                </div>

                {order.shippingAddress && (
                  <div className="pt-3 border-t border-[#E5E5E5] text-[12px] text-[#666666] space-y-0.5">
                    <p className="font-semibold text-[#111111] uppercase tracking-wider text-[11px]">
                      Delivery Address
                    </p>
                    <p>{order.shippingAddress.fullName}</p>
                    <p>{order.shippingAddress.addressLine}</p>
                    <p>
                      {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pinCode}
                    </p>
                    <p className="tabular-nums">{order.shippingAddress.phone}</p>
                  </div>
                )}
              </section>

              <section className="md:col-span-5 border border-[#E5E5E5] rounded-[2px] bg-white p-5 sm:p-6 space-y-4">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#111111]">
                  Status Timeline
                </h3>
                {statusHistory.length === 0 ? (
                  <p className="text-[12px] text-[#666666]">No status updates recorded yet.</p>
                ) : (
                  <div className="space-y-3 border-l border-[#E5E5E5] pl-4 ml-1">
                    {statusHistory
                      .slice()
                      .reverse()
                      .map((entry, idx) => (
                        <div key={`${entry.status}-${idx}`} className="relative">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute -left-[21.5px] top-1.5 ${
                              idx === 0 ? 'bg-[#111111]' : 'bg-[#D4D4D4]'
                            }`}
                          />
                          <p className="text-[13px] font-medium text-[#111111]">{entry.status}</p>
                          <p className="text-[11px] text-[#666666] tabular-nums">
                            {new Date(entry.at).toLocaleString('en-IN')}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#E5E5E5] bg-white py-6 px-4 sm:px-6 lg:px-16">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#666666]">
          <p>{siteSettings.footerCopyright || '© 2026 Aditi Boutique. All rights reserved.'}</p>
          <a
            href="/"
            onClick={(e) => {
              if (onNavigateStorefront) {
                e.preventDefault();
                onNavigateStorefront();
              }
            }}
            className="text-[#111111] font-medium hover:underline underline-offset-4"
          >
            Return to Storefront
          </a>
        </div>
      </footer>
    </div>
  );
}
