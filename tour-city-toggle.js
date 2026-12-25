/* Consolidated multi-city Tour Drop card toggle (Nolan's standing storefront rule).
   Swaps primary back-first image, hover front image, title, product link, and data-fw-quick live. */
(function () {
  function initToggleCard(card) {
    var btns = card.querySelectorAll("[data-tour-city-btn]");
    if (!btns.length) return;
    var primaryImg = card.querySelector("[data-tour-primary-img]");
    var hoverImg = card.querySelector("[data-tour-hover-img]");
    var titleEl = card.querySelector("[data-tour-title]");
    var links = card.querySelectorAll("[data-tour-link]");
    var quickBtns = card.querySelectorAll("[data-tour-quick]");

    function select(btn) {
      var slug = btn.getAttribute("data-slug");
      var title = btn.getAttribute("data-title");
      var img1 = btn.getAttribute("data-img1");
      var img2 = btn.getAttribute("data-img2");
      var href = btn.getAttribute("data-href");
      var checkout = "https://checkout.apexhybridco.com/products/" + slug;

      if (primaryImg && img1) { primaryImg.src = img1; primaryImg.alt = title + " on model, back view"; }
      if (hoverImg && img2) { hoverImg.src = img2; hoverImg.alt = title + " on model, front view"; }
      if (titleEl && title) titleEl.textContent = title;
      for (var i = 0; i < links.length; i++) {
        if (href) links[i].setAttribute("href", href);
        if (title) links[i].setAttribute("aria-label", title);
      }
      for (var j = 0; j < quickBtns.length; j++) {
        quickBtns[j].setAttribute("data-fw-quick", slug);
        if (quickBtns[j].tagName === "A") quickBtns[j].setAttribute("href", checkout);
      }
      for (var k = 0; k < btns.length; k++) {
        var active = btns[k] === btn;
        btns[k].setAttribute("aria-pressed", active ? "true" : "false");
        btns[k].classList.toggle("is-active", active);
      }
    }

    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        select(this);
      });
    }
  }

  function boot() {
    var cards = document.querySelectorAll("[data-tour-toggle-card]");
    for (var i = 0; i < cards.length; i++) initToggleCard(cards[i]);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
