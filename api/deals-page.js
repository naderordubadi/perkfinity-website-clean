/**
 * Website-Perkfinity/api/deals-page.js
 *
 * Dynamic Server-Side Rendered (SSR) Engine for:
 *  1) /deals/:city-:state — City+State Deal Hub (queries ONLY that city+state; state-less /deals/:city 308s cleanly)
 *  2) /localperks         — Nearby Deals Directory Hub
 *  3) /codes              — Verified Online & Hybrid Brand Promo Codes Hub
 *  4) /locations          — Nationwide State -> City Directory (<1 KB city-counts query)
 *
 * Server-renders real store/brand cards directly into #merchants-list and #brands-grid
 * and embeds safe JSON hydration payloads so crawlers see real cards in initial HTML
 * and browsers hydrate in 0 ms with zero duplicate API/Neon requests.
 */

const fs = require('fs');
const path = require('path');
const { classifyMerchantSEO } = require('./_seo-keywords');
const { INDUSTRIES } = require('./_b2b-seo-config');
const { fetchMerchants, fetchOnlineMerchants, fetchCityCounts, slugify } = require('./store-page');

const LOCALPERKS_PATH = path.resolve(__dirname, '..', 'localperks-view.html');
const CODES_PATH = path.resolve(__dirname, '..', 'codes-view.html');

const LEGACY_COUNTY_SLUGS = new Set([
  'orange-county',
  'oc',
  'los-angeles-county',
  'san-diego-county',
  'riverside-county',
  'san-bernardino-county'
]);

const US_STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
};

const CARD_GRADIENTS = [
  'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 100%)',
  'linear-gradient(120deg, #a1c4fd 0%, #c2e9fb 100%)',
  'linear-gradient(120deg, #d4fc79 0%, #96e6a1 100%)',
  'linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%)',
  'linear-gradient(120deg, #fccb90 0%, #d57eeb 100%)',
  'linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)',
  'linear-gradient(120deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
];

