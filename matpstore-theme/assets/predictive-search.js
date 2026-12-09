/* MATPSTORE — ricerca predittiva */
(() => {
  class PredictiveSearch extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('[data-search-input]');
      this.results = this.querySelector('[data-search-results]');
      this.overlay = document.querySelector('[data-search-overlay]');
      this.cache = new Map();
      this.controller = null;

      document.querySelectorAll('[data-search-open]').forEach((btn) =>
        btn.addEventListener('click', () => this.open(btn))
      );
      this.querySelector('[data-search-close]').addEventListener('click', () => this.close());
      this.overlay?.addEventListener('click', () => this.close());
      this.addEventListener('keydown', (event) => this.onKeydown(event));
      this.input.addEventListener('input', window.MATP.debounce(() => this.search(), 220));
    }

    open(opener) {
      this.opener = opener;
      this.classList.add('is-open');
      this.overlay?.classList.add('is-active');
      opener?.setAttribute('aria-expanded', 'true');
      window.MATP.lock();
      this.release = window.MATP.trapFocus(this);
      setTimeout(() => this.input.focus(), 50);
    }

    close() {
      this.classList.remove('is-open');
      this.overlay?.classList.remove('is-active');
      this.opener?.setAttribute('aria-expanded', 'false');
      this.release?.();
      window.MATP.unlock();
      this.opener?.focus();
    }

    async search() {
      const term = this.input.value.trim();
      if (term.length < 2) {
        this.results.innerHTML = '';
        this.input.setAttribute('aria-expanded', 'false');
        return;
      }
      if (this.cache.has(term)) return this.render(this.cache.get(term));
      this.controller?.abort();
      this.controller = new AbortController();
      const url =
        `${window.routes.predictive_search}?q=${encodeURIComponent(term)}` +
        '&resources[type]=product,collection,query&resources[limit]=6&resources[options][unavailable_products]=last' +
        '&section_id=predictive-search';
      try {
        const response = await fetch(url, { signal: this.controller.signal });
        if (!response.ok) throw new Error(response.status);
        const html = await response.text();
        const markup = window.MATP.parseHTML(html).querySelector('#shopify-section-predictive-search')?.innerHTML || '';
        this.cache.set(term, markup);
        this.render(markup);
      } catch (error) {
        if (error.name !== 'AbortError') this.results.innerHTML = '';
      }
    }

    render(markup) {
      this.results.innerHTML = markup;
      this.input.setAttribute('aria-expanded', markup ? 'true' : 'false');
    }

    onKeydown(event) {
      if (event.key === 'Escape') return this.close();
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      const items = [...this.results.querySelectorAll('[role="option"]')];
      if (!items.length) return;
      event.preventDefault();
      const current = items.findIndex((el) => el.getAttribute('aria-selected') === 'true');
      let next = event.key === 'ArrowDown' ? current + 1 : current - 1;
      if (next < 0) next = items.length - 1;
      if (next >= items.length) next = 0;
      items.forEach((el) => el.setAttribute('aria-selected', 'false'));
      items[next].setAttribute('aria-selected', 'true');
      items[next].focus();
    }
  }
  customElements.define('predictive-search', PredictiveSearch);
})();
