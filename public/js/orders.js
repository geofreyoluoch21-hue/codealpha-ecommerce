/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/orders.js
 * Author: YourboyGeoff
 *
 * The customer's order history.
 */
(() => {
  const { api, el, formatPrice, requireLogin, isLoggedIn } = App;

  const root = document.getElementById('orders-root');

  if (!isLoggedIn()) {
    requireLogin();
    return;
  }
  load();

  async function load() {
    try {
      const data = await api('/orders', { auth: true });
      render(data.orders);
    } catch (err) {
      if (err.status === 401) { requireLogin(); return; }
      root.replaceChildren(App.errorState(err.message, load));
    }
  }

  function render(orders) {
    if (orders.length === 0) {
      root.replaceChildren(App.emptyState(
        'No orders yet',
        'When you place an order it will appear here.',
        el('a', { href: '/', class: 'btn btn-primary', text: 'Start shopping' })
      ));
      return;
    }

    const rows = orders.map((order) => el('tr', {},
      el('td', {}, el('strong', { text: `#${order.id}` })),
      el('td', { text: App.formatDate(order.created_at) }),
      el('td', { text: String(order.item_count) }),
      el('td', {}, App.statusBadge(order.status)),
      el('td', { class: 'num', text: formatPrice(order.total_amount) }),
      el('td', {}, el('a', {
        href: `/order.html?id=${encodeURIComponent(order.id)}`,
        class: 'btn btn-outline btn-sm', text: 'View',
      }))
    ));

    root.replaceChildren(
      el('section', { class: 'panel' },
        el('div', { class: 'table-wrap' },
          el('table', { class: 'table' },
            el('thead', {}, el('tr', {},
              el('th', { text: 'Order' }), el('th', { text: 'Date' }), el('th', { text: 'Items' }),
              el('th', { text: 'Status' }), el('th', { class: 'num', text: 'Total' }), el('th', { text: '' }))),
            el('tbody', {}, ...rows)
          )
        )
      )
    );
  }
})();
