(function () {
  var mode = 'system'
  try {
    var v = localStorage.getItem('roadmap.theme')
    if (v === 'light' || v === 'dark' || v === 'current' || v === 'system') mode = v
  } catch (e) {}
  var dark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-theme', mode === 'system' ? (dark ? 'dark' : 'light') : mode)
})()
