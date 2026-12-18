/**
 * Website-Perkfinity/api/b2b-seo-page.js
 *
 * Shared B2B Merchant Acquisition SSR SEO & AI-Search Engine:
 *  1) /for/:industry             (13 high-intent verticals — always indexable)
 *  2) /merchants/:location       (Tier A automatic city/county B2B page — indexable at >= 1 store, else noindex)
 *  3) /for/:industry/:location   (Tier B Location × Industry hub — indexable strictly at >= 3 stores, else noindex)
 */

const { fetchMerchants, fetchOnlineMerchants, slugify } = require('./store-page');
const {
  INDUSTRIES,
  slugifyBasic,
  getIndustryBySlug,
  matchMerchantToIndustrySlug
} = require('./_b2b-seo-config');

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dedupeMerchants(localList = [], onlineList = []) {
  const out = [];
  const seen = new Set();
  [...(Array.isArray(localList) ? localList : []), ...(Array.isArray(onlineList) ? onlineList : [])].forEach(m => {
    const key = m && (m.id || slugifyBasic(m.business_name));
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(m);
  });
  return out;
}

function renderComparisonTableHtml(highlightLabel = 'Your Business') {
  return `
    <section class="cmp-section" id="compare">
      <div class="section-inner">
        <div class="section-label">4-in-1 Cost &amp; Value Comparison</div>
        <h2 class="section-title">Why ${escapeHtml(highlightLabel)} choose Perkfinity ($149/mo)</h2>
        <p class="section-sub">Combine Google &amp; AI SEO, new customer acquisition, counter QR loyalty, and Daily Digest re-engagement for a fraction of legacy options.</p>
        <div class="cmp-table-wrap">
          <table class="cmp-table">
            <thead>
              <tr>
                <th>Platform / Channel</th>
                <th>Typical Cost</th>
                <th>Commission</th>
                <th>Google &amp; AI SEO Page</th>
                <th>POS Hardware Needed?</th>
                <th>Repeat Customer Digest</th>
              </tr>
            </thead>
            <tbody>
              <tr class="cmp-us">
                <td><strong>✨ Perkfinity 4-in-1</strong></td>
                <td><strong>$149 / mo</strong> <small>(or $299 Growth / $499 Scale · + applicable tax)</small></td>
                <td><span class="tag-good">0% Forever</span></td>
                <td><span class="tag-good">✓ Indexed /store/ + Hubs</span></td>
                <td><span class="tag-good">No (Printable QR Stand)</span></td>
                <td><span class="tag-good">✓ Automated Email &amp; Push</span></td>
              </tr>
              <tr>
                <td>Traditional Local SEO Agency</td>
                <td>$500 – $2,000+ / mo</td>
                <td>0%</td>
                <td>Slow manual retainers</td>
                <td>No loyalty included</td>
                <td><span class="tag-bad">✗ None</span></td>
              </tr>
              <tr>
                <td>Groupon &amp; Deal Marketplaces</td>
                <td>30% – 50% per sale</td>
                <td><span class="tag-bad">30% – 50% Cut</span></td>
                <td>Brand-diluted coupon listing</td>
                <td>Voucher lookup friction</td>
                <td><span class="tag-bad">✗ Owns your customer</span></td>
              </tr>
              <tr>
                <td>Yelp Ads / Google Local Ads</td>
                <td>$300 – $1,500+ / mo (PPC)</td>
                <td>Unpredictable CPC</td>
                <td>Stops the second you pause pay</td>
                <td>No loyalty included</td>
                <td><span class="tag-bad">✗ Pay again per click</span></td>
              </tr>
              <tr>
                <td>POS Tablet Loyalty Systems</td>
                <td>$50 – $300 / mo + POS</td>
                <td>0% + Setup fees</td>
                <td><span class="tag-bad">✗ Zero SEO / Discovery</span></td>
                <td><span class="tag-bad">Yes (Checkout bottleneck)</span></td>
                <td>Manual SMS fees</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="cmp-source-note">
          Independent industry benchmarks:
          <a href="https://ahrefs.com/blog/seo-pricing/" target="_blank" rel="noopener noreferrer">Ahrefs SEO Pricing Study</a>
          ($1,557/mo local SEO avg.; $1,819/mo agency avg.) and
          <a href="https://www.webfx.com/local-seo/pricing/" target="_blank" rel="noopener noreferrer">WebFX Local SEO Pricing Guide</a>
          ($500–$3,000/mo typical local retainers). Ad &amp; POS ranges reflect published U.S. small-business pricing.
        </p>
      </div>
    </section>
  `;
}

