(function () {
  try {
    var stored = window.localStorage.getItem('kinetra-color-scheme');
    var scheme = stored === 'dark' || stored === 'light' ? stored : 'light dark';
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', scheme);
    }
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = scheme === 'dark' || (scheme === 'light dark' && prefersDark) ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
  } catch (e) {

  }
})();
