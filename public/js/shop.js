/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/shop.js
 * Author: YourboyGeoff
 *
 * The shop page: categories, search, sorting, pagination and add to cart.
 * Search, category, sort and page live in the address bar, so links can be
 * shared and the Back button works.
 */
(() => {
  const { api, el, formatPrice, productImage, stockBadge, toast, requireLogin, isLoggedIn } = App;

  const PAGE_SIZE = 12;
  const SORTS = ['newest', 'price_asc', 'price_desc', 'name'];

  const grid = document.getElementById('product-grid');
  const summary = document.getElementById('result-summary');
  const pagination = document.getElementById('pagination');
  const chipsBox = document.getElementById('category-list');
  const sortSelect = document.getElementById('sort-select');
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');

  let state = readState();
  let categories = [];
  let latestRequest = 0; // used to ignore slow, outdated responses

  // ---------- State kept in the address bar ----------
  function readState() {
    const p = new URLSearchParams(location.search);
    const category = p.get('category') || '';
    const page = p.get('page') || '';
    return {
      search: (p.get('search') || '').slice(0, 100),
      category: /^\d{1,10}$/.test(category) ? category : '',
      sort: SORTS.includes(p.get('sort')) ? p.get('sort') : 'newest',
      page: /^\d{1,6}$/.test(page) ? Math.max(1, parseInt(page, 10)) : 1,
    };
  }

  function writeUrl(push) {
    const p = new URLSearchParams();
    if (state.search) p.set('search', state.search);
    if (state.category) p.set('category', state.category);
    if (state.sort !== 'newest') p.set('sort', state.sort);
    if (state.page > 1) p.set('page', String(state.page));
    const query = p.toString();
    const url = location.pathname + (query ? `?${query}` : '');
    history[push ? 'pushState' : 'replaceState']({}, '', url);
  }

  // Any change goes back to page 1, unless the change sets the page itself.
  function update(changes) {
    state = { ...state, page: 1, ...changes };
    writeUrl(true);
    syncControls();
    loadProducts();
  }

  function syncControls() {
    searchInput.value = state.search;
    sortSelect.value = state.sort;
    renderChips();
  }

  // ---------- Categories ----------
  function chip(label, count, active, id) {
    return el('button', {
      type: 'button',
      class: 'chip' + (active ? ' active' : ''),
      'aria-pressed': String(active),
      onclick: () => update({ category: id }),
    }, label, count === null ? null : el('small', { text: `(${count})` }));
  }

  function renderChips() {
    chipsBox.replaceChildren(
      chip('All', null, state.category === '', ''),
      ...categories.map((c) => chip(c.name, c.product_count, state.category === String(c.id), String(c.id)))
    );
  }

  async function loadCategories() {
    try {
      const data = await api('/categories');
      categories = data.categories;
    } catch {
      categories = []; // the shop still works with just the "All" button
    }
    renderChips();
  }

  // ---------- Products ----------
  function showSkeletons() {
    grid.replaceChildren(...Array.from({ length: 8 }, () => el('div', { class: 'card skeleton' })));
  }

  async function addToCart(product, button) {
    if (!isLoggedIn()) { requireLogin(); return; }

    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Adding...';
    try {
      await api('/cart/items', {
        method: 'POST',
        body: { product_id: Number(product.id), quantity: 1 },
        auth: true,
      });
      toast(`${product.name} added to your cart`, 'success');
      App.refreshCartCount();
    } catch (err) {
      if (err.status === 401) requireLogin();
      else toast(err.message, 'error');
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  function productCard(product) {
    const outOfStock = product.stock_quantity === 0;
    const link = `/product.html?id=${encodeURIComponent(product.id)}`;

    const button = el('button', {
      type: 'button',
      class: 'btn btn-primary btn-block',
      text: outOfStock ? 'Out of stock' : 'Add to cart',
      disabled: outOfStock,
    });
    button.addEventListener('click', () => addToCart(product, button));

    return el('article', { class: 'card' },
      el('a', { href: link, class: 'card-media-link', 'aria-label': product.name },
        productImage(product, 'card-media')),
      el('div', { class: 'card-body' },
        el('span', { class: 'card-category', text: product.category_name || 'Uncategorised' }),
        el('h3', { class: 'card-title' }, el('a', { href: link, text: product.name })),
        el('div', { class: 'card-meta' },
          el('span', { class: 'price', text: formatPrice(product.price) }),
          stockBadge(product.stock_quantity))
      ),
      el('div', { class: 'card-actions' }, button)
    );
  }

  function renderSummary(p) {
    const parts = [`${p.total} product${p.total === 1 ? '' : 's'}`];
    if (state.search) parts.push(`matching “${state.search}”`);
    const selected = categories.find((c) => String(c.id) === state.category);
    if (selected) parts.push(`in ${selected.name}`);
    summary.textContent = parts.join(' ');
  }

  function renderPagination(p) {
    pagination.replaceChildren();
    if (p.totalPages <= 1) return;
    pagination.append(
      el('button', {
        type: 'button', class: 'btn btn-outline btn-sm', text: 'Previous',
        disabled: p.page <= 1, onclick: () => update({ page: p.page - 1 }),
      }),
      el('span', { text: `Page ${p.page} of ${p.totalPages}` }),
      el('button', {
        type: 'button', class: 'btn btn-outline btn-sm', text: 'Next',
        disabled: p.page >= p.totalPages, onclick: () => update({ page: p.page + 1 }),
      })
    );
  }

  function renderMessage(title, text, buttonLabel, onClick) {
    grid.replaceChildren(
      el('div', { class: 'empty-state' },
        el('h3', { text: title }),
        el('p', { text }),
        buttonLabel ? el('button', { type: 'button', class: 'btn btn-primary', text: buttonLabel, onclick: onClick }) : null
      )
    );
  }

  async function loadProducts() {
    const requestNumber = ++latestRequest;
    showSkeletons();

    const params = new URLSearchParams({ page: state.page, limit: PAGE_SIZE, sort: state.sort });
    if (state.search) params.set('search', state.search);
    if (state.category) params.set('category', state.category);

    try {
      const data = await api(`/products?${params.toString()}`);
      if (requestNumber !== latestRequest) return; // a newer request has taken over

      // The saved page number no longer exists (for example, an old link): go to page 1.
      if (data.products.length === 0 && data.pagination.total > 0 && state.page > 1) {
        state.page = 1;
        writeUrl(false);
        return loadProducts();
      }

      renderSummary(data.pagination);
      renderPagination(data.pagination);

      if (data.products.length === 0) {
        renderMessage('No products found', 'Try a different search or category.', 'Clear filters',
          () => update({ search: '', category: '' }));
        return;
      }
      grid.replaceChildren(...data.products.map(productCard));
    } catch (err) {
      if (requestNumber !== latestRequest) return;
      summary.textContent = '';
      pagination.replaceChildren();
      renderMessage('Something went wrong', err.message, 'Try again', loadProducts);
    }
  }

  // ---------- Events ----------
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    update({ search: searchInput.value.trim().slice(0, 100) });
  });
  sortSelect.addEventListener('change', () => update({ sort: sortSelect.value }));
  window.addEventListener('popstate', () => {
    state = readState();
    syncControls();
    loadProducts();
  });

  syncControls();
  loadCategories();
  loadProducts();
})();