function renderPricingStripHtml() {
  return `
    <section class="plans-strip" id="pricing">
      <div class="section-inner">
        <div class="section-label">Simple 0%-Commission Plans</div>
        <h2 class="section-title">Start lean. Keep 100% of every dollar you earn.</h2>
        <p class="section-sub">Card never charged until your application is reviewed and approved. Save 15% automatically on Annual billing.</p>
        <div class="plans-3col">
          <div class="plan-card">
            <div class="plan-name">Starter</div>
            <div class="plan-price">$149 <span>/ mo</span></div>
            <div class="plan-cap">Up to 500 active VIP members</div>
            <ul>
              <li>Indexed Google &amp; AI-Search <code>/store/</code> SEO page</li>
              <li>City &amp; County Deal Hub inclusion + Map pin</li>
              <li>Printable 5.5″ × 8.5″ QR stand &amp; online promo codes</li>
              <li>Automated Daily Digest email &amp; push alerts</li>
              <li>Core 4-KPI ROI Dashboard</li>
            </ul>
            <a href="/apply?tier=online_starter&amp;cycle=monthly" class="plan-btn">Start with Starter →</a>
          </div>
          <div class="plan-card featured">
            <div class="plan-badge">★ Most Popular</div>
            <div class="plan-name">Growth</div>
            <div class="plan-price">$299 <span>/ mo</span></div>
            <div class="plan-cap">Up to 2,500 active VIP members</div>
            <ul>
              <li>Everything in Starter, plus:</li>
              <li>Full App vs. Web &amp; Google SEO attribution</li>
              <li>7 itemized customer actions (calls, orders, GPS, web, reviews)</li>
              <li>Anonymized gender &amp; local area demographics</li>
              <li>Automated 1st-of-month ROI email reports + CSV exports</li>
            </ul>
            <a href="/apply?tier=online_growth&amp;cycle=monthly" class="plan-btn primary">Choose Growth →</a>
          </div>
          <div class="plan-card">
            <div class="plan-name">Scale</div>
            <div class="plan-price">$499 <span>/ mo</span></div>
            <div class="plan-cap">Unlimited members · Up to 5 locations</div>
            <ul>
              <li>Everything in Growth with zero member cap</li>
              <li>Multi-location brand aggregation (up to 5 stores)</li>
              <li>White-glove setup &amp; custom local SEO copywriting</li>
              <li>Dedicated account partner &amp; seasonal strategy</li>
              <li>Exclusive POUF (Pay Once, Use Forever) eligibility</li>
            </ul>
            <a href="/apply?tier=online_scale&amp;cycle=monthly" class="plan-btn">Scale Your Brand →</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderProofGridHtml(merchants, heading, subheading, emptyCtaHref = '/apply') {
  const safeList = (Array.isArray(merchants) ? merchants : []).slice(0, 12);
  if (safeList.length === 0) {
    return `
      <section class="proof-section">
        <div class="section-inner">
          <div class="empty-proof-box">
            <h3>Claim First-Mover Visibility in This Category</h3>
            <p>Be among the first participating businesses featured here to capture early Google SEO and local Perkfinity shopper traffic.</p>
            <a href="${escapeHtml(emptyCtaHref)}" class="btn-primary">Apply in Minutes →</a>
          </div>
        </div>
      </section>
    `;
  }

  const cards = safeList.map(m => {
    const bName = m.business_name || m.merchant_name || 'Participating Business';
    const bSlug = m.slug || slugify(bName);
    const cityLabel = m.city ? `${String(m.city).split(',')[0].trim()}${m.state ? ', ' + m.state : ''}` : 'Online Nationwide';
    const offer = m.welcome_offer_text || 'Exclusive Member Perk';
    const indSlug = matchMerchantToIndustrySlug(m);
    const indObj = getIndustryBySlug(indSlug);
    return `
      <a href="/store/${encodeURIComponent(bSlug)}" class="proof-card">
        <div class="proof-meta">${indObj ? indObj.icon : '✨'} ${escapeHtml(indObj ? indObj.shortName : 'Local Business')} · ${escapeHtml(cityLabel)}</div>
        <div class="proof-name">${escapeHtml(bName)}</div>
        <div class="proof-offer">${escapeHtml(offer)}</div>
        <div class="proof-link">View live SEO Store Page →</div>
      </a>
    `;
  }).join('\n');

  return `
    <section class="proof-section">
      <div class="section-inner">
        <div class="section-label">Live Proof on Perkfinity</div>
        <h2 class="section-title">${escapeHtml(heading)}</h2>
        <p class="section-sub">${escapeHtml(subheading)}</p>
        <div class="proof-grid">
          ${cards}
        </div>
      </div>
    </section>
  `;
}

function renderFaqAccordionHtml(faqs, heading = 'Frequently Asked Questions') {
  return `
    <section class="faq-section" id="faq">
      <div class="faq-wrap">
        <div class="section-label">Questions &amp; Answers</div>
        <h2 class="section-title" style="color:#1a1a2e;">${escapeHtml(heading)}</h2>
        <div class="faq-list">
          ${faqs.map((item, idx) => `
            <details ${idx === 0 ? 'open' : ''}>
              <summary>${escapeHtml(item.q)}</summary>
              <div class="faq-answer">${escapeHtml(item.a)}</div>
            </details>
          `).join('\n')}
        </div>
      </div>
    </section>
  `;
}

function renderShellHtml({
  title,
  description,
  canonicalUrl,
  noindex = false,
  schemaGraph,
  heroEyebrow,
  heroH1Html,
  heroSub,
  heroCtaHref = '/apply',
  heroCtaLabel = 'Get Started Free Until Approved →',
  bodyHtml
}) {
  const robotsTag = noindex
    ? '\n  <meta name="robots" content="noindex, follow" />'
    : '\n  <meta name="robots" content="index, follow" />';

  const navIndustriesLinks = INDUSTRIES.map(i =>
    `<a href="/for/${i.slug}">${i.icon} ${escapeHtml(i.shortName)}</a>`
  ).join('\n            ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />${robotsTag}
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="https://www.perkfinity.net/assets/Perkfinity-App-Icon.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="https://www.perkfinity.net/assets/Perkfinity-App-Icon.png" />
  <script type="application/ld+json">
${JSON.stringify(schemaGraph, null, 2)}
  </script>
  <link rel="icon" href="/assets/Perkfinity-App-Icon.png" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    :root {
      --purple: #5b3fa5;
      --purple2: #7c5cbf;
      --obsidian: #0f0c1e;
      --lavender: #a78bfa;
      --lavender-soft: #f8f7ff;
      --emerald: #10b981;
      --ink: #1a1a2e;
      --muted: #5b6178;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif;
      margin: 0;
      background: var(--obsidian);
      color: #fff;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .site-header {
      position: sticky;
      top: 0;
      z-index: 100;
      background: rgba(255, 255, 255, 0.98);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid #ede9fe;
      box-shadow: 0 2px 14px rgba(15, 12, 30, 0.06);
    }
    .nav-inner {
      max-width: 1140px;
      margin: 0 auto;
      padding: 0 24px;
      height: 66px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .nav-brand { display: flex; align-items: center; margin-right: auto; gap: 10px; text-decoration: none; }
    .nav-brand img { height: 32px; display: block; }
    .nav-brand-label { font-size: 12px; font-weight: 800; color: #5b3fa5; background: #f3f0ff; padding: 4px 10px; border-radius: 999px; border: 1px solid #ddd6fe; }
    .nav-links { display: flex; align-items: center; gap: 6px; }
    .nav-links a { font-size: 13.5px; font-weight: 700; color: #1e293b; text-decoration: none; padding: 8px 12px; border-radius: 9px; }
    .nav-links a:hover { color: #5b3fa5; background: #f5f3ff; }
    .nav-cta { background: linear-gradient(135deg, #5b3fa5, #7c5cbf); color: #fff !important; font-weight: 800 !important; padding: 9px 16px !important; }
    @media (max-width: 760px) {
      .nav-links a.hide-sm { display: none; }
    }
    .hero {
      padding: 68px 24px 56px;
      background: radial-gradient(900px 440px at 50% -10%, rgba(124, 92, 191, 0.34), transparent 70%), linear-gradient(180deg, #161030 0%, #0f0c1e 100%);
      text-align: center;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .hero-inner { max-width: 900px; margin: 0 auto; }
    .hero-eyebrow {
      display: inline-block;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #c4b5fd;
      background: rgba(167,139,250,0.14);
      border: 1px solid rgba(167,139,250,0.3);
      padding: 6px 16px;
      border-radius: 999px;
      margin-bottom: 18px;
    }
    .hero h1 { font-size: clamp(30px, 5vw, 50px); font-weight: 900; line-height: 1.1; margin: 0 0 18px; letter-spacing: -1px; color: #fff; }
    .hero h1 span { color: #c4b5fd; }
    .hero-sub { font-size: 17.5px; color: rgba(255,255,255,0.78); max-width: 720px; margin: 0 auto 30px; line-height: 1.68; }
    .hero-btns { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
    .btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      background: linear-gradient(135deg, #10b981, #059669);
      color: #fff; text-decoration: none; font-weight: 800; font-size: 15px;
      padding: 14px 26px; border-radius: 12px; box-shadow: 0 12px 30px rgba(16,185,129,0.28);
    }
    .btn-ghost {
      display: inline-flex; align-items: center; gap: 8px;
      background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.22);
      color: #fff; text-decoration: none; font-weight: 700; font-size: 15px; padding: 14px 24px; border-radius: 12px;
    }
    .trust-strip { display: flex; justify-content: center; gap: 18px; flex-wrap: wrap; margin-top: 24px; font-size: 13px; color: rgba(255,255,255,0.72); font-weight: 600; }
    .section-inner { max-width: 1120px; margin: 0 auto; }
    .section-label {
      display: inline-block; background: linear-gradient(135deg, #5b3fa5, #7c5cbf); color: #fff;
      padding: 6px 14px; border-radius: 999px; font-size: 11px; font-weight: 800; letter-spacing: 1.4px;
      text-transform: uppercase; margin-bottom: 12px;
    }
    .section-title { font-size: clamp(24px, 3.8vw, 36px); font-weight: 900; margin: 0 0 10px; letter-spacing: -0.6px; }
    .section-sub { font-size: 16px; color: rgba(255,255,255,0.72); margin: 0 0 34px; max-width: 720px; }
    .pain-section, .cmp-section, .plans-strip, .proof-section, .hub-links-section { padding: 68px 24px; }
    .pain-section { background: #fff; color: var(--ink); }
    .pain-section .section-sub { color: var(--muted); }
    .pain-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .pain-card { background: var(--lavender-soft); border: 1.5px solid #e5defc; border-radius: 18px; padding: 24px; }
    .pain-card h3 { margin: 0 0 8px; font-size: 17px; font-weight: 800; color: var(--ink); }
    .pain-card p { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.65; }
    .roi-callout {
      margin-top: 28px;
      background: linear-gradient(135deg, #ecfdf5, #f0fdf4);
      border: 1.5px solid #a7f3d0;
      border-radius: 18px;
      padding: 24px 28px;
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 24px;
      align-items: center;
    }
    .roi-callout h3 { margin: 0 0 8px; font-size: 20px; font-weight: 900; color: #065f46; }
    .roi-callout p { margin: 0; font-size: 14.5px; color: #047857; line-height: 1.65; }
    .offers-box { background: #fff; border: 1px solid #d1fae5; border-radius: 14px; padding: 16px 20px; }
    .offers-box h4 { margin: 0 0 8px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #065f46; }
    .offers-box ul { margin: 0; padding-left: 18px; font-size: 13.5px; color: #1e293b; line-height: 1.7; }
    @media (max-width: 820px) { .pain-grid, .roi-callout { grid-template-columns: 1fr; } }
    .cmp-section { background: #141029; border-top: 1px solid rgba(255,255,255,0.08); border-bottom: 1px solid rgba(255,255,255,0.08); }
    .cmp-table-wrap { overflow-x: auto; border-radius: 18px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.03); }
    .cmp-table { width: 100%; border-collapse: collapse; min-width: 720px; text-align: left; font-size: 13.5px; }
    .cmp-table th { padding: 15px 16px; background: rgba(91,63,165,0.28); color: #e9d5ff; font-weight: 800; border-bottom: 1px solid rgba(255,255,255,0.12); }
    .cmp-table td { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.84); }
    .cmp-table tr.cmp-us { background: rgba(16,185,129,0.12); }
    .cmp-table tr.cmp-us td { color: #fff; font-weight: 600; }
    .tag-good { color: #6ee7b7; font-weight: 800; }
    .tag-bad { color: #fca5a5; font-weight: 700; }
    .cmp-source-note { margin: 14px 4px 0; font-size: 12.5px; line-height: 1.55; color: rgba(255,255,255,0.8); text-align: left; }
    .cmp-source-note a { color: #c4b5fd; font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
    .cmp-source-note a:hover { color: #e9d5ff; }
    .proof-section { background: #fff; color: var(--ink); }
    .proof-section .section-sub { color: var(--muted); }
    .proof-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
    .proof-card {
      display: flex; flex-direction: column; text-decoration: none;
      background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 20px;
      transition: transform 0.16s, border-color 0.16s, box-shadow 0.16s;
    }
    .proof-card:hover { transform: translateY(-2px); border-color: #7c5cbf; box-shadow: 0 12px 26px rgba(91,63,165,0.1); }
    .proof-meta { font-size: 12px; font-weight: 700; color: #5b3fa5; margin-bottom: 6px; }
    .proof-name { font-size: 18px; font-weight: 900; color: var(--ink); margin-bottom: 8px; }
    .proof-offer { display: inline-block; width: fit-content; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; border-radius: 999px; font-size: 12.5px; font-weight: 800; padding: 4px 12px; margin-bottom: 14px; }
    .proof-link { margin-top: auto; font-size: 13px; font-weight: 700; color: #5b3fa5; }
    .empty-proof-box { background: var(--lavender-soft); border: 1.5px solid #ddd6fe; border-radius: 20px; padding: 36px; text-align: center; }
    .empty-proof-box h3 { margin: 0 0 8px; font-size: 22px; color: var(--ink); }
    .empty-proof-box p { margin: 0 0 20px; color: var(--muted); }
    @media (max-width: 820px) { .proof-grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 540px) { .proof-grid { grid-template-columns: 1fr; } }
    .plans-strip { background: #141029; }
    .plans-3col { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .plan-card { background: rgba(255,255,255,0.04); border: 1.5px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 26px; display: flex; flex-direction: column; position: relative; }
    .plan-card.featured { background: rgba(91,63,165,0.22); border-color: #a78bfa; }
    .plan-badge { position: absolute; top: -12px; right: 20px; background: #10b981; color: #fff; font-size: 11px; font-weight: 800; padding: 4px 12px; border-radius: 999px; }
    .plan-name { font-size: 20px; font-weight: 900; margin-bottom: 6px; }
    .plan-price { font-size: 36px; font-weight: 900; color: #fff; }
    .plan-price span { font-size: 15px; font-weight: 600; color: rgba(255,255,255,0.65); }
    .plan-cap { font-size: 13px; color: #c4b5fd; font-weight: 700; margin: 6px 0 16px; }
    .plan-card ul { margin: 0 0 22px; padding-left: 18px; font-size: 13.5px; color: rgba(255,255,255,0.84); line-height: 1.65; flex: 1; }
    .plan-btn { display: block; text-align: center; text-decoration: none; padding: 13px 16px; border-radius: 12px; font-weight: 800; font-size: 14px; background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2); }
    .plan-btn.primary { background: linear-gradient(135deg, #10b981, #059669); border-color: transparent; }
    @media (max-width: 820px) { .plans-3col { grid-template-columns: 1fr; } }
    .slot-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 24px; }
    .slot-box { background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 22px; }
    .slot-box h3 { margin: 0 0 12px; font-size: 16px; font-weight: 800; color: var(--ink); }
    .slot-pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .slot-pill { font-size: 12.5px; font-weight: 700; padding: 6px 12px; border-radius: 999px; text-decoration: none; }
    .slot-pill.live { background: #ede9fe; color: #5b3fa5; border: 1px solid #ddd6fe; }
    .slot-pill.open { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    @media (max-width: 720px) { .slot-grid { grid-template-columns: 1fr; } }
    .faq-section { background: var(--lavender-soft); color: var(--ink); padding: 68px 24px; }
    .faq-wrap { max-width: 840px; margin: 0 auto; }
    .faq-list { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
    .faq-list details { background: #fff; border: 1.5px solid #e5defc; border-radius: 16px; overflow: hidden; }
    .faq-list summary { padding: 18px 22px; font-size: 15.5px; font-weight: 800; color: var(--ink); cursor: pointer; }
    .faq-answer { padding: 0 22px 18px; font-size: 14px; color: #475569; line-height: 1.7; }
    .hub-links-section { background: #130f26; border-top: 1px solid rgba(255,255,255,0.08); }
    .hub-chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
    .hub-chips a { font-size: 13px; font-weight: 600; color: #ddd6fe; text-decoration: none; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); padding: 7px 14px; border-radius: 999px; }
    .hub-chips a:hover { background: rgba(167,139,250,0.22); color: #fff; }
    .site-footer { background: #0a0818; border-top: 1px solid rgba(255,255,255,0.08); padding: 34px 24px; }
    .footer-inner { max-width: 1140px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; }
    .footer-links { display: flex; flex-wrap: wrap; gap: 18px; }
    .footer-links a { font-size: 13px; color: rgba(255,255,255,0.58); text-decoration: none; }
    .footer-links a:hover { color: #fff; }
    .footer-copy { width: 100%; text-align: center; font-size: 12px; color: rgba(255,255,255,0.36); margin-top: 8px; }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="nav-inner">
      <a class="nav-brand" href="/merchants" aria-label="Perkfinity for Businesses">
        <img src="/assets/Perkfinity-Logo.png" alt="Perkfinity" />
        <span class="nav-brand-label">For Businesses</span>
      </a>
      <nav class="nav-links" aria-label="Business navigation">
        <a href="/merchants" class="hide-sm">Overview</a>
        <a href="#compare" class="hide-sm">Compare Costs</a>
        <a href="#pricing" class="hide-sm">Pricing</a>
        <a href="#faq" class="hide-sm">FAQ</a>
        <a href="/login" class="hide-sm">Sign In</a>
        <a href="/apply" class="nav-cta">Apply Now →</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-eyebrow">${escapeHtml(heroEyebrow)}</div>
        <h1>${heroH1Html}</h1>
        <p class="hero-sub">${escapeHtml(heroSub)}</p>
        <div class="hero-btns">
          <a href="${escapeHtml(heroCtaHref)}" class="btn-primary">${escapeHtml(heroCtaLabel)}</a>
          <a href="#pricing" class="btn-ghost">Compare $149 / $299 / $499 Plans</a>
        </div>
        <div class="trust-strip">
          <span>✓ 0% Commission Forever</span>
          <span>·</span>
          <span>✓ Zero POS Hardware</span>
          <span>·</span>
          <span>✓ Indexed Google &amp; AI SEO Page</span>
          <span>·</span>
          <span>✓ Zero Consumer PII Risk</span>
        </div>
      </div>
    </section>

    ${bodyHtml}

    <section class="hub-links-section" aria-label="Explore All Business Industries">
      <div class="section-inner">
        <div class="section-label">Explore By Industry</div>
        <h2 class="section-title" style="font-size:24px;">Perkfinity works across 13 local &amp; online business verticals</h2>
        <div class="hub-chips">
          ${navIndustriesLinks}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <strong style="color:#c4b5fd;">Perkfinity for Businesses</strong>
      <nav class="footer-links" aria-label="Footer navigation">
        <a href="/merchants">Business Overview</a>
        <a href="/get-started">Get Started</a>
        <a href="/apply">Apply</a>
        <a href="/enterprise">Enterprise (5+ Locations)</a>
        <a href="/localperks">Local Deals Directory</a>
        <a href="/locations">Locations</a>
        <a href="/faq#businesses">FAQ</a>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-use">Terms of Use</a>
      </nav>
      <div class="footer-copy">© 2026 Perkfinity® · perkfinity.net · by Safe Box Financial Technologies and Education LLC</div>
    </div>
  </footer>
</body>
</html>`;
}

