#!/usr/bin/env python3
"""Automated pre-push & CI QC gate for apexhybridco.com (HTML + catalog.json)."""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP_PREFIXES = ("apex-store/", "seo_city_pages/", "google", "yandex", "bing", ".git/")
RETIRED_SLUGS = ("apc-c04", "apc-c39")
DUP_WORD_RE = re.compile(r"\b(the)\s+(the)\b", re.IGNORECASE)

errors = []

def fail(path, msg):
    errors.append(f"[{path}] {msg}")

# 1. Scan all live HTML files
for hf in sorted(ROOT.rglob("*.html")):
    rel = str(hf.relative_to(ROOT))
    if rel.startswith(SKIP_PREFIXES):
        continue
    txt = hf.read_text(errors="ignore")
    low = txt.lower()
    is_retired = any(k in rel.lower() for k in RETIRED_SLUGS)

    # Banned strings & legacy Fourthwall links
    if "apex-hybrid-co-shop.fourthwall.com" in low:
        fail(rel, "legacy apex-hybrid-co-shop.fourthwall.com link found")
    if "#eed202" in low:
        fail(rel, "banned color #EED202 found")
    if "™" in txt or "&trade;" in low:
        fail(rel, "banned trademark symbol found")
    if "can be made in europe" in low:
        fail(rel, "banned 'Can be made in Europe' claim found")
    if re.search(r"\bC4[AB]\b", txt):
        fail(rel, "internal code C4A/C4B visible in HTML")
    if "placeholder.svg" in low:
        fail(rel, "placeholder.svg reference found")

    # Banned APC-C04 / APC-C39 active links on non-retired pages
    if not is_retired and re.search(r"(?:apc-c04|apc-c39|compromised running club)", low):
        fail(rel, "banned APC-C04/APC-C39/Compromised Running Club reference found")

    # Disabled Buy/View links in articles
    if rel.startswith("articles/") and re.search(r'<a[^>]*aria-disabled="true"', txt):
        fail(rel, "aria-disabled Buy/View <a> link found")

    # Duplicate-word typo ("the The" / "the the") outside script/style tags
    body_only = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", txt, flags=re.DOTALL | re.I)
    text_only = re.sub(r"<[^>]+>", " ", body_only)
    m_dup = DUP_WORD_RE.search(text_only)
    if m_dup:
        fail(rel, f"duplicate word typo found: '{m_dup.group(0)}'")

    # Missing local image assets
    for m in re.finditer(r'(?:src|data-img1|data-img2)="([^"#?]+)', txt):
        ref = m.group(1)
        if ref.startswith(("http://", "https://", "data:", "//", "${")):
            continue
        target = (hf.parent / ref).resolve() if not ref.startswith("/") else (ROOT / ref.lstrip("/")).resolve()
        if not target.exists():
            fail(rel, f"missing local image asset: {ref}")

    # Hero & product card href / src / data-fw-quick slug parity
    for m in re.finditer(r'<a[^>]*data-fw-quick="([a-z0-9-]+)"[^>]*>', txt):
        tag = m.group(0)
        quick_slug = m.group(1)
        hm = re.search(r'href="([^"]+)"', tag)
        if hm:
            href = hm.group(1)
            if "checkout.apexhybridco.com/products/" in href:
                hslug = href.rstrip("/").split("/products/")[-1].split("?")[0]
                if hslug != quick_slug:
                    fail(rel, f"data-fw-quick='{quick_slug}' mismatches checkout href='{href}'")
            elif "products/" in href and href.endswith(".html"):
                hslug = pathlib.Path(href).stem
                if hslug != quick_slug:
                    fail(rel, f"data-fw-quick='{quick_slug}' mismatches PDP href='{href}'")

