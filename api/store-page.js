/**
 * Website-Perkfinity/api/store-page.js
 *
 * Dynamic Server-Side Rendered (SSR) Store Landing Page (/store/:slug).
 * - Preserves 100% of the exact visual layout & UX of /store/:slug.
 * - Dynamically resolves ANY active or newly unhidden/onboarded merchant in real time from the production API.
 * - Enriches <title>, <meta description>, <meta keywords>, and Schema.org JSON-LD using _seo-keywords.js
 *   so non-branded local category searches (e.g. "auto repair deals in Mission Viejo", "nail salon deals",
 *   "med spa specials") match the store page directly.
 */

const http = require('http');
const https = require('https');
const { classifyMerchantSEO } = require('./_seo-keywords');

const BACKEND_ORIGIN = (process.env.PERKFINITY_BACKEND_URL || 'https://perkfinity-backend.vercel.app').replace(/\/+$/, '');
const API_URL = `${BACKEND_ORIGIN}/api/v1/public/local-merchants`;
const ONLINE_API_URL = `${BACKEND_ORIGIN}/api/v1/public/online-merchants`;
const CITY_COUNTS_API_URL = `${BACKEND_ORIGIN}/api/v1/public/city-counts`;

function slugify(text) {
  if (!text) return '';
  return text.toString().toLowerCase().trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPhone(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

const PRESERVED_FAQ_TERMS = new Map([
  ['hvac', 'HVAC'],
  ['stem', 'STEM'],
  ['bbq', 'BBQ'],
  ['it', 'IT'],
  ['ac', 'AC'],
  ['iv', 'IV'],
  ['b12', 'B12'],
  ['led', 'LED'],
  ['usa', 'USA'],
  ['rf', 'RF'],
  ['italian', 'Italian'],
  ['indian', 'Indian'],
  ['persian', 'Persian'],
  ['mexican', 'Mexican'],
  ['japanese', 'Japanese'],
  ['thai', 'Thai'],
  ['mediterranean', 'Mediterranean'],
  ['asian', 'Asian'],
  ['european', 'European'],
  ['botox', 'Botox'],
  ['invisalign', 'Invisalign'],
  ['hydrafacial', 'HydraFacial'],
  ['hawaiian', 'Hawaiian'],
  ['reiki', 'Reiki'],
  ['mohs', 'Mohs'],
  ['halal', 'Halal']
]);

function formatFaqServicePhrase(label) {
  const clean = String(label || '').replace(/\s+/g, ' ').trim();
  if (!clean || /^(?:local\s+perks|local\s+business|other)$/i.test(clean)) return '';
  return clean.replace(/[A-Za-z0-9]+/g, word => PRESERVED_FAQ_TERMS.get(word.toLowerCase()) || word.toLowerCase());
}

function buildAttributedUrl(rawUrl, medium = 'web_store_page', campaign = 'merchant_directory') {
  if (!rawUrl) return '';
  try {
    const url = new URL(rawUrl.startsWith('http') ? rawUrl : 'https://' + rawUrl);
    url.searchParams.set('utm_source', 'perkfinity');
    url.searchParams.set('utm_medium', medium);
    url.searchParams.set('utm_campaign', campaign);
    return url.toString();
  } catch (e) {
    return rawUrl;
  }
}

function getReviewSocialBtnLabel(url, ratingPlatform, ratingScore, isCompact = false) {
  if (!url && !ratingPlatform) return isCompact ? '⭐ Reviews' : '⭐ View Reviews';
  const u = (url || '').toLowerCase();
  if (u.includes('instagram.com') || u.includes('instagr.am')) return isCompact ? '📸 Instagram' : '📸 Follow on Instagram';
  if (u.includes('facebook.com') || u.includes('fb.me') || u.includes('fb.com')) return isCompact ? '👍 Facebook' : '👍 Follow on Facebook';
  if (u.includes('tiktok.com')) return isCompact ? '🎵 TikTok' : '🎵 Follow on TikTok';
  if (u.includes('twitter.com') || u.includes('x.com')) return isCompact ? '𝕏 X' : '𝕏 Follow on X';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return isCompact ? '▶️ YouTube' : '▶️ Watch on YouTube';
  if (u.includes('linkedin.com')) return isCompact ? '💼 LinkedIn' : '💼 Connect on LinkedIn';
  if (u.includes('pinterest.com') || u.includes('pin.it')) return isCompact ? '📌 Pinterest' : '📌 Follow on Pinterest';
  if (u.includes('threads.net')) return isCompact ? '🧵 Threads' : '🧵 Follow on Threads';
  if (u.includes('nextdoor.com')) return isCompact ? '🏡 Nextdoor' : '🏡 View on Nextdoor';
  if (u.includes('bbb.org')) return isCompact ? '🛡️ BBB Profile' : '🛡️ View BBB Profile';
  if (u.includes('tripadvisor.com')) return isCompact ? '⭐ TripAdvisor' : '⭐ View TripAdvisor Reviews';
  if (u.includes('trustpilot.com')) return isCompact ? '⭐ Trustpilot' : '⭐ View Trustpilot Reviews';
  if (u.includes('yelp.com') || ratingPlatform === 'Yelp') return isCompact ? '⭐ Yelp Reviews' : '⭐ View Yelp Reviews';
  if (u.includes('google.com') || u.includes('g.page') || u.includes('maps.app.goo.gl') || ratingPlatform === 'Google') return isCompact ? '⭐ Google Reviews' : '⭐ View Google Reviews';
  if (ratingPlatform && ratingScore) return isCompact ? `⭐ ${ratingPlatform} Reviews` : `⭐ View ${ratingPlatform} Reviews`;
  return isCompact ? '⭐ Reviews' : '⭐ View Reviews';
}

function getJson(fullUrl) {
  return new Promise((resolve, reject) => {
    const client = fullUrl.startsWith('http://') ? http : https;
    client.get(fullUrl, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function fetchMerchants(queryParams = {}) {
  const qs = new URLSearchParams();
  Object.entries(queryParams || {}).forEach(([k, v]) => {
    if (Array.isArray(v)) {
      v.forEach(item => { if (item) qs.append(k, item); });
    } else if (v) {
      qs.append(k, v);
    }
  });
  const fullUrl = qs.toString() ? `${API_URL}?${qs.toString()}` : API_URL;
  return getJson(fullUrl).then(json => {
    if (json && json.success && Array.isArray(json.data)) return json.data;
    throw new Error('Invalid API response format');
  });
}

function fetchOnlineMerchants() {
  return getJson(ONLINE_API_URL).then(json => {
    if (json && json.success && Array.isArray(json.data)) {
      return json.data.map(m => ({
        ...m,
        business_presence: m.business_presence || (m.city ? 'hybrid' : 'online')
      }));
    }
    throw new Error('Invalid online-merchants API response format');
  });
}

function fetchCityCounts() {
  return getJson(CITY_COUNTS_API_URL).then(json => {
    if (json && json.success && Array.isArray(json.data)) return json.data;
    throw new Error('Invalid city-counts API response format');
  });
}

function sanitizeDisplayAddress(rawAddr) {
  const cleaned = String(rawAddr || '')
    .replace(/^(?:visit\s+us(?:\s+at)?|find\s+us\s+at|located\s+at|address\s*:)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^(?:p\.?\s*o\.?\s*box|post\s+office\s+box)\b/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

const PROSE_SKIP_SOCIAL_HOSTS = new Set([
  'instagram.com', 'facebook.com', 'fb.com', 'fb.me', 'yelp.com', 'tiktok.com',
  'twitter.com', 'x.com', 'linkedin.com', 'youtube.com', 'youtu.be',
  'google.com', 'goo.gl', 'g.page', 'maps.google.com', 'maps.app.goo.gl', 'share.google',
  'linktr.ee', 'linktree.com', 'threads.net', 'pinterest.com', 'pin.it',
  'nextdoor.com', 'tripadvisor.com', 'bbb.org', 'perkfinity.net',
  'doordash.com', 'ubereats.com', 'postmates.com', 'grubhub.com', 'seamless.com', 'slicelife.com'
]);

function formatCleanProseDomain(rawUrl) {
  if (!rawUrl) return '';
  let candidate = String(rawUrl).trim();
  if (!candidate) return '';
  if (!/^https?:\/\//i.test(candidate)) candidate = 'https://' + candidate;
  try {
    const u = new URL(candidate);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || !host.includes('.')) return '';
    for (const blocked of PROSE_SKIP_SOCIAL_HOSTS) {
      if (host === blocked || host.endsWith('.' + blocked)) return '';
    }
    const cleanPath = (u.pathname && u.pathname !== '/') ? u.pathname.replace(/\/+$/, '') : '';
    const display = `${host}${cleanPath}`;
    return display.length <= 42 ? display : host;
  } catch {
    return '';
  }
}

function formatFaqServicePhrase(rawLabel) {
  const cleaned = String(rawLabel || '')
    .replace(/\b(?:local\s+perks|local\s+business|verified\s+brand)\b/gi, '')
    .replace(/\s+(?:deals?|coupons?|discounts?|offers?|specials?|perks?|promo\s+codes?)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 3) return '';
  const PRESERVE_CASE = new Set([
    'hvac', 'ac', 'stem', 'ucaas', 'ccaas', 'sd-wan', 'voip', 'it', 'ai', 'pr',
    'b12', 'b2b', 'vip', 'halo', 'bbl', 'rf', 'ipl', 'co2', 'prf', 'pdo', 'usa',
    'botox', 'dysport', 'invisalign', 'hydrafacial', 'diamondglow', 'morpheus8',
    'coolsculpting', 'kybella', 'restylane', 'sculptra', 'juvederm', 'jüvederm',
    'italian', 'indian', 'mediterranean', 'mexican', 'japanese', 'chinese', 'thai',
    'korean', 'french', 'greek', 'persian', 'american', 'hawaiian', 'halal', 'kosher',
    'reiki', 'california'
  ]);
  return cleaned
    .split(/\s+/)
    .map(token => {
      if (token === '&' || token === '/') return token;
      const core = token.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
      const low = core.toLowerCase();
      if (PRESERVE_CASE.has(low)) {
        if (low === 'voip') return token.replace(/voip/i, 'VoIP');
        if (low === 'ucaas') return token.replace(/ucaas/i, 'UCaaS');
        if (low === 'ccaas') return token.replace(/ccaas/i, 'CCaaS');
        if (low === 'hydrafacial') return token.replace(/hydrafacial/i, 'HydraFacial');
        if (low === 'diamondglow') return token.replace(/diamondglow/i, 'DiamondGlow');
        if (low === 'coolsculpting') return token.replace(/coolsculpting/i, 'CoolSculpting');
        if (/^(?:hvac|ac|stem|it|ai|pr|b12|b2b|vip|halo|bbl|rf|ipl|co2|prf|pdo|usa|sd-wan)$/.test(low)) {
          return token.toUpperCase();
        }
        return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
      }
      return token.toLowerCase();
    })
    .join(' ');
}

function buildCombinedFaqServicePhrase(primaryLabel, broadHeadTerm) {
  const primary = formatFaqServicePhrase(primaryLabel);
  const broad = formatFaqServicePhrase(broadHeadTerm);
  if (!primary) return broad;
  if (!broad || primary.toLowerCase() === broad.toLowerCase()) return primary;

  const GENERIC_WORDS = new Set(['repair', 'service', 'services', 'care', 'shop', 'store', 'clinic', 'center', 'studio', 'system', 'systems', 'group']);
  const extractRoots = (phrase) =>
    phrase
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(w => w.length >= 3 && !GENERIC_WORDS.has(w))
      .map(w => w.replace(/(?:ing|ist|al|ic|ies|es|s)$/, '').slice(0, 4));

  const pRoots = extractRoots(primary);
  const bRoots = extractRoots(broad);
  const sharesDomainRoot = pRoots.some(r => r.length >= 3 && bRoots.includes(r));
  if (sharesDomainRoot) return primary;

  const pWords = primary.split(/\s+/);
  const bWords = broad.split(/\s+/);
  const pLast = pWords[pWords.length - 1];
  const bLast = bWords[bWords.length - 1];
  if (pWords.length >= 2 && bWords.length >= 2 && pLast.toLowerCase() === bLast.toLowerCase()) {
    const merged = `${pWords.slice(0, -1).join(' ')} & ${broad}`;
    if (merged.length <= 32) return merged;
  }

  const normalizedPrimary = primary.includes(' & ') ? primary.replace(' & ', ', ') : primary;
  const combined = `${normalizedPrimary} & ${broad}`;
  return combined.length <= 32 ? combined : primary;
}

function buildStorePageHtml(m, allMerchants) {
  const bName = m.business_name || m.merchant_name || 'Brand';
  const slug = m.slug || slugify(bName);
  const isOnlineOnly = m.business_presence === 'online';
  const cleanRawCity = String(m.city || '').split(',')[0].trim();
  const hasCity = Boolean(cleanRawCity);
  const city = hasCity ? cleanRawCity : (isOnlineOnly ? 'Online' : 'Local Area');
  const state = (m.state || 'CA').trim();
  const zip = m.postal_code || '';
  const address = sanitizeDisplayAddress(m.address || '');
  const isMobileBiz = m.business_presence === 'mobile' || address === 'Mobile Business';
  const fullAddr = [address, hasCity ? city : '', hasCity ? state : '', zip].filter(Boolean).join(', ');
  const mapsDirectionsUrl = (!isOnlineOnly && !isMobileBiz && address && fullAddr)
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}`
    : '';
  const locationDisplay = (isOnlineOnly && !hasCity) ? 'Online Brand (Nationwide)' : (hasCity ? `${city}, ${state}` : state);
  const standardLocationDisplay = (!isOnlineOnly && !isMobileBiz && address && fullAddr) ? fullAddr : locationDisplay;
  const offer = String(m.welcome_offer_text || 'Exclusive Member Perk').trim() || 'Exclusive Member Perk';
  const category = m.business_category || (isOnlineOnly ? 'Online Shopping & Brand Perks' : 'Local Dining & Retail');
  const isVip = Boolean(m.is_fullpage_sponsored && (!m.fullpage_sponsored_until || new Date(m.fullpage_sponsored_until) >= new Date()));
  const storeSource = isVip ? 'web_store_page_vip' : 'web_store_page';
  const bannerUrl = isVip ? (m.promo_banner_url || m.cover_photo_url || '') : '';
  const logoUrl = m.logo_url || '';
  const phone = formatPhone(m.public_phone || '');
  const cleanPhone = (m.public_phone || '').replace(/\D/g, '');
  const email = m.public_email || '';
  const website = m.website || '';
  const orderUrl = m.order_url || '';
  const reviewUrl = m.review_url || '';
  const attributedOrderUrl = buildAttributedUrl(orderUrl, storeSource, 'order_booking');
  const attributedReviewUrl = buildAttributedUrl(reviewUrl, storeSource, 'review_social');
  const attributedWebsiteUrl = buildAttributedUrl(website, storeSource, 'official_website');
  const reviewBtnLabel = getReviewSocialBtnLabel(reviewUrl, m.rating_platform, m.rating_score, false);
  const compactReviewLabel = getReviewSocialBtnLabel(reviewUrl, m.rating_platform, m.rating_score, true);
  const qrPublicCode = m.qr_public_code || '';
  const joinUrl = `https://www.perkfinity.net/join/${qrPublicCode}`;
  const canonicalUrl = `https://www.perkfinity.net/store/${slug}`;
  const cityBaseSlug = hasCity ? slugify(city) : '';
  const stateSlug = slugify(state || 'CA') || 'ca';
  const citySlug = (cityBaseSlug && !cityBaseSlug.endsWith('-county')) ? `${cityBaseSlug}-${stateSlug}` : '';

  const seo = classifyMerchantSEO(m);
  const initials = bName.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();

  // Find other merchants in same city (or online brands) for bottom carousel
  const nearbyStores = (allMerchants || [])
    .filter(other => (other.slug || slugify(other.business_name)) !== slug && other.id !== m.id)
    .sort((a, b) => {
      const aCity = String(a.city || '').split(',')[0].trim().toLowerCase();
      const bCity = String(b.city || '').split(',')[0].trim().toLowerCase();
      if (hasCity && aCity === city.toLowerCase()) return -1;
      if (hasCity && bCity === city.toLowerCase()) return 1;
      return 0;
    })
    .slice(0, 4);

  const nearbyCardsHtml = nearbyStores.map(ns => {
    const nsName = ns.business_name || 'Store';
    const nsSlug = ns.slug || slugify(nsName);
    const nsCleanCity = String(ns.city || '').split(',')[0].trim();
    const nsIsOnlineNoCity = ns.business_presence === 'online' && !nsCleanCity;
    const nsCity = nsIsOnlineNoCity ? 'Online Brand' : (nsCleanCity || 'Local Partner');
    const nsLocPrefix = nsIsOnlineNoCity ? '🌐' : '📍';
    const nsOffer = ns.welcome_offer_text || 'Exclusive member perk';
    const nsInitials = nsName.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    return `
      <a href="/store/${nsSlug}" class="nearby-card">
        <div class="nearby-card-top">
          ${ns.logo_url 
            ? `<img src="${escapeHtml(ns.logo_url)}" alt="${escapeHtml(nsName)} logo" class="nearby-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><div class="nearby-logo-placeholder" style="display:none;">${nsInitials}</div>`
            : `<div class="nearby-logo-placeholder">${nsInitials}</div>`}
          <div>
            <div class="nearby-title">${escapeHtml(nsName)}</div>
            <div class="nearby-loc">${nsLocPrefix} ${escapeHtml(nsCity)}</div>
          </div>
        </div>
        <div class="nearby-offer">${escapeHtml(nsOffer)}</div>
        <span class="nearby-view-btn">View Deals →</span>
      </a>
    `;
  }).join('');

  const cleanOfficialCat = (m.business_category && !/^other$/i.test(String(m.business_category).trim()))
    ? String(m.business_category).trim()
    : '';
  const specialtyLabel = (seo.nicheId !== 'local_business' && seo.primaryNiche) ? seo.primaryNiche : cleanOfficialCat;

  // Rich Schema.org JSON-LD with exact @type (AutoRepair, HVACBusiness, NailSalon, DaySpa, Restaurant, OnlineStore, etc.),
  // clean deduplicated knowsAbout entities (<=12), areaServed, and FAQPage for Google & AI Search
  const schemaSearchKeywords = Array.isArray(seo.cleanEntityTopics) && seo.cleanEntityTopics.length > 0
    ? seo.cleanEntityTopics
    : (Array.isArray(seo.serviceKeywords) ? seo.serviceKeywords.slice(0, 10) : []);
  const hasValidGeo = !isOnlineOnly
    && m.latitude !== null && m.latitude !== undefined && m.latitude !== ''
    && m.longitude !== null && m.longitude !== undefined && m.longitude !== ''
    && Number.isFinite(Number(m.latitude))
    && Number.isFinite(Number(m.longitude));

  const primarySchemaNode = (isOnlineOnly && !hasCity)
    ? {
        "@type": seo.schemaType === 'LocalBusiness' ? 'OnlineStore' : seo.schemaType,
        "@id": `${canonicalUrl}#business`,
        "name": bName,
        "description": seo.metaDescription,
        "url": canonicalUrl,
        "sameAs": [website, reviewUrl, orderUrl].filter(Boolean),
        "image": bannerUrl || logoUrl || "https://www.perkfinity.net/assets/Perkfinity-App-Icon.png",
        "telephone": phone || undefined,
        "knowsAbout": schemaSearchKeywords,
        "areaServed": { "@type": "Country", "name": "United States" },
        "makesOffer": {
          "@type": "Offer",
          "name": offer,
          "category": category,
          "description": `${offer} — Verified ${bName}${specialtyLabel ? ` (${specialtyLabel})` : ''} promo code, discount code, special offer & deal on Perkfinity`,
          "url": canonicalUrl,
          "eligibleRegion": { "@type": "Country", "name": "US" }
        }
      }
    : {
        "@type": seo.schemaType,
        "@id": `${canonicalUrl}#business`,
        "name": bName,
        "description": seo.metaDescription,
        "url": canonicalUrl,
        "sameAs": [website, reviewUrl, orderUrl].filter(Boolean),
        "image": bannerUrl || logoUrl || "https://www.perkfinity.net/assets/Perkfinity-App-Icon.png",
        "telephone": phone || undefined,
        "priceRange": "$$",
        "servesCuisine": ['Restaurant', 'CafeOrCoffeeShop', 'Bakery', 'FastFoodRestaurant', 'FoodEstablishment', 'IceCreamShop'].includes(seo.schemaType)
          ? schemaSearchKeywords.slice(0, 6)
          : undefined,
        "knowsAbout": schemaSearchKeywords,
        "areaServed": hasCity
          ? [
              { "@type": "City", "name": city },
              { "@type": "State", "name": state }
            ]
          : [
              { "@type": "State", "name": state }
            ],
        "address": {
          "@type": "PostalAddress",
          "streetAddress": address,
          "addressLocality": hasCity ? city : '',
          "addressRegion": hasCity ? state : '',
          "postalCode": zip,
          "addressCountry": "US"
        },
        "geo": hasValidGeo
          ? {
              "@type": "GeoCoordinates",
              "latitude": Number(m.latitude),
              "longitude": Number(m.longitude)
            }
          : undefined,
        "makesOffer": {
          "@type": "Offer",
          "name": offer,
          "category": category,
          "description": `${offer} — Verified ${bName}${specialtyLabel ? ` (${specialtyLabel})` : ''} deal, special offer, coupon & member discount${hasCity ? ` in ${city}, ${state}` : ''} on Perkfinity`,
          "url": canonicalUrl,
          "eligibleRegion": {
            "@type": "Place",
            "name": (hasCity ? `${city}, ${state} ${zip}` : state).trim()
          }
        }
      };

  const bcItems = [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.perkfinity.net/" },
    { "@type": "ListItem", "position": 2, "name": "Locations", "item": "https://www.perkfinity.net/locations" }
  ];
  if (hasCity && citySlug && !citySlug.endsWith('-county')) {
    bcItems.push({ "@type": "ListItem", "position": 3, "name": city, "item": `https://www.perkfinity.net/deals/${citySlug}` });
  }
  bcItems.push({ "@type": "ListItem", "position": bcItems.length + 1, "name": bName, "item": canonicalUrl });

  const breadcrumbSchemaNode = (isOnlineOnly && !hasCity)
    ? {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.perkfinity.net/" },
          { "@type": "ListItem", "position": 2, "name": "Promo Codes", "item": "https://www.perkfinity.net/codes" },
          { "@type": "ListItem", "position": 3, "name": bName, "item": canonicalUrl }
        ]
      }
    : {
        "@type": "BreadcrumbList",
        "itemListElement": bcItems
      };

  const presence = m.business_presence || (isOnlineOnly ? 'online' : 'physical');
  const isMobileNoStreet = presence === 'mobile' && !address;
  const locationLabel = hasCity ? `${city}, ${state}` : state;
  const cleanSite = formatCleanProseDomain(website);
  const placeRef = address && fullAddr ? fullAddr : locationLabel;
  const highlightList = Array.isArray(seo.visibleHighlights) && seo.visibleHighlights.length > 0
    ? seo.visibleHighlights
    : (Array.isArray(seo.dynamicTerms) ? seo.dynamicTerms.slice(0, 4) : []);
  const naturalHighlights = highlightList.length > 0 ? highlightList.join(', ') : '';
  const specialtySentence = naturalHighlights
    ? ` Known for ${naturalHighlights}.`
    : '';

  let seoOverviewText;
  if (isOnlineOnly && !hasCity) {
    seoOverviewText = `${bName}${specialtyLabel ? ` (${specialtyLabel})` : ''} is a verified partner brand on Perkfinity.${specialtySentence} Members unlock "${offer}" — a verified promo code, special offer, and member discount${cleanSite ? ` for ${cleanSite}` : ''} through the free Perkfinity app with complete privacy and zero personal contact info shared.`;
  } else {
    let redeemSentence;
    if (presence === 'hybrid') {
      redeemSentence = address && fullAddr
        ? `Visit ${bName} at ${fullAddr}${cleanSite ? ` or online at ${cleanSite}` : ''} and scan with the free Perkfinity app to redeem.`
        : `Redeem in ${locationLabel}${cleanSite ? ` or online at ${cleanSite}` : ''} using the free Perkfinity app.`;
    } else if (isMobileNoStreet) {
      redeemSentence = `Scan the ${bName} QR stand anywhere they serve in ${locationLabel} with the free Perkfinity app to redeem.`;
    } else if (address && fullAddr) {
      redeemSentence = `Stop by ${fullAddr} and scan the counter QR code with the free Perkfinity app to redeem.`;
    } else if (cleanSite && isOnlineOnly) {
      redeemSentence = `Shop online at ${cleanSite} and redeem effortlessly with the free Perkfinity app.`;
    } else {
      redeemSentence = `Scan the ${bName} QR code in ${locationLabel} with the free Perkfinity app to redeem.`;
    }
    seoOverviewText = `${bName}${hasCity ? ` in ${city}, ${state}${zip ? ' ' + zip : ''}` : ''} is a verified ${isOnlineOnly ? 'brand partner' : 'local partner'} on Perkfinity${specialtyLabel ? ` offering ${specialtyLabel}` : ''}.${specialtySentence} Members unlock "${offer}" — one of our verified ${hasCity ? city + ' ' : 'local '}deals, special offers, and member discounts (no paper coupons or personal contact info required). ${redeemSentence}`;
  }

  const faqSpecialtyNote = naturalHighlights
    ? ` Customer favorites and offerings include ${naturalHighlights}.`
    : '';
  const faqSvcPhrase = buildCombinedFaqServicePhrase(seo.primaryTitleLabel, seo.broadHeadTerm);

  const faqItems = (isOnlineOnly && !hasCity)
    ? [
        {
          q: `What ${faqSvcPhrase ? faqSvcPhrase + ' ' : ''}promo codes, deals & special offers does ${bName} have?`,
          a: `${bName} welcomes Perkfinity members with "${offer}".${faqSpecialtyNote} Reveal this verified discount code and member offer anytime in the free Perkfinity app across the U.S.`
        },
        {
          q: `How do I redeem ${bName} coupon codes or discounts online?`,
          a: `Open the free Perkfinity app or scan the QR code above to reveal your ${bName} promo code for "${offer}" in seconds — no browser extensions, spam emails, or phone numbers required.`
        },
        {
          q: `Does ${bName} receive my personal email or phone number?`,
          a: `Never. Perkfinity is privacy-first by design — ${bName} never sees your name, email address, or phone number when you join or redeem "${offer}".`
        }
      ]
    : [
        {
          q: `What ${faqSvcPhrase ? faqSvcPhrase + ' ' : ''}deals, offers & specials does ${bName}${hasCity ? ` in ${city}, ${state}` : ''} have?`,
          a: `${bName} in ${locationLabel} welcomes Perkfinity members with "${offer}".${faqSpecialtyNote} Unlock this verified local offer, discount, and seasonal promotion privately in the free Perkfinity app.`
        },
        {
          q: `How do I redeem ${bName} coupons, ${presence === 'hybrid' ? 'promo codes, or discounts' : 'discounts, or offers'} in ${hasCity ? city : locationLabel}?`,
          a: presence === 'hybrid'
            ? `Visit ${bName} ${address && fullAddr ? `at ${fullAddr}` : `in ${locationLabel}`}${cleanSite ? ` or shop online at ${cleanSite}` : ''} and use the free Perkfinity app to scan the counter QR stand or reveal your promo code for "${offer}" — no paper coupons or sign-up forms needed.`
            : isMobileNoStreet
              ? `Find ${bName} anywhere they serve in ${locationLabel} and scan their Perkfinity QR code with the free Perkfinity app to claim "${offer}" on the spot — no paper coupons, phone numbers, or email sign-ups needed.`
              : `Simply scan the Perkfinity QR stand at ${bName} (${placeRef}) using the free Perkfinity app to claim "${offer}" on the spot — no paper coupons, phone numbers, or email sign-ups needed.`
        },
        {
          q: `Where is ${bName} located and how does Perkfinity protect my privacy?`,
          a: presence === 'hybrid'
            ? `${bName} welcomes customers ${address && fullAddr ? `at ${fullAddr}` : `in ${locationLabel}`}${cleanSite ? ` and online at ${cleanSite}` : ''}. Every redemption is 100% private — ${bName} never receives your personal email, phone number, or identity.`
            : isMobileNoStreet
              ? `${bName} is a mobile business serving ${locationLabel}. Every redemption is 100% private — ${bName} never receives your personal email, phone number, or identity.`
              : `${bName} is located ${address && fullAddr ? `at ${fullAddr}` : `in ${locationLabel}`}. Every redemption is 100% private — ${bName} never receives your personal email, phone number, or identity.`
        }
      ];

  const faqSchemaNode = {
    "@type": "FAQPage",
    "mainEntity": faqItems.map(item => ({
      "@type": "Question",
      "name": item.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.a
      }
    }))
  };

  const webPageSchemaNode = {
    "@type": "WebPage",
    "@id": `${canonicalUrl}#webpage`,
    "url": canonicalUrl,
    "name": seo.pageTitle,
    "description": seo.metaDescription,
    "about": { "@id": `${canonicalUrl}#business` },
    "isPartOf": {
      "@type": "WebSite",
      "name": "Perkfinity",
      "url": "https://www.perkfinity.net"
    }
  };

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      primarySchemaNode,
      webPageSchemaNode,
      breadcrumbSchemaNode,
      faqSchemaNode
    ]
  };

  return `<!doctype html>
<html lang="en">
<head>
  <base href="/" />
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(seo.pageTitle)}</title>
  <meta name="description" content="${escapeHtml(seo.metaDescription)}" />
  <link rel="canonical" href="${canonicalUrl}" />

  <!-- OpenGraph -->
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${escapeHtml(seo.pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(seo.metaDescription)}" />
  <meta property="og:image" content="${escapeHtml(bannerUrl || logoUrl || 'https://www.perkfinity.net/assets/Perkfinity-App-Icon.png')}" />

  <!-- Twitter / X -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(seo.pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(seo.metaDescription)}" />
  <meta name="twitter:image" content="${escapeHtml(bannerUrl || logoUrl || 'https://www.perkfinity.net/assets/Perkfinity-App-Icon.png')}" />

  <!-- Schema.org JSON-LD -->
  <script type="application/ld+json">
  ${JSON.stringify(schemaGraph, null, 2)}
  </script>

  <link rel="icon" href="/assets/Perkfinity-App-Icon.png" />
  <link rel="stylesheet" href="/styles.css" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <script src="/config.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js"></script>
  <script src="/assets/js/merchant-modals.js?v=2.4"></script>

  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: #F8FAFC; color: #1E293B; margin: 0; padding: 0; }

    /* Site Header */
    .site-header { position: sticky; top: 0; z-index: 100; background: rgba(255,255,255,0.97); backdrop-filter: blur(12px); border-bottom: 1px solid #f0eeff; }
    .nav-inner { max-width: 1100px; margin: 0 auto; padding: 0 24px; height: 64px; display: flex; align-items: center; }
    .nav-brand { display: flex; align-items: center; margin-right: auto; text-decoration: none; }
    .nav-brand img { height: 32px; }
    .nav-links { display: flex; align-items: center; gap: 6px; }
    .nav-links a { font-size: 14px; font-weight: 600; color: #444; text-decoration: none; padding: 8px 14px; border-radius: 10px; transition: background 0.15s, color 0.15s; }
    .nav-links a:hover { background: #f5f3ff; color: #5b3fa5; }
    .nav-signin { font-size: 14px; font-weight: 700; color: #5b3fa5 !important; border: 1.5px solid #5b3fa5 !important; padding: 7px 18px !important; border-radius: 10px !important; background: transparent; cursor: pointer; text-decoration: none; }
    .nav-signin:hover { background: #5b3fa5 !important; color: #fff !important; }
    .nav-mobile-btn { display: none; background: none; border: none; cursor: pointer; padding: 8px; color: #444; font-size: 20px; }
    @media (max-width: 680px) {
      .nav-links { display: none; }
      .nav-mobile-btn { display: block; margin-left: auto; }
      .nav-links.open { display: flex; flex-direction: column; position: absolute; top: 64px; left: 0; right: 0; background: #fff; border-bottom: 1px solid #f0eeff; padding: 12px 16px; gap: 4px; box-shadow: 0 10px 25px rgba(0,0,0,0.08); z-index: 99; }
    }

    /* Breadcrumbs */
    .breadcrumb-bar { background: #fff; border-bottom: 1px solid #E2E8F0; padding: 12px 24px; font-size: 13px; font-weight: 600; }
    .breadcrumb-bar .container { max-width: 1040px; margin: 0 auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: #64748B; }
    .breadcrumb-bar a { color: #5B3FA5; text-decoration: none; }
    .breadcrumb-bar a:hover { text-decoration: underline; }

    /* Main Container */
    .store-container { max-width: 1040px; margin: 32px auto 60px; padding: 0 20px; }

    /* The Store Card (matches merchant-modals.js) */
    .store-hero-card {
      background: #fff; border-radius: 24px; box-shadow: 0 20px 45px -10px rgba(0,0,0,0.08);
      border: 1px solid #E2E8F0; overflow: hidden;
      display: grid; grid-template-columns: 1fr 340px; gap: 0;
      margin-bottom: 48px;
    }
    @media (max-width: 860px) {
      .store-hero-card { grid-template-columns: 1fr; }
    }

    .store-main-col { padding: 36px; border-right: 1px solid #F1F5F9; }
    @media (max-width: 860px) {
      .store-main-col { border-right: none; border-bottom: 1px solid #F1F5F9; padding: 24px; }
    }

    .store-banner-wrap {
      position: relative; width: 100%; border-radius: 16px; overflow: hidden; margin-bottom: 24px;
      background: linear-gradient(135deg, #311C87 0%, #1E1B4B 100%);
      min-height: 200px; display: flex; align-items: center; justify-content: center;
    }
    .store-banner-img { width: 100%; height: 260px; object-fit: cover; display: block; }
    .store-sponsored-badge {
      position: absolute; top: 12px; left: 12px; z-index: 5;
      background: rgba(0,0,0,0.55); color: rgba(255,255,255,0.92); border: 1px solid rgba(255,255,255,0.2);
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; letter-spacing: 0.2px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
    }

    .store-brand-header { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
    .store-logo-wrap { width: 68px; height: 68px; border-radius: 16px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 4px 12px rgba(0,0,0,0.06); flex-shrink: 0; background: #fff; display: grid; place-items: center; }
    .store-logo-img { width: 100%; height: 100%; object-fit: contain; }
    .store-logo-placeholder { font-size: 24px; font-weight: 900; color: #5B3FA5; background: rgba(91,63,165,.08); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }

    .store-title { margin: 0 0 6px; font-size: 28px; font-weight: 900; color: #0F172A; line-height: 1.18; }
    .store-title-sub { display: block; font-size: 13.5px; font-weight: 600; color: #5B3FA5; margin-top: 4px; line-height: 1.35; }
    .standard-title-sub { display: block; font-size: 12.5px; font-weight: 600; color: #5B3FA5; margin-top: 2px; line-height: 1.35; }
    .store-rating-badge { background: #FFF7ED; color: #EA580C; font-weight: 800; font-size: 13px; padding: 4px 10px; border-radius: 20px; display: inline-flex; align-items: center; gap: 4px; }
    .store-cat-badge { background: #F1F5F9; color: #475569; font-weight: 700; font-size: 12px; padding: 4px 10px; border-radius: 20px; }

    .store-desc-box {
      background: #F8FAFC; border-left: 4px solid #8B5CF6; border-radius: 8px; padding: 18px; margin: 20px 0;
      font-size: 14.5px; color: #334155; line-height: 1.65;
    }
    .store-desc-box strong { color: #311C87; display: block; margin-bottom: 6px; }

    /* The Verified Perk Box */
    .perk-highlight-box {
      margin-top: 24px; background: #F8F6FF; border: 1.5px solid #E9D5FF; border-radius: 16px; padding: 22px;
      box-shadow: 0 8px 20px -6px rgba(139,92,246,0.15);
    }
    .perk-tag { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #7C3AED; margin-bottom: 6px; }
    .perk-title { font-size: 20px; font-weight: 900; color: #311C87; margin: 0 0 8px; }
    .perk-sub { font-size: 13.5px; color: #64748B; margin: 0; line-height: 1.5; font-weight: 500; }

    /* Map Box */
    .store-map-wrap { border-radius: 14px; overflow: hidden; border: 1px solid #E2E8F0; height: 180px; margin-top: 20px; }
    .store-address-text { font-size: 13px; color: #475569; margin-top: 8px; font-weight: 600; display: flex; align-items: center; gap: 6px; }

    /* Side Column (QR & Action Buttons) */
    .store-side-col { padding: 36px 28px; background: #FAFAFC; display: flex; flex-direction: column; align-items: center; }
    @media (max-width: 860px) {
      .store-side-col { padding: 28px 20px; }
    }

    .qr-card-wrap {
      background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 18px; width: 100%; text-align: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.03); margin-bottom: 24px;
    }
    .qr-canvas-holder { width: 180px; height: 180px; margin: 0 auto; display: flex; align-items: center; justify-content: center; }
    .qr-link { display: block; margin-top: 8px; font-size: 11px; color: #3B82F6; font-weight: 700; word-break: break-all; margin-bottom: 14px; text-decoration: none; }
    .qr-link:hover { text-decoration: underline; }
    .qr-paths { display: flex; flex-direction: column; gap: 10px; text-align: left; margin-bottom: 12px; }
    .qr-path-amber { background: #FFFBEB; border: 1.5px solid #FDE68A; border-radius: 10px; padding: 10px 12px; }
    .qr-path-title-amber { font-size: 11px; font-weight: 900; color: #B45309; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
    .qr-path-desc-amber { margin: 0; font-size: 11.5px; font-weight: 700; color: #78350F; line-height: 1.4; }
    .qr-path-green { background: #F0FDF4; border: 1.5px solid #BBF7D0; border-radius: 10px; padding: 10px 12px; }
    .qr-path-title-green { font-size: 11px; font-weight: 900; color: #15803D; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
    .qr-path-desc-green { margin: 0; font-size: 11.5px; font-weight: 700; color: #166534; line-height: 1.4; }
    .qr-disclaimer { font-size: 11px; color: #94A3B8; font-weight: 700; text-align: center; line-height: 1.4; margin: 0; border-top: 1px solid #F1F5F9; padding-top: 10px; }
    .qr-disclaimer a { color: #5B3FA5; text-decoration: none; }
    .qr-disclaimer a:hover { text-decoration: underline; }

    /* Standard / Non-VIP Store Card (matches reveal-popup-dynamic) */
    .store-standard-card {
      max-width: 520px; margin: 0 auto 48px; background: #fff; border-radius: 24px; padding: 28px 24px;
      box-shadow: 0 20px 45px -10px rgba(0,0,0,0.08); border: 1px solid #E2E8F0; text-align: center;
    }
    .standard-brand-row { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; text-align: left; }
    .standard-logo-wrap { width: 56px; height: 56px; border-radius: 14px; overflow: hidden; flex-shrink: 0; box-shadow: 0 4px 10px rgba(0,0,0,0.05); display: grid; place-items: center; border: 1px solid #E2E8F0; background: #fff; }
    .standard-logo-img { width: 100%; height: 100%; object-fit: contain; }
    .standard-brand-name { font-size: 20px; font-weight: 900; color: #0F172A; margin: 0 0 4px; }
    .standard-offer-text { font-size: 14.5px; color: #7C3AED; font-weight: 700; margin: 0 0 6px; }
    .standard-meta-row { font-size: 12px; color: #64748B; font-weight: 600; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .standard-contact-links { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; font-size: 12.5px; }
    .standard-contact-links a { color: #5B3FA5; font-weight: 700; text-decoration: none; }
    .standard-contact-links a:hover { text-decoration: underline; }
    .standard-qr-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; padding: 20px; margin-bottom: 20px; }

    /* Download App Modal */
    .download-modal-overlay {
      position: fixed; inset: 0; background: rgba(15,23,42,0.65); z-index: 9999;
      display: none; align-items: center; justify-content: center; padding: 20px;
      backdrop-filter: blur(5px);
    }
    .download-modal-box {
      background: #fff; border-radius: 24px; padding: 32px 28px; max-width: 440px; width: 100%;
      text-align: center; position: relative; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
      animation: modalSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes modalSlideUp {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .download-modal-close {
      position: absolute; top: 16px; right: 16px; background: rgba(15,23,42,0.06); border: none;
      width: 32px; height: 32px; border-radius: 50%; font-size: 14px; font-weight: 700;
      color: #475569; cursor: pointer; display: flex; align-items: center; justify-content: center;
      transition: background 0.15s;
    }
    .download-modal-close:hover { background: rgba(15,23,42,0.12); }
    .store-badge-btn {
      display: flex; align-items: center; justify-content: center; gap: 12px;
      padding: 13px 20px; border-radius: 14px; text-decoration: none; font-weight: 700;
      font-size: 14.5px; transition: transform 0.15s, opacity 0.15s;
    }
    .store-badge-btn:hover { transform: translateY(-2px); opacity: 0.95; }
    .btn-apple { background: #000; color: #fff; }
    .btn-google { background: #1E293B; color: #fff; border: 1px solid #334155; }

    .action-btn-group { display: flex; flex-direction: column; gap: 10px; width: 100%; }
    .act-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 13px 18px;
      border-radius: 12px; font-weight: 700; font-size: 14px; text-decoration: none; transition: transform 0.1s, opacity 0.15s;
    }
    .act-btn:hover { opacity: 0.92; transform: translateY(-1px); }
    .act-btn-order { background: #16A34A; color: #fff; }
    .act-btn-review { background: #3B82F6; color: #fff; }
    .act-btn-web { background: #64748B; color: #fff; }
    .act-btn-phone { background: #0D9488; color: #fff; }
    .act-btn-email { background: #4F46E5; color: #fff; }
    .act-btn-share {
      background: #F5F3FF; color: #5B21B6; border: 1.5px solid #C4B5FD;
      cursor: pointer; font-family: inherit;
    }
    .act-btn-share:hover { background: #EDE9FE; }
    .friend-share-banner {
      max-width: 1040px; margin: 0 auto 22px;
      background: linear-gradient(135deg, #F5F3FF 0%, #ECFDF5 100%);
      border: 1.5px solid #C4B5FD; border-radius: 18px; padding: 18px 22px;
      display: none; align-items: center; justify-content: space-between; gap: 16px;
      box-shadow: 0 10px 26px -10px rgba(91, 63, 165, 0.18);
    }
    .friend-share-banner.is-standard { max-width: 520px; }
    .friend-share-title { font-size: 15px; font-weight: 800; color: #311C87; margin: 0 0 4px; }
    .friend-share-desc { font-size: 13.5px; color: #334155; margin: 0; line-height: 1.45; font-weight: 500; }
    .friend-share-cta {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      background: linear-gradient(135deg, #6D28D9 0%, #5B3FA5 100%); color: #fff;
      font-weight: 800; font-size: 13.5px; padding: 12px 20px; border-radius: 12px;
      text-decoration: none; white-space: nowrap; flex-shrink: 0; border: none; cursor: pointer;
      box-shadow: 0 6px 16px rgba(91, 63, 165, 0.25); transition: transform 0.12s, opacity 0.15s;
    }
    .friend-share-cta:hover { transform: translateY(-1px); opacity: 0.95; }
    @media (max-width: 680px) {
      .friend-share-banner { flex-direction: column; align-items: stretch; text-align: center; padding: 16px 18px; }
      .friend-share-cta { width: 100%; padding: 13px 18px; font-size: 14px; }
    }

    /* Nearby Stores Section */
    .nearby-section { margin-top: 48px; border-top: 1px solid #E2E8F0; padding-top: 40px; }
    .nearby-heading { font-size: 20px; font-weight: 800; color: #0F172A; margin: 0 0 6px; }
    .nearby-sub { font-size: 14px; color: #64748B; margin: 0 0 24px; }
    .nearby-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .nearby-card {
      background: #fff; border-radius: 16px; border: 1px solid #E2E8F0; padding: 18px; text-decoration: none; color: inherit;
      display: flex; flex-direction: column; transition: box-shadow 0.2s, transform 0.2s;
    }
    .nearby-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.06); transform: translateY(-2px); }
    .nearby-card-top { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .nearby-logo { width: 42px; height: 42px; border-radius: 10px; object-fit: contain; }
    .nearby-logo-placeholder { width: 42px; height: 42px; border-radius: 10px; background: rgba(91,63,165,.08); color: #5B3FA5; font-size: 15px; font-weight: 900; display: grid; place-items: center; }
    .nearby-title { font-size: 15px; font-weight: 800; color: #0F172A; line-height: 1.3; }
    .nearby-loc { font-size: 12px; color: #64748B; margin-top: 2px; }
    .nearby-offer { font-size: 13px; font-weight: 700; color: #8B5CF6; margin: 0 0 14px; flex-grow: 1; }
    .nearby-view-btn { font-size: 12.5px; font-weight: 700; color: #5B3FA5; text-decoration: underline; margin-top: auto; }

    /* Store Overview & Collapsed FAQ Accordion */
    .store-seo-details { max-width: 860px; margin: 44px auto 0; background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 24px 28px; box-shadow: 0 2px 12px rgba(15,23,42,0.03); }
    .store-seo-overview-title { font-size: 17px; font-weight: 800; color: #0F172A; margin: 0 0 8px; }
    .store-seo-overview-text { font-size: 14px; color: #475569; line-height: 1.65; margin: 0 0 18px; }
    .store-services-wrap { margin: 0 0 20px; }
    .store-services-heading { font-size: 13px; font-weight: 800; color: #1E293B; text-transform: uppercase; letter-spacing: 0.04em; margin: 0 0 10px; }
    .store-services-list { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
    .store-service-chip { background: #F8FAFC; border: 1px solid #E2E8F0; color: #334155; font-size: 12.5px; font-weight: 600; padding: 5px 11px; border-radius: 999px; }
    .store-faq-heading { font-size: 14.5px; font-weight: 800; color: #1E293B; margin: 0 0 12px; }
    .store-faq-list { display: flex; flex-direction: column; gap: 10px; }
    .store-faq-item { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; transition: border-color 0.15s ease; }
    .store-faq-item[open] { border-color: #CBD5E1; background: #FFFFFF; }
    .store-faq-q { list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 16px; font-size: 13.5px; font-weight: 700; color: #311C87; user-select: none; }
    .store-faq-q::-webkit-details-marker { display: none; }
    .store-faq-chevron { flex-shrink: 0; font-size: 16px; font-weight: 700; color: #64748B; transition: transform 0.18s ease; line-height: 1; }
    .store-faq-item[open] .store-faq-chevron { transform: rotate(45deg); color: #311C87; }
    .store-faq-a { font-size: 13.5px; color: #475569; line-height: 1.6; margin: 0; padding: 0 16px 14px; }
    @media (max-width: 600px) { .store-seo-details { padding: 18px; } }

    /* Footer */
    .site-footer { background: #0F172A; color: #94A3B8; padding: 48px 24px 32px; font-size: 13px; }
    .footer-inner { max-width: 1040px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; }
    .footer-links a { color: #CBD5E1; text-decoration: none; margin-left: 18px; }
    .footer-links a:hover { color: #fff; }
  </style>
</head>
<body>

  <!-- Site Navigation -->
  <header class="site-header">
    <div class="nav-inner">
      <a href="/" class="nav-brand">
        <img src="/assets/Perkfinity-Logo.png" alt="Perkfinity Logo" />
      </a>
      <button class="nav-mobile-btn" onclick="this.nextElementSibling.classList.toggle('open')" aria-label="Toggle menu">☰</button>
      <nav class="nav-links">
        <a href="/codes">Promo Codes</a>
        <a href="/localperks">Nearby Deals</a>
        <a href="/#download" onclick="document.getElementById('download-modal').style.display='flex'; return false;" class="nav-signin">Get Free App</a>
      </nav>
    </div>
  </header>

  <!-- Breadcrumb Navigation -->
  <div class="breadcrumb-bar">
    <div class="container">
      ${(isOnlineOnly && !hasCity) ? `
        <a href="/">Home</a> › 
        <a href="/codes">Promo Codes</a> › 
        <span>${escapeHtml(bName)}</span>
      ` : `
        <a href="/">Home</a> › 
        <a href="/locations">Locations</a> › 
        ${(hasCity && citySlug && !citySlug.endsWith('-county')) ? `<a href="/deals/${citySlug}">${escapeHtml(city)}</a> › ` : ''}
        <span>${escapeHtml(bName)}</span>
      `}
    </div>
  </div>

  <!-- Store Landing Main -->
  <main class="store-container">
    <div id="friend-share-slot"></div>
    ${isVip ? `
      <article class="store-hero-card" id="store-card">
        
        <!-- Main Content Column -->
        <div class="store-main-col">
          ${bannerUrl ? `
            <div class="store-banner-wrap">
              <span id="sponsored-badge" class="store-sponsored-badge">Sponsored</span>
              <img src="${escapeHtml(bannerUrl)}" alt="${escapeHtml(bName)}${(isOnlineOnly && !hasCity) ? ' — Verified Deals, Perks &amp; Promo Codes' : ' in ' + escapeHtml(city) + ', ' + escapeHtml(state) + ' — Perkfinity Deals'}" class="store-banner-img" onerror="this.style.display='none';">
            </div>
          ` : ''}

          <div class="store-brand-header">
            <div class="store-logo-wrap">
              ${logoUrl 
                ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(bName)} Logo" class="store-logo-img" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div class="store-logo-placeholder" style="display:none;">${initials}</div>`
                : `<div class="store-logo-placeholder">${initials}</div>`}
            </div>
            <div>
              <h1 class="store-title">${escapeHtml(bName)}<span class="store-title-sub">${escapeHtml(seo.h1Subtitle)}</span></h1>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="store-cat-badge">🏪 ${escapeHtml(category)}</span>
                ${m.rating_platform && m.rating_score ? `<span class="store-rating-badge">⭐ ${escapeHtml(m.rating_score)} ${escapeHtml(m.rating_platform)}</span>` : ''}
                <span style="font-size:13px; color:#64748B; font-weight:600;">${(isOnlineOnly && !hasCity) ? '🌐 ' + escapeHtml(locationDisplay) : '📍 ' + escapeHtml(locationDisplay)}</span>
              </div>
            </div>
          </div>

          ${m.promo_description ? `
            <div class="store-desc-box">
              <strong>📝 About this Business &amp; Promotion:</strong>
              ${escapeHtml(m.promo_description).replace(/\n/g, '<br>')}
            </div>
          ` : ''}

          <!-- The Verified Deal -->
          <div class="perk-highlight-box">
            <div class="perk-tag">🏷️ Exclusive Member Perk</div>
            <div class="perk-title" id="live-perk-text">${escapeHtml(offer)}</div>
            <p class="perk-sub">Scan the QR code to open/download Perkfinity and claim this offer!</p>
          </div>
        </div>

        <!-- Action & QR Column -->
        <aside class="store-side-col">
          <div class="qr-card-wrap">
            <div class="qr-canvas-holder" id="qr-container">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&amp;data=${encodeURIComponent(joinUrl)}" alt="Perkfinity Counter QR Code" width="180" height="180" style="border-radius:12px; display:block;" />
            </div>
            <a href="${joinUrl}" target="_blank" rel="noopener nofollow" class="qr-link">${escapeHtml(joinUrl)}</a>

            <div class="qr-paths">
              <div class="qr-path-amber">
                <div class="qr-path-title-amber">📱 DON&#39;T HAVE THE APP?</div>
                <p class="qr-path-desc-amber">${isOnlineOnly ? 'Scan QR with camera → Download Perkfinity → Join brand → Reveal code for online.' : 'Scan QR with camera → Download Perkfinity → Join store → Scan in-store, or reveal code for online.'}</p>
              </div>
              <div class="qr-path-green">
                <div class="qr-path-title-green">✅ ALREADY HAVE THE APP?</div>
                <p class="qr-path-desc-green">${isOnlineOnly ? 'Open Perkfinity → Tap <strong>Scan</strong> → Join brand → Reveal code for online.' : 'Open Perkfinity → Tap <strong>Scan</strong> → Join store → Scan again in-store, or reveal code for online.'}</p>
              </div>
            </div>

            <p class="qr-disclaimer">
              By joining, you agree to our <a href="/terms-of-use" target="_blank">Terms of Use</a> &amp;
              <a href="/privacy-policy" target="_blank">Privacy Policy</a>.
            </p>
          </div>

          <div class="action-btn-group">
            <button type="button" class="act-btn act-btn-share" data-merchant-id="${escapeHtml(m.id)}" data-slug="${escapeHtml(slug)}" data-qr="${escapeHtml(m.qr_public_code || '')}" data-store-name="${escapeHtml(bName)}" data-offer="${escapeHtml(offer)}" data-source="${storeSource}" onclick="if(window.shareStoreOfferFromBtn)window.shareStoreOfferFromBtn(this)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
              <span class="pf-share-btn-label">Share This Offer with Friends</span>
            </button>
            ${orderUrl ? `<a href="${escapeHtml(attributedOrderUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','order','${escapeHtml(attributedOrderUrl)}','${storeSource}')" class="act-btn act-btn-order">🛒 Order / Book Now</a>` : ''}
            ${reviewUrl ? `<a href="${escapeHtml(attributedReviewUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','review_social','${escapeHtml(attributedReviewUrl)}','${storeSource}')" class="act-btn act-btn-review">${escapeHtml(reviewBtnLabel)}</a>` : ''}
            ${website ? `<a href="${escapeHtml(attributedWebsiteUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','website','${escapeHtml(attributedWebsiteUrl)}','${storeSource}')" class="act-btn act-btn-web">🌐 Official Website</a>` : ''}
            ${cleanPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','phone','tel:${escapeHtml(cleanPhone)}','${storeSource}')" class="act-btn act-btn-phone">📞 Call Business</a>` : ''}
            ${email ? `<a href="mailto:${escapeHtml(email)}" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','email','mailto:${escapeHtml(email)}','${storeSource}')" class="act-btn act-btn-email">✉️ Email Business</a>` : ''}
          </div>

          ${(fullAddr && !isOnlineOnly && !isMobileBiz) ? `
            <div style="width:100%; margin-top:20px;">
              <div style="font-weight:700; font-size:13.5px; color:#1E293B; margin-bottom:8px;">📍 Where To Redeem</div>
              <div class="store-map-wrap" style="margin-top:0;">
                <iframe width="100%" height="180" frameborder="0" style="border:0;" src="https://maps.google.com/maps?q=${encodeURIComponent(fullAddr)}&t=&z=14&ie=UTF8&iwloc=&output=embed" allowfullscreen loading="lazy"></iframe>
              </div>
              <div class="store-address-text">
                ${mapsDirectionsUrl
                  ? `<a href="${escapeHtml(mapsDirectionsUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','map_directions','${escapeHtml(mapsDirectionsUrl)}','${storeSource}')" style="color:#5B3FA5; font-weight:700; text-decoration:underline;">📍 ${escapeHtml(fullAddr)} · Get Directions ↗</a>`
                  : `<span>📍 ${escapeHtml(fullAddr)}</span>`}
              </div>
            </div>
          ` : (isOnlineOnly ? `
            <div style="width:100%; margin-top:20px;">
              <div style="font-weight:700; font-size:13.5px; color:#1E293B; margin-bottom:8px;">📍 Where To Redeem</div>
              <div style="background:#F1F5F9; border-radius:12px; padding:16px; text-align:center; color:#64748B; font-weight:600; font-size:13px;">🌐 Online Store — Available Nationwide</div>
            </div>
          ` : '')}
        </aside>

      </article>
    ` : `
      <article class="store-standard-card" id="store-card">
        <div class="standard-brand-row">
          <div class="standard-logo-wrap">
            ${logoUrl 
              ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(bName)} Logo" class="standard-logo-img" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div class="store-logo-placeholder" style="display:none; font-size:18px;">${initials}</div>`
              : `<div class="store-logo-placeholder" style="font-size:18px;">${initials}</div>`}
          </div>
          <div style="flex-grow:1;">
            <h1 class="standard-brand-name">${escapeHtml(bName)}<span class="standard-title-sub">${escapeHtml(seo.h1Subtitle)}</span></h1>
            <p class="standard-offer-text" id="live-perk-text">${escapeHtml(offer)}</p>
            <div class="standard-meta-row">
              <span>🏪 ${escapeHtml(category)}</span>
              ${m.rating_platform && m.rating_score ? `<span>•</span><span>⭐ ${escapeHtml(m.rating_score)} ${escapeHtml(m.rating_platform)}</span>` : ''}
              <span>•</span>
              <span>${(isOnlineOnly && !hasCity) ? '🌐 ' + escapeHtml(locationDisplay) : '📍 ' + escapeHtml(standardLocationDisplay)}</span>
            </div>
            ${(orderUrl || cleanPhone || email || website || reviewUrl || mapsDirectionsUrl) ? `
              <div class="standard-contact-links">
                ${orderUrl ? `<a href="${escapeHtml(attributedOrderUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','order','${escapeHtml(attributedOrderUrl)}','web_store_page')">🛒 Order / Book</a>` : ''}
                ${cleanPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','phone','tel:${escapeHtml(cleanPhone)}','web_store_page')">📞 Call Business</a>` : ''}
                ${email ? `<a href="mailto:${escapeHtml(email)}" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','email','mailto:${escapeHtml(email)}','web_store_page')">✉️ Email Business</a>` : ''}
                ${website ? `<a href="${escapeHtml(attributedWebsiteUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','website','${escapeHtml(attributedWebsiteUrl)}','web_store_page')">🌐 Website</a>` : ''}
                ${reviewUrl ? `<a href="${escapeHtml(attributedReviewUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','review_social','${escapeHtml(attributedReviewUrl)}','web_store_page')">${escapeHtml(compactReviewLabel)}</a>` : ''}
                ${mapsDirectionsUrl ? `<a href="${escapeHtml(mapsDirectionsUrl)}" target="_blank" rel="noopener nofollow" onclick="if(window.trackOutboundClick)window.trackOutboundClick('${escapeHtml(m.id)}','map_directions','${escapeHtml(mapsDirectionsUrl)}','web_store_page')">📍 Directions</a>` : ''}
              </div>
            ` : ''}
          </div>
        </div>

        ${m.promo_description ? `
          <div class="store-desc-box" style="text-align:left; margin:0 0 20px 0;">
            <strong>📝 About this Business &amp; Promotion:</strong>
            ${escapeHtml(m.promo_description).replace(/\n/g, '<br>')}
          </div>
        ` : ''}

        <button type="button" class="act-btn act-btn-share" style="margin-bottom:18px;" data-merchant-id="${escapeHtml(m.id)}" data-slug="${escapeHtml(slug)}" data-qr="${escapeHtml(m.qr_public_code || '')}" data-store-name="${escapeHtml(bName)}" data-offer="${escapeHtml(offer)}" data-source="web_store_page" onclick="if(window.shareStoreOfferFromBtn)window.shareStoreOfferFromBtn(this)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          <span class="pf-share-btn-label">Share This Offer with Friends</span>
        </button>

        <div class="standard-qr-box">
          <div class="qr-canvas-holder" id="qr-container" style="width:160px; height:160px; margin:0 auto 12px;">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&amp;data=${encodeURIComponent(joinUrl)}" alt="Perkfinity Counter QR Code" width="160" height="160" style="border-radius:12px; display:block;" />
          </div>
          <a href="${joinUrl}" target="_blank" rel="noopener nofollow" class="qr-link">${escapeHtml(joinUrl)}</a>
        </div>

        <div class="qr-paths" style="margin-bottom:20px;">
          <div class="qr-path-amber">
            <div class="qr-path-title-amber">📱 DON&#39;T HAVE THE APP?</div>
            <p class="qr-path-desc-amber">${isOnlineOnly ? 'Scan QR with camera → Download Perkfinity → Join brand → Reveal code for online.' : 'Scan QR with camera → Download Perkfinity → Join store → Scan in-store, or reveal code for online.'}</p>
          </div>
          <div class="qr-path-green">
            <div class="qr-path-title-green">✅ ALREADY HAVE THE APP?</div>
            <p class="qr-path-desc-green">${isOnlineOnly ? 'Open Perkfinity → Tap <strong>Scan</strong> → Join brand → Reveal code for online.' : 'Open Perkfinity → Tap <strong>Scan</strong> → Join store → Scan again in-store, or reveal code for online.'}</p>
          </div>
        </div>

        <p class="qr-disclaimer">
          By joining, you agree to our <a href="/terms-of-use" target="_blank">Terms of Use</a> &amp;
          <a href="/privacy-policy" target="_blank">Privacy Policy</a>.
        </p>
      </article>
    `}

    <!-- Nearby Merchants Section -->
    ${nearbyCardsHtml ? `
      <section class="nearby-section">
        <h2 class="nearby-heading">${(isOnlineOnly && !hasCity) ? 'More Verified Promo Codes &amp; Brand Deals' : 'More Verified Local Deals in ' + escapeHtml(locationLabel)}</h2>
        <p class="nearby-sub">Discover other participating partners offering verified deals right now:</p>
        <div class="nearby-grid">
          ${nearbyCardsHtml}
        </div>
        <div style="text-align:center;">
          ${(isOnlineOnly && !hasCity)
            ? '<a href="/codes" style="display:inline-block; background:#5B3FA5; color:#fff; font-weight:700; font-size:14px; padding:12px 28px; border-radius:12px; text-decoration:none;">← Browse All Promo Codes</a>'
            : '<a href="' + ((hasCity && citySlug && !citySlug.endsWith('-county')) ? '/deals/' + citySlug : '/locations') + '" style="display:inline-block; background:#5B3FA5; color:#fff; font-weight:700; font-size:14px; padding:12px 28px; border-radius:12px; text-decoration:none;">← Browse All ' + escapeHtml(hasCity ? city : 'Local') + ' Deals</a>'}
        </div>
      </section>
    ` : ''}

    <!-- Store Overview & Collapsed FAQ Section (Matches FAQPage Schema.org JSON-LD) -->
    <section class="store-seo-details" id="store-seo-details">
      <h2 class="store-seo-overview-title">About ${escapeHtml(bName)} on Perkfinity</h2>
      <p class="store-seo-overview-text">${escapeHtml(seoOverviewText)}</p>
      <h3 class="store-faq-heading">Frequently Asked Questions</h3>
      <div class="store-faq-list">
        ${faqItems.map(item => `
          <details class="store-faq-item">
            <summary class="store-faq-q"><span>${escapeHtml(item.q)}</span><span class="store-faq-chevron" aria-hidden="true">+</span></summary>
            <p class="store-faq-a">${escapeHtml(item.a)}</p>
          </details>
        `).join('')}
      </div>
    </section>

  </main>

  <!-- Site Footer -->
  <footer class="site-footer">
    <div class="footer-inner">
      <div>
        <strong style="color:#fff;">Perkfinity®</strong> — Privacy-First Local Customer Loyalty
      </div>
      <div class="footer-links">
        <a href="/localperks">Nearby Deals</a>
        <a href="/codes">Promo Codes</a>
        <a href="/locations">Locations</a>
        <a href="/merchants">For Businesses</a>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-use">Terms of Use</a>
      </div>
    </div>
  </footer>

  <!-- Download App Modal -->
  <div id="download-modal" class="download-modal-overlay" onclick="if(event.target===this)this.style.display='none'">
    <div class="download-modal-box">
      <button class="download-modal-close" onclick="document.getElementById('download-modal').style.display='none'" aria-label="Close">✕</button>
      <div style="font-size:36px; margin-bottom:12px;">📱</div>
      <h3 style="margin:0 0 8px; font-size:22px; font-weight:900; color:#0F172A;">Get the Free Perkfinity App</h3>
      <p style="margin:0 0 24px; font-size:14px; color:#64748B; line-height:1.5;">Scan at local counters, unlock verified member perks, and save — your personal info is never shared with stores.</p>
      <div style="display:flex; flex-direction:column; gap:12px;">
        <a href="https://apps.apple.com/us/app/perkfinity-privacy-first-perks/id6759945540" target="_blank" rel="noopener noreferrer" class="store-badge-btn btn-apple">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
          <span>Download on App Store</span>
        </a>
        <a href="https://play.google.com/store/apps/details?id=net.perkfinity.app" target="_blank" rel="noopener noreferrer" class="store-badge-btn btn-google">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M3.18 23.76c.3.17.64.22.98.14l12.38-7.15-2.9-2.9-10.46 9.91zm-1.18-19.5v15.48c0 .52.28.97.73 1.22l10.58-10.58-3.47-3.47L2 4.26zM20.52 9.4L17.6 7.74 14.4 11l3.2 3.2 2.94-1.7c.84-.48.84-1.62-.02-2.1zM4.16.14L14.4 10.4l-3.2-3.2L2.18.38C2.47.14 2.86.04 3.25.14z"/></svg>
          <span>Get it on Google Play</span>
        </a>
      </div>
    </div>
  </div>

  <!-- Real-Time Client Hydration & QR Code Enhancement -->
  <script>
    (function() {
      const storeMerchantId = "${escapeHtml(m.id)}";
      const storeViewAction = "${isVip ? 'vip_takeover' : 'view'}";
      const storeViewSource = "${storeSource}";
      const isFriendShareVisit = (new URLSearchParams(window.location.search).get('ref') === 'share');

      if (isFriendShareVisit) {
        const shareSlot = document.getElementById('friend-share-slot');
        if (shareSlot) {
          shareSlot.innerHTML = ${JSON.stringify(
            `<div id="friend-share-banner" class="friend-share-banner${isVip ? '' : ' is-standard'}" style="display:flex;">` +
              `<div>` +
                `<div class="friend-share-title">🎁 A Friend Shared This Offer With You!</div>` +
                `<p class="friend-share-desc">Get the free Perkfinity app to join <strong>${escapeHtml(bName)}</strong> and unlock <strong>${escapeHtml(offer)}</strong> — your personal info is never shared with stores.</p>` +
              `</div>` +
              `<a id="friend-share-claim-btn" href="/#download" class="friend-share-cta">` +
                `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>` +
                `<span>Get Free App to Claim Offer</span>` +
              `</a>` +
            `</div>`
          ).replace(/</g, '\\u003c')};
        }
        const claimBtn = document.getElementById('friend-share-claim-btn');
        if (claimBtn) {
          const ua = navigator.userAgent || navigator.vendor || '';
          if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) {
            claimBtn.href = 'https://apps.apple.com/us/app/perkfinity-privacy-first-perks/id6759945540';
            claimBtn.target = '_blank';
            claimBtn.rel = 'noopener noreferrer';
          } else if (/android/i.test(ua)) {
            claimBtn.href = 'https://play.google.com/store/apps/details?id=net.perkfinity.app';
            claimBtn.target = '_blank';
            claimBtn.rel = 'noopener noreferrer';
          } else {
            claimBtn.onclick = function(ev) {
              ev.preventDefault();
              const dm = document.getElementById('download-modal');
              if (dm) dm.style.display = 'flex';
            };
          }
        }
      }

      function recordStorePageImpressionOnce() {
        if (!storeMerchantId || typeof window.trackOutboundClick !== 'function') return;
        const storageKey = 'pf_store_view_' + storeMerchantId;
        try {
          if (!window.sessionStorage || !window.sessionStorage.getItem(storageKey)) {
            if (window.sessionStorage) window.sessionStorage.setItem(storageKey, '1');
            window.trackOutboundClick(storeMerchantId, storeViewAction, window.location.href, storeViewSource, 'web');
          }
        } catch (e) {
          window.trackOutboundClick(storeMerchantId, storeViewAction, window.location.href, storeViewSource, 'web');
        }

        if (isFriendShareVisit) {
          const shareOpenKey = 'pf_friend_open_' + storeMerchantId;
          try {
            if (!window.sessionStorage || !window.sessionStorage.getItem(shareOpenKey)) {
              if (window.sessionStorage) window.sessionStorage.setItem(shareOpenKey, '1');
              window.trackOutboundClick(storeMerchantId, 'friend_link_open', window.location.href, storeViewSource, 'web');
            }
          } catch (e) {
            window.trackOutboundClick(storeMerchantId, 'friend_link_open', window.location.href, storeViewSource, 'web');
          }
        }
      }

      if (document.visibilityState === 'visible') {
        recordStorePageImpressionOnce();
      } else {
        document.addEventListener('visibilitychange', function onVis() {
          if (document.visibilityState === 'visible') {
            document.removeEventListener('visibilitychange', onVis);
            recordStorePageImpressionOnce();
          }
        });
      }

      const joinUrl = ${JSON.stringify(joinUrl)};
      const initialOffer = ${JSON.stringify(offer)};
      const qrCanvasSize = ${isVip ? 180 : 160};
      if (typeof QRCode !== 'undefined') {
        const qrContainer = document.getElementById('qr-container');
        QRCode.toCanvas(document.createElement('canvas'), joinUrl, { width: qrCanvasSize, margin: 0 }, function(err, canvas) {
          if (!err && canvas) {
            qrContainer.innerHTML = '';
            canvas.style.borderRadius = '12px';
            qrContainer.appendChild(canvas);
          }
        });
      }

      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
          const dm = document.getElementById('download-modal');
          if (dm) dm.style.display = 'none';
        }
      });

      function applyStoreHydration(currentStore) {
        if (!currentStore || currentStore.is_hidden) {
          document.documentElement.style.visibility = 'hidden';
          window.location.replace('${isOnlineOnly ? '/codes' : '/localperks'}');
          return;
        }
        if (currentStore.welcome_offer_text && currentStore.welcome_offer_text !== initialOffer) {
          const perkEl = document.getElementById('live-perk-text');
          if (perkEl) perkEl.textContent = currentStore.welcome_offer_text;
        }
        const isNowVip = Boolean(currentStore.is_fullpage_sponsored && (!currentStore.fullpage_sponsored_until || new Date(currentStore.fullpage_sponsored_until) >= new Date()));
        const badge = document.getElementById('sponsored-badge');
        if (badge && !isNowVip) {
          badge.remove();
        }
      }

      const liveApiOrigin = (typeof PerkfinityConfig !== 'undefined' && PerkfinityConfig.BACKEND_URL)
        ? PerkfinityConfig.BACKEND_URL
        : ${JSON.stringify(BACKEND_ORIGIN)};
      fetch(liveApiOrigin + "/api/v1/public/local-merchants?id=" + encodeURIComponent(${JSON.stringify(String(m.id || ''))}))
        .then(res => res.json())
        .then(json => {
          if (!json.success || !Array.isArray(json.data)) return;
          applyStoreHydration(json.data[0]);
        })
        .catch(err => {
          console.warn('Real-time hydration check skipped:', err);
        });
    })();
  </script>

