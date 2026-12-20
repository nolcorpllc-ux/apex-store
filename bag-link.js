/* Apex subpage Bag link: opens the working bag drawer on the homepage (?bag=1).
   data-apex-cart="drawer" marks the hook for the Fourthwall Storefront API native cart once it is wired. */
(function () {
  function fix() {
    var links = document.querySelectorAll('a.BagBtn');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute('href') || '';
      if (!/(^|\/)index\.html$/.test(href)) continue;
      a.setAttribute('href', href + '?bag=1');
      a.setAttribute('data-apex-cart', 'drawer');
      a.setAttribute('aria-label', 'Open bag');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix); else fix();
})();
