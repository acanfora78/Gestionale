/* MATPSTORE — carrello AJAX, cart drawer, righe collegate (personalizzazione) */
(() => {
  const { lock, unlock, trapFocus, debounce, toast, parseHTML } = window.MATP;

  const sectionIds = () => {
    const ids = ['cart-icon-bubble'];
    if (document.getElementById('CartDrawer')) ids.push('cart-drawer');
    document.querySelectorAll('[data-main-cart]').forEach((el) => ids.push(el.dataset.sectionId));
    return ids;
  };

  const renderSections = (sections = {}) => {
    Object.entries(sections).forEach(([id, html]) => {
      if (!html) return;
      const doc = parseHTML(html);
      if (id === 'cart-drawer') {
        const fresh = doc.getElementById('CartDrawer');
        const drawer = document.getElementById('CartDrawer');
        if (fresh && drawer) {
          drawer.innerHTML = fresh.innerHTML;
          drawer.classList.toggle('is-empty', fresh.classList.contains('is-empty'));
          drawer.bind();
        }
      } else if (id === 'cart-icon-bubble') {
        const bubble = document.getElementById('cart-icon-bubble');
        const source = doc.querySelector('.shopify-section') || doc.body;
        if (bubble) bubble.innerHTML = source.innerHTML;
      } else {
        const target = document.getElementById(`shopify-section-${id}`);
        const source = doc.getElementById(`shopify-section-${id}`);
        if (target && source) target.innerHTML = source.innerHTML;
      }
    });
  };

  const post = async (url, body) => {
    const response = await fetch(`${url}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...body, sections: sectionIds(), sections_url: window.location.pathname })
    });
    const data = await response.json();
    if (!response.ok || data.status) throw new Error(data.description || data.message || window.theme.strings.error);
    return data;
  };

  const cart = {
    async add(items) {
      const data = await post(window.routes.cart_add, { items });
      renderSections(data.sections);
      document.dispatchEvent(new CustomEvent('cart:updated'));
      if (window.theme.cartType === 'drawer' && document.getElementById('CartDrawer')) {
        document.getElementById('CartDrawer').open();
      } else {
        window.location.href = window.routes.cart;
      }
      return data;
    },
    async update(updates) {
      const data = await post(window.routes.cart_update, { updates });
      renderSections(data.sections);
      document.dispatchEvent(new CustomEvent('cart:updated'));
      return data;
    }
  };
  window.MATP.cart = cart;

  /* ---------- Drawer ---------- */
  class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.overlay = document.querySelector('[data-cart-overlay]');
      this.overlay?.addEventListener('click', () => this.close());
      this.addEventListener('keydown', (event) => event.key === 'Escape' && this.close());
      this.bind();
      document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-cart-open]');
        if (!trigger || window.theme.cartType !== 'drawer') return;
        if (document.body.classList.contains('template-cart')) return;
        event.preventDefault();
        this.open(trigger);
      });
    }

    bind() {
      this.querySelectorAll('[data-drawer-close]').forEach((btn) => btn.addEventListener('click', () => this.close()));
    }

    open(opener) {
      this.opener = opener || document.activeElement;
      this.classList.add('is-open');
      this.overlay?.classList.add('is-active');
      lock();
      this.release?.();
      this.release = trapFocus(this);
      setTimeout(() => this.querySelector('[data-drawer-close]')?.focus(), 60);
    }

    close() {
      this.classList.remove('is-open');
      this.overlay?.classList.remove('is-active');
      this.release?.();
      unlock();
      this.opener?.focus?.();
    }
  }
  customElements.define('cart-drawer', CartDrawer);

  /* ---------- Righe carrello ---------- */
  class CartItems extends HTMLElement {
    connectedCallback() {
      const queue = debounce((input) => this.change(input.closest('[data-key]'), Number(input.value)), 350);
      this.addEventListener('change', (event) => {
        if (event.target.matches('[data-quantity]')) queue(event.target);
      });
      this.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-remove]');
        if (remove) this.change(remove.closest('[data-key]'), 0);
      });
    }

    async change(line, quantity) {
      if (!line) return;
      const updates = { [line.dataset.key]: quantity };
      // la personalizzazione collegata segue sempre la quantità della maglia
      const linkId = line.dataset.linkId;
      if (linkId) {
        document.querySelectorAll(`[data-linked-to="${linkId}"]`).forEach((addon) => {
          updates[addon.dataset.key] = quantity;
        });
      }
      this.classList.add('is-loading');
      try {
        await cart.update(updates);
      } catch (error) {
        toast(error.message);
        this.classList.remove('is-loading');
      }
    }
  }
  customElements.define('cart-items', CartItems);

  /* ---------- Quick add dalle card ---------- */
  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-quick-add]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button?.classList.add('is-loading');
    try {
      await cart.add([{ id: Number(form.querySelector('[name="id"]').value), quantity: 1 }]);
    } catch (error) {
      toast(error.message);
    } finally {
      button?.classList.remove('is-loading');
    }
  });
})();
