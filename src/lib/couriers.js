export const COURIER_PROVIDERS = [
  {
    name: 'Delhivery',
    slug: 'delhivery',
    portalUrl: 'https://www.delhivery.com/',
    buildUrl: (awb) => (awb ? `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}` : 'https://www.delhivery.com/'),
    autoPrefill: true,
  },
  {
    name: 'Blue Dart',
    slug: 'bluedart',
    portalUrl: 'https://www.bluedart.com/',
    buildUrl: (awb) => (awb ? `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encodeURIComponent(awb)}` : 'https://www.bluedart.com/'),
    autoPrefill: true,
  },
  {
    name: 'DTDC',
    slug: 'dtdc',
    portalUrl: 'https://www.dtdc.com/',
    buildUrl: (awb) => (awb ? `https://www.dtdc.com/tracking/shipment-tracking.html?ref_no=${encodeURIComponent(awb)}` : 'https://www.dtdc.com/'),
    autoPrefill: true,
  },
  {
    name: 'Shiprocket',
    slug: 'shiprocket',
    portalUrl: 'https://www.shiprocket.in/shipment-tracking/',
    buildUrl: (awb) => (awb ? `https://www.shiprocket.co/tracking/${encodeURIComponent(awb)}` : 'https://www.shiprocket.in/shipment-tracking/'),
    autoPrefill: true,
  },
  {
    name: 'Ekart',
    slug: 'ekart',
    portalUrl: 'https://www.ekartlogistics.com/',
    buildUrl: (awb) => (awb ? `https://ekartlogistics.com/shipmenttrack/${encodeURIComponent(awb)}` : 'https://www.ekartlogistics.com/'),
    autoPrefill: true,
  },
  {
    name: 'India Post',
    slug: 'india-post',
    portalUrl: 'https://www.indiapost.gov.in/',
    buildUrl: () => 'https://www.indiapost.gov.in/',
    autoPrefill: false,
  },
  {
    name: 'XpressBees',
    slug: 'xpressbees',
    portalUrl: 'https://www.xpressbees.com/shipment/tracking',
    buildUrl: () => 'https://www.xpressbees.com/shipment/tracking',
    autoPrefill: false,
  },
  {
    name: 'Shadowfax',
    slug: 'shadowfax',
    portalUrl: 'https://tracker.shadowfax.in/',
    buildUrl: () => 'https://tracker.shadowfax.in/',
    autoPrefill: false,
  },
  {
    name: 'Ecom Express',
    slug: 'ecom-express',
    portalUrl: 'https://ecomexpress.in/tracking/',
    buildUrl: () => 'https://ecomexpress.in/tracking/',
    autoPrefill: false,
  },
  {
    name: 'FedEx India',
    slug: 'fedex',
    portalUrl: 'https://www.fedex.com/en-in/tracking.html',
    buildUrl: (awb) => (awb ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(awb)}` : 'https://www.fedex.com/en-in/tracking.html'),
    autoPrefill: true,
  },
];

export const COURIER_NAMES = COURIER_PROVIDERS.map((c) => c.name);

export const TRACKING_MILESTONES = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function findCourierProvider(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return (
    COURIER_PROVIDERS.find(
      (c) => c.name.toLowerCase() === key || c.slug === key || key.includes(c.slug) || key.includes(c.name.toLowerCase())
    ) || null
  );
}

export function getOfficialTrackingUrl(courierName, awb, customUrl = '') {
  const cleanCustom = String(customUrl || '').trim();
  if (/^https?:\/\//i.test(cleanCustom)) return cleanCustom;
  const cleanAwb = String(awb || '').trim();
  const provider = findCourierProvider(courierName);
  if (!provider) return '';
  return provider.buildUrl(cleanAwb);
}

export function getMilestoneIndex(status) {
  if (status === 'Pending Confirmation') return 0;
  if (status === 'Confirmed') return 1;
  if (status === 'Processing' || status === 'Packed') return 2;
  if (status === 'Shipped') return 3;
  if (status === 'Out for Delivery') return 4;
  if (status === 'Delivered') return 5;
  return -1;
}

export function getMilestoneTimestamp(order, stageLabel) {
  if (!order) return null;
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  const findHist = (names) => {
    const match = history.find((h) => names.includes(h?.status));
    return match?.at || null;
  };
  if (stageLabel === 'Order Placed') return order.createdAt || null;
  if (stageLabel === 'Order Confirmed') return order.confirmedAt || findHist(['Confirmed']);
  if (stageLabel === 'Processing') return order.processingAt || findHist(['Processing', 'Packed']);
  if (stageLabel === 'Shipped') return order.shippedAt || findHist(['Shipped']);
  if (stageLabel === 'Out for Delivery') return order.outForDeliveryAt || findHist(['Out for Delivery']);
  if (stageLabel === 'Delivered') return order.deliveredAt || findHist(['Delivered']);
  return null;
}
