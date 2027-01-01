(function(){
  var root = (location.pathname.indexOf("/collections/")>=0 || location.pathname.indexOf("/products/")>=0) ? "../" : "";
  function cityKey(item){
    return String(item.slug || item.city || "").toLowerCase().replace(/ü/g, "u").replace(/\s+/g, "-");
  }
  function wantedIndex(items){
    var params = new URLSearchParams(location.search);
    var want = (params.get("city") || (location.hash || "").replace(/^#/, "")).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    var i;
    if (want) {
      for (i = 0; i < items.length; i++) if (cityKey(items[i]) === want) return i;
      for (i = 0; i < items.length; i++) if (String(items[i].city || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-") === want) return i;
    }
    var path = location.pathname || "";
    for (i = 0; i < items.length; i++) {
      var file = String(items[i].perCityPage || "").split("?")[0];
      if (file && path.indexOf("/" + file.replace(/^(\.\.\/)+/, "")) !== -1) return i;
    }
    // Auto-rotate to the next upcoming race whose end date is today or later.
    var now = new Date();
    var today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    var bestIdx = -1, bestEnd = "";
    for (i = 0; i < items.length; i++) {
      var end = items[i].raceEnd;
      if (end && end >= today && (!bestEnd || end < bestEnd)) {
        bestEnd = end;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? bestIdx : 0;
  }
  function remember(item, key){
    if (key !== "race-city") return;
    if ((location.pathname || "").indexOf("apex-race-city") === -1) return;
    try {
      var url = new URL(location.href);
      url.searchParams.set("city", cityKey(item));
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {}
  }
  function localHref(p){
    p = String(p || "");
    return /^https?:\/\//.test(p) ? p : root + p;
  }
  // City hoodie card (only for cities with a US race-day hoodie in the switcher JSON).
  function showHoodie(box, item){
    var col = box.querySelector(".Pin__grid > div:last-child");
    if (!col) return;
    var hd = col.querySelector("[data-role=hoodie]");
    var h = item.hoodie;
    if (!h) { if (hd) hd.hidden = true; return; }
    if (!hd) {
      hd = document.createElement("div");
      hd.className = "PinHd";
      hd.setAttribute("data-role", "hoodie");
      hd.innerHTML = '<a class="PinHd__img" data-role="hd-imglink" href="#"><picture style="display:contents"><source data-role="hd-webp" type="image/webp" sizes="(max-width: 760px) 96px, 120px" /><img data-role="hd-img" alt="" width="800" height="1067" loading="lazy" decoding="async" /></picture></a><div class="PinHd__txt"><p class="Pin__eyebrow">Race Day Hoodie</p><p class="PinHd__name" data-role="hd-name"></p><p class="PinHd__price" data-role="hd-price"></p><a class="Btn PinHd__buy" data-role="hd-buy" href="#">Buy hoodie</a></div>';
      col.appendChild(hd);
    }
    hd.hidden = false;
    var src = String(h.photo), base = src.split("?")[0], q = src.indexOf("?") > -1 ? "?" + src.split("?")[1] : "";
    hd.querySelector("[data-role=hd-webp]").setAttribute("srcset", root + base.replace(/05\.webp$/, "05-") + "780.webp" + q + " 780w, " + root + base.replace(/05\.webp$/, "05-") + "1170.webp" + q + " 1170w");
    var img = hd.querySelector("[data-role=hd-img]");
    if (img.getAttribute("src") !== root + src) img.setAttribute("src", root + src);
    img.setAttribute("alt", h.name + " on model");
    hd.querySelector("[data-role=hd-imglink]").setAttribute("href", h.buy);
    hd.querySelector("[data-role=hd-name]").textContent = h.name;
    hd.querySelector("[data-role=hd-price]").textContent = "$" + Number(h.price);
    var hb = hd.querySelector("[data-role=hd-buy]");
    hb.setAttribute("href", h.buy);
    hb.setAttribute("aria-label", "Buy " + h.name);
  }
  function mount(box, items, key){
    if (!items || !items.length) return;
    box.innerHTML = '<div class="Pin__grid"><div class="Pin__img"><a class="Pin__hero" data-role="page" href="#"><picture style="display:contents"><source data-role="webp" type="image/webp" sizes="(max-width: 860px) 100vw, 50vw" /><img data-role="photo" alt="" width="800" height="1000" decoding="async" /></picture></a><div class="Pin__chips" data-role="chips" role="group"></div></div><div><p class="Pin__eyebrow" data-role="label"></p><h2 data-role="title"></h2><p class="Pin__price" data-role="price"></p><div class="Pin__cta"><a class="Btn Btn--cobalt" data-role="buy" href="#">Buy</a></div></div></div>';
    var chips = box.querySelector("[data-role=chips]");
    function select(item, btn){
      var all = chips.querySelectorAll("button");
      for (var i = 0; i < all.length; i++) all[i].setAttribute("aria-pressed", all[i] === btn ? "true" : "false");
      var webp = box.querySelector("[data-role=webp]");
      var jpg = String(item.photo).split("?")[0], q = String(item.photo).indexOf("?") > -1 ? "?" + String(item.photo).split("?")[1] : "";
      if (webp && (key === "windbreakers" || key === "windbreakers-plus") && /05\.(jpg|webp)$/.test(jpg)) {
        var base = root + jpg.replace(/05\.(jpg|webp)$/, "05-");
        webp.setAttribute("srcset", base + "780.webp" + q + " 780w, " + base + "1170.webp" + q + " 1170w");
      } else if (webp) {
        webp.removeAttribute("srcset");
      }
      box.querySelector("[data-role=photo]").setAttribute("src", root + item.photo);
      box.querySelector("[data-role=photo]").setAttribute("srcset", root + item.photo + " 2x");
      box.querySelector("[data-role=photo]").setAttribute("alt", item.title);
      box.querySelector("[data-role=page]").setAttribute("href", localHref(item.page));
      box.querySelector("[data-role=label]").textContent = item.label;
      box.querySelector("[data-role=title]").textContent = item.title;
      box.querySelector("[data-role=price]").textContent = "From $" + Number(item.price) + " · Black · Free US shipping";
      var buy = box.querySelector("[data-role=buy]");
      buy.setAttribute("href", item.fourthwall);
      buy.textContent = "Buy " + item.city;
      showHoodie(box, item);
      remember(item, key);
    }
    var start = wantedIndex(items);
    items.forEach(function(item, idx){
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = item.city;
      b.setAttribute("aria-pressed", idx === start ? "true" : "false");
      b.addEventListener("click", function(){ select(item, b); });
      chips.appendChild(b);
      if (idx === start) select(item, b);
    });
  }
  function mountCalendarStrip(items){
    var strip = document.getElementById("raceCalendarStrip");
    if (!strip || !items || !items.length) return;
    var now = new Date();
    var today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    var upcoming = items.filter(function(it){ return it.raceEnd && it.raceEnd >= today; });
    upcoming.sort(function(a, b){ return String(a.raceStart || a.raceEnd).localeCompare(String(b.raceStart || b.raceEnd)); });
    var top = upcoming.slice(0, 6);
    if (!top.length) return;
    var html = '<div class="CalStrip__head"><span class="CalStrip__label">Upcoming 2027 North America Races</span><a class="CalStrip__all" href="calendar.html">Full 2027 Calendar &rarr;</a></div><div class="CalStrip__rail">';
    top.forEach(function(it, idx){
      var slug = String(it.city || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
      html += '<button type="button" class="CalStrip__pill' + (idx === 0 ? ' is-next' : '') + '" data-cal-city="' + slug + '"><strong>' + it.city + '</strong><span>' + (it.raceDates || "") + '</span></button>';
    });
    html += '</div>';
    strip.innerHTML = html;
    strip.querySelectorAll("[data-cal-city]").forEach(function(btn){
      btn.addEventListener("click", function(){
        var target = btn.getAttribute("data-cal-city");
        var chips = document.querySelectorAll("#race-day-switch [data-role=chips] button");
        for (var j = 0; j < chips.length; j++) {
          var c = chips[j].textContent.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
          if (c === target) { chips[j].click(); break; }
        }
        var sec = document.getElementById("race-day-switch");
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }
  fetch(root + "race-day-switcher.json?v=20261231checkout").then(function(r){ return r.json(); }).then(function(data){
    document.querySelectorAll(".CitySwitch").forEach(function(box){
      var key = box.getAttribute("data-switch");
      mount(box, data[key] || [], key);
    });
    mountCalendarStrip(data.windbreakers || []);
  }).catch(function(){});
})();
