#!/usr/bin/env node
/**
 * Local Offline Verification Suite for Ongoing Task 10: SEO for Perkfinity (B2B Engine)
 * Runs 100% locally using mock merchant fixtures — zero network or live DB access.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const WEB_ROOT = path.resolve(__dirname, '..');

const {
  INDUSTRIES,
  getIndustryBySlug,
  matchMerchantToIndustrySlug,
  computeQualifiedB2BLocations
} = require('../api/_b2b-seo-config');

const {
  buildIndustryPageHtml,
  buildCityB2BPageHtml,
  buildComboPageHtml
} = require('../api/b2b-seo-page');

const { buildSitemapXml } = require('../api/sitemap');
const { buildStorePageHtml } = require('../api/store-page');
const { buildDealsPageHtml, buildCodesPageHtml } = require('../api/deals-page');

const MOCK_LOCAL_MERCHANTS = [
  {
    id: 'm-coffee-1',
    business_name: 'Golden Bean Cafe',
    business_category: 'Cafes, Bakery & Desserts',
    city: 'Irvine',
    state: 'CA',
    zip: '92618',
    welcome_offer_text: '20% Off First Latte',
    business_presence: 'physical',
    updated_at: '2026-12-01T10:00:00Z'
  },
  {
    id: 'm-coffee-2',
    business_name: 'Morning Roast House',
    business_category: 'Cafes, Bakery & Desserts',
    city: 'Irvine',
    state: 'CA',
    zip: '92606',
    welcome_offer_text: 'Free Pastry With Coffee',
    business_presence: 'hybrid',
    updated_at: '2026-12-02T10:00:00Z'
  },
  {
    id: 'm-coffee-3',
    business_name: 'Boba & Espresso Bar',
    business_category: 'Cafes, Bakery & Desserts',
    city: 'Irvine',
    state: 'CA',
    zip: '92612',
    welcome_offer_text: 'BOGO Specialty Drinks',
    business_presence: 'physical',
    updated_at: '2026-12-03T10:00:00Z'
  },
  {
    id: 'm-salon-1',
    business_name: 'Velvet Scissors Studio',
    business_category: 'Hair & Barber Shops',
    city: 'Irvine',
    state: 'CA',
    zip: '92618',
    welcome_offer_text: '$20 Off First Haircut',
    business_presence: 'physical',
    updated_at: '2026-12-01T10:00:00Z'
  },
  {
    id: 'm-salon-2',
    business_name: 'Luxe Nail Lounge',
    business_category: 'Hair & Barber Shops',
    city: 'Irvine',
    state: 'CA',
    zip: '92614',
    welcome_offer_text: '15% Off Gel Manicure',
    business_presence: 'physical',
    updated_at: '2026-12-01T10:00:00Z'
  },
  {
    id: 'm-rest-1',
    business_name: 'Saffron Mediterranean Grill',
    business_category: 'Restaurants & Dining',
    city: 'Mission Viejo',
    state: 'CA',
    zip: '92691',
    welcome_offer_text: 'Free Appetizer',
    business_presence: 'physical',
    updated_at: '2026-12-04T10:00:00Z'
  }
];

const MOCK_ONLINE_MERCHANTS = [
  {
    id: 'm-online-1',
    business_name: 'Pure Leaf Teas Online',
    business_category: 'Shopping & E-Commerce',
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

console.log('\n🧪 Running Local B2B SEO Verification Suite (Task 10)\n');

check('13 canonical B2B industries defined with unique slugs', () => {
  assert.strictEqual(INDUSTRIES.length, 13);
  const slugs = new Set(INDUSTRIES.map(i => i.slug));
  assert.strictEqual(slugs.size, 13);
  assert(getIndustryBySlug('cafes-bakeries'), 'cafes-bakeries exists');
  assert(getIndustryBySlug('retail-ecommerce'), 'retail-ecommerce exists');
});

check('Merchant-to-industry classifier maps local & online verticals accurately', () => {
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[0]), 'cafes-bakeries');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[3]), 'hair-salons-barbers');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_LOCAL_MERCHANTS[5]), 'restaurants');
  assert.strictEqual(matchMerchantToIndustrySlug(MOCK_ONLINE_MERCHANTS[0]), 'retail-ecommerce');
});

check('All 13 /for/:industry pages render indexable HTML, comparison table & valid JSON-LD', () => {
  for (const ind of INDUSTRIES) {
    const html = buildIndustryPageHtml(ind.slug, MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
    assert(html && html.includes('<!doctype html>'), `${ind.slug} returned valid HTML`);
    assert(html.includes('<meta name="robots" content="index, follow" />'), `${ind.slug} must be index, follow`);
    assert(html.includes(`<link rel="canonical" href="https://www.perkfinity.net/for/${ind.slug}" />`), `${ind.slug} canonical match`);
    assert(html.includes('$149'), `${ind.slug} comparison table shows $149`);
    assert(html.includes('0% Forever'), `${ind.slug} highlights 0% commission`);
    const schemas = extractJsonLdBlocks(html, `/for/${ind.slug}`);
    assert(Array.isArray(schemas[0]['@graph']), `${ind.slug} JSON-LD uses @graph`);
  }
});

check('Tier A /merchants/:location: active city & county hub index, 0-store city noindex', () => {
  const irvineHtml = buildCityB2BPageHtml('irvine', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert(irvineHtml.includes('<meta name="robots" content="index, follow" />'), 'Irvine must be index, follow');
  assert(irvineHtml.includes('Golden Bean Cafe'), 'Irvine page lists live proof merchant');
  assert(irvineHtml.includes('/store/golden-bean-cafe'), 'Irvine page links to /store/golden-bean-cafe');

  const ocHtml = buildCityB2BPageHtml('orange-county', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert(ocHtml.includes('<meta name="robots" content="index, follow" />'), 'Orange County must be index, follow');
  assert(ocHtml.includes('Saffron Mediterranean Grill'), 'Orange County aggregates Mission Viejo merchant');

  const zeroHtml = buildCityB2BPageHtml('nowhereville', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert(zeroHtml.includes('<meta name="robots" content="noindex, follow" />'), '0-store city must be noindex, follow');
});

check('Tier B /for/:industry/:location enforces >= 3 store doorway guard', () => {
  const qualifiedHtml = buildComboPageHtml('cafes-bakeries', 'irvine', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert(qualifiedHtml.includes('<meta name="robots" content="index, follow" />'), 'cafes-bakeries/irvine (3 stores) must be index, follow');
  assert(qualifiedHtml.includes('/for/cafes-bakeries/irvine'), 'qualified canonical included');

  const belowThresholdHtml = buildComboPageHtml('hair-salons-barbers', 'irvine', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert(belowThresholdHtml.includes('<meta name="robots" content="noindex, follow" />'), 'hair-salons-barbers/irvine (2 stores < 3) MUST be noindex, follow');

  const unknownHtml = buildComboPageHtml('non-existent-industry', 'irvine', MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  assert.strictEqual(unknownHtml, null, 'unknown industry returns null for redirect');
});

check('computeQualifiedB2BLocations separates Tier A (>=1) vs Tier B (>=3)', () => {
  const { activeCities, qualifiedCombos } = computeQualifiedB2BLocations(MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS, '2026-12-05');
  const citySlugs = new Set(activeCities.map(c => c.slug));
  assert(citySlugs.has('irvine') && citySlugs.has('mission-viejo') && citySlugs.has('orange-county'));
  const comboKeys = new Set(qualifiedCombos.map(c => `${c.industrySlug}/${c.locationSlug}`));
  assert(comboKeys.has('cafes-bakeries/irvine'), '3-store cafes-bakeries/irvine qualifies');
  assert(comboKeys.has('cafes-bakeries/orange-county'), '3-store cafes-bakeries/orange-county qualifies');
  assert(!comboKeys.has('hair-salons-barbers/irvine'), '2-store hair-salons-barbers/irvine must NOT qualify');
  assert(!comboKeys.has('restaurants/mission-viejo'), '1-store restaurants/mission-viejo must NOT qualify');
});

check('sitemap.js includes 13 hubs + Tier A + Tier B, excludes <3 combos, zero duplicates', () => {
  const xml = buildSitemapXml(MOCK_LOCAL_MERCHANTS, MOCK_ONLINE_MERCHANTS);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.strictEqual(new Set(locs).size, locs.length, 'Sitemap has duplicate <loc> entries');

  for (const ind of INDUSTRIES) {
    assert(locs.includes(`https://www.perkfinity.net/for/${ind.slug}`), `Sitemap missing /for/${ind.slug}`);
  }
  assert(locs.includes('https://www.perkfinity.net/merchants/irvine'), 'Sitemap missing Tier A /merchants/irvine');
  assert(locs.includes('https://www.perkfinity.net/merchants/orange-county'), 'Sitemap missing Tier A /merchants/orange-county');
  assert(locs.includes('https://www.perkfinity.net/for/cafes-bakeries/irvine'), 'Sitemap missing Tier B /for/cafes-bakeries/irvine');
  assert(!locs.includes('https://www.perkfinity.net/for/hair-salons-barbers/irvine'), 'Sitemap leaked <3 combo /for/hair-salons-barbers/irvine');
  assert(!locs.includes('https://www.perkfinity.net/merchants/nowhereville'), 'Sitemap leaked 0-store city');
});

check('store-page.js & deals-page.js include contextual B2B Owner CTA links', () => {
  const storeHtml = buildStorePageHtml(MOCK_LOCAL_MERCHANTS[0], MOCK_LOCAL_MERCHANTS);
  assert(storeHtml.includes('/for/cafes-bakeries'), 'store-page links to /for/cafes-bakeries');
  assert(storeHtml.includes('/merchants/irvine'), 'store-page links to /merchants/irvine');

  const dealsHtml = buildDealsPageHtml('irvine', MOCK_LOCAL_MERCHANTS);
  assert(dealsHtml.includes('/merchants/irvine') && dealsHtml.includes('/for/'), 'deals-page links to B2B city & industry hubs');

  const codesHtml = buildCodesPageHtml(MOCK_ONLINE_MERCHANTS);
  assert(codesHtml.includes('/for/retail-ecommerce'), 'codes page links to /for/retail-ecommerce');
});

check('Static HTML pages have valid JSON-LD, meta copy, and B2B internal cross-links', () => {
  const jsonLdPages = ['index.html', 'merchants.html', 'about.html', 'faq.html', 'enterprise.html'];
  for (const fname of jsonLdPages) {
    const html = fs.readFileSync(path.join(WEB_ROOT, fname), 'utf8');
    extractJsonLdBlocks(html, fname);
  }
  const getStartedHtml = fs.readFileSync(path.join(WEB_ROOT, 'get-started.html'), 'utf8');
  assert(getStartedHtml.includes('<link rel="canonical" href="https://www.perkfinity.net/get-started" />'), 'get-started.html canonical present');
  assert(getStartedHtml.includes('$149/mo') && getStartedHtml.includes('0% commission'), 'get-started.html upgraded B2B copy present');
  const merchantsHtml = fs.readFileSync(path.join(WEB_ROOT, 'merchants.html'), 'utf8');
  assert(merchantsHtml.includes('/for/cafes-bakeries'), 'merchants.html links to industry hubs');
  assert(merchantsHtml.includes('/merchants/orange-county'), 'merchants.html links to OC B2B hub');
  assert(merchantsHtml.includes('$149'), 'merchants.html shows 4-in-1 pricing comparison');
});

check('vercel.json & llms.txt / llms-full.txt expose B2B routes properly', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8'));
  const sources = (vercel.rewrites || []).map(r => r.source);
  const idxCombo = sources.indexOf('/for/:industry/:location');
  const idxInd = sources.indexOf('/for/:industry');
  const idxCity = sources.indexOf('/merchants/:location');
  const idxMerchants = sources.indexOf('/merchants');
  assert(idxCombo !== -1 && idxInd !== -1 && idxCity !== -1, 'All 3 B2B rewrites present in vercel.json');
  assert(idxCombo < idxInd, '/for/:industry/:location must precede /for/:industry');
  assert(idxCity < idxMerchants, '/merchants/:location must precede /merchants');

  const llms = fs.readFileSync(path.join(WEB_ROOT, 'llms.txt'), 'utf8');
  const llmsFull = fs.readFileSync(path.join(WEB_ROOT, 'llms-full.txt'), 'utf8');
  assert(llms.includes('/for/:industry') && llms.includes('/merchants/orange-county') && llms.includes('/for/cafes-bakeries'), 'llms.txt documents B2B routes');
  assert(llmsFull.includes('/for/:industry') && llmsFull.includes('4-in-1'), 'llms-full.txt documents B2B platform value');
});

check('Vercel Edge CDN cache headers override global no-store on all public SEO routes', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8'));
  const headers = vercel.headers || [];
  const noStoreIdx = headers.findIndex(h => h.source === '/(.*)' && (h.headers || []).some(x => x.key === 'Cache-Control' && x.value === 'no-store'));
  assert(noStoreIdx !== -1, 'Global no-store header rule preserved for admin/dashboard/auth');

  for (const route of ['/for/:industry', '/for/:industry/:location', '/merchants/:location', '/store/:slug', '/deals/:location', '/sitemap.xml']) {
    const idx = headers.findIndex(h => h.source === route);
    assert(idx > noStoreIdx, `${route} CDN cache header rule must follow global no-store rule`);
    const hasCdn = (headers[idx].headers || []).some(x => x.key === 'Vercel-CDN-Cache-Control' && x.value.includes('s-maxage=300'));
    assert(hasCdn, `${route} must set Vercel-CDN-Cache-Control s-maxage=300`);
  }

  for (const apiFile of ['api/b2b-seo-page.js', 'api/store-page.js', 'api/deals-page.js', 'api/sitemap.js']) {
    const code = fs.readFileSync(path.join(WEB_ROOT, apiFile), 'utf8');
    assert(code.includes("'Vercel-CDN-Cache-Control'"), `${apiFile} sets Vercel-CDN-Cache-Control header`);
  }
});

console.log(`\n✅ All ${passed}/${passed} Task 10 B2B SEO checks passed!\n`);