const CAT_ICONS = {
  'Restaurants & Dining': '🍽️',
  'Cafes, Bakery & Desserts': '☕',
  'Grocery & Gourmet Market': '🛒',
  'Hair & Barber Shops': '✂️',
  'Beauty, Spa & Wellness': '💅',
  'Fitness & Movement': '💪',
  'Education & Learning': '📚',
  'Health & Medical': '🏥',
  'Retail & Boutiques': '🛍️',
  'Professional & Financial': '💼',
  'Home, Auto & Trade': '🔧',
  'Pet Care & Services': '🐾',
  'Entertainment & Recreation': '🎮',
  'Photography & Creative': '📸',
  'Other': '🔖'
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function cleanCityName(rawCity) {
  return String(rawCity || '').split(',')[0].trim();
}

function sanitizeStreetAddress(rawAddr) {
  const cleaned = String(rawAddr || '')
    .replace(/^(?:visit\s+us(?:\s+at)?|find\s+us\s+at|located\s+at|address\s*:)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^(?:p\.?\s*o\.?\s*box|post\s+office\s+box)\b/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

function isLegacyCountySlug(slug) {
  return !slug || LEGACY_COUNTY_SLUGS.has(slug) || slug.endsWith('-county');
}

function normalizeStateCode(rawState) {
  const code = String(rawState || '').trim().toUpperCase();
  return US_STATE_NAMES[code] ? code : 'CA';
}

function parseCityStateSlug(rawSlug) {
  const clean = slugify(rawSlug || '');
  if (!clean || isLegacyCountySlug(clean)) {
    return { fullSlug: clean, cityBaseSlug: clean, stateCode: null, hasStateSuffix: false };
  }
  const m = clean.match(/^(.+)-([a-z]{2})$/);
  if (m && US_STATE_NAMES[m[2].toUpperCase()] && !isLegacyCountySlug(m[1])) {
    const st = m[2].toUpperCase();
    return {
      fullSlug: `${m[1]}-${st.toLowerCase()}`,
      cityBaseSlug: m[1],
      stateCode: st,
      hasStateSuffix: true
    };
  }
  return { fullSlug: clean, cityBaseSlug: clean, stateCode: null, hasStateSuffix: false };
}

function buildCityHubSlug(city, state = 'CA') {
  const parsed = parseCityStateSlug(city);
  const base = parsed.hasStateSuffix ? parsed.cityBaseSlug : slugify(cleanCityName(city));
  if (!base || isLegacyCountySlug(base)) return '';
  const st = normalizeStateCode(state || parsed.stateCode || 'CA');
  return `${base}-${st.toLowerCase()}`;
}

function renderSsrLocalCardsHtml(merchants) {
  const sorted = (Array.isArray(merchants) ? merchants : [])
    .slice()
    .sort((a, b) => (a.business_name || '').localeCompare(b.business_name || b.merchant_name || 'Brand'));

  return sorted.map(m => {
    const merchName = m.business_name || m.merchant_name || 'Brand';
    const merchSlug = m.slug || slugify(merchName);
    const initials = merchName.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
    const logoHtml = m.logo_url
      ? `<img class="merch-logo" src="${escapeHtml(m.logo_url)}" alt="${escapeHtml(merchName)} logo" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><div class="merch-logo-placeholder" style="display:none;font-size:16px;font-weight:900;color:var(--purple);background:rgba(91,63,165,.1);">${escapeHtml(initials)}</div>`
      : `<div class="merch-logo-placeholder" style="font-size:16px;font-weight:900;color:var(--purple);background:rgba(91,63,165,.1);">${escapeHtml(initials)}</div>`;
    const loc = [cleanCityName(m.city), m.state, m.postal_code].filter(Boolean).join(', ');
    const bgGradient = CARD_GRADIENTS[(merchName.charCodeAt(0) || 0) % CARD_GRADIENTS.length];
    const bannerUrl = m.promo_banner_url || m.cover_photo_url;
    const innerFallback = m.logo_url
      ? `<img src="${escapeHtml(m.logo_url)}" style="width: 150%; height: 150%; object-fit: cover; opacity: 0.35; filter: blur(4px);" alt="">`
      : `<span style="color: rgba(255,255,255,0.7); font-size: 20px; font-weight: 900; letter-spacing: 1px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); text-align: center; padding: 0 10px;">${escapeHtml(merchName)}</span>`;
    const offer = m.welcome_offer_text || 'Exclusive member perk';

    return `<article class="merchant-row" data-merchant-id="${escapeHtml(m.id)}">
            <div class="brand-cover-photo" style="background: ${bgGradient}; position: relative; overflow: hidden; border-top-left-radius: 23px; border-top-right-radius: 23px; display: flex; align-items: center; justify-content: center;">
              ${innerFallback}
              ${bannerUrl ? `<img src="${escapeHtml(bannerUrl)}" alt="${escapeHtml(merchName)}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-top-left-radius: 23px; border-top-right-radius: 23px;" onerror="this.style.display='none';">` : ''}
            </div>
            <div class="merch-card-top">
              ${logoHtml}
              <div>
                <div class="merch-name"><a href="/store/${escapeHtml(merchSlug)}" style="color:inherit;text-decoration:none;">${escapeHtml(merchName)}</a></div>
                ${loc ? `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:3px;"><span class="merch-location">📍 ${escapeHtml(loc)}</span></div>` : ''}
              </div>
            </div>
            <div class="merch-card-body">
              <div class="merch-offer">${escapeHtml(offer)}</div>
              <button class="join-btn" onclick="event.stopPropagation();openPopupById('${escapeHtml(m.id)}')">Get Perk →</button>
            </div>
          </article>`;
  }).join('\n          ');
}

function renderSsrOnlineBrandCardsHtml(brands) {
  return (Array.isArray(brands) ? brands : []).map(b => {
    const brandName = b.business_name || b.merchant_name || 'Brand';
    const brandSlug = b.slug || slugify(brandName);
    const initials = brandName.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
    const logoHtml = b.logo_url
      ? `<img class="brand-logo" src="${escapeHtml(b.logo_url)}" alt="${escapeHtml(brandName)} logo" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><div class="brand-logo-placeholder" style="display:none;font-size:16px;font-weight:900;color:var(--purple);background:rgba(91,63,165,.1);">${escapeHtml(initials)}</div>`
      : `<div class="brand-logo-placeholder" style="font-size:16px;font-weight:900;color:var(--purple);background:rgba(91,63,165,.1);">${escapeHtml(initials)}</div>`;
    const bgGradient = CARD_GRADIENTS[(brandName.charCodeAt(0) || 0) % CARD_GRADIENTS.length];
    const bannerUrl = b.promo_banner_url || b.cover_photo_url;
    const innerFallback = b.logo_url
      ? `<img src="${escapeHtml(b.logo_url)}" style="width: 150%; height: 150%; object-fit: cover; opacity: 0.35; filter: blur(4px);" alt="">`
      : `<span style="color: rgba(255,255,255,0.7); font-size: 20px; font-weight: 900; letter-spacing: 1px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); text-align: center; padding: 0 10px;">${escapeHtml(brandName)}</span>`;
    const cat = b.business_category || 'Retail & Boutiques';
    const catIcon = CAT_ICONS[cat] ? `<span class="brand-cat-icon" aria-hidden="true">${CAT_ICONS[cat]}</span>` : '';
    const offer = b.welcome_offer_text || 'Exclusive member perk';

    return `<article class="brand-card">
          <div class="brand-cover-photo" style="background: ${bgGradient}; position: relative; overflow: hidden; border-top-left-radius: 23px; border-top-right-radius: 23px; display: flex; align-items: center; justify-content: center;">
            ${innerFallback}
            ${bannerUrl ? `<img src="${escapeHtml(bannerUrl)}" alt="${escapeHtml(brandName)}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-top-left-radius: 23px; border-top-right-radius: 23px;" onerror="this.style.display='none';">` : ''}
          </div>
          <div class="brand-card-top">
            ${logoHtml}
            <div style="flex:1;min-width:0;">
              <div class="brand-name"><a href="/store/${escapeHtml(brandSlug)}" style="color:inherit;text-decoration:none;">${escapeHtml(brandName)}</a></div>
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:4px;">
                <span class="brand-cat-badge">${catIcon}<span class="brand-cat-label">${escapeHtml(cat)}</span></span>
              </div>
            </div>
          </div>
          <div class="brand-card-body">
            <div class="brand-offer">${escapeHtml(offer)}</div>
            <button class="reveal-btn" onclick="event.stopPropagation();openPopupById('${escapeHtml(b.id)}')" id="reveal-${escapeHtml(b.id)}">
              Get This Perk →
            </button>
          </div>
        </article>`;
  }).join('\n        ');
}

function buildBottomSeoDirectoryHtml({ summaryTitle, groups = null, onlineItems = null, locName = '' }) {
  const directoryNavHtml = onlineItems
    ? `
          <nav aria-label="Related directories" style="font-size:13px;line-height:1.8;color:#64748b;margin-bottom:8px;">
            <a href="/localperks" style="color:#5b3fa5;font-weight:600;text-decoration:none;">Browse Nearby Deals</a> &middot;
            <a href="/locations" style="color:#5b3fa5;font-weight:600;text-decoration:none;">Browse All Cities</a>
          </nav>`
    : `
          <nav aria-label="Related directories" style="font-size:13px;line-height:1.8;color:#64748b;margin-bottom:8px;">
            <a href="/locations" style="color:#5b3fa5;font-weight:600;text-decoration:none;">Browse All Cities &amp; Locations</a> &middot;
            <a href="/localperks#map" onclick="if(window.location.pathname==='/localperks'&&typeof window.openWebMapFullPage==='function'&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();window.openWebMapFullPage();return false;}" style="color:#5b3fa5;font-weight:600;text-decoration:none;">Interactive Nearby Map</a> &middot;
            <a href="/codes" style="color:#5b3fa5;font-weight:600;text-decoration:none;">Online Promo Codes</a>
          </nav>`;

  let bodyHtml = '';
  if (groups) {
    const locSuffix = locName ? ` in ${escapeHtml(locName)}` : '';
    bodyHtml = Object.entries(groups).map(([heading, items]) => {
      const displayHeading = /\bdeals$/i.test(heading)
        ? heading.replace(/\bdeals$/i, 'Deals & Offers')
        : heading;
      const lis = items.map(({ merchant: m, seo, slug }) => {
        const mCity = cleanCityName(m.city) || locName || 'Local Partner';
        const mOffer = m.welcome_offer_text || 'Exclusive Member Perk';
        return `<li style="margin:4px 0;"><a href="/store/${escapeHtml(slug)}" style="color:#5b3fa5;font-weight:700;text-decoration:underline;">${escapeHtml(m.business_name || m.merchant_name)} (${escapeHtml(mCity)})</a> — ${escapeHtml(seo.primaryNiche)}: ${escapeHtml(mOffer)}</li>`;
      }).join('\n            ');
      return `
          <div style="margin-top:14px;">
            <h3 style="margin:0 0 6px;font-size:14.5px;font-weight:800;color:#1e293b;">${escapeHtml(displayHeading)}${locSuffix}</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.65;color:#475569;">
              ${lis}
            </ul>
          </div>`;
    }).join('\n');
  } else if (onlineItems) {
    const lis = onlineItems.map(({ merchant: m, seo, slug }) => {
      const bName = m.business_name || m.merchant_name || 'Brand';
      const bOffer = m.welcome_offer_text || 'Exclusive Member Perk';
      const bLoc = cleanCityName(m.city) || 'Nationwide';
      return `<li style="margin:4px 0;"><a href="/store/${escapeHtml(slug)}" style="color:#5b3fa5;font-weight:700;text-decoration:underline;">${escapeHtml(bName)} (${escapeHtml(bLoc)})</a> — ${escapeHtml(seo.primaryNiche)}: ${escapeHtml(bOffer)}</li>`;
    }).join('\n            ');
    bodyHtml = `
          <div style="margin-top:14px;">
            <h3 style="margin:0 0 6px;font-size:14.5px;font-weight:800;color:#1e293b;">Verified Brand Promo Codes &amp; Store Pages</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.65;color:#475569;">
              ${lis}
            </ul>
          </div>`;
  }

  const b2bPlaceLabel = locName || 'your area';
  const b2bVerticalPills = INDUSTRIES.slice(0, 6).map(ind =>
    `<a href="/for/${ind.slug}" style="color:#5b3fa5;font-weight:700;text-decoration:none;background:#f5f3ff;border:1px solid #ddd6fe;padding:4px 10px;border-radius:999px;font-size:12px;">${ind.icon} ${escapeHtml(ind.shortName)}</a>`
  ).join(' ');

  return `
    <section class="seo-directory-footer" aria-label="Verified Directory Index" style="max-width:1100px;margin:12px auto 36px;padding:0 20px;">
      <div style="background:linear-gradient(135deg,#f8f7ff,#ecfdf5);border:1px solid #ddd6fe;border-radius:14px;padding:16px 20px;margin-bottom:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
        <div style="flex:1;min-width:250px;">
          <div style="font-size:14px;font-weight:800;color:#1e1b4b;">Own a local business or brand in ${escapeHtml(b2bPlaceLabel)}?</div>
          <div style="font-size:12.5px;color:#475569;margin:3px 0 8px;">Get your store on Google, AI Search &amp; the Perkfinity App for $149/mo flat — 0% commission, zero hardware.</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${b2bVerticalPills}</div>
        </div>
        <a href="${onlineItems ? '/for/retail-ecommerce' : '/merchants'}" style="font-size:13px;font-weight:800;color:#fff;background:#5b3fa5;padding:10px 16px;border-radius:10px;text-decoration:none;white-space:nowrap;">Grow Your Business →</a>
      </div>
      <details style="background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px 20px;box-shadow:0 2px 10px rgba(15,23,42,0.03);">
        <summary style="cursor:pointer;font-size:13.5px;font-weight:700;color:#475569;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <span>${escapeHtml(summaryTitle)}</span>
          <span aria-hidden="true" style="font-size:16px;font-weight:700;color:#64748b;">+</span>
        </summary>
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid #f1f5f9;">
          ${directoryNavHtml}
          ${bodyHtml}
        </div>
      </details>
    </section>
  </main>`;
}

function resolveCityInfo(rawSlug, merchants) {
  const parsed = parseCityStateSlug(rawSlug);
  const cityMerchant = (merchants || []).find(m => {
    if (slugify(cleanCityName(m.city)) !== parsed.cityBaseSlug) return false;
    if (parsed.stateCode && normalizeStateCode(m.state) !== parsed.stateCode) return false;
    return true;
  });
  if (cityMerchant) {
    const st = normalizeStateCode(cityMerchant.state || parsed.stateCode || 'CA');
    const cName = cleanCityName(cityMerchant.city);
    const base = slugify(cName) || parsed.cityBaseSlug;
    return {
      slug: `${base}-${st.toLowerCase()}`,
      cityBaseSlug: base,
      name: cName,
      state: st
    };
  }
  const st = parsed.stateCode || 'CA';
  const base = parsed.cityBaseSlug || '';
  const title = base.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return {
    slug: base ? `${base}-${st.toLowerCase()}` : '',
    cityBaseSlug: base,
    name: title || 'Local',
    state: st
  };
}

function buildDealsPageHtml(rawLocSlug, providedMerchants) {
  const safeInput = Array.isArray(providedMerchants) ? providedMerchants : [];
  const loc = resolveCityInfo(rawLocSlug, safeInput);
  const canonicalUrl = `https://www.perkfinity.net/deals/${loc.slug}`;

  const cityMatches = safeInput.filter(
    m =>
      m.business_presence !== 'online' &&
      slugify(cleanCityName(m.city)) === loc.cityBaseSlug &&
      normalizeStateCode(m.state) === loc.state
  );
  const hasExactMerchants = cityMatches.length > 0;
  const matchingMerchants = hasExactMerchants ? cityMatches : [];

  const enriched = matchingMerchants.map(m => ({
    merchant: m,
    seo: classifyMerchantSEO(m),
    slug: m.slug || slugify(m.business_name || m.merchant_name)
  })).filter(e => e.slug);

  const groups = {};
  enriched.forEach(item => {
    const heading = item.seo.categoryHeading;
    if (!groups[heading]) groups[heading] = [];
    groups[heading].push(item);
  });

  const previewEntries = [];
  const metaLead = `Verified ${loc.name}, ${loc.state} local deals, special offers, coupons & discounts: `;
  const metaTail = `. Redeem privately with the free Perkfinity app.`;
  for (const e of enriched.slice(0, 5)) {
    const rawShortNiche = (e.seo.primaryTitleLabel || e.seo.primaryNiche.split(/[,&]/)[0] || '').trim();
    const endsWithSpecial = /\bspecial$/i.test(e.seo.shortOffer);
    const cleanNiche = endsWithSpecial ? rawShortNiche.replace(/^specialty\s+/i, '') : rawShortNiche;
    const sep = /^free\b/i.test(e.seo.shortOffer) ? ' · ' : ' ';
    const shortBrand = String(e.merchant.business_name || '').replace(/\s+as\s+it\s+is$/i, '').trim();
    const itemStr = `${shortBrand} (${e.seo.shortOffer}${cleanNiche ? sep + cleanNiche : ''})`;
    const nextJoined = [...previewEntries, itemStr].join(', ');
    if (previewEntries.length >= 2 && (metaLead.length + nextJoined.length + metaTail.length) > 258) {
      break;
    }
    previewEntries.push(itemStr);
  }
  const topMerchantsPreview = previewEntries.join(', ');

  const titleCandidates = [
    `${loc.name}, ${loc.state} Deals, Offers, Coupons & Specials | Perkfinity`,
    `${loc.name}, ${loc.state} Deals, Offers & Coupons | Perkfinity`,
    `${loc.name}, ${loc.state} Deals & Offers | Perkfinity`
  ];
  const pageTitle = titleCandidates.find(t => t.length <= 68) || titleCandidates[titleCandidates.length - 1];
  const metaDescription = hasExactMerchants
    ? `${metaLead}${topMerchantsPreview}${metaTail}`
    : `Discover verified local deals, special offers, coupons, and member discounts in ${loc.name} and nearby cities on Perkfinity.`;

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.perkfinity.net/" },
          { "@type": "ListItem", "position": 2, "name": "Locations", "item": "https://www.perkfinity.net/locations" },
          { "@type": "ListItem", "position": 3, "name": `${loc.name}, ${loc.state}`, "item": canonicalUrl }
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#webpage`,
        "url": canonicalUrl,
        "name": pageTitle,
        "description": metaDescription,
        "isPartOf": {
          "@type": "WebSite",
          "name": "Perkfinity",
          "url": "https://www.perkfinity.net"
        }
      },
      ...(hasExactMerchants ? [{
        "@type": "ItemList",
        "name": `Verified Local Deals, Special Offers & Coupons in ${loc.name}, ${loc.state}`,
        "url": canonicalUrl,
        "numberOfItems": enriched.length,
        "itemListElement": enriched.map((e, idx) => {
          const hasGeo = e.merchant.latitude !== null && e.merchant.latitude !== undefined && e.merchant.latitude !== ''
            && e.merchant.longitude !== null && e.merchant.longitude !== undefined && e.merchant.longitude !== ''
            && Number.isFinite(Number(e.merchant.latitude)) && Number.isFinite(Number(e.merchant.longitude));
          return {
            "@type": "ListItem",
            "position": idx + 1,
            "item": {
              "@type": e.seo.schemaType,
              "name": e.merchant.business_name,
              "url": `https://www.perkfinity.net/store/${e.slug}`,
              "description": e.seo.metaDescription,
              "knowsAbout": Array.isArray(e.seo.cleanEntityTopics) ? e.seo.cleanEntityTopics.slice(0, 8) : undefined,
              "address": {
                "@type": "PostalAddress",
                "streetAddress": sanitizeStreetAddress(e.merchant.address || ''),
                "addressLocality": cleanCityName(e.merchant.city) || loc.name,
                "addressRegion": e.merchant.state || loc.state,
                "postalCode": e.merchant.postal_code || '',
                "addressCountry": "US"
              },
              "geo": hasGeo ? {
                "@type": "GeoCoordinates",
                "latitude": Number(e.merchant.latitude),
                "longitude": Number(e.merchant.longitude)
              } : undefined,
              "makesOffer": {
                "@type": "Offer",
                "name": e.merchant.welcome_offer_text || 'Exclusive Member Perk',
                "category": e.seo.primaryNiche
              }
            }
          };
        })
      }] : [])
    ]
  };

  let html = fs.readFileSync(LOCALPERKS_PATH, 'utf8');

  if (!hasExactMerchants) {
    html = html.replace(
      /(<meta\s+name="viewport"[^>]*>)/i,
      (_, p1) => `${p1}\n  <meta name="robots" content="noindex, follow" />\n  <script>window.__PERKFINITY_EMPTY_LOCATION_FALLBACK = true;</script>`
    );
  } else {
    html = html.replace(
      /(<meta\s+name="viewport"[^>]*>)/i,
      (_, p1) => `${p1}\n  <script>window.__SSR_LOCAL_SCOPE__=${safeJsonForScript('city:' + loc.slug)};window.__SSR_LOCAL_MERCHANTS__=${safeJsonForScript(matchingMerchants)};</script>`
    );
  }

  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(pageTitle)}</title>`);
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(metaDescription)}" />`);
  html = html.replace(/^\s*<meta\s+name="keywords"[^>]*>\r?\n?/im, '');
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, () => `<link rel="canonical" href="${canonicalUrl}" />`);
  html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, () => `<meta property="og:url" content="${canonicalUrl}" />`);
  html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, () => `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`);
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, () => `<meta property="og:description" content="${escapeHtml(metaDescription)}" />`);
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    () => `<script type="application/ld+json">\n${JSON.stringify(schemaGraph, null, 2)}\n  </script>`
  );

  html = html.replace(
    /<div\s+id="geo-breadcrumb"[^>]*>[\s\S]*?<\/div>/i,
    () => `<div id="geo-breadcrumb" style="display:block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #c4b5fd; margin-bottom: 4px;"><a href="/locations" style="color:#c4b5fd; text-decoration:none;">Locations</a> &rsaquo; <span style="color:#fff;">${escapeHtml(loc.name)}, ${escapeHtml(loc.state)}</span></div>`
  );
  html = html.replace(
    /<h1\s+id="hero-title"[^>]*>[\s\S]*?<\/h1>/i,
    () => `<h1 id="hero-title" style="font-size: 20px; margin: 0 0 4px 0; color: #fff;">Local Deals &amp; Special Offers in ${escapeHtml(loc.name)}, ${escapeHtml(loc.state)}</h1>`
  );

  if (!hasExactMerchants) {
    html = html.replace(
      /<p\s+id="hero-sub"[^>]*>[\s\S]*?<\/p>/i,
      () => `<p id="hero-sub" style="font-size: 14px; margin: 0; color: rgba(255,255,255,0.8);">No businesses in ${escapeHtml(loc.name)} have joined yet — showing verified nearby perks.</p>`
    );
  } else {
    const ssrCardsHtml = renderSsrLocalCardsHtml(matchingMerchants);
    const countLabel = `${matchingMerchants.length} deal${matchingMerchants.length !== 1 ? 's' : ''} found — sorted A–Z`;
    html = html.replace(
      /<div class="results-count" id="results-count"><\/div>/i,
      () => `<div class="results-count" id="results-count">${escapeHtml(countLabel)}</div>`
    );
    html = html.replace(
      /<div id="merchants-list" class="merchants-list"><\/div>/i,
      () => `<div id="merchants-list" class="merchants-list">\n          ${ssrCardsHtml}\n        </div>`
    );
    const bottomDirectory = buildBottomSeoDirectoryHtml({
      summaryTitle: `Explore Categories & Verified Partners in ${loc.name}, ${loc.state} (${enriched.length} Businesses)`,
      groups,
      locName: `${loc.name}, ${loc.state}`
    });
    html = html.replace(/<\/main>/i, () => bottomDirectory);
  }

  return html;
}

