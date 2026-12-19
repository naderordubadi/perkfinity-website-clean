// merchant-modals.js
// Shared UI logic for rendering merchant popups (both small Carousel popups and large VIP Business Cards)
// Requires QRCode.js to be loaded on the page window (https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js)

window.buildAttributedUrl = function(rawUrl, medium = 'web_referral', campaign = 'merchant_directory') {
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
};

window.getAttributionBackendUrl = function() {
  if (typeof PerkfinityConfig !== 'undefined' && PerkfinityConfig.BACKEND_URL) return PerkfinityConfig.BACKEND_URL;
  if (typeof API_BASE_URL !== 'undefined') return API_BASE_URL;
  if (typeof BACKEND !== 'undefined') return BACKEND;
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return 'http://localhost:3001';
  }
  return 'https://perkfinity-backend.vercel.app';
};

window.trackOutboundClick = function(merchantId, actionType, targetUrl, source = 'web_localperks', platform = 'web') {
  if (!merchantId || !actionType) return;
  const payload = JSON.stringify({
    merchant_id: merchantId,
    platform: platform,
    source: source,
    action_type: actionType,
    target_url: targetUrl || null
  });

  const apiUrl = window.getAttributionBackendUrl() + '/api/v1/analytics/outbound-click';

  if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
    const blob = new Blob([payload], { type: 'application/json' });
    navigator.sendBeacon(apiUrl, blob);
  } else {
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  }
};

window.getWebAttributionSource = function() {
  if (typeof window === 'undefined' || !window.location) return 'web_localperks';
  const p = window.location.pathname || '';
  if (p.startsWith('/deals/')) return 'web_deals_city';
  if (p.startsWith('/codes')) return 'web_codes';
  if (p.startsWith('/store/')) return 'web_store_page';
  return 'web_localperks';
};