function buildIndustryPageHtml(industrySlug, localMerchants = [], onlineMerchants = []) {
  const ind = getIndustryBySlug(industrySlug);
  if (!ind) return null;

  const all = dedupeMerchants(localMerchants, onlineMerchants);
  const matching = all.filter(m => matchMerchantToIndustrySlug(m) === ind.slug);

  const canonicalUrl = `https://www.perkfinity.net/for/${ind.slug}`;
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Perkfinity', item: 'https://www.perkfinity.net/' },
          { '@type': 'ListItem', position: 2, name: 'For Businesses', item: 'https://www.perkfinity.net/merchants' },
          { '@type': 'ListItem', position: 3, name: ind.name, item: canonicalUrl }
        ]
      },
      {
        '@type': 'Service',
        name: `Perkfinity for ${ind.shortName}`,
        serviceType: ind.serviceType,
        url: canonicalUrl,
        provider: {
          '@type': 'Organization',
          name: 'Perkfinity',
          legalName: 'Safe Box Financial Technologies and Education LLC',
          url: 'https://www.perkfinity.net'
        },
        description: ind.metaDescription,
        offers: {
          '@type': 'Offer',
          name: 'Starter Plan',
          price: '149.00',
          priceCurrency: 'USD',
          url: 'https://www.perkfinity.net/apply?tier=online_starter&cycle=monthly'
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: ind.faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      },
      ...(matching.length > 0 ? [{
        '@type': 'ItemList',
        name: `Participating ${ind.shortName} Businesses on Perkfinity`,
        url: canonicalUrl,
        numberOfItems: Math.min(matching.length, 12),
        itemListElement: matching.slice(0, 12).map((m, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'LocalBusiness',
            name: m.business_name || m.merchant_name,
            url: `https://www.perkfinity.net/store/${m.slug || slugify(m.business_name || m.merchant_name)}`
          }
        }))
      }] : [])
    ]
  };

  const bodyHtml = `
    <section class="pain-section">
      <div class="section-inner">
        <div class="section-label">Built for ${escapeHtml(ind.shortName)}</div>
        <h2 class="section-title">Solve the biggest growth bottlenecks for ${escapeHtml(ind.shortName)}</h2>
        <p class="section-sub">Stop renting clicks from ad platforms or giving away 30%–50% commissions on your best customers.</p>
        <div class="pain-grid">
          ${ind.painPoints.map(p => `
            <div class="pain-card">
              <h3>${escapeHtml(p.title)}</h3>
              <p>${escapeHtml(p.desc)}</p>
            </div>
          `).join('\n')}
        </div>
        <div class="roi-callout">
          <div>
            <h3>📈 ${escapeHtml(ind.roiMath.headline)}</h3>
            <p>${escapeHtml(ind.roiMath.detail)}</p>
          </div>
          <div class="offers-box">
            <h4>Proven Welcome Perks</h4>
            <ul>
              ${ind.sampleOffers.map(o => `<li>${escapeHtml(o)}</li>`).join('\n')}
            </ul>
          </div>
        </div>
      </div>
    </section>

    ${renderComparisonTableHtml(ind.shortName)}

    ${renderProofGridHtml(
      matching,
      `${ind.shortName} Already Featured on Perkfinity`,
      matching.length > 0
        ? `See how real ${ind.shortName.toLowerCase()} businesses showcase their Welcome Offers and indexed store pages on Perkfinity.`
        : `Join early as a featured ${ind.shortName.toLowerCase()} partner on Perkfinity.`
    )}

    ${renderPricingStripHtml()}

    ${renderFaqAccordionHtml(ind.faqs, `${ind.shortName} FAQ`)}
  `;

  return renderShellHtml({
    title: ind.metaTitle,
    description: ind.metaDescription,
    canonicalUrl,
    noindex: false,
    schemaGraph,
    heroEyebrow: `${ind.icon} Perkfinity for ${ind.name}`,
    heroH1Html: escapeHtml(ind.heroTitle),
    heroSub: ind.heroSub,
    bodyHtml
  });
}

