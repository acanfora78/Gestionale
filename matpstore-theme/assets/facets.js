/* MATPSTORE — filtri AJAX, drawer filtri mobile, ordinamento, "carica altri" */
(() => {
  const { lock, unlock, trapFocus, debounce, parseHTML, toast } = window.MATP;
  const mq = window.matchMedia('(max-width: 989px)');

  class FacetFilters extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.sectionId;
      this.overlay = document.querySelector('[data-facets-overlay]');
      document.querySelectorAll('[data-facets-open]').forEach((btn) => btn.addEventListener('click', () => this.open(btn)));
      this.overlay?.addEventListener('click', () => this.close());
      this.addEventListener('click', (event) => {
        if (event.target.closest('[data-facets-close]')) this.close();
      });
      this.addEventListener('keydown', (event) => event.key === 'Escape' && this.close());
    }

    open(opener) {
      if (!mq.matches) return;
      this.opener = opener;
      this.classList.add('is-open');
      this.overlay?.classList.add('is-active');
      opener?.setAttribute('aria-expanded', 'true');
      lock();
      this.release = trapFocus(this);
      setTimeout(() => this.querySelector('[data-facets-close]')?.focus(), 60);
    }

    close() {
      if (!this.classList.contains('is-open')) return;
      this.classList.remove('is-open');
      this.overlay?.classList.remove('is-active');
      this.opener?.setAttribute('aria-expanded', 'false');
      this.release?.();
      unlock();
      this.opener?.focus();
    }
  }
  customElements.define('facet-filters', FacetFilters);

  /* ---------- Rendering AJAX ---------- */
  const section = () => document.querySelector('[data-facets-results]')?.closest('.shopify-section');
  const sectionId = () => section()?.id.replace('shopify-section-', '');
  const cache = new Map();

  const buildParams = (form) => {
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (value !== '') params.append(key, value);
    });
    const sort = document.querySelector('[data-sort]');
    if (sort && !params.has('sort_by')) params.set('sort_by', sort.value);
    return params.toString();
  };

  const swap = (doc, selector) => {
    const fresh = doc.querySelector(selector);
    const current = document.querySelector(selector);
    if (fresh && current) current.innerHTML = fresh.innerHTML;
  };

  const render = async (query, push = true) => {
    const id = sectionId();
    if (!id) return;
    const url = `${window.location.pathname}?${query}${query ? '&' : ''}section_id=${id}`;
    const results = document.querySelector('[data-facets-results]');
    results?.classList.add('is-loading');
    try {
      let html = cache.get(url);
      if (!html) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(response.status);
        html = await response.text();
        cache.set(url, html);
      }
      const doc = parseHTML(html);
      const openIds = [...document.querySelectorAll('[data-facets-groups] details[open]')].map((d) => d.id);
      swap(doc, '[data-facets-results]');
      swap(doc, '[data-facets-groups]');
      swap(doc, '[data-facets-count]');
      swap(doc, '#FacetsTitle');
      document.querySelectorAll('[data-facets-groups] details').forEach((d) => {
        if (openIds.includes(d.id)) d.open = true;
      });
      if (push) history.pushState({ facets: query }, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
      initLoadMore();
    } catch (error) {
      toast(window.theme.strings.error);
    } finally {
      document.querySelector('[data-facets-results]')?.classList.remove('is-loading');
    }
  };

  const onChange = debounce((form) => render(buildParams(form)), 450);

  document.addEventListener('change', (event) => {
    const form = event.target.form || event.target.closest('[data-facets-form]');
    if (!form || form.id !== 'FacetsForm') return;
    onChange(form);
  });
  document.addEventListener('submit', (event) => {
    if (event.target.id !== 'FacetsForm') return;
    event.preventDefault();
    render(buildParams(event.target));
  });
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-facet-remove], [data-facets-clear], .pagination a');
    if (!link || !document.querySelector('[data-facets-results]')) return;
    event.preventDefault();
    const url = new URL(link.href, window.location.origin);
    url.searchParams.delete('section_id');
    render(url.searchParams.toString());
    if (link.closest('.pagination')) document.querySelector('[data-facets-results]').scrollIntoView({ behavior: 'smooth' });
  });
  window.addEventListener('popstate', (event) => {
    if (event.state && 'facets' in event.state) render(event.state.facets, false);
    else if (document.querySelector('[data-facets-results]')) render(window.location.search.slice(1), false);
  });

  /* ---------- Carica altri ---------- */
  function initLoadMore() {
    const button = document.querySelector('[data-load-more-button]');
    if (!button || button.dataset.bound) return;
    button.dataset.bound = 'true';
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      const id = sectionId();
      const url = new URL(button.href, window.location.origin);
      url.searchParams.set('section_id', id);
      button.classList.add('is-loading');
      try {
        const response = await fetch(url);
        const doc = parseHTML(await response.text());
        const grid = document.querySelector('[data-product-grid]');
        doc.querySelectorAll('[data-product-grid] > li').forEach((item) => grid.appendChild(document.importNode(item, true)));
        const fresh = doc.querySelector('[data-load-more]');
        const current = document.querySelector('[data-load-more]');
        if (fresh && current) current.innerHTML = fresh.innerHTML;
        else current?.remove();
        initLoadMore();
      } catch (error) {
        toast(window.theme.strings.error);
        button.classList.remove('is-loading');
      }
    });
  }
  initLoadMore();
})();
