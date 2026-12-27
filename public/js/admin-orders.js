/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/admin-orders.js
 * Author: YourboyGeoff
 *
 * Admin order management: list, filter, open an order and change its status.
 */
(() => {
  const { api, el, formatPrice, toast } = App;

  const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  // Which status changes the page offers. The server enforces the same rules.
  const NEXT = {
    pending: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: [],
  };

  if (!App.adminGuard('/admin/orders.html')) return;

  const state = { status: '', page: 1 };
  let tableBox; let pagerBox; let detailBox;

  buildPage();
  loadOrders();

  function buildPage() {
    const filter = el('select', { class: 'form-input', id: 'status-filter', 'aria-label': 'Filter by status' },
      el('option', { value: '', text: 'All orders' }),
      ...STATUSES.map((s) => el('option', { value: s, text: s.charAt(0).toUpperCase() + s.slice(1) })));
    filter.addEventListener('change', () => {
      state.status = filter.value;
      state.page = 1;
      loadOrders();
    });

    detailBox = el('div', {});
    tableBox = el('div', { class: 'panel' });
    pagerBox = el('nav', { class: 'pagination', 'aria-label': 'Pagination' });

    App.adminContent().replaceChildren(
      el('div', { class: 'toolbar-row' }, el('div', { class: 'inline-form' }, filter)),
      detailBox, tableBox, pagerBox
    );
  }

  async function loadOrders() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (state.status) params.set('status', state.status);
    try {
      const data = await api(`/admin/orders?${params.toString()}`, { auth: true });
      renderTable(data.orders);
      App.renderPager(pagerBox, data.pagination, (page) => { state.page = page; loadOrders(); });
    } catch (err) {
      if (err.status === 401 || err.status === 403) { App.adminError(err); return; }
      tableBox.replaceChildren(App.errorState(err.message, loadOrders));
    }
  }

  function renderTable(orders) {
    if (orders.length === 0) {
      tableBox.replaceChildren(App.emptyState('No orders found', 'There are no orders with this status.'));
      return;
    }
    const rows = orders.map((order) => el('tr', {},
      el('td', {}, el('strong', { text: `#${order.id}` })),
      el('td', { text: App.formatDate(order.created_at) }),
      el('td', {}, el('div', { text: order.customer_name }), el('div', { class: 'muted', text: order.customer_email })),
      el('td', { text: String(order.item_count) }),
      el('td', {}, App.statusBadge(order.status)),
      el('td', { class: 'num', text: formatPrice(order.total_amount) }),
      el('td', {}, el('button', { type: 'button', class: 'btn btn-outline btn-sm', text: 'Manage',
        onclick: () => openOrder(order.id) }))
    ));

    tableBox.replaceChildren(
      el('div', { class: 'table-wrap' },
        el('table', { class: 'table' },
          el('thead', {}, el('tr', {},
            el('th', { text: 'Order' }), el('th', { text: 'Date' }), el('th', { text: 'Customer' }),
            el('th', { text: 'Items' }), el('th', { text: 'Status' }), el('th', { class: 'num', text: 'Total' }), el('th', { text: '' }))),
          el('tbody', {}, ...rows)
        )
      )
    );
  }

  // ---------- One order ----------
  async function openOrder(id) {
    try {
      const data = await api(`/admin/orders/${id}`, { auth: true });
      renderDetail(data.order);
      detailBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) { App.adminError(err); }
  }

  async function changeStatus(order, newStatus, button) {
    button.disabled = true;
    try {
      await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status: newStatus }, auth: true });
      toast(`Order #${order.id} is now ${newStatus}`, 'success');
      await openOrder(order.id);
      loadOrders();
    } catch (err) {
      if (err.status === 409) toast(err.message, 'error');
      else App.adminError(err);
      button.disabled = false;
    }
  }

  function renderDetail(order) {
    const allowed = NEXT[order.status] || [];

    const select = el('select', { class: 'form-input', id: 'new-status', 'aria-label': 'New status' },
      ...allowed.map((s) => el('option', { value: s, text: s.charAt(0).toUpperCase() + s.slice(1) })));
    const updateButton = el('button', { type: 'button', class: 'btn btn-primary', text: 'Update status' });
    updateButton.addEventListener('click', () => changeStatus(order, select.value, updateButton));

    const statusControls = allowed.length === 0
      ? el('p', { class: 'muted', text: `A ${order.status} order cannot be changed any more.` })
      : el('div', { class: 'inline-form' }, select, updateButton);

    const rows = order.items.map((item) => el('tr', {},
      el('td', { text: item.product_name }),
      el('td', { class: 'num', text: formatPrice(item.unit_price) }),
      el('td', { class: 'num', text: String(item.quantity) }),
      el('td', { class: 'num', text: formatPrice(item.line_total) })
    ));

    detailBox.replaceChildren(
      el('section', { class: 'panel mb' },
        el('div', { class: 'panel-head' },
          el('h2', { text: `Order #${order.id}` }),
          el('button', { type: 'button', class: 'link-button', text: 'Close', onclick: () => detailBox.replaceChildren() })),
        el('div', { class: 'order-meta' }, App.statusBadge(order.status),
          el('span', { text: App.formatDate(order.created_at) }),
          el('span', { text: `${order.customer_name} (${order.customer_email})` })),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'table' },
            el('thead', {}, el('tr', {},
              el('th', { text: 'Product' }), el('th', { class: 'num', text: 'Price' }),
              el('th', { class: 'num', text: 'Qty' }), el('th', { class: 'num', text: 'Total' }))),
            el('tbody', {}, ...rows))),
        el('div', { class: 'summary-row summary-total' },
          el('span', { text: 'Order total' }), el('span', { text: formatPrice(order.total_amount) })),
        el('h2', { text: 'Delivery details' }),
        el('p', { class: 'address' }, el('strong', { text: order.shipping_name }), el('br'),
          order.shipping_address, el('br'), order.shipping_city, el('br'), order.shipping_phone),
        el('h2', { text: 'Change status' }),
        statusControls
      )
    );
  }
})();
