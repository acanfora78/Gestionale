/* MATPSTORE — pulsante "10% di sconto" + popup newsletter (una volta per sessione) */
(() => {
  class PromoPopup extends HTMLElement {
    connectedCallback() {
      this.key = this.dataset.key || 'matp-promo';
      this.modal = this.querySelector('modal-dialog');
      const success = this.querySelector('[data-promo-success]');
      const store = this.storage();

      if (success) {
        this.hidden = false;
        this.querySelector('.promo__trigger').hidden = true;
        store?.setItem(this.key, 'subscribed');
        requestAnimationFrame(() => this.modal.open());
      } else if (!store || !store.getItem(this.key)) {
        this.hidden = false;
        const delay = Number(this.dataset.delay || 0);
        if (delay > 0 && !store?.getItem(`${this.key}-auto`)) {
          setTimeout(() => {
            if (this.modal.classList.contains('is-open') || this.hidden) return;
            store?.setItem(`${this.key}-auto`, '1');
            this.modal.open(this.querySelector('[data-promo-open]'));
          }, delay * 1000);
        }
      }

      this.querySelector('[data-promo-open]').addEventListener('click', (event) => this.modal.open(event.currentTarget));
      this.querySelector('[data-promo-dismiss]').addEventListener('click', () => this.dismiss());
      this.querySelector('[data-promo-copy]')?.addEventListener('click', (event) => this.copy(event.currentTarget));
    }

    storage() {
      try {
        return window.sessionStorage;
      } catch (error) {
        return null;
      }
    }

    dismiss() {
      this.storage()?.setItem(this.key, 'dismissed');
      this.querySelector('.promo__trigger').hidden = true;
    }

    async copy(button) {
      const code = this.querySelector('[data-promo-code]')?.textContent.trim();
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = button.dataset.copied;
      } catch (error) {
        /* clipboard non disponibile: il codice resta visibile */
      }
    }
  }
  customElements.define('promo-popup', PromoPopup);
})();
