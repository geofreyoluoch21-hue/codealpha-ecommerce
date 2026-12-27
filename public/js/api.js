/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/api.js
 * Author: YourboyGeoff
 *
 * Shared helpers used by every page. Note: the browser only REMEMBERS who is
 * logged in. The server always decides what a user is allowed to do.
 */
const App = (() => {
  const TOKEN_KEY = 'shop_token';
  const USER_KEY = 'shop_user';

  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.status = status;
      this.data = data;
    }
  }

  // ---------- Login session (kept in this browser only) ----------
  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }
  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function saveSession(token, user) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* storage unavailable: ignore */ }
  }
  function clearSession() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* ignore */ }
  }
  function isLoggedIn() {
    return Boolean(getToken() && getUser());
  }

  // ---------- Talking to the server ----------
  async function api(path, { method = 'GET', body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;

    let response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError('Cannot reach the server. Please check your connection.', 0);
    }

    let data = null;
    try { data = await response.json(); } catch { /* no JSON body */ }

    if (!response.ok) {
      // A rejected login token means the saved session is no longer valid.
      if (response.status === 401 && auth) clearSession();
      throw new ApiError((data && data.message) || 'Request failed', response.status, data);
    }
    return data;
  }

  // ---------- Building page content safely ----------
  // el('div', { class: 'box', text: 'Hello' }, childNode, 'more text')
  // Text always goes in as plain text, never as HTML, which blocks XSS.
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'text') node.textContent = value;
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2), value);
      } else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  const priceFormat = new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  function formatPrice(amount) {
    return priceFormat.format(Number(amount) || 0);
  }

  // A picture if the product has one, otherwise a coloured tile with its first letter.
  function productImage(product, className) {
    const wrapper = el('div', { class: className });
    const placeholder = () => el('span', {
      class: 'media-placeholder',
      'aria-hidden': 'true',
      text: (product.name || '?').trim().charAt(0).toUpperCase(),
    });

        if (product.image_url && /^(https?:\/\/|\/images\/products\/)/i.test(product.image_url)) {
      const img = el('img', { src: product.image_url, alt: product.name, loading: 'lazy' });
      img.addEventListener('error', () => {
        img.remove();
        wrapper.append(placeholder());
      });
      wrapper.append(img);
    } else {
      wrapper.append(placeholder());
    }
    return wrapper;
  }

  function stockBadge(stock) {
    if (stock === 0) return el('span', { class: 'badge badge-danger', text: 'Out of stock' });
    if (stock <= 5) return el('span', { class: 'badge badge-warn', text: `Only ${stock} left` });
    return el('span', { class: 'badge badge-ok', text: 'In stock' });
  }

  // ---------- Messages and redirects ----------
  function toast(message, type = 'info') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const node = el('div', { class: `toast toast-${type}`, role: 'status', text: message });
    root.append(node);
    setTimeout(() => node.remove(), 3500);
  }

  function requireLogin() {
    toast('Please log in to continue', 'error');
    const next = encodeURIComponent(location.pathname + location.search);
    setTimeout(() => { location.href = `/login.html?next=${next}`; }, 900);
  }

  return {
    api, ApiError, el, formatPrice, productImage, stockBadge, toast, requireLogin,
    getToken, getUser, saveSession, clearSession, isLoggedIn,
  };
})();