module.exports = async function handler(req, res) {
  try {
    const q = req.query || {};
    const urlStr = req.url || '';

    let mode = q.mode || '';
    let industry = q.industry || '';

    if (!mode) {
      const comboMatch = urlStr.match(/\/for\/([^/?#]+)\/([^/?#]+)/);
      const indMatch = urlStr.match(/\/for\/([^/?#]+)/);
      const cityMatch = urlStr.match(/\/merchants\/([^/?#]+)/);
      if (comboMatch) {
        const targetInd = slugifyBasic(decodeURIComponent(comboMatch[1]));
        const dest = getIndustryBySlug(targetInd) ? `https://www.perkfinity.net/for/${targetInd}` : 'https://www.perkfinity.net/merchants';
        res.writeHead(308, { Location: dest });
        return res.end();
      } else if (cityMatch) {
        res.writeHead(308, { Location: 'https://www.perkfinity.net/merchants' });
        return res.end();
      } else if (indMatch) {
        mode = 'industry';
        industry = decodeURIComponent(indMatch[1]);
      }
    }

    const cleanInd = slugifyBasic(industry);
    if (mode === 'combo') {
      const dest = getIndustryBySlug(cleanInd) ? `https://www.perkfinity.net/for/${cleanInd}` : 'https://www.perkfinity.net/merchants';
      res.writeHead(308, { Location: dest });
      return res.end();
    }
    if (mode === 'city' || !cleanInd || /[\${}]/.test(industry)) {
      res.writeHead(308, { Location: 'https://www.perkfinity.net/merchants' });
      return res.end();
    }

    const [localMerchants, onlineMerchants] = await Promise.all([
      fetchMerchants().catch(() => []),
      fetchOnlineMerchants().catch(() => [])
    ]);

    const html = buildIndustryPageHtml(cleanInd, localMerchants, onlineMerchants);
    if (!html) {
      res.writeHead(308, { Location: 'https://www.perkfinity.net/merchants' });
      return res.end();
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('SSR b2b-seo-page error:', err);
    res.writeHead(302, { Location: '/merchants' });
    return res.end();
  }
};

module.exports.buildIndustryPageHtml = buildIndustryPageHtml;
