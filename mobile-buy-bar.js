/* Apex mobile sticky Buy bar for product pages (<= 768px).
   Mirrors the page's own Buy Now button so size/variant selection and checkout routing stay identical.
   Sits above the fixed shipping/perks bar when that bar is present. */
(function () {
  var mq = window.matchMedia('(max-width: 768px)');
  var bar = null, buyBtn = null, shown = false;

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  function priceText() {
    var t = (buyBtn.textContent || '');
    var m = t.match(/\$\s?\d+(?:\.\d{2})?/);
    if (m) return m[0].replace(/\s/g, '');
    var p = document.querySelector('.Price, [data-price], .PdpPrice');
    if (p) { m = (p.textContent || '').match(/\$\s?\d+(?:\.\d{2})?/); if (m) return m[0].replace(/\s/g, ''); }
    return '';
  }

  function bottomBars() {
    var off = 0, all = document.body.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el === bar || (bar && bar.contains(el))) continue;
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
      var r = el.getBoundingClientRect();
      if (r.height < 8 || r.height > 220 || r.width < innerWidth * 0.6) continue;
      if (Math.abs(r.bottom - innerHeight) > 4) continue;
      off = Math.max(off, r.height);
    }
    return off;
  }

  function layout() {
    if (!bar) return;
    var off = bottomBars();
    bar.style.bottom = off + 'px';
    if (shown) document.body.style.paddingBottom = (bar.offsetHeight + off + 12) + 'px';
  }

  function buyVisible() {
    var r = buyBtn.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  }

  function update() {
    if (!bar) return;
    var mobile = mq.matches;
    var show = mobile && !buyVisible();
    if (show !== shown) {
      shown = show;
      bar.hidden = !show;
      if (!show) document.body.style.paddingBottom = '';
    }
    if (mobile) layout();
  }

  function build() {
    buyBtn = document.getElementById('staticBuyNowBtn');
    if (!buyBtn) return;
    var h1 = document.querySelector('h1');
    var title = h1 ? (h1.textContent || '').trim().replace(/\s+/g, ' ') : document.title.split('|')[0].trim();
    var hasSizes = !!document.querySelector('.StaticSizeBtn');

    bar = document.createElement('div');
    bar.className = 'ApexBuyBar';
    bar.hidden = true;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Buy ' + title);
    bar.setAttribute('data-apex-cart', 'native-ready');

    var info = document.createElement('div');
    info.className = 'ApexBuyBar__info';
    var t = document.createElement('p'); t.className = 'ApexBuyBar__title'; t.textContent = title;
    var p = document.createElement('p'); p.className = 'ApexBuyBar__price'; p.textContent = priceText();
    info.appendChild(t); info.appendChild(p);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ApexBuyBar__btn';
    btn.textContent = hasSizes ? 'Buy / Select size' : 'Buy now';
    btn.addEventListener('click', function () {
      if (hasSizes) {
        var sizes = document.querySelector('.StaticSizeBtn');
        var sr = sizes.getBoundingClientRect();
        var inView = sr.top >= 0 && sr.bottom <= innerHeight;
        if (!inView) {
          sizes.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
      buyBtn.click();
    });

    bar.appendChild(info); bar.appendChild(btn);

    var st = document.createElement('style');
    st.textContent = '.ApexBuyBar{position:fixed;left:0;right:0;bottom:0;z-index:120;display:flex;align-items:center;gap:12px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(255,255,255,.97);border-top:1px solid #e5e7eb;box-shadow:0 -6px 20px rgba(15,23,42,.08);font-family:"Inter Tight",Inter,system-ui,sans-serif}' +
      '.ApexBuyBar[hidden]{display:none}.ApexBuyBar__info{flex:1;min-width:0}.ApexBuyBar__title{margin:0;font-size:13px;font-weight:600;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em}' +
      '.ApexBuyBar__price{margin:1px 0 0;font-size:13px;font-weight:700;color:#334155}.ApexBuyBar__btn{flex:none;min-height:46px;padding:0 20px;border:0;border-radius:999px;background:#0066ff;color:#fff;font:700 14px/1 "Inter Tight",Inter,system-ui,sans-serif;cursor:pointer}' +
      '@media (min-width:769px){.ApexBuyBar{display:none!important}}';
    document.head.appendChild(st);
    document.body.appendChild(bar);

    var tick = false;
    function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; update(); }); }
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.StaticSizeBtn')) setTimeout(function () { p.textContent = priceText(); }, 50);
    });
    if (window.MutationObserver) {
      var perk = document.getElementById('apexStickyPromoBar');
      if (perk) new MutationObserver(onScroll).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(update, 300);
    update();
  }
  ready(build);
})();