window.slugifyStoreFallback = function(str) {
  return String(str || '').toLowerCase().trim().replace(/['']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
};

window.buildStoreShareUrl = function(merchant) {
  if (!merchant) return 'https://www.perkfinity.net/localperks';
  const slug = (merchant.slug || '').trim();
  if (slug) {
    return 'https://www.perkfinity.net/store/' + encodeURIComponent(slug) + '?ref=share';
  }
  const fallbackSlug = window.slugifyStoreFallback(merchant.business_name || merchant.merchant_name || '');
  if (fallbackSlug) {
    return 'https://www.perkfinity.net/store/' + encodeURIComponent(fallbackSlug) + '?ref=share';
  }
  const code = (merchant.qr_public_code || merchant.qr_code || '').trim();
  if (code) {
    return 'https://www.perkfinity.net/join/' + encodeURIComponent(code) + '?ref=share';
  }
  return 'https://www.perkfinity.net/localperks';
};

window.shareStoreOfferFromBtn = function(btnEl) {
  if (!btnEl || !btnEl.dataset) return;
  const merchant = {
    id: btnEl.dataset.merchantId || '',
    slug: btnEl.dataset.slug || '',
    qr_public_code: btnEl.dataset.qr || '',
    business_name: btnEl.dataset.storeName || 'this business',
    welcome_offer_text: btnEl.dataset.offer || 'Exclusive Member Offer'
  };
  const src = btnEl.dataset.source || window.getWebAttributionSource();
  window.toggleWebShareDrawer(merchant, btnEl, src);
};

window.copyTextSafe = async function(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch (e) {}
  return false;
};

window.toggleWebShareDrawer = function(merchant, btnEl, sourceContext) {
  if (!merchant || !btnEl) return;

  // Toggle closed if already open right beneath this button
  const nextEl = btnEl.nextElementSibling;
  if (nextEl && nextEl.classList && nextEl.classList.contains('pf-web-share-drawer')) {
    nextEl.remove();
    return;
  }

  const storeName = (merchant.business_name || merchant.merchant_name || 'this business').trim();
  const offerTitle = (merchant.welcome_offer_text || merchant.latest_offer_title || merchant.discount || 'Exclusive Member Offer').trim();
  const shareUrl = window.buildStoreShareUrl(merchant);
  const subjectLine = storeName + ' on Perkfinity — ' + offerTitle;
  const shareTextOnly = 'Check out ' + storeName + ' on Perkfinity — "' + offerTitle + '"';
  const fullCopyText = shareTextOnly + ': ' + shareUrl;
  const emailBody = shareTextOnly + ':\r\n' + shareUrl;
  const mailtoUrl = 'mailto:?subject=' + encodeURIComponent(subjectLine) + '&body=' + encodeURIComponent(emailBody);
  const src = sourceContext || window.getWebAttributionSource();

  const drawer = document.createElement('div');
  drawer.className = 'pf-web-share-drawer';
  const hasBottomMargin = btnEl.style && btnEl.style.marginBottom && btnEl.style.marginBottom !== '0px';
  drawer.style.cssText = 'display:flex; gap:8px; width:100%; flex-wrap:wrap; margin-top:' + (hasBottomMargin ? '-10px' : '2px') + '; margin-bottom:' + (hasBottomMargin ? '16px' : '4px') + ';';

  const pillCss = 'flex:1; min-width:105px; padding:10px 12px; background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:10px; color:#1E293B; font-size:13px; font-weight:700; font-family:inherit; text-decoration:none; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;';

  // 1. Email button (guarantees pre-filled Subject line in Apple Mail / Gmail / Outlook!)
  const emailLink = document.createElement('a');
  emailLink.href = mailtoUrl;
  emailLink.style.cssText = pillCss;
  emailLink.innerHTML = '✉️ <span>Email</span>';
  emailLink.onmouseenter = function() { emailLink.style.borderColor = '#8B5CF6'; emailLink.style.background = '#FAF5FF'; };
  emailLink.onmouseleave = function() { emailLink.style.borderColor = '#CBD5E1'; emailLink.style.background = '#FFFFFF'; };
  emailLink.onclick = function() {
    if (merchant.id && typeof window.trackOutboundClick === 'function') {
      window.trackOutboundClick(merchant.id, 'friend_share', shareUrl, src, 'web');
    }
    setTimeout(function() { if (drawer.parentNode) drawer.remove(); }, 150);
  };
  drawer.appendChild(emailLink);

  // 2. Copy Link button
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.style.cssText = pillCss;
  copyBtn.innerHTML = '🔗 <span>Copy Link</span>';
  copyBtn.onmouseenter = function() { copyBtn.style.borderColor = '#8B5CF6'; copyBtn.style.background = '#FAF5FF'; };
  copyBtn.onmouseleave = function() { copyBtn.style.borderColor = '#CBD5E1'; copyBtn.style.background = '#FFFFFF'; };
  copyBtn.onclick = async function() {
    const copied = await window.copyTextSafe(fullCopyText);
    if (copied) {
      if (merchant.id && typeof window.trackOutboundClick === 'function') {
        window.trackOutboundClick(merchant.id, 'friend_share', shareUrl, src, 'web');
      }
      if (drawer.parentNode) drawer.remove();
      const labelSpan = btnEl.querySelector('.pf-share-btn-label');
      if (labelSpan) {
        const orig = labelSpan.textContent;
        labelSpan.textContent = '✓ Offer Link Copied!';
        setTimeout(function() { labelSpan.textContent = orig; }, 2500);
      }
    }
  };
  drawer.appendChild(copyBtn);

  // 3. System Share Sheet (Messages, AirDrop, WhatsApp) when supported by browser
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.style.cssText = pillCss;
    moreBtn.innerHTML = '💬 <span>Text / More</span>';
    moreBtn.onmouseenter = function() { moreBtn.style.borderColor = '#8B5CF6'; moreBtn.style.background = '#FAF5FF'; };
    moreBtn.onmouseleave = function() { moreBtn.style.borderColor = '#CBD5E1'; moreBtn.style.background = '#FFFFFF'; };
    moreBtn.onclick = async function() {
      try {
        await navigator.share({
          title: subjectLine,
          text: shareTextOnly,
          url: shareUrl
        });
        if (merchant.id && typeof window.trackOutboundClick === 'function') {
          window.trackOutboundClick(merchant.id, 'friend_share', shareUrl, src, 'web');
        }
      } catch (err) {
        // Ignore user cancel
      }
      if (drawer.parentNode) drawer.remove();
    };
    drawer.appendChild(moreBtn);
  }

  btnEl.insertAdjacentElement('afterend', drawer);
};

window.shareStoreOffer = window.toggleWebShareDrawer;

window.closeFullPageTakeover = function() {
  const modal = document.getElementById('fullpage-takeover-overlay');
  if (modal) modal.style.display = 'none';
  const fullMapActive = document.getElementById('web-map-panel')?.classList.contains('web-map-fullscreen');
  document.body.style.overflow = fullMapActive ? 'hidden' : '';
};

