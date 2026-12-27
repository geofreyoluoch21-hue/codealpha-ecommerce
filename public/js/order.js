/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/order.js
 * Author: YourboyGeoff
 *
 * One order: /order.html?id=1  (a "thank you" message is added after checkout).
 */
(() => {
  const { api, el, formatPrice, requireLogin, isLoggedIn } = App;

  const root = document.getElementById('order-root');
  const title = document.getElementById('page-title');
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || '';
  const justPlaced = params.get('placed') === '1';
  const STEPS = ['pending', 'processing', 'shipped', 'delivered'];

  if (!isLoggedIn()) {
    requireLogin();
    return;
  }
  if (!/^\d{1,10}$/.test(id)) {
    showNotFound();
    return;
  }
  load();

  async function load() {
    try {
      const data = await api(`/orders/${id}`, { auth: true });
      render(data.order);
    } catch (err) {
      if (err.status === 401) { requireLogin(); return; }
      if (err.status === 404 || err.status === 400) { showNotFound(); return; }
      root.replaceChildren(App.errorState(err.message, load));
    }
  }

  function showNotFound() {
    title.textContent = 'Order not found';
    root.replaceChildren(App.emptyState(
      'Order not found',
      'This order does not exist, or it belongs to another account.',
      el('a', { href: '/orders.html', class: 'btn btn-primary', text: 'Back to my orders' })
    ));
  }

  function tracker(status) {
    if (status === 'cancelled') {
      return el('div', { class: 'alert alert-error', text: 'This order was cancelled.' });
    }
    const current = STEPS.indexOf(status);
    return el('ol', { class: 'tracker', 'aria-label': 'Order progress' },
      ...STEPS.map((step, index) => el('li', {
        class: index < current ? 'done' : index === current ? 'current' : null,
        text: step.charAt(0).toUpperCase() + step.slice(1),
      }))
    );
  }

  function render(order) {
    title.textContent = `Order #${order.id}`;
    document.title = `Order #${order.id} | CodeAlpha Store`;

    const rows = order.items.map((item) => el('tr', {},
      el('td', { text: item.product_name }),
      el('td', { class: 'num', text: formatPrice(item.unit_price) }),
      el('td', { class: 'num', text: String(item.quantity) }),
      el('td', { class: 'num', text: formatPrice(item.line_total) })
    ));

    root.replaceChildren(
      justPlaced ? el('div', { class: 'alert alert-success', role: 'status' },
        el('strong', { text: 'Thank you! Your order has been placed. ' }),
        'We will contact you about delivery. You pay when it arrives.') : null,
      el('div', { class: 'order-meta' },
        App.statusBadge(order.status),
        el('span', { text: `Placed on ${App.formatDate(order.created_at)}` })
      ),
      el('section', { class: 'panel' }, tracker(order.status)),
      el('div', { class: 'two-col mt' },
        el('section', { class: 'panel' },
          el('h2', { text: 'Items' }),
          el('div', { class: 'table-wrap' },
            el('table', { class: 'table' },
              el('thead', {}, el('tr', {},
                el('th', { text: 'Product' }), el('th', { class: 'num', text: 'Price' }),
                el('th', { class: 'num', text: 'Qty' }), el('th', { class: 'num', text: 'Total' }))),
              el('tbody', {}, ...rows)
            )
          ),
          el('div', { class: 'summary-row summary-total' },
            el('span', { text: 'Order total' }), el('span', { text: formatPrice(order.total_amount) }))
        ),
        el('aside', { class: 'panel' },
          el('h2', { text: 'Delivery details' }),
          el('p', { class: 'address' },
            el('strong', { text: order.shipping_name }), el('br'),
            order.shipping_address, el('br'),
            order.shipping_city, el('br'),
            order.shipping_phone),
          el('p', { class: 'note', text: 'Payment: pay on delivery.' }),
          el('a', { href: '/orders.html', class: 'btn btn-outline btn-block mt-sm', text: 'All my orders' })
        )
      )
    );
  }
})();
