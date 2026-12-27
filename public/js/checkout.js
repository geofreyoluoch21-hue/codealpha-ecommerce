/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/checkout.js
 * Author: YourboyGeoff
 *
 * The checkout page: shipping details, order summary and placing the order.
 * Payment is simulated: the customer pays on delivery.
 */
(() => {
  const { api, el, formatPrice, requireLogin, isLoggedIn, getUser } = App;

  const root = document.getElementById('checkout-root');
  const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;
  const FIELDS = ['shipping_name', 'shipping_phone', 'shipping_address', 'shipping_city'];

  if (!isLoggedIn()) {
    requireLogin();
    return;
  }
  init();

  async function init() {
    try {
      const data = await api('/cart', { auth: true });
      render(data.cart);
    } catch (err) {
      if (err.status === 401) { requireLogin(); return; }
      root.replaceChildren(App.errorState(err.message, init));
    }
  }

  function group(name, label, options = {}) {
    const { type = 'text', autocomplete, maxlength, textarea = false, value = '' } = options;
    const attrs = {
      class: 'form-input', id: name, name, autocomplete,
      maxlength: String(maxlength), 'aria-describedby': `${name}-error`,
    };
    const input = textarea ? el('textarea', { ...attrs, rows: '3' }) : el('input', { ...attrs, type });
    input.value = value;
    return el('div', { class: 'form-group' },
      el('label', { class: 'form-label', for: name, text: label }),
      input,
      el('p', { class: 'form-error', id: `${name}-error` })
    );
  }

  function render(cart) {
    if (cart.items.length === 0) {
      root.replaceChildren(App.emptyState(
        'Your cart is empty',
        'Add something to your cart before checking out.',
        el('a', { href: '/', class: 'btn btn-primary', text: 'Continue shopping' })
      ));
      return;
    }

    const blocked = cart.items.some((item) => !item.available);
    const user = getUser() || {};

    const alertBox = el('div', { class: 'alert alert-error', id: 'form-alert', role: 'alert', hidden: true });
    const placeButton = el('button', {
      type: 'submit', class: 'btn btn-primary btn-block', text: 'Place order', disabled: blocked,
    });

    const form = el('form', { id: 'checkout-form', novalidate: true },
      alertBox,
      blocked ? el('div', { class: 'alert alert-warning' },
        'Some items in your cart are unavailable in the quantity you chose. ',
        el('a', { href: '/cart.html', text: 'Fix your cart' }), ' before placing the order.') : null,
      group('shipping_name', 'Full name', { autocomplete: 'name', maxlength: 100, value: user.full_name || '' }),
      group('shipping_phone', 'Phone number', { type: 'tel', autocomplete: 'tel', maxlength: 20 }),
      group('shipping_address', 'Delivery address', { autocomplete: 'street-address', maxlength: 300, textarea: true }),
      group('shipping_city', 'City', { autocomplete: 'address-level2', maxlength: 100 }),
      placeButton
    );

    const summaryItems = cart.items.map((item) => el('li', {},
      el('span', { text: `${item.name} × ${item.quantity}` }),
      el('span', { text: formatPrice(item.line_total) })
    ));

    root.replaceChildren(
      el('div', { class: 'two-col' },
        el('section', { class: 'panel' }, el('h2', { text: 'Delivery details' }), form),
        el('aside', { class: 'panel summary' },
          el('h2', { text: 'Order summary' }),
          el('ul', { class: 'summary-list' }, ...summaryItems),
          el('div', { class: 'summary-row' }, el('span', { text: 'Delivery' }), el('span', { text: 'Free' })),
          el('div', { class: 'summary-row summary-total' },
            el('span', { text: 'Total' }), el('span', { text: formatPrice(cart.subtotal) })),
          el('p', { class: 'note', text: 'Payment: pay on delivery. No card details are needed.' }),
          el('a', { href: '/cart.html', class: 'btn btn-outline btn-block', text: 'Edit cart' })
        )
      )
    );

    form.addEventListener('submit', (event) => submit(event, form, alertBox, placeButton));
  }

  // ---------- Errors ----------
  function setError(name, message) {
    const box = document.getElementById(`${name}-error`);
    const input = document.getElementById(name);
    if (!box || !input) return;
    box.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function showAlert(alertBox, ...content) {
    alertBox.replaceChildren(...content);
    alertBox.hidden = content.length === 0;
  }

  function validate(values) {
    const errors = {};
    if (values.shipping_name.length < 2 || values.shipping_name.length > 100) errors.shipping_name = 'Name must be 2 to 100 characters';
    if (!PHONE_PATTERN.test(values.shipping_phone)) errors.shipping_phone = 'Please enter a valid phone number';
    if (values.shipping_address.length < 5 || values.shipping_address.length > 300) errors.shipping_address = 'Address must be 5 to 300 characters';
    if (values.shipping_city.length < 2 || values.shipping_city.length > 100) errors.shipping_city = 'City must be 2 to 100 characters';
    return errors;
  }

  function handleServerError(err, alertBox) {
    if (err.status === 401) { requireLogin(); return; }

    if (err.status === 409 && err.data && Array.isArray(err.data.problems)) {
      showAlert(alertBox,
        el('strong', { text: 'Some items are no longer available:' }),
        el('ul', {}, ...err.data.problems.map((p) => el('li', {
          text: `${p.name}: you asked for ${p.requested}, only ${p.available} available`,
        }))),
        el('a', { href: '/cart.html', text: 'Go back to your cart to fix this' })
      );
      return;
    }

    if (err.status === 400 && err.data && Array.isArray(err.data.errors)) {
      let focused = false;
      for (const item of err.data.errors) {
        const box = document.getElementById(`${item.field}-error`);
        if (box && !box.textContent) {
          setError(item.field, item.message);
          if (!focused) { document.getElementById(item.field).focus(); focused = true; }
        }
      }
      if (focused) return;
    }
    showAlert(alertBox, el('span', { text: err.message }));
  }

  // ---------- Placing the order ----------
  async function submit(event, form, alertBox, placeButton) {
    event.preventDefault();
    FIELDS.forEach((name) => setError(name, ''));
    showAlert(alertBox);

    const values = {};
    FIELDS.forEach((name) => { values[name] = form.elements[name].value.trim(); });

    const errors = validate(values);
    const failed = Object.keys(errors);
    if (failed.length > 0) {
      failed.forEach((name) => setError(name, errors[name]));
      form.elements[failed[0]].focus();
      return;
    }

    placeButton.disabled = true;
    placeButton.textContent = 'Placing order...';
    try {
      const data = await api('/orders', { method: 'POST', body: values, auth: true });
      location.href = `/order.html?id=${encodeURIComponent(data.order.id)}&placed=1`;
    } catch (err) {
      handleServerError(err, alertBox);
      placeButton.disabled = false;
      placeButton.textContent = 'Place order';
    }
  }
})();