function buildDirectoryPageHtml(allMerchants) {
  let html = fs.readFileSync(LOCALPERKS_PATH, 'utf8');
  if (!Array.isArray(allMerchants) || allMerchants.length === 0) {
    return html;
  }

  const enriched = allMerchants.map(m => ({
    merchant: m,
    seo: classifyMerchantSEO(m),
    slug: m.slug || slugify(m.business_name || m.merchant_name)
  })).filter(e => e.slug);

  const groups = {};
  enriched.forEach(item => {
    const heading = item.seo.categoryHeading;
    if (!groups[heading]) groups[heading] = [];
    groups[heading].push(item);
  });

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://www.perkfinity.net/localperks#webpage",
        "url": "https://www.perkfinity.net/localperks",
        "name": "Nearby Deals & Local Business Perks",
        "isPartOf": {
          "@type": "WebSite",
          "name": "Perkfinity",
          "url": "https://www.perkfinity.net"
        },
        "description": "Directory of local storefronts, mobile businesses, and services offering privacy-first member perks on Perkfinity."
      },
      {
        "@type": "ItemList",
        "name": "Local Store & Service Perks",
        "url": "https://www.perkfinity.net/localperks",
        "itemListOrder": "https://schema.org/ItemListOrderAscending",
        "numberOfItems": enriched.length,
        "itemListElement": enriched.map((e, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "item": {
            "@type": e.seo.schemaType,
            "name": e.merchant.business_name || e.merchant.merchant_name,
            "url": `https://www.perkfinity.net/store/${e.slug}`,
            "description": e.seo.metaDescription
          }
        }))
      }
    ]
  };

  html = html.replace(
    /(<meta\s+name="viewport"[^>]*>)/i,
    (_, p1) => `${p1}\n  <script>window.__SSR_LOCAL_SCOPE__="all";window.__SSR_LOCAL_MERCHANTS__=${safeJsonForScript(allMerchants)};</script>`
  );
  html = html.replace(/^\s*<meta\s+name="keywords"[^>]*>\r?\n?/im, '');
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    () => `<script type="application/ld+json">\n${JSON.stringify(schemaGraph, null, 2)}\n  </script>`
  );

  const ssrCardsHtml = renderSsrLocalCardsHtml(allMerchants);
  const countLabel = `${allMerchants.length} nearby deal${allMerchants.length !== 1 ? 's' : ''} — sorted A–Z`;
  html = html.replace(
    /<div class="results-count" id="results-count"><\/div>/i,
    () => `<div class="results-count" id="results-count">${escapeHtml(countLabel)}</div>`
  );
  html = html.replace(
    /<div id="merchants-list" class="merchants-list"><\/div>/i,
    () => `<div id="merchants-list" class="merchants-list">\n          ${ssrCardsHtml}\n        </div>`
  );

  const bottomDirectory = buildBottomSeoDirectoryHtml({
    summaryTitle: `Explore Categories & Local Partner Directory (${enriched.length} Active Businesses)`,
    groups,
    locName: ''
  });
  html = html.replace(/<\/main>/i, () => bottomDirectory);

  return html;
}

