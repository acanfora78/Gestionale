/* MATPSTORE — global.js (vanilla, nessuna dipendenza) */
(() => {
  'use strict';

  /* ---------- Utility ---------- */
  const focusableSelector =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const lock = () => document.body.classList.add('is-locked');
  const unlock = () => {
    if (!document.querySelector('.drawer.is-open, .modal.is-open, .menu-drawer.is-open, .search-modal.is-open')) {
      document.body.classList.remove('is-locked');
    }
  };

  const trapFocus = (container) => {
    const handler = (event) => {
      if (event.key !== 'Tab') return;
      const items = [...container.querySelectorAll(focusableSelector)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    container.addEventListener('keydown', handler);
    return () => container.removeEventListener('keydown', handler);
  };

  const debounce = (fn, wait = 250) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };

  const toast = (message) => {
    const el = document.getElementById('Toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(() => (el.hidden = true), 3200);
  };

  const fetchSections = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    return response.text();
  };

  const parseHTML = (html) => new DOMParser().parseFromString(html, 'text/html');

  window.MATP = { lock, unlock, trapFocus, debounce, toast, fetchSections, parseHTML, focusableSelector };

  /* ---------- Header + mega menu ---------- */
  class HeaderComponent extends HTMLElement {
    connectedCallback() {
      this.items = [...this.querySelectorAll('[data-mega]')];
      this.items.forEach((item) => {
        const toggle = item.querySelector('[data-mega-toggle]');
        let timer;
        item.addEventListener('mouseenter', () => {
          clearTimeout(timer);
          this.open(item);
        });
        item.addEventListener('mouseleave', () => {
          timer = setTimeout(() => this.close(item), 120);
        });
        toggle.addEventListener('click', () => (item.classList.contains('is-open') ? this.close(item) : this.open(item)));
        item.addEventListener('focusout', (event) => {
          if (!item.contains(event.relatedTarget)) this.close(item);
        });
      });
      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        const open = this.querySelector('[data-mega].is-open');
        if (open) {
          this.close(open);
          open.querySelector('[data-mega-toggle]').focus();
        }
      });
      const onScroll = () => this.classList.toggle('is-scrolled', window.scrollY > 8);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();

      document.querySelectorAll('[data-menu-open]').forEach((btn) =>
        btn.addEventListener('click', () => document.getElementById('MenuDrawer')?.open(btn))
      );
    }

    open(item) {
      this.items.forEach((other) => other !== item && this.close(other));
      item.classList.add('is-open');
      item.querySelector('[data-mega-toggle]').setAttribute('aria-expanded', 'true');
    }

    close(item) {
      item.classList.remove('is-open');
      item.querySelector('[data-mega-toggle]').setAttribute('aria-expanded', 'false');
    }
  }
  customElements.define('header-component', HeaderComponent);

  /* ---------- Menu mobile a due livelli ---------- */
  class MenuDrawer extends HTMLElement {
    connectedCallback() {
      this.panels = this.querySelector('[data-panels]');
      this.querySelector('[data-menu-close]').addEventListener('click', () => this.close());
      this.querySelectorAll('[data-submenu-open]').forEach((btn) =>
        btn.addEventListener('click', () => this.openSub(btn))
      );
      this.querySelectorAll('[data-submenu-close]').forEach((btn) =>
        btn.addEventListener('click', () => this.closeSub())
      );
      this.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        if (this.panels.classList.contains('has-sub')) this.closeSub();
        else this.close();
      });
    }

    open(opener) {
      this.opener = opener;
      this.classList.add('is-open');
      opener?.setAttribute('aria-expanded', 'true');
      lock();
      this.release = trapFocus(this);
      requestAnimationFrame(() => this.querySelector('[data-menu-close]').focus());
    }

    close() {
      this.closeSub(false);
      this.classList.remove('is-open');
      this.opener?.setAttribute('aria-expanded', 'false');
      this.release?.();
      unlock();
      this.opener?.focus();
    }

    openSub(btn) {
      const panel = document.getElementById(btn.dataset.submenuOpen);
      if (!panel) return;
      this.activeBtn = btn;
      panel.classList.add('is-active');
      this.panels.classList.add('has-sub');
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(() => panel.querySelector('[data-submenu-close]').focus(), 300);
    }

    closeSub(restoreFocus = true) {
      this.querySelectorAll('[data-submenu].is-active').forEach((p) => p.classList.remove('is-active'));
      this.panels.classList.remove('has-sub');
      if (this.activeBtn) {
        this.activeBtn.setAttribute('aria-expanded', 'false');
        if (restoreFocus) this.activeBtn.focus();
        this.activeBtn = null;
      }
    }
  }
  customElements.define('menu-drawer', MenuDrawer);

  /* ---------- Modal generico ---------- */
  class ModalDialog extends HTMLElement {
    connectedCallback() {
      this.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', () => this.close()));
      this.addEventListener('keydown', (event) => event.key === 'Escape' && this.close());
    }

    open(opener) {
      this.opener = opener || document.activeElement;
      this.classList.add('is-open');
      this.setAttribute('aria-hidden', 'false');
      lock();
      this.release = trapFocus(this);
      const target = this.querySelector('[autofocus]') || this.querySelector('[data-modal-close]');
      requestAnimationFrame(() => target?.focus());
      this.dispatchEvent(new CustomEvent('modal:open'));
    }

    close() {
      if (!this.classList.contains('is-open')) return;
      this.classList.remove('is-open');
      this.setAttribute('aria-hidden', 'true');
      this.release?.();
      unlock();
      this.opener?.focus?.();
      this.dispatchEvent(new CustomEvent('modal:close'));
    }
  }
  customElements.define('modal-dialog', ModalDialog);

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-modal-open]');
    if (!opener) return;
    const modal = document.getElementById(opener.dataset.modalOpen);
    if (modal?.open) {
      event.preventDefault();
      modal.open(opener);
    }
  });

  /* ---------- Quantità ---------- */
  class QuantityInput extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input');
      this.querySelectorAll('button[name]').forEach((btn) =>
        btn.addEventListener('click', (event) => {
          event.preventDefault();
          const previous = this.input.value;
          if (btn.name === 'plus') this.input.stepUp();
          else this.input.stepDown();
          if (previous !== this.input.value) this.input.dispatchEvent(new Event('change', { bubbles: true }));
        })
      );
    }
  }
  customElements.define('quantity-input', QuantityInput);

  /* ---------- Reveal on scroll ---------- */
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealItems.length) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }),
      { rootMargin: '0px 0px -8% 0px' }
    );
    revealItems.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Barra annunci: scorrimento automatico se il testo è lungo ---------- */
  const initAnnouncement = (root = document) => {
    root.querySelectorAll('[data-announcement]').forEach((bar) => {
      const mode = bar.dataset.mode;
      if (mode === 'static') return;
      const group = bar.querySelector('.announcement__group');
      const update = () => {
        bar.classList.remove('is-scrolling');
        const overflow = group.scrollWidth > bar.clientWidth;
        if (mode === 'always' || overflow) {
          bar.classList.add('is-scrolling');
          bar.style.setProperty('--ann-duration', `${Math.max(14, group.scrollWidth / 45)}s`);
        }
      };
      update();
      window.addEventListener('resize', debounce(update, 200));
    });
  };
  initAnnouncement();
  document.addEventListener('shopify:section:load', (event) => initAnnouncement(event.target));
})();
