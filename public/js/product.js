/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/product.js
 * Author: YourboyGeoff
 *
 * The product details page: /product.html?id=1
 */
(() => {
  const { api, el, formatPrice, productImage, stockBadge, toast, requireLogin, isLoggedIn } = App;

  const root = document.getElementById('product-root');
  const crumbs = document.getElementById('breadcrumb');
  const id = new URLSearchParams(location.search).get('id') || '';

  if (!/^\d{1,10}$/.test(id)) {
    showNotFound();
    return;
  }
  loadProduct();

  async function loadProduct() {
    try {
      const data = await api(`/products/${id}`);
      render(data.product);
    } catch (err) {
      if (err.status === 404 || err.status === 400) showNotFound();
      else showError(err.message);
    }
  }

  function separator() {
    return el('span', { class: 'sep', 'aria-hidden': 'true', text: '/' });
  }

  function render(product) {
    document.title = `${product.name} | CodeAlpha Store`;
    const stock = product.stock_quantity;
    const maxQty = Math.min(stock, 99);

    crumbs.replaceChildren(
      el('a', { href: '/', text: 'Shop' }),
      separator(),
      product.category_name
        ? el('a', { href: `/?category=${encodeURIComponent(product.category_id)}`, text: product.category_name })
        : null,
      product.category_name ? separator() : null,
      el('span', { text: product.name })
    );

    // Quantity picker and add button (only when something is in stock).
    let buyRow;
    if (stock === 0) {
      buyRow = el('div', { class: 'buy-row' },
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Out of stock', disabled: true }));
    } else {
      const input = el('input', {
        type: 'number', id: 'qty', min: '1', max: String(maxQty),
        value: '1', inputmode: 'numeric', 'aria-label': 'Quantity',
      });
      const clamp = () => {
        let n = parseInt(input.value, 10);
        if (!Number.isInteger(n) || n < 1) n = 1;
        if (n > maxQty) n = maxQty;
        input.value = String(n);
        return n;
      };
      input.addEventListener('change', clamp);

      const minus = el('button', {
        type: 'button', 'aria-label': 'Decrease quantity', text: '−',
        onclick: () => { input.value = String(clamp() - 1); clamp(); },
      });
      const plus = el('button', {
        type: 'button', 'aria-label': 'Increase quantity', text: '+',
        onclick: () => { input.value = String(clamp() + 1); clamp(); },
      });
      const addButton = el('button', { type: 'button', class: 'btn btn-primary', text: 'Add to cart' });
      addButton.addEventListener('click', () => addToCart(product, clamp(), addButton));

      buyRow = el('div', { class: 'buy-row' },
        el('div', { class: 'qty' }, minus, input, plus), addButton);
    }

    root.replaceChildren(
      el('div', { class: 'product-detail' },
        productImage(product, 'detail-media'),
        el('div', { class: 'detail-info' },
          el('span', { class: 'card-category', text: product.category_name || 'Uncategorised' }),
          el('h1', { text: product.name }),
          stockBadge(stock),
          el('div', { class: 'detail-price', text: formatPrice(product.price) }),
          product.description ? el('p', { class: 'detail-desc', text: product.description }) : null,
          el('ul', { class: 'detail-list' },
            el('li', {}, el('span', { text: 'Category' }), el('span', { text: product.category_name || 'None' })),
            el('li', {}, el('span', { text: 'Availability' }),
              el('span', { text: stock === 0 ? 'Out of stock' : `${stock} available` }))
          ),
          buyRow,
          el('p', {}, el('a', { href: '/', text: '← Back to shop' }))
        )
      )
    );
  }

  async function addToCart(product, quantity, button) {
    if (!isLoggedIn()) { requireLogin(); return; }

    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Adding...';
    try {
      await api('/cart/items', {
        method: 'POST',
        body: { product_id: Number(product.id), quantity },
        auth: true,
      });
      toast(`${quantity} × ${product.name} added to your cart`, 'success');
      App.refreshCartCount();
    } catch (err) {
      if (err.status === 401) requireLogin();
      else toast(err.message, 'error');
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  function showNotFound() {
    crumbs.replaceChildren();
    root.replaceChildren(
      el('div', { class: 'empty-state' },
        el('h3', { text: 'Product not found' }),
        el('p', { text: 'It may have been removed, or the link is wrong.' }),
        el('a', { href: '/', class: 'btn btn-primary', text: 'Back to shop' })
      )
    );
  }

  function showError(message) {
    root.replaceChildren(
      el('div', { class: 'empty-state' },
        el('h3', { text: 'Something went wrong' }),
        el('p', { text: message }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Try again', onclick: loadProduct })
      )
    );
  }
})();