function buildCodesPageHtml(onlineMerchants) {
  let html = fs.readFileSync(CODES_PATH, 'utf8');
  if (!Array.isArray(onlineMerchants) || onlineMerchants.length === 0) {
    return html;
  }

  const enriched = onlineMerchants.map(m => ({
    merchant: m,
    seo: classifyMerchantSEO(m),
    slug: m.slug || slugify(m.business_name || m.merchant_name)
  })).filter(e => e.slug);

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://www.perkfinity.net/codes#webpage",
        "url": "https://www.perkfinity.net/codes",
        "name": "Verified Online Promo Codes & Brand Deals",
        "isPartOf": {
          "@type": "WebSite",
          "name": "Perkfinity",
          "url": "https://www.perkfinity.net"
        },
        "description": "Directory of verified online and hybrid brand promo codes and member discounts on Perkfinity."
      },
      {
        "@type": "ItemList",
        "name": "Perkfinity Online Brand Discounts & Promo Codes",
        "url": "https://www.perkfinity.net/codes",
        "numberOfItems": enriched.length,
        "itemListElement": enriched.map((e, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "item": {
            "@type": e.seo.schemaType,
            "name": e.merchant.business_name || e.merchant.merchant_name,
            "url": `https://www.perkfinity.net/store/${e.slug}`,
            "description": e.seo.metaDescription,
            "makesOffer": {
              "@type": "Offer",
              "name": e.merchant.welcome_offer_text || 'Exclusive Member Perk',
              "category": e.seo.primaryNiche
            }
          }
        }))
      }
    ]
  };

  html = html.replace(
    /(<meta\s+name="viewport"[^>]*>)/i,
    (_, p1) => `${p1}\n  <script>window.__SSR_ONLINE_BRANDS__=${safeJsonForScript(onlineMerchants)};</script>`
  );
  html = html.replace(/^\s*<meta\s+name="keywords"[^>]*>\r?\n?/im, '');
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    () => `<script type="application/ld+json">\n${JSON.stringify(schemaGraph, null, 2)}\n  </script>`
  );

  const ssrBrandCardsHtml = renderSsrOnlineBrandCardsHtml(onlineMerchants);
  html = html.replace(
    /<div id="brands-grid" class="brands-grid"><\/div>/i,
    () => `<div id="brands-grid" class="brands-grid">\n        ${ssrBrandCardsHtml}\n      </div>`
  );
  // Hide spinner box in initial HTML so bots never see "Loading brand deals…"
  html = html.replace(
    /<div id="brands-state" class="state-box">/i,
    `<div id="brands-state" class="state-box" style="display:none;">`
  );

  const bottomDirectory = buildBottomSeoDirectoryHtml({
    summaryTitle: `Explore Verified Brand Store Pages & Promo Code Directory (${enriched.length} Brands)`,
    onlineItems: enriched
  });
  html = html.replace(/<\/main>/i, () => bottomDirectory);

  return html;
}

