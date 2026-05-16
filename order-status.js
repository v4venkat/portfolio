const INSIGHTS_DATA = {
  'ORD-1001': {
    orderId: 'ORD-1001',
    status: 'DELIVERED',
    customer: 'Acme Distributors',
    region: 'Midwest',
    category: 'Spirits',
    items: [
      { sku: 'SKU-4421', name: 'Premium Bourbon 750ml', qty: 24, unitPrice: 34.99 },
      { sku: 'SKU-4422', name: 'Reserve Scotch 1L', qty: 12, unitPrice: 59.99 }
    ],
    orderDate: '2025-04-28T09:15:00Z',
    lastUpdated: '2025-05-02T14:30:00Z',
    estimatedDelivery: '2025-05-02',
    tracking: 'TRK-884921',
    insight: 'Delivered on time. Order value within top 15% for region.'
  },
  'ORD-1042': {
    orderId: 'ORD-1042',
    status: 'IN_TRANSIT',
    customer: 'Metro Wine & Spirits',
    region: 'Southeast',
    category: 'Wine',
    items: [
      { sku: 'SKU-2210', name: 'Napa Valley Cabernet 750ml', qty: 48, unitPrice: 22.50 },
      { sku: 'SKU-2211', name: 'Pinot Grigio 750ml', qty: 36, unitPrice: 18.75 }
    ],
    orderDate: '2025-05-10T11:00:00Z',
    lastUpdated: '2025-05-14T08:45:00Z',
    estimatedDelivery: '2025-05-17',
    tracking: 'TRK-892047',
    insight: 'On schedule. High-volume wine category trending +12% this quarter.'
  },
  'ORD-1087': {
    orderId: 'ORD-1087',
    status: 'PROCESSING',
    customer: 'Coastal Beverage Group',
    region: 'Northeast',
    category: 'Beer',
    items: [
      { sku: 'SKU-3301', name: 'Craft IPA 12-Pack', qty: 60, unitPrice: 16.99 },
      { sku: 'SKU-3302', name: 'Lager 24-Pack', qty: 40, unitPrice: 14.49 }
    ],
    orderDate: '2025-05-15T16:22:00Z',
    lastUpdated: '2025-05-16T07:10:00Z',
    estimatedDelivery: '2025-05-20',
    tracking: null,
    insight: 'Processing initiated. Craft beer segment up 8% YoY in Northeast region.'
  },
  'ORD-1099': {
    orderId: 'ORD-1099',
    status: 'CANCELLED',
    customer: 'Riverfront Liquors',
    region: 'Midwest',
    category: 'Spirits',
    items: [
      { sku: 'SKU-4490', name: 'Tequila Silver 1L', qty: 18, unitPrice: 29.99 }
    ],
    orderDate: '2025-05-12T13:45:00Z',
    lastUpdated: '2025-05-13T10:00:00Z',
    estimatedDelivery: null,
    tracking: null,
    insight: 'Cancelled by customer. Inventory reallocated to regional fulfillment center.'
  },
  'ORD-1110': {
    orderId: 'ORD-1110',
    status: 'PENDING',
    customer: 'Summit Select Wines',
    region: 'West',
    category: 'Wine',
    items: [
      { sku: 'SKU-2280', name: 'Chardonnay Reserve 750ml', qty: 72, unitPrice: 27.00 },
      { sku: 'SKU-2281', name: 'Rosé 750ml', qty: 48, unitPrice: 19.99 }
    ],
    orderDate: '2025-05-16T08:00:00Z',
    lastUpdated: '2025-05-16T08:00:00Z',
    estimatedDelivery: '2025-05-22',
    tracking: null,
    insight: 'Awaiting fulfillment approval. Summer rosé demand forecasted to rise 20%.'
  }
};

