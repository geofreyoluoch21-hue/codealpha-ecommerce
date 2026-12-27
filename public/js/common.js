/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/common.js
 * Author: YourboyGeoff
 *
 * Small helpers shared by the cart, checkout, orders and admin pages.
 */
(() => {
  const { el } = App;

  const dateFormat = new Intl.DateTimeFormat('en-KE', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  App.formatDate = (iso) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
  };

  App.statusBadge = (status) => el('span', { class: `status status-${status}`, text: String(status) });

  App.emptyState = (title, text, ...actions) => el('div', { class: 'empty-state' },
    el('h3', { text: title }),
    el('p', { text }),
    ...actions
  );

  App.errorState = (message, onRetry) => App.emptyState(
    'Something went wrong',
    message,
    el('button', { type: 'button', class: 'btn btn-primary', text: 'Try again', onclick: onRetry })
  );

  // Previous / Next buttons for lists that come in pages.
  App.renderPager = (box, pagination, goToPage) => {
    box.replaceChildren();
    if (!pagination || pagination.totalPages <= 1) return;
    box.append(
      el('button', {
        type: 'button', class: 'btn btn-outline btn-sm', text: 'Previous',
        disabled: pagination.page <= 1, onclick: () => goToPage(pagination.page - 1),
      }),
      el('span', { text: `Page ${pagination.page} of ${pagination.totalPages}` }),
      el('button', {
        type: 'button', class: 'btn btn-outline btn-sm', text: 'Next',
        disabled: pagination.page >= pagination.totalPages, onclick: () => goToPage(pagination.page + 1),
      })
    );
  };
})();