function buildLocationsPageHtml(cityCounts = []) {
  const validCities = (Array.isArray(cityCounts) ? cityCounts : [])
    .map(c => {
      if (!c || !c.city || Number(c.count) <= 0) return null;
      const stCode = normalizeStateCode(c.state);
      const hubSlug = buildCityHubSlug(c.city, stCode);
      if (!hubSlug) return null;
      return { ...c, state: stCode, slug: hubSlug };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const stCmp = String(a.state || 'CA').localeCompare(String(b.state || 'CA'));
      if (stCmp !== 0) return stCmp;
      return String(a.city).localeCompare(String(b.city));
    });

  const byState = new Map();
  let totalStores = 0;
  validCities.forEach(c => {
    const stCode = String(c.state || 'CA').toUpperCase().trim();
    const stName = US_STATE_NAMES[stCode] || stCode;
    if (!byState.has(stCode)) {
      byState.set(stCode, { code: stCode, name: stName, cities: [], total: 0 });
    }
    const group = byState.get(stCode);
    group.cities.push(c);
    group.total += Number(c.count || 0);
    totalStores += Number(c.count || 0);
  });

  const canonicalUrl = 'https://www.perkfinity.net/locations';
  const pageTitle = 'Locations & Active Cities — Local Deals & Member Perks | Perkfinity';
  const metaDescription = `Browse Perkfinity local deals and member perks by city across ${validCities.length || 'participating'} U.S. cities. Discover privacy-first savings where your personal info is never shared with stores.`;

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.perkfinity.net/" },
          { "@type": "ListItem", "position": 2, "name": "Locations", "item": canonicalUrl }
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#webpage`,
        "url": canonicalUrl,
        "name": pageTitle,
        "description": metaDescription,
        "isPartOf": {
          "@type": "WebSite",
          "name": "Perkfinity",
          "url": "https://www.perkfinity.net"
        }
      },
      {
        "@type": "ItemList",
        "name": "Perkfinity Active City Deal Directories",
        "url": canonicalUrl,
        "numberOfItems": validCities.length,
        "itemListElement": validCities.map((c, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": `${c.city}, ${c.state} Local Deals`,
          "url": `https://www.perkfinity.net/deals/${c.slug}`
        }))
      }
    ]
  };

  const stateSectionsHtml = Array.from(byState.values()).map(group => {
    const cityCards = group.cities.map(c => `
      <a href="/deals/${escapeHtml(c.slug)}" class="city-card">
        <div class="city-card-name">📍 ${escapeHtml(c.city)}</div>
        <div class="city-card-meta">${c.count} active partner${c.count !== 1 ? 's' : ''} →</div>
      </a>`).join('\n');

    return `
      <section class="state-block">
        <div class="state-header">
          <h2>${escapeHtml(group.name)} <span class="state-badge">${escapeHtml(group.code)}</span></h2>
          <span class="state-count">${group.cities.length} cit${group.cities.length !== 1 ? 'ies' : 'y'} · ${group.total} local partner${group.total !== 1 ? 's' : ''}</span>
        </div>
        <div class="city-grid">
          ${cityCards}
        </div>
      </section>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <link rel="icon" type="image/png" href="/assets/Perkfinity-App-Icon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDescription)}" />
  <meta property="og:image" content="https://www.perkfinity.net/assets/Perkfinity-App-Icon.png" />
  <script type="application/ld+json">
${JSON.stringify(schemaGraph, null, 2)}
  </script>
  <style>
    :root { --purple: #5b3fa5; --purple-dark: #3b2774; --green: #16a34a; --bg: #faf9ff; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: var(--bg); color: #0f172a; line-height: 1.5; }
    .container { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
    .site-header { background: #fff; border-bottom: 1px solid #ede9fe; position: sticky; top: 0; z-index: 40; }
    .header-inner { display: flex; align-items: center; justify-content: space-between; height: 66px; gap: 16px; }
    .brand-link { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font-weight: 900; font-size: 20px; color: var(--purple); }
    .brand-link img { width: 34px; height: 34px; border-radius: 9px; }
    .nav-links { display: flex; align-items: center; gap: 20px; font-size: 14px; font-weight: 700; }
    .nav-links a { color: #334155; text-decoration: none; }
    .nav-links a:hover { color: var(--purple); }
    .nav-cta { border: 1.5px solid var(--purple); color: var(--purple) !important; padding: 8px 16px; border-radius: 999px; }
    .breadcrumb-bar { background: #fff; border-bottom: 1px solid #f1f5f9; padding: 10px 0; font-size: 13px; color: #64748b; }
    .breadcrumb-bar a { color: var(--purple); text-decoration: none; font-weight: 600; }
    .hero { background: linear-gradient(135deg, #2e1d5e 0%, #5b3fa5 60%, #4c6ef5 100%); color: #fff; padding: 48px 0 42px; }
    .hero h1 { margin: 0 0 10px; font-size: clamp(26px, 4vw, 36px); font-weight: 900; letter-spacing: -0.02em; }
    .hero p { margin: 0 0 22px; font-size: 16px; color: rgba(255,255,255,0.86); max-width: 680px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 12px; }
    .hero-btn { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: 12px; font-size: 14px; font-weight: 800; text-decoration: none; }
    .hero-btn-primary { background: #fff; color: var(--purple-dark); }
    .hero-btn-ghost { background: rgba(255,255,255,0.14); color: #fff; border: 1px solid rgba(255,255,255,0.28); }
    .main-wrap { padding: 36px 0 56px; }
    .state-block { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 26px; margin-bottom: 24px; box-shadow: 0 4px 18px rgba(15,23,42,0.03); }
    .state-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid #f1f5f9; }
    .state-header h2 { margin: 0; font-size: 21px; font-weight: 900; color: #1e1b4b; display: inline-flex; align-items: center; gap: 8px; }
    .state-badge { font-size: 12px; font-weight: 800; color: var(--purple); background: #f5f3ff; border: 1px solid #ddd6fe; padding: 2px 9px; border-radius: 999px; }
    .state-count { font-size: 13px; font-weight: 700; color: #64748b; }
    .city-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .city-card { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; padding: 16px 18px; border-radius: 14px; background: #faf9ff; border: 1px solid #ede9fe; text-decoration: none; transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
    .city-card:hover { transform: translateY(-2px); border-color: #c4b5fd; box-shadow: 0 8px 20px rgba(91,63,165,0.1); }
    .city-card-name { font-size: 15.5px; font-weight: 800; color: #1e1b4b; }
    .city-card-meta { font-size: 13px; font-weight: 700; color: var(--purple); }
    .biz-callout { background: linear-gradient(135deg,#f8f7ff,#ecfdf5); border: 1px solid #ddd6fe; border-radius: 18px; padding: 22px 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 28px; }
    .biz-callout h3 { margin: 0 0 4px; font-size: 16px; font-weight: 800; color: #1e1b4b; }
    .biz-callout p { margin: 0; font-size: 13.5px; color: #475569; }
    .biz-btn { background: var(--purple); color: #fff; font-weight: 800; font-size: 13.5px; padding: 11px 18px; border-radius: 11px; text-decoration: none; white-space: nowrap; }
    .site-footer { background: #f8f7ff; border-top: 1px solid #ede9fe; padding: 32px 24px; }
    .footer-inner { max-width: 1120px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; }
    .footer-brand { font-weight: 900; color: var(--purple); font-size: 16px; }
    .footer-links { display: flex; flex-wrap: wrap; gap: 18px; font-size: 13.5px; font-weight: 600; }
    .footer-links a { color: #475569; text-decoration: none; }
    .footer-links a:hover { color: var(--purple); }
    .footer-copy { width: 100%; font-size: 12px; color: #94a3b8; margin-top: 6px; }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand-link">
        <img src="/assets/Perkfinity-App-Icon.png" alt="Perkfinity" />
        <span>Perkfinity</span>
      </a>
      <nav class="nav-links" aria-label="Main navigation">
        <a href="/codes">Promo Codes</a>
        <a href="/localperks">Nearby Deals</a>
        <a href="/#download" class="nav-cta">Get Free App</a>
      </nav>
    </div>
  </header>

  <div class="breadcrumb-bar">
    <div class="container">
      <a href="/">Home</a> › <span>Locations</span>
    </div>
  </div>

  <section class="hero">
    <div class="container">
      <h1>Browse Local Perks by City</h1>
      <p>Explore ${totalStores || 'verified'} participating local restaurants, clinics, salons, shops, and services across ${validCities.length || 'active'} cities — always 100% privacy-first, where your personal info is never shared with stores.</p>
      <div class="hero-actions">
        <a href="/localperks#map" class="hero-btn hero-btn-primary">🗺️ Open Interactive Nearby Map</a>
        <a href="/codes" class="hero-btn hero-btn-ghost">🏷️ Browse Online Promo Codes</a>
      </div>
    </div>
  </section>

  <main class="main-wrap">
    <div class="container">
      ${stateSectionsHtml || '<div class="state-block"><p style="margin:0;color:#475569;">New cities are launching soon — explore live deals on <a href="/localperks" style="color:#5b3fa5;font-weight:700;">Nearby Deals</a> or <a href="/codes" style="color:#5b3fa5;font-weight:700;">Promo Codes</a>.</p></div>'}

      <div class="biz-callout">
        <div>
          <h3>Want to bring Perkfinity to your business or city?</h3>
          <p>Get an indexed Google &amp; AI-Search store page, counter QR loyalty stand, and automated member perks for $149/mo flat — 0% commission.</p>
        </div>
        <a href="/merchants" class="biz-btn">For Businesses →</a>
      </div>
    </div>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span class="footer-brand">Perkfinity®</span>
      <nav class="footer-links" aria-label="Footer navigation">
        <a href="/localperks">Nearby Deals</a>
        <a href="/codes">Promo Codes</a>
        <a href="/locations">Locations</a>
        <a href="/about">About Us</a>
        <a href="/merchants">For Businesses</a>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-use">Terms of Use</a>
        <a href="/faq">FAQ</a>
        <a href="/contact">Contact</a>
      </nav>
      <div class="footer-copy">© 2026 Perkfinity® · perkfinity.net · by Safe Box Financial Technologies and Education LLC</div>
    </div>
  </footer>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  try {
    if (req.query && req.query.mode === 'locations') {
      let cityCounts = [];
      try {
        cityCounts = await fetchCityCounts();
      } catch (e) {
        try {
          const allLocal = await fetchMerchants();
          const map = new Map();
          (allLocal || []).forEach(m => {
            if (m.business_presence === 'online') return;
            const cName = cleanCityName(m.city);
            const cSlug = slugify(cName);
            if (!cName || !cSlug || isLegacyCountySlug(cSlug)) return;
            const st = normalizeStateCode(m.state);
            const hubSlug = buildCityHubSlug(cName, st);
            if (!hubSlug) return;
            const key = `${st}|${cSlug}`;
            const cur = map.get(key);
            if (cur) cur.count += 1;
            else map.set(key, { city: cName, state: st, slug: hubSlug, count: 1 });
          });
          cityCounts = Array.from(map.values());
        } catch (_) {}
      }
      const html = buildLocationsPageHtml(cityCounts);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send(html);
    }

    if (req.query && req.query.mode === 'codes') {
      let onlineMerchants = [];
      try {
        onlineMerchants = await fetchOnlineMerchants();
      } catch (e) {}
      const html = buildCodesPageHtml(onlineMerchants);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send(html);
    }

    const hasCityQuery = Boolean(req.query && (req.query.city || req.query.loc || req.query.location));
    if (req.query && req.query.mode === 'directory' && !hasCityQuery) {
      let localMerchants = [];
      try {
        localMerchants = await fetchMerchants();
      } catch (e) {}
      const html = buildDirectoryPageHtml(localMerchants);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      return res.status(200).send(html);
    }

    const hostHeader = String((req.headers && req.headers.host) || '');
    const isLocalPreview = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(hostHeader);
    const redirectBase = isLocalPreview ? '' : 'https://www.perkfinity.net';

    const rawLoc = (req.query && (req.query.location || req.query.loc || req.query.city))
      || (req.url.match(/\/deals\/([^/?#]+)/) || [])[1]
      || '';

    const decodedLoc = decodeURIComponent(rawLoc);
    const cleanLoc = slugify(decodedLoc);
    if (!cleanLoc || cleanLoc === 'parentslug' || /[\${}]/.test(decodedLoc) || /[\${}]/.test(rawLoc)) {
      res.writeHead(308, { Location: `${redirectBase}/locations` });
      return res.end();
    }

    // Redirect legacy county hubs (e.g., /deals/orange-county) permanently to /locations
    if (isLegacyCountySlug(cleanLoc)) {
      res.writeHead(308, { Location: `${redirectBase}/locations` });
      return res.end();
    }

    const isFromLocalperksQuery = Boolean(
      (req.url && req.url.startsWith('/localperks')) ||
      (req.query && (req.query.city || req.query.loc))
    );
    const rawQueryState = req.query && req.query.state ? String(req.query.state).trim().toUpperCase() : '';
    const explicitQueryState = US_STATE_NAMES[rawQueryState] ? rawQueryState : null;

    const parsed = parseCityStateSlug(cleanLoc);

    // Zero-duplicate enforcement: state-less /deals/:city NEVER renders HTTP 200.
    // Single-state matches 308 permanently to /deals/:city-:state; ambiguous (2+ states) or unknown slugs 308 to /locations.
    if (!parsed.hasStateSuffix) {
      if (explicitQueryState) {
        res.writeHead(308, { Location: `${redirectBase}/deals/${parsed.cityBaseSlug}-${explicitQueryState.toLowerCase()}` });
        return res.end();
      }
      const baseMatches = (await fetchMerchants({ city_slug: parsed.cityBaseSlug }).catch(() => []))
        .filter(m => m.business_presence !== 'online' && slugify(cleanCityName(m.city)) === parsed.cityBaseSlug);
      const distinctStates = [...new Set(baseMatches.map(m => normalizeStateCode(m.state)))];
      const targetLocation = distinctStates.length === 1
        ? `${redirectBase}/deals/${parsed.cityBaseSlug}-${distinctStates[0].toLowerCase()}`
        : `${redirectBase}/locations`;
      res.writeHead(308, { Location: targetLocation });
      return res.end();
    }

    // City+State-scoped Neon lookup (~4-15 KB transfer instead of full nationwide merchant dump)
    let cityMerchants = await fetchMerchants({ city_slug: parsed.fullSlug });

    // Seamless backward compatibility if backend cache hasn't refreshed city-state param yet,
    // plus safeguard for rare city names ending in a 2-letter token (e.g. "East LA" -> /deals/east-la -> /deals/east-la-ca)
    if (cityMerchants.length === 0) {
      const baseFallback = await fetchMerchants({ city_slug: parsed.cityBaseSlug }).catch(() => []);
      cityMerchants = baseFallback.filter(
        m =>
          m.business_presence !== 'online' &&
          slugify(cleanCityName(m.city)) === parsed.cityBaseSlug &&
          normalizeStateCode(m.state) === parsed.stateCode
      );
      if (cityMerchants.length === 0) {
        const exactFullNameMatches = (await fetchMerchants({ city_slug: cleanLoc }).catch(() => []))
          .filter(m => m.business_presence !== 'online' && slugify(cleanCityName(m.city)) === cleanLoc);
        if (exactFullNameMatches.length > 0) {
          const distinctStates = [...new Set(exactFullNameMatches.map(m => normalizeStateCode(m.state)))];
          const dest = distinctStates.length === 1
            ? `${redirectBase}/deals/${cleanLoc}-${distinctStates[0].toLowerCase()}`
            : `${redirectBase}/locations`;
          res.writeHead(308, { Location: dest });
          return res.end();
        }
      }
    }

    cityMerchants = cityMerchants.filter(
      m =>
        m.business_presence !== 'online' &&
        slugify(cleanCityName(m.city)) === parsed.cityBaseSlug &&
        normalizeStateCode(m.state) === parsed.stateCode
    );

    if (isFromLocalperksQuery || decodedLoc !== parsed.fullSlug) {
      res.writeHead(308, { Location: `${redirectBase}/deals/${parsed.fullSlug}` });
      return res.end();
    }

    const html = buildDealsPageHtml(parsed.fullSlug, cityMerchants);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('SSR deals-page error:', err);
    res.writeHead(302, { Location: '/localperks' });
    return res.end();
  }
};

module.exports.buildDealsPageHtml = buildDealsPageHtml;
module.exports.buildDirectoryPageHtml = buildDirectoryPageHtml;
module.exports.buildCodesPageHtml = buildCodesPageHtml;
module.exports.buildLocationsPageHtml = buildLocationsPageHtml;
