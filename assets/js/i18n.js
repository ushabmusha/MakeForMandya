(function (global) {
  const I18N = {
    current: 'en',
    dict: {},
    async load(lang) {
      if (this.dict[lang]) return;
      try {
        const res = await fetch(`assets/i18n/${lang}.json`);
        this.dict[lang] = res.ok ? await res.json() : {};
      } catch {
        this.dict[lang] = {};
      }
    },
    t(key) {
      const parts = key.split('.');
      let obj = this.dict[this.current] || {};
      for (const p of parts) obj = obj && typeof obj === 'object' ? obj[p] : undefined;
      return obj ?? key;
    },
    apply(root = document) {
      root.querySelectorAll('[data-i18n]').forEach(el => el.textContent = this.t(el.getAttribute('data-i18n')));
      root.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.placeholder = this.t(el.getAttribute('data-i18n-placeholder')));
      root.querySelectorAll('[data-i18n-title]').forEach(el => el.title = this.t(el.getAttribute('data-i18n-title')));
    },
    async set(lang) {
      this.current = lang;
      localStorage.setItem('lang', lang);
      await this.load(lang);
      this.apply();
      const sel = document.getElementById('langSwitcher');
      if (sel) sel.value = this.current;
    },
    async init() {
      const saved = localStorage.getItem('lang') || 'en';
      await this.set(saved);
    }
  };
  global.I18N = I18N;
  document.addEventListener('DOMContentLoaded', () => I18N.init());
})(window);
