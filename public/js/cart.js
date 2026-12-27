/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/cart.js
 * Author: YourboyGeoff
 *
 * The shopping cart page: change quantities, remove items, see totals.
 */
(() => {
  const { api, el, formatPrice, productImage, toast, requireLogin, isLoggedIn } = App;

  const root = document.getElementById('cart-root');

  if (!isLoggedIn()) {
    requireLogin();
    return;
  }
  load();

  function showError(err) {
    if (err.status === 401) { requireLogin(); return; }
    root.replaceChildren(App.errorState(err.message, load));
  }

  async function load() {
    try {
      const data = await api('/cart', { auth: true });
      render(data.cart);
    } catch (err) {
      showError(err);
    }
  }

  // Sends a change to the server, then shows the updated cart it sends back.
  async function send(path, options, successMessage) {
    root.classList.add('busy');
    try {
      const data = await api(path, { ...options, auth: true });
      render(data.cart);
      App.refreshCartCount();
      if (successMessage) toast(successMessage, 'success');
    } catch (err) {
      if (err.status === 401) { requireLogin(); return; }
      toast(err.message, 'error');
      await load(); // show what the cart really contains now
    } finally {
      root.classList.remove('busy');
    }
  }

  const changeQuantity = (productId, quantity) =>
    send(`/cart/items/${productId}`, { method: 'PATCH', body: { quantity } });

  const removeItem = (item) =>
    send(`/cart/items/${item.product_id}`, { method: 'DELETE' }, `${item.name} removed`);

  function clearCart() {
    if (window.confirm('Remove everything from your cart?')) {
      send('/cart', { method: 'DELETE' }, 'Cart cleared');
    }
  }

  function itemRow(item) {
    const link = `/product.html?id=${encodeURIComponent(item.product_id)}`;
    const soldOut = item.stock_quantity === 0;
    const maxQty = Math.max(1, Math.min(item.stock_quantity, 99));

    const input = el('input', {
      type: 'number', min: '1', max: String(maxQty), inputmode: 'numeric',
      'aria-label': `Quantity of ${item.name}`, disabled: soldOut,
    });
    input.value = String(item.quantity);
    input.addEventListener('change', () => {
      let n = parseInt(input.value, 10);
      if (!Number.isInteger(n) || n < 1) n = 1;
      if (n > maxQty) n = maxQty;
      input.value = String(n);
      if (n !== item.quantity) changeQuantity(item.product_id, n);
    });

    const minus = el('button', {
      type: 'button', 'aria-label': 'Decrease quantity', text: '−',
      disabled: soldOut || item.quantity <= 1,
      onclick: () => changeQuantity(item.product_id, Math.min(item.quantity - 1, maxQty)),
    });
    const plus = el('button', {
      type: 'button', 'aria-label': 'Increase quantity', text: '+',
      disabled: soldOut || item.quantity >= maxQty,
      onclick: () => changeQuantity(item.product_id, item.quantity + 1),
    });

    let warning = null;
    if (!item.available) {
      warning = soldOut
        ? 'This item is currently unavailable. Please remove it.'
        : `Only ${item.stock_quantity} available. Please lower the quantity.`;
    }

    return el('div', { class: 'cart-item' },
      el('a', { href: link, 'aria-label': item.name },
        productImage({ name: item.name, image_url: item.image_url }, 'cart-media')),
      el('div', { class: 'cart-info' },
        el('h3', {}, el('a', { href: link, text: item.name })),
        el('div', { class: 'cart-unit', text: `${formatPrice(item.price)} each` }),
        warning ? el('p', { class: 'item-warning', role: 'alert', text: warning }) : null
      ),
      el('div', { class: 'cart-side' },
        el('div', { class: 'qty qty-sm' }, minus, input, plus),
        el('div', { class: 'line-total', text: formatPrice(item.line_total) }),
        el('button', { type: 'button', class: 'link-button', text: 'Remove', onclick: () => removeItem(item) })
      )
    );
  }

  function summaryRow(label, value) {
    return el('div', { class: 'summary-row' }, el('span', { text: label }), el('span', { text: value }));
  }

  function render(cart) {
    if (cart.items.length === 0) {
      root.replaceChildren(App.emptyState(
        'Your cart is empty',
        'Add a few products and they will show up here.',
        el('a', { href: '/', class: 'btn btn-primary', text: 'Continue shopping' })
      ));
      return;
    }

    const blocked = cart.items.some((item) => !item.available);
    const checkoutButton = blocked
      ? el('button', { type: 'button', class: 'btn btn-primary btn-block', disabled: true, text: 'Fix unavailable items first' })
      : el('a', { href: '/checkout.html', class: 'btn btn-primary btn-block', text: 'Proceed to checkout' });

    root.replaceChildren(
      el('div', { class: 'two-col' },
        el('section', { class: 'panel' },
          el('div', { class: 'panel-head' },
            el('h2', { text: `Items (${cart.item_count})` }),
            el('button', { type: 'button', class: 'link-button', text: 'Clear cart', onclick: clearCart })
          ),
          ...cart.items.map(itemRow)
        ),
        el('aside', { class: 'panel summary' },
          el('h2', { text: 'Order summary' }),
          summaryRow('Items', String(cart.item_count)),
          summaryRow('Delivery', 'Free'),
          el('div', { class: 'summary-row summary-total' },
            el('span', { text: 'Total' }),
            el('span', { text: formatPrice(cart.subtotal) })
          ),
          checkoutButton,
          el('a', { href: '/', class: 'btn btn-outline btn-block', text: 'Continue shopping' })
        )
      )
    );
  }
})();
