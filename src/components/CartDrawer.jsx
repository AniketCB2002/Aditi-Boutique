import React from 'react';
import { Check, Clock, MessageCircle, Trash2, X } from 'lucide-react';
import { formatINR } from '../lib/constants';

export default function CartDrawer({
  open,
  cart,
  freeShippingThreshold = 2500,
  lastOrderId,
  lastOrderStatus,
  adminWhatsApp = '',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) {
  if (!open) return null;

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const progress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const remaining = Math.max(0, freeShippingThreshold - subtotal);

  const cleanWa = adminWhatsApp.replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `Hello Aditi Boutique, I placed Order #${lastOrderId}. Please confirm my order.`
  );
  const waHref = cleanWa ? `https://wa.me/${cleanWa}?text=${waText}` : `https://wa.me/?text=${waText}`;

  return (
    <div role="dialog" aria-modal="true" aria-label="Shopping Bag" className="fixed inset-0 z-50">
      <div onClick={onClose} className="fixed inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div className="fixed top-0 right-0 bottom-0 w-full max-w-[420px] bg-white border-l border-[#E5E5E5] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E5E5E5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="heading-tight text-[18px] font-semibold text-[#111111]">Shopping Bag</h2>
            <span className="text-[13px] text-[#666666] tabular-nums">({totalCount})</span>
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

        <div className="px-6 py-3.5 bg-[#F7F7F7] border-b border-[#E5E5E5]">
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
                lastOrderStatus === 'Confirmed'
                  ? 'border-[#16A34A]'
                  : lastOrderStatus === 'Cancelled'
                    ? 'border-[#DC2626]'
                    : 'border-[#D97706]'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  lastOrderStatus === 'Confirmed'
                    ? 'bg-[#16A34A] text-white'
                    : lastOrderStatus === 'Cancelled'
                      ? 'bg-[#DC2626] text-white'
                      : 'border border-[#D97706] text-[#D97706]'
                }`}
              >
                {lastOrderStatus === 'Confirmed' ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                ) : lastOrderStatus === 'Cancelled' ? (
                  <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                ) : (
                  <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-[#111111]">
                  Order #{lastOrderId} {lastOrderStatus}
                </p>
                <p className="text-[12px] text-[#666666] mt-0.5">
                  {lastOrderStatus === 'Confirmed'
                    ? 'Confirmed by Aditi Boutique admin. Your dispatch is being prepared.'
                    : lastOrderStatus === 'Cancelled'
                      ? 'This order was cancelled.'
                      : 'Pending admin approval. Status updates automatically once confirmed.'}
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#16A34A] hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Message on WhatsApp</span>
                </a>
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
            cart.map((item) => (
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
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E5E5E5] rounded-[2px]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, -1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7]"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-[13px] tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F7F7F7]"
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
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E5E5E5] bg-white space-y-4">
            <div className="space-y-1.5 text-[13px]">
              <div className="flex justify-between text-[#666666]">
                <span>Shipping</span>
                <span>{remaining === 0 ? 'Complimentary' : 'Calculated at checkout'}</span>
              </div>
              <div className="flex justify-between text-[15px] font-semibold text-[#111111]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotal)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-12 bg-[#000000] hover:bg-[#262626] text-white text-[13px] font-medium tracking-wider uppercase rounded-[2px] editorial-transition"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
