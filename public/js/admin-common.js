/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/admin-common.js
 * Author: YourboyGeoff
 *
 * Shared by the admin pages. The browser only hides the admin pages from
 * non-admins to be helpful: the SERVER is what really protects the data.
 */
(() => {
  const { el, isLoggedIn, getUser, requireLogin, toast } = App;

  const LINKS = [
    ['/admin/index.html', 'Dashboard'],
    ['/admin/products.html', 'Products'],
    ['/admin/orders.html', 'Orders'],
  ];

  App.adminContent = () => document.getElementById('admin-content');

  function denied() {
    App.adminContent().replaceChildren(App.emptyState(
      'Admin access required',
      'You need an administrator account to see this page.',
      el('a', { href: '/', class: 'btn btn-primary', text: 'Back to shop' })
    ));
  }

  // Returns true when the page may continue to load its data.
  App.adminGuard = (activePath) => {
    if (!isLoggedIn()) {
      requireLogin();
      return false;
    }
    const user = getUser();
    if (!user || user.role !== 'admin') {
      denied();
      return false;
    }
    document.getElementById('admin-nav').replaceChildren(
      ...LINKS.map(([href, label]) => el('a', { href, class: href === activePath ? 'active' : null, text: label }))
    );
    return true;
  };

  // Common handling for failed admin requests.
  App.adminError = (err) => {
    if (err.status === 401) { requireLogin(); return; }
    if (err.status === 403) { denied(); return; }
    toast(err.message, 'error');
  };
})();
