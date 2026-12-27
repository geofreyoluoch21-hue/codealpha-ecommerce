/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   public/js/auth.js
 * Author: YourboyGeoff
 *
 * Logic for the login and register pages.
 */
(() => {
  const { api, saveSession, isLoggedIn } = App;

  const form = document.getElementById('login-form') || document.getElementById('register-form');
  if (!form) return;

  const isRegister = form.id === 'register-form';
  const alertBox = document.getElementById('form-alert');
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.textContent;
  const FIELDS = ['full_name', 'email', 'password', 'confirm_password'];
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Only same-site paths are allowed as a "go back to" address. Anything else
  // (https://evil.com, //evil.com, javascript:...) becomes the home page.
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '/';
    return /^\/(?![\/\\])[A-Za-z0-9\-._~\/?=&%]*$/.test(next) ? next : '/';
  }

  // Keep the "go back to" address when switching between login and register.
  if (new URLSearchParams(location.search).has('next')) {
    document.querySelectorAll('[data-keep-next]').forEach((link) => {
      link.href += `?next=${encodeURIComponent(safeNext())}`;
    });
  }

  // Already logged in? Check the session is still valid, then leave this page.
  if (isLoggedIn()) {
    api('/auth/me', { auth: true })
      .then(() => location.replace(safeNext()))
      .catch(() => { /* session expired: stay and show the form */ });
  }

  // ---------- Showing errors ----------
  function field(name) { return form.elements[name]; }

  function setError(name, message) {
    const input = field(name);
    const box = document.getElementById(`${name}-error`);
    if (!input || !box) return;
    box.textContent = message || '';
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function showAlert(message) {
    alertBox.textContent = message || '';
    alertBox.hidden = !message;
  }

  function clearErrors() {
    FIELDS.forEach((name) => setError(name, ''));
    showAlert('');
  }

  // ---------- Checking the form before sending (the server checks again) ----------
  function validate() {
    const errors = {};
    const email = field('email').value.trim();
    const password = field('password').value;

    if (!EMAIL_PATTERN.test(email)) errors.email = 'Please enter a valid email address';

    if (isRegister) {
      const name = field('full_name').value.trim();
      if (name.length < 2 || name.length > 100) errors.full_name = 'Full name must be 2 to 100 characters';

      if (password.length < 8 || password.length > 72) errors.password = 'Password must be 8 to 72 characters';
      else if (!/[A-Za-z]/.test(password)) errors.password = 'Password must contain at least one letter';
      else if (!/[0-9]/.test(password)) errors.password = 'Password must contain at least one number';

      if (field('confirm_password').value !== password) errors.confirm_password = 'Passwords do not match';
    } else if (!password) {
      errors.password = 'Password is required';
    }
    return errors;
  }

  function handleServerError(err) {
    // The server lists problems per field: show each one under its own box.
    if (err.status === 400 && err.data && Array.isArray(err.data.errors)) {
      let mapped = false;
      for (const item of err.data.errors) {
        const box = document.getElementById(`${item.field}-error`);
        if (box && !box.textContent) {
          setError(item.field, item.message);
          if (!mapped) field(item.field).focus();
          mapped = true;
        }
      }
      if (!mapped) showAlert(err.message);
      return;
    }
    if (err.status === 409 && isRegister) {
      setError('email', 'An account with this email already exists');
      field('email').focus();
      return;
    }
    showAlert(err.message); // for example "Invalid email or password"
  }

  // ---------- Submitting ----------
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();

    const errors = validate();
    const failed = Object.keys(errors);
    if (failed.length > 0) {
      failed.forEach((name) => setError(name, errors[name]));
      field(failed[0]).focus();
      return;
    }

    const body = { email: field('email').value.trim(), password: field('password').value };
    if (isRegister) body.full_name = field('full_name').value.trim();

    submitButton.disabled = true;
    submitButton.textContent = isRegister ? 'Creating account...' : 'Signing in...';
    try {
      const data = await api(isRegister ? '/auth/register' : '/auth/login', { method: 'POST', body });
      saveSession(data.token, data.user);
      location.href = safeNext();
    } catch (err) {
      handleServerError(err);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
    }
  });

  // ---------- Show / hide password ----------
  document.querySelectorAll('.toggle-password').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.target);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(show));
    });
  });
})();