const STATUS_CONFIG = {
  DELIVERED:   { label: 'Delivered',    color: '#1a8a5a', bg: '#e6f9f0', icon: '✓' },
  IN_TRANSIT:  { label: 'In Transit',   color: '#1c6fb5', bg: '#e6f0ff', icon: '⟳' },
  PROCESSING:  { label: 'Processing',   color: '#b07d00', bg: '#fff8e1', icon: '◎' },
  PENDING:     { label: 'Pending',      color: '#7a5200', bg: '#fff3e0', icon: '○' },
  CANCELLED:   { label: 'Cancelled',    color: '#b52222', bg: '#fdecea', icon: '✕' }
};

function fetchOrderFromInsights(orderId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const order = INSIGHTS_DATA[orderId.toUpperCase().trim()];
      if (order) {
        resolve(order);
      } else {
        reject(new Error(`No order found for ID "${orderId}" in Insights.`));
      }
    }, 700);
  });
}

function formatCurrency(val) {
  return '$' + val.toFixed(2);
}

function formatDate(iso) {
  if (!iso) return 'N/A';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function formatDeliveryDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short', month: 'long', day: 'numeric', year: 'numeric'
  });
}

function calcOrderTotal(items) {
  return items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
}

function renderOrderCard(order) {
  const cfg = STATUS_CONFIG[order.status] || { label: order.status, color: '#555', bg: '#f5f5f5', icon: '?' };
  const total = calcOrderTotal(order.items);

  const itemRows = order.items.map(item => `
    <tr>
      <td>${item.sku}</td>
      <td>${item.name}</td>
      <td style="text-align:center">${item.qty}</td>
      <td style="text-align:right">${formatCurrency(item.unitPrice)}</td>
      <td style="text-align:right">${formatCurrency(item.qty * item.unitPrice)}</td>
    </tr>
  `).join('');

  return `
    <div class="os-card">
      <div class="os-card-header">
        <div>
          <span class="os-order-id">${order.orderId}</span>
          <span class="os-badge" style="color:${cfg.color};background:${cfg.bg}">
            ${cfg.icon} ${cfg.label}
          </span>
        </div>
        <div class="os-meta">
          <span><strong>Customer:</strong> ${order.customer}</span>
          <span><strong>Region:</strong> ${order.region}</span>
          <span><strong>Category:</strong> ${order.category}</span>
        </div>
      </div>
      <table class="os-items-table">
        <thead>
          <tr>
            <th>SKU</th><th>Product</th><th style="text-align:center">Qty</th>
            <th style="text-align:right">Unit Price</th><th style="text-align:right">Subtotal</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right;font-weight:700">Order Total</td>
            <td style="text-align:right;font-weight:700">${formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
      <div class="os-timeline">
        <div class="os-timeline-row">
          <span>Order Placed</span><span>${formatDate(order.orderDate)}</span>
        </div>
        <div class="os-timeline-row">
          <span>Last Updated</span><span>${formatDate(order.lastUpdated)}</span>
        </div>
        <div class="os-timeline-row">
          <span>Est. Delivery</span><span>${formatDeliveryDate(order.estimatedDelivery)}</span>
        </div>
        <div class="os-timeline-row">
          <span>Tracking #</span><span>${order.tracking || 'Not assigned'}</span>
        </div>
      </div>
      <div class="os-insight">
        <span class="os-insight-label">Insights</span>
        ${order.insight}
      </div>
    </div>
  `;
}

function initOrderStatus() {
  const form = document.getElementById('os-form');
  const input = document.getElementById('os-input');
  const result = document.getElementById('os-result');

  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const orderId = input.value.trim();
    if (!orderId) return;

    result.innerHTML = '<div class="os-loading"><span class="os-spinner"></span> Fetching from Insights&hellip;</div>';

    try {
      const order = await fetchOrderFromInsights(orderId);
      result.innerHTML = renderOrderCard(order);
    } catch (err) {
      result.innerHTML = `<div class="os-error">${err.message}</div>`;
    }
  });
}

document.addEventListener('DOMContentLoaded', initOrderStatus);