window.openFullPageTakeover = function(merchant, sourceContext) {
  let modal = document.getElementById('fullpage-takeover-overlay');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'fullpage-takeover-overlay';
    modal.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.85); z-index: 999999;
      display: flex; justify-content: center; align-items: center; padding: 20px;
      backdrop-filter: blur(8px); overflow-y: auto;
    `;
    modal.onclick = (e) => { if (e.target === modal) closeFullPageTakeover(); };
    document.body.appendChild(modal);
  }

  const baseSrc = sourceContext || window.getWebAttributionSource();
  const vipSource = baseSrc.startsWith('web_deals_city') ? 'web_deals_city_vip' : 'web_vip_takeover';

  // Telemetry: record VIP takeover view
  if (merchant.id) {
    window.trackOutboundClick(merchant.id, 'vip_takeover', null, vipSource, 'web');
  }

  const isHybrid = merchant.business_presence === 'hybrid';
  const isOnlineOnly = merchant.business_presence === 'online';
  
  const getReviewSocialBtnLabel = window.getReviewSocialBtnLabel || function(url, ratingPlatform, ratingScore, isCompact = false) {
    if (!url && !ratingPlatform) return isCompact ? '⭐ Reviews' : '⭐ View Reviews';
    const u = (url || '').toLowerCase();
    if (u.includes('instagram.com') || u.includes('instagr.am')) return '📸 Follow on Instagram';
    if (u.includes('facebook.com') || u.includes('fb.me') || u.includes('fb.com')) return '👍 Follow on Facebook';
    if (u.includes('tiktok.com')) return '🎵 Follow on TikTok';
    if (u.includes('twitter.com') || u.includes('x.com')) return '𝕏 Follow on X';
    if (u.includes('youtube.com') || u.includes('youtu.be')) return '▶️ Watch on YouTube';
    if (u.includes('linkedin.com')) return '💼 Connect on LinkedIn';
    if (u.includes('pinterest.com') || u.includes('pin.it')) return '📌 Follow on Pinterest';
    if (u.includes('threads.net')) return '🧵 Follow on Threads';
    if (u.includes('nextdoor.com')) return '🏡 View on Nextdoor';
    if (u.includes('bbb.org')) return '🛡️ View BBB Profile';
    if (u.includes('tripadvisor.com')) return isCompact ? '⭐ TripAdvisor Reviews' : '⭐ View TripAdvisor Reviews';
    if (u.includes('trustpilot.com')) return isCompact ? '⭐ Trustpilot Reviews' : '⭐ View Trustpilot Reviews';
    if (u.includes('yelp.com') || ratingPlatform === 'Yelp') return isCompact ? '⭐ Yelp Reviews' : '⭐ View Yelp Reviews';
    if (u.includes('google.com') || u.includes('g.page') || u.includes('maps.app.goo.gl') || ratingPlatform === 'Google') return isCompact ? '⭐ Google Reviews' : '⭐ View Google Reviews';
    if (ratingPlatform && ratingScore) return `⭐ View ${ratingPlatform} Reviews`;
    return isCompact ? '🔗 Visit Social Page' : '🔗 View Reviews / Social Page';
  };
  window.getReviewSocialBtnLabel = getReviewSocialBtnLabel;

  const reviewBtnLabel = getReviewSocialBtnLabel(merchant.review_url, merchant.rating_platform, merchant.rating_score, false);
  const attributedOrderUrl = window.buildAttributedUrl(merchant.order_url, vipSource, 'order_booking');
  const attributedReviewUrl = window.buildAttributedUrl(merchant.review_url, vipSource, 'review_social');
  const attributedWebsiteUrl = window.buildAttributedUrl(merchant.website, vipSource, 'official_website');

  const orderBtn = merchant.order_url ? `<a href="${attributedOrderUrl}" target="_blank" onclick="window.trackOutboundClick('${merchant.id}', 'order', '${attributedOrderUrl}', '${vipSource}')" style="background:#16A34A; color:#fff; padding:12px 20px; border-radius:10px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box;">🛒 Order / Book Now</a>` : '';
  const reviewBtn = merchant.review_url ? `<a href="${attributedReviewUrl}" target="_blank" onclick="window.trackOutboundClick('${merchant.id}', 'review_social', '${attributedReviewUrl}', '${vipSource}')" style="background:#3B82F6; color:#fff; padding:12px 20px; border-radius:10px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box;">${reviewBtnLabel}</a>` : '';
  const websiteBtn = merchant.website ? `<a href="${attributedWebsiteUrl}" target="_blank" onclick="window.trackOutboundClick('${merchant.id}', 'website', '${attributedWebsiteUrl}', '${vipSource}')" style="background:#64748B; color:#fff; padding:12px 20px; border-radius:10px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box;">🌐 Official Website</a>` : '';
  const phoneBtn = merchant.public_phone ? `<a href="tel:${merchant.public_phone.replace(/\D/g, '')}" onclick="window.trackOutboundClick('${merchant.id}', 'phone', 'tel:${merchant.public_phone}', '${vipSource}')" style="background:#0D9488; color:#fff; padding:12px 20px; border-radius:10px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box;">📞 Call Business</a>` : '';
  const emailBtn = merchant.public_email ? `<a href="mailto:${merchant.public_email}" onclick="window.trackOutboundClick('${merchant.id}', 'email', 'mailto:${merchant.public_email}', '${vipSource}')" style="background:#4F46E5; color:#fff; padding:12px 20px; border-radius:10px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box;">✉️ Email Business</a>` : '';

  const streetAddr = merchant.address_line1 || merchant.address || '';
  const isMobileBiz = merchant.business_presence === 'mobile' || streetAddr === 'Mobile Business';
  const fullAddr = [streetAddr, merchant.city, merchant.state, merchant.zip_code || merchant.postal_code].filter(Boolean).join(', ');
  const mapsDirectionsUrl = fullAddr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}` : '';
  const mapHtml = (fullAddr && merchant.business_presence !== 'online' && !isMobileBiz) ? `
    <div style="border-radius:12px; overflow:hidden; border:1px solid #E2E8F0; height:180px; margin-top:8px;">
      <iframe width="100%" height="180" frameborder="0" style="border:0" src="https://maps.google.com/maps?q=${encodeURIComponent(fullAddr)}&t=&z=14&ie=UTF8&iwloc=&output=embed" allowfullscreen></iframe>
    </div>
    <div style="font-size:12px; margin-top:6px; font-weight:600;">
      <a href="${mapsDirectionsUrl}" target="_blank" rel="noopener nofollow" onclick="window.trackOutboundClick('${merchant.id}', 'map_directions', '${mapsDirectionsUrl}', '${vipSource}')" style="color:#5B3FA5; text-decoration:underline;">📍 ${fullAddr} · Get Directions ↗</a>
    </div>
  ` : (merchant.business_presence === 'online' ? `<div style="background:#F1F5F9; border-radius:12px; padding:16px; text-align:center; color:#64748B; font-weight:600; font-size:13px;">🌐 Online Store — Available Nationwide</div>` : `<div style="background:#F1F5F9; border-radius:12px; padding:16px; text-align:center; color:#64748B; font-weight:600; font-size:13px;">📍 ${fullAddr || 'Contact business for location details'}</div>`);

  const businessName = merchant.business_name || merchant.merchant_name || 'Brand';
  const offerTitleForShare = merchant.welcome_offer_text || merchant.latest_offer_title || 'Exclusive Member Offer';
  const escAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const shareSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;
  const vipShareBtn = `<button type="button" data-merchant-id="${escAttr(merchant.id || '')}" data-slug="${escAttr(merchant.slug || '')}" data-qr="${escAttr(merchant.qr_public_code || '')}" data-store-name="${escAttr(businessName)}" data-offer="${escAttr(offerTitleForShare)}" data-source="${escAttr(vipSource)}" onclick="window.shareStoreOfferFromBtn(this)" style="background:#F5F3FF; color:#5B21B6; border:1.5px solid #C4B5FD; padding:12px 20px; border-radius:10px; font-weight:700; font-size:14px; font-family:inherit; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px; width:100%; box-sizing:border-box; transition:background 0.15s;">${shareSvg}<span class="pf-share-btn-label">Share This Offer with Friends</span></button>`;
  const logoUrl = merchant.logo_url || 'https://perkfinity-backend.vercel.app/uploads/placeholder.jpg';
  
  modal.innerHTML = `
    <div style="background:#fff; border-radius:20px; max-width:960px; width:100%; max-height:90vh; overflow-y:auto; box-shadow:0 25px 50px -12px rgba(0,0,0,0.25); position:relative; display:grid; grid-template-columns: 1fr 340px; gap:0;">
      
          <button onclick="closeFullPageTakeover()" style="position:absolute; top:16px; right:16px; background:rgba(15,23,42,0.7); color:#fff; border:none; width:36px; height:36px; border-radius:50%; font-size:18px; cursor:pointer; z-index:10; display:flex; align-items:center; justify-content:center;">✕</button>

          <!-- Left Main Column -->
          <div style="padding:32px; border-right:1px solid #F1F5F9;">
            <div style="position:relative; width:100%; margin-bottom:20px; border-radius:14px; overflow:hidden;">
              <div style="position:absolute; top:12px; left:12px; z-index:5;">
                <span style="background:rgba(0,0,0,0.55); color:rgba(255,255,255,0.92); border:1px solid rgba(255,255,255,0.2); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); padding:3px 10px; border-radius:12px; font-size:11px; font-weight:600; letter-spacing:0.2px; display:inline-block; box-shadow:0 2px 8px rgba(0,0,0,0.25);">Sponsored</span>
              </div>
              ${merchant.promo_banner_url || merchant.cover_photo_url ? `<img src="${merchant.promo_banner_url || merchant.cover_photo_url}" style="width:100%; height:260px; object-fit:cover; display:block;" alt="Banner" onerror="this.style.display='none';">` : `<div style="width:100%; height:200px; background:linear-gradient(135deg, #311C87 0%, #1E1B4B 100%); display:flex; align-items:center; justify-content:center; padding:16px;">${merchant.logo_url ? `<img src="${merchant.logo_url}" style="max-height:80px; max-width:80%; object-fit:contain;" alt="">` : `<span style="font-size:24px; font-weight:800; color:#FFFFFF; text-align:center;">${merchant.business_name || merchant.merchant_name || 'Brand'}</span>`}</div>`}
            </div>
            
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px; flex-wrap:wrap;">
              <h2 style="margin:0; font-size:24px; font-weight:800; color:#1E293B;">${(merchant.business_name || merchant.merchant_name || 'Brand')}</h2>
              ${(merchant.rating_platform && merchant.rating_score) ? `<div style="background:#FFF7ED; color:#EA580C; font-weight:800; font-size:13px; padding:6px 12px; border-radius:20px; display:inline-flex; align-items:center; gap:6px;">⭐ ${merchant.rating_score} ${merchant.rating_platform}</div>` : ''}
            </div>

            ${merchant.promo_description ? `
              <div style="background:#F8FAFC; border-left:4px solid #8B5CF6; border-radius:8px; padding:16px; margin:20px 0; font-size:14px; color:#334155; line-height:1.6; max-height:350px; overflow-y:auto; word-break:break-word;">
                <strong style="color:#311C87; display:block; margin-bottom:6px; font-size:14.5px;">📝 About this Business & Promotion:</strong>
                ${merchant.promo_description.replace(/\n/g, '<br>')}
              </div>
            ` : ''}

            <div style="margin-top:24px; background:#F8F6FF; border:1.5px solid #E9D5FF; border-radius:14px; padding:20px;">
              <div style="font-size:12px; font-weight:800; color:#8B5CF6; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">🏷️ Exclusive Member Perk</div>
              <h3 style="margin:0 0 8px; font-size:18px; font-weight:800; color:#311C87;">${merchant.welcome_offer_text || merchant.latest_offer_title || 'Exclusive member perk'}</h3>
              <p style="margin:0; font-size:13.5px; color:#64748B;">Scan the QR code to open/download Perkfinity and claim this offer!</p>
            </div>
          </div>

          <!-- Right Sidebar Column -->
          <div style="padding:32px; background:#FAFAFA; border-top-right-radius:20px; border-bottom-right-radius:20px; display:flex; flex-direction:column; gap:20px;">
            <!-- Standard QR Code Section -->
            <div style="background:#fff; border:1px solid #E2E8F0; border-radius:16px; padding:18px; text-align:center; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
              <div id="fullpage-qr" style="width:180px; height:180px; margin:0 auto;"></div>
              <a href="https://perkfinity.net/join/${merchant.qr_public_code}" target="_blank" style="display:block; margin-top:8px; font-size:11px; color:#3B82F6; font-weight:700; word-break:break-all; margin-bottom:14px;">https://perkfinity.net/join/${merchant.qr_public_code}</a>
              
              <div style="display:flex; flex-direction:column; gap:10px; text-align:left; margin-bottom:12px;">
                <div style="background:#FFFBEB; border:1.5px solid #FDE68A; border-radius:10px; padding:10px 12px;">
                  <div style="font-size:11px; font-weight:900; color:#B45309; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">📱 DON'T HAVE THE APP?</div>
                  <p style="margin:0; font-size:11.5px; font-weight:700; color:#78350F; line-height:1.4;">${isOnlineOnly ? 'Scan QR with camera → Download Perkfinity → Join brand → Reveal code for online.' : 'Scan QR with camera → Download Perkfinity → Join store → Scan in-store, or reveal code for online.'}</p>
                </div>
                <div style="background:#F0FDF4; border:1.5px solid #BBF7D0; border-radius:10px; padding:10px 12px;">
                  <div style="font-size:11px; font-weight:900; color:#15803D; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">✅ ALREADY HAVE THE APP?</div>
                  <p style="margin:0; font-size:11.5px; font-weight:700; color:#166534; line-height:1.4;">${isOnlineOnly ? 'Open Perkfinity → Tap <strong>Scan</strong> → Join brand → Reveal code for online.' : 'Open Perkfinity → Tap <strong>Scan</strong> → Join store → Scan again in-store, or reveal code for online.'}</p>
                </div>
              </div>

              <p style="font-size:11px; color:#94A3B8; font-weight:700; text-align:center; line-height:1.4; margin:0; border-top:1px solid #F1F5F9; padding-top:10px;">
                By joining, you agree to our <a href="/terms-of-use" target="_blank" style="color:#5B3FA5;">Terms of Use</a> &amp;
                <a href="/privacy-policy" target="_blank" style="color:#5B3FA5;">Privacy Policy</a>.
              </p>
            </div>

            <!-- Action Links -->
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${vipShareBtn}
              ${orderBtn}
              ${reviewBtn}
              ${websiteBtn}
              ${phoneBtn}
              ${emailBtn}
            </div>

            <!-- Location Map Embed -->
            <div>
              <div style="font-weight:700; font-size:13.5px; color:#1E293B; margin-bottom:6px;">📍 Where To Redeem</div>
              ${mapHtml}
              
            </div>
          </div>
        </div>

  `;
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  const joinUrl = `https://perkfinity.net/join/${merchant.qr_public_code}`;
  const qrEl = modal.querySelector('#fullpage-qr');
  if (typeof QRCode !== 'undefined') {
    QRCode.toCanvas(document.createElement('canvas'), joinUrl, { width: 180, margin: 0 }, (err, canvas) => {
      if (!err) { qrEl.innerHTML = ''; qrEl.appendChild(canvas); }
    });
  }
};

