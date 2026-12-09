/* MATPSTORE — pagina prodotto: galleria + zoom, varianti a pillole, personalizzazione, sticky ATC */
(() => {
  const { toast } = window.MATP;
  const strings = window.theme.strings;

  /* ---------- Galleria ---------- */
  class ProductGallery extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('[data-gallery-track]');
      this.slides = [...this.querySelectorAll('.gallery__slide')];
      this.thumbs = [...this.querySelectorAll('[data-thumb]')];
      this.counter = this.querySelector('[data-gallery-current]');
      this.index = Math.max(0, this.slides.findIndex((s) => s.classList.contains('is-active')));
      if (this.index > 0) requestAnimationFrame(() => this.goTo(this.index, 'auto'));

      this.querySelector('[data-gallery-prev]')?.addEventListener('click', () => this.goTo(this.index - 1));
      this.querySelector('[data-gallery-next]')?.addEventListener('click', () => this.goTo(this.index + 1));
      this.thumbs.forEach((thumb) => thumb.addEventListener('click', () => this.goTo(Number(thumb.dataset.thumb))));

      let ticking = false;
      this.track.addEventListener(
        'scroll',
        () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(() => {
            const i = Math.round(this.track.scrollLeft / this.track.clientWidth);
            if (i !== this.index) this.setActive(i);
            ticking = false;
          });
        },
        { passive: true }
      );

      this.track.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') this.goTo(this.index + 1);
        if (event.key === 'ArrowLeft') this.goTo(this.index - 1);
      });

      this.initZoom();
    }

    goTo(i, behavior = 'smooth') {
      const total = this.slides.length;
      if (!total) return;
      const next = (i + total) % total;
      this.track.scrollTo({ left: next * this.track.clientWidth, behavior });
      this.setActive(next);
    }

    goToMedia(mediaId) {
      const i = this.slides.findIndex((s) => s.dataset.mediaId === String(mediaId));
      if (i >= 0) this.goTo(i);
    }

    setActive(i) {
      this.index = i;
      this.slides.forEach((s, n) => s.classList.toggle('is-active', n === i));
      this.thumbs.forEach((t, n) => {
        t.classList.toggle('is-active', n === i);
        if (n === i) {
          t.setAttribute('aria-current', 'true');
          t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        } else t.removeAttribute('aria-current');
      });
      if (this.counter) this.counter.textContent = i + 1;
    }

    initZoom() {
      const modal = this.closest('product-info')?.querySelector('.zoom-modal');
      const image = modal?.querySelector('[data-zoom-image]');
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

      this.querySelectorAll('[data-zoom]').forEach((button) => {
        const img = button.querySelector('img');
        button.addEventListener('click', () => {
          if (!modal || !image) return;
          image.src = button.dataset.zoomSrc;
          image.alt = img?.alt || '';
          modal.open(button);
        });
        if (!fine.matches || !img) return;
        button.addEventListener('mousemove', (event) => {
          const rect = button.getBoundingClientRect();
          img.style.transformOrigin = `${((event.clientX - rect.left) / rect.width) * 100}% ${((event.clientY - rect.top) / rect.height) * 100}%`;
          button.classList.add('is-hover-zoom');
        });
        button.addEventListener('mouseleave', () => button.classList.remove('is-hover-zoom'));
      });

      // Nel lightbox: clic per ingrandire ulteriormente e trascinare con il mouse
      const stage = modal?.querySelector('[data-zoom-stage]');
      stage?.addEventListener('click', (event) => {
        if (event.target !== image) return;
        stage.classList.toggle('is-magnified');
      });
      modal?.addEventListener('modal:close', () => stage?.classList.remove('is-magnified'));
    }
  }
  customElements.define('product-gallery', ProductGallery);

  /* ---------- Selettore varianti a pillole ---------- */
  class VariantPicker extends HTMLElement {
    connectedCallback() {
      this.root = this.closest('product-info');
      this.variants = JSON.parse(this.querySelector('[data-variants]').textContent);
      this.fieldsets = [...this.querySelectorAll('[data-option-index]')];
      this.addEventListener('change', () => this.onChange());
      this.updateAvailability();
    }

    selectedOptions() {
      return this.fieldsets.map((fs) => fs.querySelector('input:checked')?.value);
    }

    onChange() {
      const selected = this.selectedOptions();
      this.fieldsets.forEach((fs, i) => {
        const label = fs.querySelector('[data-option-value]');
        if (label) label.textContent = selected[i] || '';
      });
      const variant = this.variants.find((v) => v.options.every((o, i) => o === selected[i]));
      this.updateAvailability();
      this.root?.dispatchEvent(new CustomEvent('variant:change', { detail: { variant } }));
    }

    updateAvailability() {
      const selected = this.selectedOptions();
      this.fieldsets.forEach((fs, index) => {
        fs.querySelectorAll('input').forEach((input) => {
          const candidate = [...selected];
          candidate[index] = input.value;
          const match = this.variants.find((v) => v.options.every((o, i) => o === candidate[i]));
          const available = Boolean(match && match.available);
          input.closest('.pill').classList.toggle('is-unavailable', !available);
        });
      });
    }
  }
  customElements.define('variant-picker', VariantPicker);

  /* ---------- Info prodotto: collega varianti, prezzo, form, sticky ---------- */
  class ProductInfo extends HTMLElement {
    connectedCallback() {
      this.gallery = this.querySelector('product-gallery');
      this.addEventListener('variant:change', (event) => this.onVariant(event.detail.variant));
      this.initPersonalization();
      this.initSticky();
    }

    onVariant(variant) {
      const idInput = this.querySelector('[data-variant-id]');
      const addButton = this.querySelector('[data-add-button]');
      const addLabel = this.querySelector('[data-add-label]');
      const stickyButton = this.querySelector('[data-sticky-button]');

      let label = strings.unavailable;
      let disabled = true;
      if (variant) {
        if (idInput) {
          idInput.value = variant.id;
          idInput.disabled = !variant.available;
        }
        label = variant.available ? strings.addToCart : strings.soldOut;
        disabled = !variant.available;
        this.renderPrice(variant);
        if (variant.media) this.gallery?.goToMedia(variant.media);
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url.toString());
      }
      if (addButton) addButton.disabled = disabled;
      if (addLabel) addLabel.textContent = label;
      if (stickyButton) {
        stickyButton.disabled = disabled;
        stickyButton.textContent = label;
      }
    }

    renderPrice(variant) {
      const box = this.querySelector('[data-product-price]');
      if (box) {
        box.classList.toggle('price--on-sale', Boolean(variant.compare));
        box.querySelector('[data-price-regular]').textContent = variant.price;
        const compare = box.querySelector('[data-price-compare]');
        const discount = box.querySelector('[data-price-discount]');
        compare.hidden = !variant.compare;
        discount.hidden = !variant.compare;
        if (variant.compare) {
          compare.textContent = variant.compare;
          discount.textContent = `-${variant.discount}%`;
        }
      }
      const badge = this.querySelector('[data-gallery-badge]');
      if (badge) {
        badge.hidden = !variant.compare;
        badge.textContent = `-${variant.discount}%`;
      }
      const sticky = this.querySelector('[data-sticky-price]');
      if (sticky) sticky.textContent = variant.price;
    }

    initPersonalization() {
      const box = this.querySelector('[data-personalize]');
      if (!box) return;
      const toggle = box.querySelector('[data-personalize-toggle]');
      const fields = box.querySelector('.personalize__fields');
      const name = box.querySelector('[data-personalize-name]');
      const number = box.querySelector('[data-personalize-number]');
      const previewName = box.querySelector('[data-preview-name]');
      const previewNumber = box.querySelector('[data-preview-number]');
      const placeholderName = previewName.textContent;

      toggle.addEventListener('change', () => {
        const on = toggle.checked;
        fields.hidden = !on;
        toggle.setAttribute('aria-expanded', String(on));
        name.disabled = !on;
        number.disabled = !on;
        box.classList.toggle('is-active', on);
        if (on) name.focus();
      });
      name.addEventListener('input', () => {
        name.value = name.value.toUpperCase().replace(/[^A-ZÀ-Ÿ' .-]/g, '');
        previewName.textContent = name.value || placeholderName;
      });
      number.addEventListener('input', () => {
        number.value = number.value.replace(/\D/g, '').slice(0, 2);
        previewNumber.textContent = number.value || '10';
      });
    }

    personalization() {
      const box = this.querySelector('[data-personalize]');
      const toggle = box?.querySelector('[data-personalize-toggle]');
      if (!toggle || !toggle.checked) return null;
      const name = box.querySelector('[data-personalize-name]');
      const number = box.querySelector('[data-personalize-number]');
      return {
        nameKey: name.name.slice(11, -1),
        numberKey: number.name.slice(11, -1),
        name: name.value.trim(),
        number: number.value.trim(),
        fee: box.querySelector('[data-fee-variant]')?.value,
        nameInput: name
      };
    }

    initSticky() {
      const bar = this.querySelector('[data-sticky-atc]');
      const target = this.querySelector('[data-add-button]');
      if (!bar || !target || !('IntersectionObserver' in window)) return;
      const button = bar.querySelector('[data-sticky-button]');
      const io = new IntersectionObserver(([entry]) => {
        const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        bar.classList.toggle('is-visible', show);
        bar.setAttribute('aria-hidden', String(!show));
        button.tabIndex = show ? 0 : -1;
      });
      io.observe(target);
      button.addEventListener('click', () => {
        const form = this.querySelector('.product-form__form');
        if (form?.requestSubmit) form.requestSubmit(target);
        else target.click();
      });
    }
  }
  customElements.define('product-info', ProductInfo);

  /* ---------- Form aggiungi al carrello ---------- */
  class ProductForm extends HTMLElement {
    connectedCallback() {
      this.form = this.querySelector('form');
      this.error = this.querySelector('[data-form-error]');
      this.form.addEventListener('submit', (event) => this.onSubmit(event));
    }

    showError(message) {
      this.error.textContent = message;
      this.error.hidden = !message;
    }

    async onSubmit(event) {
      if (!window.MATP.cart) return; // fallback: invio classico del form
      event.preventDefault();
      const info = this.closest('product-info');
      const button = this.form.querySelector('[data-add-button]');
      const id = Number(this.form.querySelector('[data-variant-id]').value);
      const quantity = Number(this.form.querySelector('[name="quantity"]')?.value || 1);
      if (!id || button.disabled) return;

      const custom = info?.personalization();
      const item = { id, quantity, properties: {} };
      const items = [item];
      if (custom) {
        if (!custom.name || !custom.number) {
          this.showError(strings.personalizationRequired);
          custom.nameInput.focus();
          return;
        }
        item.properties[custom.nameKey] = custom.name;
        item.properties[custom.numberKey] = custom.number;
        if (custom.fee) {
          const link = `p${Date.now().toString(36)}`;
          item.properties._matp_id = link;
          // riga sovrapprezzo collegata alla maglia tramite _matp_link
          items.push({ id: Number(custom.fee), quantity, properties: { _matp_link: link } });
        }
      }

      this.showError('');
      button.classList.add('is-loading');
      button.setAttribute('aria-busy', 'true');
      try {
        await window.MATP.cart.add(items);
        if (window.theme.cartType !== 'drawer') toast(strings.added);
      } catch (error) {
        this.showError(error.message);
      } finally {
        button.classList.remove('is-loading');
        button.removeAttribute('aria-busy');
      }
    }
  }
  customElements.define('product-form', ProductForm);

  /* ---------- Prodotti correlati (Product Recommendations API) ---------- */
  class ProductRecommendations extends HTMLElement {
    connectedCallback() {
      if (!this.dataset.url) return;
      const io = new IntersectionObserver(
        async ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          try {
            const response = await fetch(this.dataset.url);
            const html = await response.text();
            const fresh = window.MATP.parseHTML(html).querySelector('product-recommendations');
            if (fresh && fresh.querySelector('[data-product-grid] li')) this.innerHTML = fresh.innerHTML;
          } catch (error) {
            /* lascia il fallback */
          }
        },
        { rootMargin: '0px 0px 400px 0px' }
      );
      io.observe(this);
    }
  }
  customElements.define('product-recommendations', ProductRecommendations);
})();
