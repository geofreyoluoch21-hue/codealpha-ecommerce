/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/layout.js
 * Author: YourboyGeoff
 *
 * Draws the site header and footer on every page.
 */
(() => {
  const { el, api, getUser, isLoggedIn, clearSession } = App;

  function navLink(href, label, ...extra) {
    const path = location.pathname;
    const active = path === href || (href === '/' && path === '/index.html');
    return el('a', { href, class: active ? 'active' : null }, label, ...extra);
  }

  function renderHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;

    const user = isLoggedIn() ? getUser() : null;
    const cartCount = el('span', { class: 'badge-count', id: 'cart-count', hidden: true, text: '0' });

    const navItems = [navLink('/', 'Shop')];
    if (user) {
      const firstName = String(user.full_name || 'there').split(' ')[0];
      navItems.push(
        navLink('/cart.html', 'Cart', cartCount),
        navLink('/orders.html', 'My Orders')
      );
      if (user.role === 'admin') navItems.push(navLink('/admin/index.html', 'Admin'));
      navItems.push(
        el('span', { class: 'user-name', text: `Hi, ${firstName}` }),
        el('button', {
          type: 'button',
          class: 'nav-link',
          text: 'Logout',
          onclick: () => { clearSession(); location.href = '/'; },
        })
      );
    } else {
      navItems.push(
        navLink('/login.html', 'Login'),
        el('a', { href: '/register.html', class: 'btn btn-primary btn-sm', text: 'Register' })
      );
    }

    const nav = el('nav', { class: 'nav', id: 'main-nav', 'aria-label': 'Main' }, ...navItems);

    const toggle = el('button', {
      type: 'button',
      class: 'nav-toggle',
      'aria-label': 'Toggle menu',
      'aria-expanded': 'false',
      'aria-controls': 'main-nav',
      text: '☰',
      onclick: () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      },
    });

    const brand = el('a', { class: 'brand', href: '/' },
      el('span', { class: 'brand-mark', 'aria-hidden': 'true', text: 'C' }),
      'CodeAlpha Store'
    );

    header.replaceChildren(el('div', { class: 'container header-inner' }, brand, toggle, nav));
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.replaceChildren(
      el('div', { class: 'container footer-inner' },
        el('p', { text: `© ${new Date().getFullYear()} CodeAlpha Store. Internship project.` }),
        el('p', { text: 'Developed by YourboyGeoff' })
      )
    );
  }

  async function refreshCartCount() {
    const badge = document.getElementById('cart-count');
    if (!badge || !isLoggedIn()) return;
    try {
      const data = await api('/cart', { auth: true });
      badge.textContent = String(data.cart.item_count);
      badge.hidden = data.cart.item_count === 0;
    } catch (err) {
      // Session expired: redraw the header in its logged-out form.
      if (err.status === 401) renderHeader();
    }
  }

  App.refreshCartCount = refreshCartCount;

  renderHeader();
  renderFooter();
  refreshCartCount();
})();