window.closePopup = function() {
  const modal = document.getElementById('reveal-popup-dynamic');
  if (modal) modal.style.display = 'none';
  const fullMapActive = document.getElementById('web-map-panel')?.classList.contains('web-map-fullscreen');
  document.body.style.overflow = fullMapActive ? 'hidden' : '';
};

window.openPopup = function(merchant, sourceContext) {
  const src = sourceContext || window.getWebAttributionSource();
  if (merchant.is_fullpage_sponsored && (!merchant.fullpage_sponsored_until || new Date(merchant.fullpage_sponsored_until) >= new Date())) {
    openFullPageTakeover(merchant, src);
    return;
  }

  let modal = document.getElementById('reveal-popup-dynamic');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'reveal-popup-dynamic';
    modal.className = 'popup-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.style.cssText = `
      position: fixed; inset: 0; background: rgba(15,23,42,0.6); z-index: 9999;
      display: none; align-items: center; padding: 20px; justify-content: center; backdrop-filter: blur(5px);
    `;
    modal.onclick = (e) => { if (e.target === modal) closePopup(); };
    document.body.appendChild(modal);
  }

  const businessName = merchant.business_name || merchant.merchant_name || 'Brand';
  const offerText = merchant.welcome_offer_text || 'Exclusive member perk';
  const isOnlineOnly = merchant.business_presence === 'online';
  const streetAddr = merchant.address_line1 || merchant.address || '';
  const isMobileBiz = merchant.business_presence === 'mobile' || streetAddr === 'Mobile Business';
  const fullAddr = [streetAddr, merchant.city, merchant.state, merchant.zip_code || merchant.postal_code].filter(Boolean).join(', ');
  const mapsDirectionsUrl = (!isOnlineOnly && !isMobileBiz && streetAddr && fullAddr)
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}`
    : '';
  const getCompactReviewLabel = function(url, ratingPlatform, ratingScore) {
    if (typeof window.getReviewSocialBtnLabel === 'function') {
      return window.getReviewSocialBtnLabel(url, ratingPlatform, ratingScore, true);
    }
    const u = (url || '').toLowerCase();
    if (u.includes('instagram.com') || u.includes('instagr.am')) return '📸 Instagram';
    if (u.includes('facebook.com') || u.includes('fb.me') || u.includes('fb.com')) return '👍 Facebook';
    if (u.includes('tiktok.com')) return '🎵 TikTok';
    if (u.includes('yelp.com') || ratingPlatform === 'Yelp') return '⭐ Yelp Reviews';
    if (u.includes('google.com') || u.includes('g.page') || u.includes('maps.app.goo.gl') || ratingPlatform === 'Google') return '⭐ Google Reviews';
    return '⭐ Reviews';
  };
  const attributedOrderUrl = merchant.order_url ? window.buildAttributedUrl(merchant.order_url, src, 'order_booking').replace(/'/g, '%27') : '';
  const attributedReviewUrl = merchant.review_url ? window.buildAttributedUrl(merchant.review_url, src, 'review_social').replace(/'/g, '%27') : '';
  const attributedWebsiteUrl = merchant.website ? window.buildAttributedUrl(merchant.website, src, 'official_website').replace(/'/g, '%27') : '';
  const compactReviewLabel = getCompactReviewLabel(merchant.review_url, merchant.rating_platform, merchant.rating_score);
  const initials = businessName.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase();
  
  let contactParts = [];
  if (attributedOrderUrl) contactParts.push(`<a href="${attributedOrderUrl}" target="_blank" rel="noopener nofollow" onclick="window.trackOutboundClick('${merchant.id}', 'order', '${attributedOrderUrl}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">🛒 Order / Book</a>`);
  if (merchant.public_phone) contactParts.push(`<a href="tel:${merchant.public_phone.replace(/\D/g, '')}" onclick="window.trackOutboundClick('${merchant.id}', 'phone', 'tel:${merchant.public_phone.replace(/\D/g, '')}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">📞 Call Business</a>`);
  if (merchant.public_email) contactParts.push(`<a href="mailto:${merchant.public_email}" onclick="window.trackOutboundClick('${merchant.id}', 'email', 'mailto:${merchant.public_email}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">✉️ Email Business</a>`);
  if (attributedWebsiteUrl) contactParts.push(`<a href="${attributedWebsiteUrl}" target="_blank" rel="noopener nofollow" onclick="window.trackOutboundClick('${merchant.id}', 'website', '${attributedWebsiteUrl}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">🌐 Website</a>`);
  if (attributedReviewUrl) contactParts.push(`<a href="${attributedReviewUrl}" target="_blank" rel="noopener nofollow" onclick="window.trackOutboundClick('${merchant.id}', 'review_social', '${attributedReviewUrl}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">${compactReviewLabel}</a>`);
  if (mapsDirectionsUrl) contactParts.push(`<a href="${mapsDirectionsUrl}" target="_blank" rel="noopener nofollow" onclick="window.trackOutboundClick('${merchant.id}', 'map_directions', '${mapsDirectionsUrl}', '${src}')" style="color:var(--purple);font-weight:700;text-decoration:none;">📍 Directions</a>`);
  const contactHtml = contactParts.length > 0 ? `<div style="margin-top:6px;font-size:12.5px;display:flex;gap:10px;flex-wrap:wrap;">${contactParts.join('<span style="color:var(--muted)">•</span>')}</div>` : '';

  const logoHtml = merchant.logo_url
    ? `<img src="${merchant.logo_url}" alt="${businessName} logo" style="width:100%; height:100%; object-fit:contain;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';"><div style="display:none; width:100%; height:100%; align-items:center; justify-content:center; font-size:20px; font-weight:900; color:var(--purple); background:rgba(91,63,165,.1);">${initials}</div>`
    : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:900; color:var(--purple); background:rgba(91,63,165,.1);">${initials}</div>`;
  const escStdAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stdShareSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;
  const stdShareBtn = `<button type="button" data-merchant-id="${escStdAttr(merchant.id || '')}" data-slug="${escStdAttr(merchant.slug || '')}" data-qr="${escStdAttr(merchant.qr_public_code || '')}" data-store-name="${escStdAttr(businessName)}" data-offer="${escStdAttr(offerText)}" data-source="${escStdAttr(src)}" onclick="window.shareStoreOfferFromBtn(this)" style="width:100%; margin-bottom:18px; background:#F5F3FF; color:#5B21B6; border:1.5px solid #C4B5FD; padding:11px 18px; border-radius:12px; font-weight:700; font-size:13.5px; font-family:inherit; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px; box-sizing:border-box; transition:background 0.15s;">${stdShareSvg}<span class="pf-share-btn-label">Share This Offer with Friends</span></button>`;
    
  modal.innerHTML = `
    <div class="popup-box" style="width: 100%; max-width: 500px; background: #fff; border-radius: 24px; padding: 24px; position: relative; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);">
      <button class="popup-close" onclick="closePopup()" aria-label="Close" style="position: absolute; top: 16px; right: 16px; background: rgba(15,23,42,0.05); border: none; width: 32px; height: 32px; border-radius: 50%; font-size: 14px; font-weight: 700; color: #475569; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s;">✕</button>
      <div class="popup-brand-row" style="display: flex; align-items: center; gap: 16px; margin-bottom: 24px;">
        <div id="popup-logo-wrap" style="width: 56px; height: 56px; border-radius: 14px; overflow: hidden; flex-shrink: 0; box-shadow: 0 4px 10px rgba(0,0,0,0.05); display: grid; place-items: center;">
          ${logoHtml}
        </div>
        <div>
          <div class="popup-brand-name" style="font-size: 18px; font-weight: 800; color: #0F172A; margin-bottom: 4px;">${businessName}</div>
          <p class="popup-offer-text" style="font-size: 13.5px; color: #8B5CF6; font-weight: 700; margin: 0;">${offerText}</p>
          ${contactHtml}
        </div>
      </div>
      ${stdShareBtn}
      <div class="popup-qr-wrap" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 16px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <div id="popup-qr" style="width:160px;height:160px;margin:0 auto 12px;background:#fff;padding:8px;border-radius:12px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);"></div>
        <p class="popup-qr-url" style="font-size: 12px; color: #64748B; margin: 0; font-weight: 600; word-break: break-all;"></p>
      </div>
      <div class="popup-paths" style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px;">
        <div class="popup-path" style="background: #FFFBF1; border: 1px solid #FDE68A; border-radius: 12px; padding: 16px;">
          <div class="popup-path-title" style="font-size: 12px; font-weight: 800; color: #92400E; margin-bottom: 6px;">📱 Don't have the app?</div>
          <p style="margin: 0; font-size: 12px; color: #92400E; font-weight: 500; line-height: 1.5;">${isOnlineOnly ? 'Scan QR with camera → Download Perkfinity → Join brand → Reveal code for online.' : 'Scan QR with camera → Download Perkfinity → Join store → Scan in-store, or reveal code for online.'}</p>
        </div>
        <div class="popup-path" style="background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 12px; padding: 16px;">
          <div class="popup-path-title" style="font-size: 12px; font-weight: 800; color: #166534; margin-bottom: 6px;">✅ Already have the app?</div>
          <p style="margin: 0; font-size: 12px; color: #166534; font-weight: 500; line-height: 1.5;">${isOnlineOnly ? 'Open Perkfinity → Tap <strong>Scan</strong> → Join brand → Reveal code for online.' : 'Open Perkfinity → Tap <strong>Scan</strong> → Join store → Scan again in-store, or reveal code for online.'}</p>
        </div>
      </div>
      <p class="popup-disclaimer" style="font-size: 11px; color: #94A3B8; text-align: center; line-height: 1.5; margin: 0;">
        By joining, you agree to our <a href="/terms-of-use" target="_blank" style="color:#64748B;font-weight:700;">Terms of Use</a> &amp;
        <a href="/privacy-policy" target="_blank" style="color:#64748B;font-weight:700;">Privacy Policy</a>.
      </p>
    </div>
  `;
  
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  const joinUrl = `https://perkfinity.net/join/${merchant.qr_public_code}`;
  modal.querySelector('.popup-qr-url').textContent = joinUrl;
  const qrEl = modal.querySelector('#popup-qr');
  if (typeof QRCode !== 'undefined') {
    QRCode.toCanvas(document.createElement('canvas'), joinUrl, { width: 144, margin: 0 }, (err, canvas) => {
      if (!err) { qrEl.innerHTML = ''; qrEl.appendChild(canvas); }
    });
  }
};

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const std = document.getElementById('reveal-popup-dynamic');
    const vip = document.getElementById('fullpage-takeover-overlay');
    const stdOpen = Boolean(std && std.style.display && std.style.display !== 'none');
    const vipOpen = Boolean(vip && vip.style.display && vip.style.display !== 'none');
    if (stdOpen || vipOpen) {
      if (stdOpen && typeof window.closePopup === 'function') window.closePopup();
      if (vipOpen && typeof window.closeFullPageTakeover === 'function') window.closeFullPageTakeover();
      e.stopImmediatePropagation();
    }
  }
});
