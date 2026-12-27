/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/admin-products.js
 * Author: YourboyGeoff
 *
 * Admin product management: list, search, add, edit, hide/show and delete.
 */
(() => {
  const { api, el, formatPrice, productImage, toast } = App;

  const PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;
  const LOCAL_IMAGE = /^\/images\/products\/[A-Za-z0-9._-]+\.(svg|png|jpe?g|webp|gif)$/i;
  const FIELDS = ['name', 'description', 'price', 'stock_quantity', 'category_id', 'image_url'];

  if (!App.adminGuard('/admin/products.html')) return;

  const state = { search: '', page: 1 };
  let categories = [];
  let editing = null; // the product being edited, or null when adding a new one

  let panel; let form; let formTitle; let tableBox; let pagerBox; let searchInput; let formAlert;

  init();

  async function init() {
    try {
      const data = await api('/categories');
      categories = data.categories;
    } catch { categories = []; }
    buildPage();
    loadProducts();
  }

  // ---------- Page skeleton ----------
  function buildPage() {
    searchInput = el('input', { type: 'search', placeholder: 'Search products...', maxlength: '100', 'aria-label': 'Search products' });
    const searchForm = el('form', { class: 'inline-form' },
      searchInput, el('button', { type: 'submit', class: 'btn btn-outline btn-sm', text: 'Search' }));
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      state.search = searchInput.value.trim();
      state.page = 1;
      loadProducts();
    });

    formTitle = el('h2', { text: 'Add product' });
    formAlert = el('div', { class: 'alert alert-error', role: 'alert', hidden: true });
    form = buildForm();
    panel = el('section', { class: 'panel', hidden: true }, formTitle, formAlert, form);

    tableBox = el('div', { class: 'panel' });
    pagerBox = el('nav', { class: 'pagination', 'aria-label': 'Pagination' });

    App.adminContent().replaceChildren(
      el('div', { class: 'toolbar-row' }, searchForm,
        el('button', { type: 'button', class: 'btn btn-primary', text: '+ Add product', onclick: () => openForm(null) })),
      panel,
      tableBox,
      pagerBox
    );
  }

  function field(name, label, control) {
    return el('div', { class: 'form-group' },
      el('label', { class: 'form-label', for: name, text: label }),
      control,
      el('p', { class: 'form-error', id: `${name}-error` })
    );
  }

  function buildForm() {
    const common = (name) => ({ class: 'form-input', id: name, name, 'aria-describedby': `${name}-error` });

    const category = el('select', common('category_id'),
      el('option', { value: '', text: 'No category' }),
      ...categories.map((c) => el('option', { value: String(c.id), text: c.name })));

    const description = el('textarea', { ...common('description'), rows: '3', maxlength: '2000' });

    const formEl = el('form', { novalidate: true },
      el('div', { class: 'form-grid' },
        el('div', { class: 'full' }, field('name', 'Name', el('input', { ...common('name'), type: 'text', maxlength: '200' }))),
        el('div', { class: 'full' }, field('description', 'Description', description)),
        field('price', 'Price (KES)', el('input', { ...common('price'), type: 'text', inputmode: 'decimal', placeholder: 'e.g. 1500 or 1500.50' })),
        field('stock_quantity', 'Stock quantity', el('input', { ...common('stock_quantity'), type: 'text', inputmode: 'numeric' })),
        field('category_id', 'Category', category),
        field('image_url', 'Picture address (optional)', el('input', { ...common('image_url'), type: 'text', maxlength: '500',
          placeholder: '/images/products/name.svg or https://...' }))
      ),
      el('label', { class: 'checkbox-row' },
        el('input', { type: 'checkbox', id: 'is_active', name: 'is_active', checked: true }),
        el('span', { text: 'Visible in the shop' })),
      el('div', { class: 'form-actions' },
        el('button', { type: 'submit', class: 'btn btn-primary', text: 'Save product' }),
        el('button', { type: 'button', class: 'btn btn-outline', text: 'Cancel', onclick: closeForm }))
    );
    formEl.addEventListener('submit', save);
    return formEl;
  }

  function openForm(product) {
    editing = product;
    clearErrors();
    formTitle.textContent = product ? `Edit product #${product.id}` : 'Add product';
    form.elements.name.value = product ? product.name : '';
    form.elements.description.value = product && product.description ? product.description : '';
    form.elements.price.value = product ? String(product.price) : '';
    form.elements.stock_quantity.value = product ? String(product.stock_quantity) : '';
    form.elements.category_id.value = product && product.category_id ? String(product.category_id) : '';
    form.elements.image_url.value = product && product.image_url ? product.image_url : '';
    form.elements.is_active.checked = product ? product.is_active : true;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.name.focus();
  }

  function closeForm() {
    panel.hidden = true;
    editing = null;
    clearErrors();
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

  function clearErrors() {
    FIELDS.forEach((name) => setError(name, ''));
    formAlert.hidden = true;
    formAlert.textContent = '';
  }

  function isAllowedImage(value) {
    if (LOCAL_IMAGE.test(value)) return true;
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch { return false; }
  }

  function validate(values) {
    const errors = {};
    if (values.name.length < 2 || values.name.length > 200) errors.name = 'Name must be 2 to 200 characters';
    if (values.description.length > 2000) errors.description = 'Description must be at most 2000 characters';
    if (!PRICE_PATTERN.test(values.priceText)) errors.price = 'Price must be a positive number with at most 2 decimals';
    if (!/^\d{1,7}$/.test(values.stockText) || Number(values.stockText) > 1000000) {
      errors.stock_quantity = 'Stock must be a whole number from 0 to 1000000';
    }
    if (values.image_url && (values.image_url.length > 500 || !isAllowedImage(values.image_url))) {
      errors.image_url = 'Use a full http(s) link or a path like /images/products/name.jpg';
    }
    return errors;
  }

  // ---------- Saving ----------
  async function save(event) {
    event.preventDefault();
    clearErrors();

    const values = {
      name: form.elements.name.value.trim(),
      description: form.elements.description.value.trim(),
      priceText: form.elements.price.value.trim(),
      stockText: form.elements.stock_quantity.value.trim(),
      image_url: form.elements.image_url.value.trim(),
    };
    const errors = validate(values);
    const failed = Object.keys(errors);
    if (failed.length > 0) {
      failed.forEach((name) => setError(name, errors[name]));
      form.elements[failed[0]].focus();
      return;
    }

    const body = {
      name: values.name,
      description: values.description,
      price: Number(values.priceText),
      stock_quantity: parseInt(values.stockText, 10),
      category_id: form.elements.category_id.value ? Number(form.elements.category_id.value) : null,
      image_url: values.image_url,
      is_active: form.elements.is_active.checked,
    };

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      await api(editing ? `/admin/products/${editing.id}` : '/admin/products', {
        method: editing ? 'PATCH' : 'POST', body, auth: true,
      });
      toast(editing ? 'Product updated' : 'Product created', 'success');
      closeForm();
      loadProducts();
    } catch (err) {
      handleSaveError(err);
    } finally {
      submitButton.disabled = false;
    }
  }

  function handleSaveError(err) {
    if (err.status === 401 || err.status === 403) { App.adminError(err); return; }
    if (err.status === 400 && err.data && Array.isArray(err.data.errors)) {
      let mapped = false;
      for (const item of err.data.errors) {
        const box = document.getElementById(`${item.field}-error`);
        if (box && !box.textContent) { setError(item.field, item.message); mapped = true; }
      }
      if (mapped) return;
    }
    formAlert.textContent = err.message;
    formAlert.hidden = false;
  }

  // ---------- The list ----------
  async function loadProducts() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (state.search) params.set('search', state.search);
    try {
      const data = await api(`/admin/products?${params.toString()}`, { auth: true });
      renderTable(data.products);
      App.renderPager(pagerBox, data.pagination, (page) => { state.page = page; loadProducts(); });
    } catch (err) {
      if (err.status === 401 || err.status === 403) { App.adminError(err); return; }
      tableBox.replaceChildren(App.errorState(err.message, loadProducts));
    }
  }

  async function toggleVisible(product) {
    try {
      await api(`/admin/products/${product.id}`, { method: 'PATCH', body: { is_active: !product.is_active }, auth: true });
      toast(product.is_active ? 'Product hidden from the shop' : 'Product is visible again', 'success');
      loadProducts();
    } catch (err) { App.adminError(err); }
  }

  async function remove(product) {
    const ok = window.confirm(`Delete "${product.name}"?\nIf it appears in past orders it will be hidden instead of deleted.`);
    if (!ok) return;
    try {
      const data = await api(`/admin/products/${product.id}`, { method: 'DELETE', auth: true });
      toast(data.archived ? 'Product has past orders, so it was hidden instead' : 'Product deleted', 'success');
      if (editing && editing.id === product.id) closeForm();
      loadProducts();
    } catch (err) { App.adminError(err); }
  }

  function renderTable(products) {
    if (products.length === 0) {
      tableBox.replaceChildren(App.emptyState('No products found', 'Try a different search, or add a product.'));
      return;
    }

    const rows = products.map((product) => el('tr', {},
      el('td', {}, productImage(product, 'thumb')),
      el('td', {},
        el('strong', { text: product.name }),
        el('div', { class: 'muted', text: product.category_name || 'No category' })),
      el('td', { class: 'num', text: formatPrice(product.price) }),
      el('td', { class: 'num', text: String(product.stock_quantity) }),
      el('td', {}, el('span', {
        class: product.is_active ? 'badge badge-ok' : 'badge badge-warn',
        text: product.is_active ? 'Visible' : 'Hidden' })),
      el('td', {}, el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn btn-outline btn-sm', text: 'Edit', onclick: () => openForm(product) }),
        el('button', { type: 'button', class: 'btn btn-outline btn-sm', text: product.is_active ? 'Hide' : 'Show',
          onclick: () => toggleVisible(product) }),
        el('button', { type: 'button', class: 'btn btn-outline btn-sm btn-danger', text: 'Delete', onclick: () => remove(product) })))
    ));

    tableBox.replaceChildren(
      el('div', { class: 'table-wrap' },
        el('table', { class: 'table' },
          el('thead', {}, el('tr', {},
            el('th', { text: '' }), el('th', { text: 'Product' }), el('th', { class: 'num', text: 'Price' }),
            el('th', { class: 'num', text: 'Stock' }), el('th', { text: 'Status' }), el('th', { text: 'Actions' }))),
          el('tbody', {}, ...rows)
        )
      )
    );
  }
})();