</body>
</html>`;
}

module.exports = async function handler(req, res) {
  try {
    const rawSlug = (req.query && (req.query.slug || req.query.store)) || (req.url.match(/\/(?:deals\/)?store\/([^/?#]+)/) || [])[1] || '';
    const targetSlug = slugify(decodeURIComponent(rawSlug));
    const isLegacyStoreRequest = Boolean(
      (req.query && req.query.store) ||
      (req.url && (req.url.startsWith('/localperks') || req.url.startsWith('/deals/store/')))
    );

    if (!targetSlug) {
      const mCode = req.query && (req.query.m || req.query.merchant || req.query.code);
      const dest = mCode
        ? `https://www.perkfinity.net/localperks?m=${encodeURIComponent(mCode)}`
        : 'https://www.perkfinity.net/localperks';
      res.writeHead(308, { Location: dest });
      return res.end();
    }

    let merchants = await fetchMerchants({ slug: targetSlug });
    let match = merchants.find(m => (m.slug || slugify(m.business_name)) === targetSlug)
      || merchants.find(m => slugify(m.business_name) === targetSlug)
      || merchants.find(m => {
        const s = m.slug || slugify(m.business_name);
        return s.startsWith(targetSlug) || targetSlug.startsWith(s);
      })
      || merchants[0];

    // Also check online-merchants if no exact match in local-merchants
    if (!match || (match.slug || slugify(match.business_name)) !== targetSlug) {
      try {
        const onlineMerchants = await fetchOnlineMerchants();
        const exactOnline = onlineMerchants.find(m => (m.slug || slugify(m.business_name)) === targetSlug);
        if (exactOnline) {
          match = exactOnline;
          if (merchants.length === 0 || (merchants[0].slug || slugify(merchants[0].business_name)) !== targetSlug) {
            merchants = [exactOnline, ...onlineMerchants.filter(o => o.id !== exactOnline.id).slice(0, 4)];
          }
        } else if (!match) {
          const prefixOnline = onlineMerchants.find(m => {
            const s = m.slug || slugify(m.business_name);
            return s.startsWith(targetSlug) || targetSlug.startsWith(s);
          });
          if (prefixOnline) {
            match = prefixOnline;
            merchants = [prefixOnline, ...onlineMerchants.filter(o => o.id !== prefixOnline.id).slice(0, 4)];
          }
        }
      } catch (e) {
        // Ignore online fallback error if local lookup already ran
      }
    }

    if (!match) {
      // Redirect unknown/hidden store slugs cleanly to canonical /localperks (without ?store= query string so Google Search Console never flags an Alternate Canonical page)
      res.writeHead(isLegacyStoreRequest ? 308 : 302, { Location: 'https://www.perkfinity.net/localperks' });
      return res.end();
    }

    const canonicalSlug = match.slug || slugify(match.business_name);
    if (canonicalSlug && (isLegacyStoreRequest || targetSlug !== canonicalSlug)) {
      const refSuffix = (req.query && req.query.ref === 'share') ? '?ref=share' : '';
      res.writeHead(308, { Location: `https://www.perkfinity.net/store/${canonicalSlug}${refSuffix}` });
      return res.end();
    }

    const html = buildStorePageHtml(match, merchants);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('SSR store-page error:', err);
    res.writeHead(302, { Location: '/localperks' });
    return res.end();
  }
};

module.exports.buildStorePageHtml = buildStorePageHtml;
module.exports.fetchMerchants = fetchMerchants;
module.exports.fetchOnlineMerchants = fetchOnlineMerchants;
module.exports.fetchCityCounts = fetchCityCounts;
module.exports.slugify = slugify;