# 2. Check index.html .Hero card img src vs data-fw-quick parity specifically
idx_path = ROOT / "index.html"
if idx_path.exists():
    idx_txt = idx_path.read_text(errors="ignore")
    hm = re.search(r'<section class="Hero".*?</section>', idx_txt, re.DOTALL)
    if hm:
        for blk in re.finditer(r'<a[^>]*data-fw-quick="([a-z0-9-]+)"[^>]*>.*?</a>', hm.group(0), re.DOTALL):
            qslug = blk.group(1)
            sm = re.search(r'src="images/drop-2027/([a-z0-9-]+)/', blk.group(0))
            if sm and sm.group(1) != qslug:
                fail("index.html", f"Hero card data-fw-quick='{qslug}' mismatches img dir '{sm.group(1)}'")


# 2b. Card caption name + price must match the linked product page (h1 + schema price)
def _words(s):
    return set(re.findall(r"[a-z0-9]+", s.lower())) - {"apex", "the", "ua"}

for hf in [ROOT / "index.html"] + sorted((ROOT / "collections").glob("*.html")):
    if not hf.exists():
        continue
    page = hf.read_text(errors="ignore")
    rel = str(hf.relative_to(ROOT))
    for cm in re.finditer(r'<a[^>]*class="Shot"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', page, re.DOTALL):
        href, body = cm.group(1), cm.group(2)
        if not href.endswith(".html") or "products/" not in href:
            continue
        pdp = (hf.parent / href).resolve()
        if not pdp.exists():
            fail(rel, f"card links to missing PDP {href}")
            continue
        ptxt = pdp.read_text(errors="ignore")
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", ptxt, re.DOTALL)
        pr = re.search(r'"price":\s*"?([0-9]+(?:\.[0-9]+)?)', ptxt)
        name = re.search(r"<strong>(.*?)</strong>", body, re.DOTALL)
        price = re.search(r"\$([0-9]+(?:\.[0-9]+)?)", re.sub(r"<[^>]+>", " ", body))
        if name and h1:
            cap_w = _words(re.sub(r"<[^>]+>", "", name.group(1)))
            h1_w = _words(re.sub(r"<[^>]+>", "", h1.group(1)))
            if not cap_w or not cap_w.issubset(h1_w):
                fail(rel, f"card caption '{name.group(1).strip()}' does not match product '{h1.group(1).strip()}' ({href})")
        if price and pr and abs(float(price.group(1)) - float(pr.group(1))) > 0.01:
            fail(rel, f"card price ${price.group(1)} does not match product price ${pr.group(1)} ({href})")
        alt = re.search(r'alt="([^"]*)"', body)
        if alt and h1:
            alt_w = _words(alt.group(1))
            key = _words(re.sub(r"<[^>]+>", "", h1.group(1))) - {"tee", "hoodie", "black", "on", "model"}
            if key and not (key & alt_w):
                fail(rel, f"card image alt '{alt.group(1)}' does not describe product '{h1.group(1).strip()}' ({href})")

# 3. Scan catalog.json
cat_path = ROOT / "catalog.json"
if cat_path.exists():
    cat_txt = cat_path.read_text(errors="ignore")
    cat_low = cat_txt.lower()
    if "apex-hybrid-co-shop.fourthwall.com" in cat_low:
        fail("catalog.json", "legacy apex-hybrid-co-shop.fourthwall.com link found")
    if "#eed202" in cat_low:
        fail("catalog.json", "banned color #EED202 found")
    if "™" in cat_txt:
        fail("catalog.json", "banned trademark symbol found")
    if "placeholder.svg" in cat_low:
        fail("catalog.json", "placeholder.svg reference found")
    m_dup = DUP_WORD_RE.search(cat_txt)
    if m_dup:
        fail("catalog.json", f"duplicate word typo found: '{m_dup.group(0)}'")
    try:
        json.loads(cat_txt)
    except Exception as exc:
        fail("catalog.json", f"invalid JSON: {exc}")

if errors:
    print(f"QC GATE FAILED ({len(errors)} issue(s)):")
    for e in errors[:40]:
        print("  -", e)
    sys.exit(1)

print("QC GATE PASSED: 0 errors across all live HTML files and catalog.json.")
