/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/admin-dashboard.js
 * Author: YourboyGeoff
 */
(() => {
  const { api, el, formatPrice } = App;
  const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  if (!App.adminGuard('/admin/index.html')) return;
  load();

  async function load() {
    try {
      const data = await api('/admin/stats', { auth: true });
      render(data.stats);
    } catch (err) {
      if (err.status === 401 || err.status === 403) { App.adminError(err); return; }
      App.adminContent().replaceChildren(App.errorState(err.message, load));
    }
  }

  function statCard(value, label) {
    return el('div', { class: 'stat-card' },
      el('div', { class: 'stat-value', text: value }),
      el('div', { class: 'stat-label', text: label })
    );
  }

  function render(stats) {
    const maxOrders = Math.max(1, ...STATUSES.map((s) => stats.orders_by_status[s] || 0));

    const bars = STATUSES.map((status) => {
      const count = stats.orders_by_status[status] || 0;
      const bar = el('span', {});
      bar.style.width = `${Math.round((count / maxOrders) * 100)}%`;
      return el('div', { class: 'bar-row' },
        App.statusBadge(status),
        el('div', { class: 'bar' }, bar),
        el('span', { text: String(count) })
      );
    });

    const lowStock = stats.low_stock.length === 0
      ? el('p', { class: 'muted', text: 'Every product has healthy stock.' })
      : el('ul', { class: 'plain-list' }, ...stats.low_stock.map((product) => el('li', {},
          el('span', { text: product.name }),
          el('span', { class: product.stock_quantity === 0 ? 'badge badge-danger' : 'badge badge-warn',
            text: product.stock_quantity === 0 ? 'Out of stock' : `${product.stock_quantity} left` })
        )));

    App.adminContent().replaceChildren(
      el('div', { class: 'stats-grid' },
        statCard(String(stats.customers), 'Customers'),
        statCard(`${stats.products_active} / ${stats.products_total}`, 'Visible products'),
        statCard(String(stats.orders_total), 'Orders'),
        statCard(formatPrice(stats.revenue_excluding_cancelled), 'Revenue (without cancelled)')
      ),
      el('div', { class: 'two-col equal' },
        el('section', { class: 'panel' }, el('h2', { text: 'Orders by status' }), ...bars),
        el('section', { class: 'panel' },
          el('div', { class: 'panel-head' },
            el('h2', { text: 'Low stock' }),
            el('a', { href: '/admin/products.html', text: 'Manage products' })),
          lowStock)
      )
    );
  }
})();
