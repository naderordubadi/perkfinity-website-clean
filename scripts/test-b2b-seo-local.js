#!/usr/bin/env node
/**
 * Local Offline Verification Suite for Perkfinity SEO, Locations, SSR Cards & B2B Verticals
 * Runs 100% locally using mock merchant fixtures — zero network or live DB access.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const WEB_ROOT = path.resolve(__dirname, '..');

const {
  INDUSTRIES,
  getIndustryBySlug,
  matchMerchantToIndustrySlug
} = require('../api/_b2b-seo-config');

const { buildIndustryPageHtml } = require('../api/b2b-seo-page');
const { buildSitemapXml } = require('../api/sitemap');
const { buildStorePageHtml } = require('../api/store-page');
const {
  buildDealsPageHtml,
  buildDirectoryPageHtml,
  buildCodesPageHtml,
  buildLocationsPageHtml
} = require('../api/deals-page');

const MOCK_LOCAL_MERCHANTS = [
  {
    id: 'm-coffee-1',
    slug: 'golden-bean-cafe',
    business_name: 'Golden Bean Cafe',
    business_category: 'Cafes, Bakery & Desserts',
    address: '100 Spectrum Center Dr',
    city: 'Irvine',
    state: 'CA',
    postal_code: '92618',
    latitude: 33.6505,
    longitude: -117.7437,
    order_url: 'https://goldenbeancafe.example.com/order',
    review_url: 'https://www.yelp.com/biz/golden-bean-cafe-irvine',
    welcome_offer_text: '20% Off & Free Cookie',
    business_presence: 'physical',
    updated_at: '2026-12-01T10:00:00Z'
  },
  {
    id: 'm-coffee-2',
    slug: 'golden-bean-cafe-irvine',
    business_name: 'Golden Bean Cafe',
    business_category: 'Cafes, Bakery & Desserts',
    address: '200 Culver Dr',
    city: 'Irvine',
    state: 'CA',
    postal_code: '92606',
    latitude: 33.6846,
    longitude: -117.8265,
    welcome_offer_text: 'Free Pastry With Coffee',
    business_presence: 'hybrid',
    updated_at: '2026-12-02T10:00:00Z'
  },
  {
    id: 'm-salon-1',
    slug: 'velvet-scissors-studio',
    business_name: 'Velvet Scissors Studio',
    business_category: 'Hair & Barber Shops',
    city: 'Irvine',
    state: 'CA',
    postal_code: '92618',
    welcome_offer_text: '$20 Off First Haircut',
    business_presence: 'physical',
    updated_at: '2026-12-01T10:00:00Z'
  },
  {
    id: 'm-rest-1',
    slug: 'saffron-mediterranean-grill',
    business_name: 'Saffron Mediterranean Grill',
    business_category: 'Restaurants & Dining',
    city: 'Mission Viejo',
    state: 'CA',
    postal_code: '92691',
    welcome_offer_text: 'Free Appetizer',
    business_presence: 'physical',
    updated_at: '2026-12-04T10:00:00Z'
  }
];

const MOCK_ONLINE_MERCHANTS = [
  {
    id: 'm-online-1',
    slug: 'pure-leaf-teas-online',
    business_name: 'Pure Leaf Teas Online',
    business_category: 'Retail & Boutiques',
    website: 'https://pureleafteas.example.com',
    welcome_offer_text: '25% Off First Order',
    welcome_promo_code: 'HIPURE25',
    business_presence: 'online',
    updated_at: '2026-12-04T12:00:00Z'
  }
];

function extractJsonLdBlocks(html, label) {
  const matches = [...html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert(matches.length >= 1, `${label}: expected >= 1 JSON-LD script block`);
  return matches.map((m, idx) => {
    try {
      return JSON.parse(m[1]);
    } catch (err) {
      throw new Error(`${label} JSON-LD #${idx + 1} parse failed: ${err.message}`);
    }
  });
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('\n🧪 Running Local SEO, Locations, SSR Cards & B2B Verification Suite\n');

check('13 canonical B2B industries defined with unique slugs', () => {
  assert.strictEqual(INDUSTRIES.length, 13);
  const slugs = new Set(INDUSTRIES.map(i => i.slug));
  assert.strictEqual(slugs.size, 13);
  assert(getIndustryBySlug('dentists'), 'dentists exists');
  assert(getIndustryBySlug('retail-ecommerce'), 'retail-ecommerce exists');
});

check('Merchant-to-industry classifier maps local & online verticals accurately', () => {
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[0]), 'cafes-bakeries');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[2]), 'hair-salons-barbers');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[3]), 'restaurants');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_ONLINE_MERCHANTS[0]), 'retail-ecommerce');
});

check('All 13 /for/:industry pages render indexable HTML & contain zero deleted /merchants/:city links', () => {
  for (const ind of INDUSTRIES) {
    const html = buildIndustryPageHtml(ind.slug, MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
    assert(html && html.includes('<!doctype html>'), `${ind.slug} returned valid HTML`);
    assert(html.includes('<meta name="robots" content="index, follow" />'), `${ind.slug} must be index, follow`);
    assert(html.includes(`<link rel="canonical" href="https://www.perkfinity.net/for/${ind.slug}" />`), `${ind.slug} canonical match`);
    assert(!html.includes('/merchants/irvine') && !html.includes('/merchants/orange-county'), `${ind.slug} must not link to deleted /merchants/:city clones`);
    assert(!html.includes(`/for/${ind.slug}/`), `${ind.slug} must not link to deleted /for/:industry/:city clones`);
    const schemas = extractJsonLdBlocks(html, `/for/${ind.slug}`);
    assert(Array.isArray(schemas[0]['@graph']), `${ind.slug} JSON-LD uses @graph`);
  }
});

check('store-page.js renders classy subtitle, Locations breadcrumb, GeoCoordinates, inline Order/Reviews, and no keyword chip cloud', () => {
  const storeHtml = buildStorePageHtml(MOCK_LOCAL_MERCHANTS[0], MOCK_LOCAL_MERCHANTS);
  assert(!storeHtml.includes('Services &amp; Specialties'), '10-chip keyword cloud removed from visible store UI');
  assert(!storeHtml.includes('Deals in Irvine, CA</span>'), 'Awkward trailing "Deals in City" removed from visible H1 subtitle');
  assert(storeHtml.includes('· Irvine, CA</span>'), 'Classy "· Irvine, CA" subtitle rendered');
  assert(storeHtml.includes('<a href="/locations">Locations</a>') && storeHtml.includes('<a href="/deals/irvine-ca">Irvine</a>'), 'Store breadcrumb uses unified Locations -> City-State (/deals/irvine-ca) hierarchy');
  assert(!storeHtml.includes('"/deals/irvine"'), 'Store page must not emit state-less /deals/irvine link');
  assert(storeHtml.includes('🛒 Order / Book') && storeHtml.includes('⭐ Yelp Reviews'), 'Standard store card renders inline Order / Book & Yelp Reviews links');
  assert(storeHtml.includes('100 Spectrum Center Dr, Irvine, CA, 92618'), 'Standard store card displays street address');
  assert(storeHtml.includes('const initialOffer = "20% Off & Free Cookie";'), 'Inline <script> safely JSON-encodes offers containing &');

  const schemas = extractJsonLdBlocks(storeHtml, '/store/golden-bean-cafe');
  const bizNode = schemas[0]['@graph'].find(n => n['@id'] && n['@id'].endsWith('#business'));
  assert(bizNode && bizNode.geo && bizNode.geo['@type'] === 'GeoCoordinates', 'LocalBusiness JSON-LD includes GeoCoordinates');
  assert.strictEqual(bizNode.geo.latitude, 33.6505);

  // Verify disambiguated franchise slug
  const secondLocHtml = buildStorePageHtml(MOCK_LOCAL_MERCHANTS[1], MOCK_LOCAL_MERCHANTS);
  assert(secondLocHtml.includes('href="https://www.perkfinity.net/store/golden-bean-cafe-irvine"'), 'Canonical uses permanent disambiguated m.slug');
});

check('deals-page.js, /localperks, /codes, and /locations render real SSR cards, city+state URLs, multi-state isolation, & 0-ms hydration', () => {
  const sameNameIlStore = {
    ...MOCK_LOCAL_MERCHANTS[0],
    id: 'mock-il-1',
    slug: 'windy-city-bean',
    business_name: 'Windy City Bean',
    city: 'Irvine',
    state: 'KY'
  };
  const dealsHtml = buildDealsPageHtml('irvine-ca', [...MOCK_LOCAL_MERCHANTS, sameNameIlStore]);
  assert(dealsHtml.includes('class="merchant-row"'), '/deals/irvine-ca SSR-renders real .merchant-row cards in HTML');
  assert(dealsHtml.includes('href="https://www.perkfinity.net/deals/irvine-ca"'), '/deals/irvine-ca canonical includes -ca state suffix');
  assert(dealsHtml.includes('/store/golden-bean-cafe-irvine'), '/deals/irvine-ca uses disambiguated store slug');
  assert(!dealsHtml.includes('Windy City Bean'), '/deals/irvine-ca strictly isolates CA stores from same-named city in KY');
  assert(dealsHtml.includes('window.__SSR_LOCAL_SCOPE__="city:irvine-ca"'), '/deals/irvine-ca scopes SSR hydration to city+state');
  assert(dealsHtml.includes('window.__SSR_LOCAL_MERCHANTS__='), '/deals/irvine-ca embeds instant hydration JSON');
  assert(!dealsHtml.includes('/merchants/irvine'), '/deals/irvine-ca CTA points to /merchants, not deleted /merchants/irvine');
  assert(!dealsHtml.includes('Active Deal Hubs:'), 'No multi-city pill clutter on /deals/irvine-ca');

  // Empty city+state page must NOT duplicate state abbreviation in city name ("Palm Springs, CA", never "Palm Springs Ca, CA")
  const emptyCityHtml = buildDealsPageHtml('palm-springs-ca', []);
  assert(emptyCityHtml.includes('<title>Palm Springs, CA Deals, Offers, Coupons &amp; Specials | Perkfinity</title>'), 'Empty city+state page strips -ca from display city name');
  assert(!emptyCityHtml.includes('Palm Springs Ca'), 'Empty city+state page must never render "Palm Springs Ca"');

  const dirHtml = buildDirectoryPageHtml(MOCK_LOCAL_MERCHANTS);
  assert(dirHtml.includes('class="merchant-row"'), '/localperks SSR-renders real .merchant-row cards');
  assert(dirHtml.includes('window.__SSR_LOCAL_SCOPE__="all"'), '/localperks embeds full feed hydration');

  const codesHtml = buildCodesPageHtml(MOCK_ONLINE_MERCHANTS);
  assert(codesHtml.includes('class="brand-card"'), '/codes SSR-renders real .brand-card cards');
  assert(codesHtml.includes('id="brands-state" class="state-box" style="display:none;"'), '/codes hides "Loading brand deals…" spinner when SSR cards exist');
  assert(codesHtml.includes('window.__SSR_ONLINE_BRANDS__='), '/codes embeds instant hydration JSON');

  const locHtml = buildLocationsPageHtml([
    { city: 'Irvine', state: 'CA', slug: 'irvine-ca', count: 3 },
    { city: 'Mission Viejo', state: 'CA', slug: 'mission-viejo', count: 1 },
    { city: 'Austin', state: 'TX', slug: 'austin-tx', count: 2 }
  ]);
  assert(locHtml.includes('California') && locHtml.includes('Texas'), '/locations groups cities by State');
  assert(locHtml.includes('href="/deals/irvine-ca"') && locHtml.includes('href="/deals/mission-viejo-ca"') && locHtml.includes('href="/deals/austin-tx"'), '/locations links each city to /deals/:city-:state');
  assert(!locHtml.includes('href="/deals/irvine"') && !locHtml.includes('href="/deals/mission-viejo"'), '/locations never emits state-less /deals/:city links');
  extractJsonLdBlocks(locHtml, '/locations');
});

check('sitemap.js includes /locations, active /deals/:city-:state, disambiguated /store/:slug, 13 /for/:industry, and zero state-less or deleted clones', () => {
  const xml = buildSitemapXml(MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.strictEqual(new Set(locs).size, locs.length, 'Sitemap has duplicate <loc> entries');

  assert(locs.includes('https://www.perkfinity.net/locations'), 'Sitemap includes /locations');
  assert(locs.includes('https://www.perkfinity.net/deals/irvine-ca'), 'Sitemap includes /deals/irvine-ca');
  assert(!locs.includes('https://www.perkfinity.net/deals/irvine'), 'Sitemap must not include state-less /deals/irvine');
  assert(locs.includes('https://www.perkfinity.net/store/golden-bean-cafe'), 'Sitemap includes 1st store slug');
  assert(locs.includes('https://www.perkfinity.net/store/golden-bean-cafe-irvine'), 'Sitemap includes disambiguated 2nd store slug');
  for (const ind of INDUSTRIES) {
    assert(locs.includes(`https://www.perkfinity.net/for/${ind.slug}`), `Sitemap missing /for/${ind.slug}`);
  }
  assert(!locs.some(u => u.includes('/merchants/')), 'Sitemap must not include deleted /merchants/:city clones');
  assert(!locs.some(u => /\/for\/[^/]+\/[^/]+/.test(u)), 'Sitemap must not include deleted /for/:industry/:city clones');
  assert(!locs.includes('https://www.perkfinity.net/deals/orange-county'), 'Sitemap excludes legacy /deals/orange-county county page');
});

check('Static HTML pages, vercel.json, robots.txt, and llms*.txt are clean, 301-redirected, and CDN-cached', () => {
  const jsonLdPages = ['index.html', 'merchants.html', 'about.html', 'faq.html', 'enterprise.html'];
  for (const fname of jsonLdPages) {
    const html = fs.readFileSync(path.join(WEB_ROOT, fname), 'utf8');
    extractJsonLdBlocks(html, fname);
    assert(!html.includes('/merchants/orange-county') && !html.includes('/deals/orange-county'), `${fname} has zero stale OC clone links`);
  }

  const vercel = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8'));
  const rewrites = vercel.rewrites || [];
  const redirects = vercel.redirects || [];
  assert(rewrites.some(r => r.source === '/locations' && r.destination === '/api/deals-page?mode=locations'), '/locations rewrite present');
  assert(redirects.some(r => r.source === '/merchants/:location' && r.destination === '/merchants' && r.permanent === true), '/merchants/:location 301 redirect present');
  assert(redirects.some(r => r.source === '/for/:industry/:location' && r.destination === '/for/:industry' && r.permanent === true), '/for/:industry/:location 301 redirect present');
  assert(redirects.some(r => r.source === '/deals/orange-county' && r.destination === '/locations' && r.permanent === true), '/deals/orange-county 301 redirect present');

  const headers = vercel.headers || [];
  const noStoreIdx = headers.findIndex(h => h.source === '/(.*)' && (h.headers || []).some(x => x.key === 'Cache-Control' && x.value === 'no-store'));
  assert(noStoreIdx !== -1, 'Global no-store header rule preserved for admin/dashboard/auth');
  for (const route of ['/', '/for/:industry', '/store/:slug', '/deals/:location', '/locations', '/localperks', '/codes', '/sitemap.xml']) {
    const idx = headers.findIndex(h => h.source === route);
    assert(idx > noStoreIdx, `${route} CDN cache header rule must follow global no-store rule`);
  }

  const robots = fs.readFileSync(path.join(WEB_ROOT, 'robots.txt'), 'utf8');
  assert(robots.includes('Allow: /locations') && robots.includes('Allow: /for/'), 'robots.txt explicitly allows /locations and /for/');

  const llms = fs.readFileSync(path.join(WEB_ROOT, 'llms.txt'), 'utf8');
  const llmsFull = fs.readFileSync(path.join(WEB_ROOT, 'llms-full.txt'), 'utf8');
  assert(llms.includes('8577114') && llms.includes('8577118') && llms.includes('/locations'), 'llms.txt updated with registered USPTO trademarks & /locations');
  assert(llmsFull.includes('8577114') && llmsFull.includes('8577118') && !llmsFull.includes('/merchants/orange-county'), 'llms-full.txt updated cleanly');
});

console.log(`\n✅ All ${passed}/${passed} Local SEO, Locations, SSR & B2B checks passed!\n`);
