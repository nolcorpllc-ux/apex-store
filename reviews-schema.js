/* Apex Hybrid Co. SEO #5 — Verified-Only AggregateRating & Review JSON-LD
   Emits schema ONLY when real verified buyer reviews exist in /reviews-data.json.
   Zero fabricated ratings, counts, or testimonials. */
(function () {
  var scriptEl = document.currentScript;
  var slugFilter = (scriptEl && scriptEl.getAttribute("data-review-slug")) || "";
  var dataUrl = location.pathname.indexOf("/products/") !== -1 || location.pathname.indexOf("/articles/") !== -1 || location.pathname.indexOf("/collections/") !== -1
    ? "../reviews-data.json"
    : "reviews-data.json";

  fetch(dataUrl, { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (payload) {
      if (!payload || !Array.isArray(payload.reviews) || payload.reviews.length === 0) return;
      var valid = payload.reviews.filter(function (rev) {
        if (!rev || typeof rev.ratingValue !== "number") return false;
        if (rev.ratingValue < 1 || rev.ratingValue > 5) return false;
        if (!rev.author || !rev.reviewBody) return false;
        if (slugFilter && rev.productSlug && rev.productSlug !== slugFilter) return false;
        if (slugFilter && !rev.productSlug) return false;
        return true;
      });
      if (valid.length === 0) return;

      var sum = valid.reduce(function (acc, r) { return acc + Number(r.ratingValue); }, 0);
      var avg = Math.round((sum / valid.length) * 10) / 10;
      var reviewNodes = valid.map(function (r) {
        return {
          "@type": "Review",
          "author": { "@type": "Person", "name": String(r.author) },
          "datePublished": String(r.datePublished || payload.updated || ""),
          "reviewBody": String(r.reviewBody),
          "reviewRating": {
            "@type": "Rating",
            "ratingValue": Number(r.ratingValue),
            "bestRating": 5,
            "worstRating": 1
          }
        };
      });

      var targetId = slugFilter
        ? "https://www.apexhybridco.com/products/" + slugFilter + ".html#product"
        : "https://www.apexhybridco.com/#organization";

      var graphNode = {
        "@context": "https://schema.org",
        "@type": slugFilter ? "Product" : "Organization",
        "@id": targetId,
        "name": slugFilter ? document.title.replace(/\s*\|.*$/, "") : "Apex Hybrid Co.",
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": avg,
          "reviewCount": valid.length,
          "bestRating": 5,
          "worstRating": 1
        },
        "review": reviewNodes
      };

      var el = document.createElement("script");
      el.type = "application/ld+json";
      el.id = "apexReviewsSchema";
      el.textContent = JSON.stringify(graphNode);
      document.head.appendChild(el);
    })
    .catch(function () {});
})();
