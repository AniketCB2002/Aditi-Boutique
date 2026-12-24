import React, { useEffect, useState } from 'react';
import { Check, Clock, Copy, ExternalLink, Package, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, isValidIndianPhone, normalizeIndianPhone } from '../lib/constants';
import { TRACKING_MILESTONES, getMilestoneIndex, getMilestoneTimestamp, getOfficialTrackingUrl } from '../lib/couriers';

export default function OrderTrackingModal({
  open,
  initialOrderId = '',
  initialPhone = '',
  onClose,
  onOpenFullPage,
}) {
  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState(normalizeIndianPhone(initialPhone));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialOrderId) setOrderId(initialOrderId);
      if (initialPhone) setPhone(normalizeIndianPhone(initialPhone));
      setError('');
    }
  }, [open, initialOrderId, initialPhone]);

  if (!open) return null;

  async function handleTrack(e) {
    e.preventDefault();
    const id = orderId.trim().toUpperCase();
    const normPhone = normalizeIndianPhone(phone);
    if (!id) {
      setError('Enter your Order ID (e.g. AB-762450).');
      return;
    }
    if (!isValidIndianPhone(normPhone)) {
      setError('Enter your valid 10-digit registered mobile number.');
      return;
    }
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await api.trackOrder(id, normPhone);
      setOrder(res.order);
    } catch (err) {
      setError(err.message || 'No order found matching that Order ID and phone number.');
    } finally {
      setLoading(false);
    }
  }

  const isCancelled = order?.status === 'Cancelled';
  const activeStepIdx = order ? getMilestoneIndex(order.status) : -1;
  const officialUrl = order
    ? order.officialTrackingUrl || getOfficialTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl)
    : '';

  return (
    <div role="dialog" aria-modal="true" aria-label="Track Order" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-lg bg-white border border-[#E5E5E5] rounded-[2px] p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#666666]">Order Concierge</span>
            <h2 className="heading-tight text-[20px] font-semibold text-[#111111] mt-0.5">Track My Order</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracking"
            className="w-10 h-10 -mr-2 -mt-2 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7] rounded-[2px]"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        </div>

        <form onSubmit={handleTrack} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium mb-1">Order ID</label>
              <input
                type="text"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                placeholder="AB-762450"
                className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] uppercase font-mono focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Registered Phone</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full h-11 px-3 border border-[#E5E5E5] rounded-[2px] text-[14px] tabular-nums focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#000000] hover:bg-[#262626] disabled:opacity-60 text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track Order'}</span>
          </button>
        </form>

        {error && (
          <p className="mt-4 px-3 py-2 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[12px] rounded-[2px]">
            {error}
          </p>
        )}

        {order && (
          <div className="mt-5 pt-5 border-t border-[#E5E5E5] space-y-4 text-[13px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[15px] tabular-nums">Order #{order.orderId}</p>
                <p className="text-[12px] text-[#666666]">
                  Placed {new Date(order.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <span
                className={`text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[2px] border ${
                  isCancelled
                    ? 'border-[#DC2626] text-[#DC2626]'
                    : order.status === 'Delivered' || order.status === 'Confirmed'
                      ? 'border-[#16A34A] text-[#16A34A]'
                      : 'border-[#D97706] text-[#D97706]'
                }`}
              >
                {order.status}
              </span>
            </div>

            {!isCancelled && (
              <div className="space-y-2.5 p-3.5 bg-[#F7F7F7] border border-[#E5E5E5] rounded-[2px]">
                {TRACKING_MILESTONES.map((step, idx) => {
                  const done = activeStepIdx >= idx;
                  const current = activeStepIdx === idx;
                  const ts = getMilestoneTimestamp(order, step);
                  return (
                    <div key={step} className="flex items-start justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            current
                              ? 'bg-[#111111] text-white ring-2 ring-[#111111] ring-offset-1'
                              : done
                                ? 'bg-[#111111] text-white'
                                : 'bg-white border border-[#E5E5E5] text-[#999999]'
                          }`}
                        >
                          {done ? <Check className="w-3 h-3" /> : <Clock className="w-2.5 h-2.5" />}
                        </span>
                        <span className={current ? 'font-semibold text-[#111111]' : done ? 'font-medium text-[#111111]' : 'text-[#666666]'}>
                          {step}
                        </span>
                      </div>
                      {ts && (
                        <span className="text-[10px] text-[#666666] tabular-nums shrink-0 mt-0.5">
                          {new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {(order.courierName || order.trackingNumber || order.shippedAt) && (
              <div className="p-3 border border-[#E5E5E5] rounded-[2px] space-y-2 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Package className="w-4 h-4 text-[#111111] shrink-0" />
                    <span className="font-medium truncate">{order.courierName || 'Courier'}</span>
                    {order.trackingNumber && (
                      <span className="font-mono text-[#666666] truncate">{order.trackingNumber}</span>
                    )}
                  </div>
                  {order.trackingNumber && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(order.trackingNumber);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1800);
                        } catch {}
                      }}
                      className="text-[11px] font-medium inline-flex items-center gap-1 text-[#111111] hover:underline shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                {order.shippedAt && (
                  <p className="text-[11px] text-[#666666] tabular-nums">
                    Shipped on: {new Date(order.shippedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                )}
                {officialUrl && (
                  <a
                    href={officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-9 bg-[#000000] hover:bg-[#262626] text-white text-[12px] font-medium rounded-[2px] inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Track Shipment</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-1 text-[12px]">
              <p className="font-medium text-[#111111]">Items</p>
              {(order.items || []).map((i, idx) => (
                <div key={idx} className="flex justify-between text-[#666666]">
                  <span>
                    {i.qty}× {i.title} ({i.size}{i.color ? `, ${i.color}` : ''})
                  </span>
                  <span className="tabular-nums">{formatINR((i.unitPriceUSD || 0) * i.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold text-[#111111] pt-2 border-t border-[#E5E5E5] text-[13px]">
                <span>Total ({order.paymentMethod || 'COD'})</span>
                <span className="tabular-nums">{formatINR(order.total ?? order.subtotalUSD ?? 0)}</span>
              </div>
            </div>
          </div>
        )}

        {onOpenFullPage && (
          <div className="mt-4 pt-3.5 border-t border-[#E5E5E5] text-center">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullPage(orderId.trim().toUpperCase(), normalizeIndianPhone(phone));
              }}
              className="text-[12px] font-medium text-[#111111] underline underline-offset-4"
            >
              Open Full Track My Order Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
