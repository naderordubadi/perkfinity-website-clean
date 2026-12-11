/**
 * Website-Perkfinity/api/_b2b-seo-config.js
 *
 * Single source of truth for Perkfinity's B2B Merchant Acquisition SEO/GEO engine:
 *  - 13 high-intent /for/:industry verticals mapped to the 15 official signup categories & _seo-keywords.js niche IDs
 *  - Tailored industry pain points, break-even ROI math, proven offers, and Schema.org FAQs
 *  - Tier A (/merchants/:location >= 1 active store) & Tier B (/for/:industry/:location >= 3 active stores) qualification
 */

const { classifyMerchantSEO, resolveRegionHub } = require('./_seo-keywords');

const COUNTY_HUBS = {
  'orange-county': { slug: 'orange-county', name: 'Orange County', state: 'CA', type: 'county' },
  'los-angeles-county': { slug: 'los-angeles-county', name: 'Los Angeles County', state: 'CA', type: 'county' },
  'san-diego-county': { slug: 'san-diego-county', name: 'San Diego County', state: 'CA', type: 'county' },
  'riverside-county': { slug: 'riverside-county', name: 'Riverside County', state: 'CA', type: 'county' },
  'san-bernardino-county': { slug: 'san-bernardino-county', name: 'San Bernardino County', state: 'CA', type: 'county' }
};

function slugifyBasic(text) {
  if (!text) return '';
  return String(text).toLowerCase().trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isCountySlug(slug) {
  return !slug || Boolean(COUNTY_HUBS[slug]) || slug.endsWith('-county');
}

const INDUSTRIES = [
  {
    slug: 'dentists',
    name: 'Dentists, Orthodontists, Periodontists & Implants',
    shortName: 'Dental & Orthodontics',
    icon: '🦷',
    serviceType: 'Dental Practice Local SEO & Patient Acquisition Software',
    heroTitle: 'Attract New Dental & Implant Patients Without $15–$25/Click Ads',
    metaTitle: 'Dental Marketing, Local SEO & Patient Perks | Perkfinity for Dentists',
    metaDescription: 'Replace $15–$25/click dental ads and $1,000–$3,000/mo SEO agencies. Get an indexed Google & AI-search clinic page, counter QR loyalty, and tracked patient calls & bookings for $149/mo.',
    heroSub: 'Built for general dentists, periodontists, orthodontists, implant centers, and pediatric dental practices looking to rank on Google & AI search while turning walk-ins into repeat hygiene & cosmetic visits.',
    signupCategories: ['Health & Medical'],
    nicheIds: ['dental_periodontics_ortho'],
    keywordRegex: /\b(dental|dentist|dentistry|perio|periodont\w*|implant|orthodont\w*|invisalign|braces|endodont\w*|prosthodont\w*|pedodont\w*|dds|dmd)\b/i,
    painPoints: [
      { title: 'Dental Google Ads & Yelp CPCs Eat Margins', desc: 'Bidding on "dentist near me" or "dental implants" routinely costs $15–$25 per click before a single patient calls.' },
      { title: 'Agency Retainers Without Transparent ROI', desc: 'Traditional dental marketing agencies often charge $1,000–$3,000/mo with vague reports and zero tie-back to real bookings or calls.' },
      { title: 'HIPAA / PII Headaches with Patient Lists', desc: 'Collecting personal patient emails or phone numbers for third-party marketing tools introduces compliance risk and staff friction.' }
    ],
    roiMath: {
      headline: '1 New Dental Patient Pays for Nearly 2–6 Months of Perkfinity',
      detail: 'Starter is $149/mo flat (0% commission). One new teeth-whitening visit, crown, periodontal consult, or clear-aligner case covers your entire annual investment while Growth ($299/mo) tracks every SEO website click, booking tap, phone call, and GPS direction.'
    },
    sampleOffers: [
      'Free Whitening Consultation ($150 Value)',
      '$100 Off Invisalign or Implant Consultation',
      'New Patient Exam + Digital X-Ray Welcome Special'
    ],
    faqs: [
      { q: 'How does Perkfinity help a dental practice rank on Google and AI search?', a: 'Every approved clinic receives an indexed, server-rendered store page (perkfinity.net/store/your-practice) with Dentist Schema.org structured data and specialty keywords (family dentistry, periodontics, implants, orthodontics), plus placement in City & County hubs so ChatGPT, Perplexity, and Google surface your practice.' },
      { q: 'Does Perkfinity stay privacy-safe for dental offices?', a: 'Yes. Perkfinity never hands patient names, phone numbers, or emails to the practice, eliminating PII marketing storage liability while still letting you notify opted-in followers via our Daily Digest.' },
      { q: 'Can Growth track calls, bookings, and GPS directions from Google SEO?', a: 'Yes. Growth ($299/mo) itemizes all 7 outbound actions — booking clicks, website visits, phone calls, GPS directions, review clicks, emails, and VIP taps — split between Mobile App and Web/SEO traffic, delivered monthly by email.' },
      { q: 'Do my front-desk staff need special software or POS training?', a: 'Zero training or PMS integration needed. Place the included 5.5" x 8.5" acrylic-ready QR stand at check-in or checkout; patients scan in 2 seconds on their own phone.' }
    ]
  },
  {
    slug: 'med-spas',
    name: 'Med Spas, Botox, Aesthetics & Dermatology',
    shortName: 'Med Spas & Aesthetics',
    icon: '✨',
    serviceType: 'Med Spa Local SEO & Aesthetic Client Retention Platform',
    heroTitle: 'Fill Aesthetic Consultations & Med Spa Chairs at 0% Commission',
    metaTitle: 'Med Spa SEO, Botox & Aesthetics Loyalty Program | Perkfinity for Med Spas',
    metaDescription: 'Stop losing 30%–50% on Groupon aesthetics deals. Rank on Google & ChatGPT for med spa services, capture loyal local VIPs via QR, and track bookings for $149/mo flat.',
    heroSub: 'Designed for med spas, injectables clinics, laser centers, cosmetic dermatology, and IV/wellness practices ready to replace deep-discount coupon marketplaces with high-LTV local clients.',
    signupCategories: ['Beauty, Spa & Wellness', 'Health & Medical'],
    nicheIds: ['med_spa_wellness', 'dermatology_skin_surgery'],
    keywordRegex: /\b(med\s*(?:&|and)?\s*spa|medspa|medical\s+spa|botox|filler|injectable|hydrafacial|laser|dermatolog\w*|mohs|aesthetic|b12|iv\s+drip|skincredible|dermfx)\b/i,
    painPoints: [
      { title: 'Discount Deal Sites Attract One-Time Bargain Hunters', desc: 'Paying 30%–50% commissions on med spa vouchers destroys treatment margins and fills chairs with non-returning discount shoppers.' },
      { title: 'Strict Social Ad Policies on Aesthetics & Injectables', desc: 'Meta and Google Ads constantly restrict before/after creative and Botox/medical skincare copy while CPCs stay inflated.' },
      { title: 'Missed Rebooking After First Facial or Neurotoxin Cycle', desc: 'Clients love their results at Month 1, then forget to rebook at Month 3–4 without an automated, spam-free nudge.' }
    ],
    roiMath: {
      headline: 'Keep 100% of Every Filler, Laser & Skincare Package',
      detail: 'One returning neurotoxin or HydraFacial client typically generates $400–$1,200+ in margin — covering 3–8 months of Starter ($149/mo) on day one with zero commission split.'
    },
    sampleOffers: [
      'Free B12 Energy Shot or Skin Analysis on First Visit',
      '$50 Off First HydraFacial or Laser Session',
      '20% Off First Aesthetic Consultation & Treatment'
    ],
    faqs: [
      { q: 'Why switch from Groupon to Perkfinity for a med spa?', a: 'Groupon takes up to 50% of your ticket price and controls the customer. Perkfinity charges a flat $149/mo (0% commission) so you keep 100% of treatment revenue and build your own local follower audience.' },
      { q: 'Can patients book treatments online from our Perkfinity page?', a: 'Yes! Hybrid med spas link their JaneApp, Boulevard, Zenoti, Vagaro, or website booking URL right on their /store page, and Growth/Scale track every booking click.' },
      { q: 'How does SEO help local shoppers find my clinic?', a: 'Your Perkfinity store page highlights niche terms like Botox, HydraFacial, laser skincare, or dermatology screening paired with your city, driving high-intent searchers directly to your offer.' },
      { q: 'How do clients stay engaged between 90-day appointments?', a: 'Every client who scans your counter stand or reveals your promo code joins your Perkfinity VIP list and receives seasonal offers in our consolidated Daily Digest push/email.' }
    ]
  },
  {
    slug: 'hair-salons-barbers',
    name: 'Hair Salons, Barbershops & Blow-Dry Bars',
    shortName: 'Hair Salons & Barbers',
    icon: '✂️',
    serviceType: 'Hair Salon & Barbershop Loyalty & Local SEO Software',
    heroTitle: 'Turn First-Time Chair Visits into Monthly Regulars — Zero Hardware',
    metaTitle: 'Hair Salon & Barbershop Loyalty & Local SEO | Perkfinity',
    metaDescription: 'Simple QR loyalty and local Google SEO for hair salons and barbershops. No expensive POS tablets or booking software lock-in. Flat $149/mo, 0% commission.',
    heroSub: 'Give independent salons, stylists, and barbershops a dedicated Google search presence, mirror-station QR join flow, and automated slow-day chair promos without changing your booking software.',
    signupCategories: ['Hair & Barber Shops'],
    nicheIds: ['hair_barber'],
    keywordRegex: /\b(hair|haircut|barber|barbershop|blowout|balayage|stylist|salon|shave|bestcuts)\b/i,
    painPoints: [
      { title: 'High First-Visit Drop-Off Without Follow-Up', desc: 'Walk-ins love their cut or color, leave happy, and forget the salon name 6 weeks later when they need a trim.' },
      { title: 'Locked Into Expensive Booking Marketplace Fees', desc: 'Marketplace directories charge hefty new-client commissions just for routing neighborhood shoppers into your own chairs.' },
      { title: 'Slow Tuesday/Wednesday Midday Chairs', desc: 'Empty afternoon slots cost fixed rent every week unless you can ping local members effortlessly.' }
    ],
    roiMath: {
      headline: '2–3 Repeat Haircut or Color Clients Cover the Entire Month',
      detail: 'At $55–$180 per cut or balayage ticket, just two returning clients retained through Perkfinity Daily Digest alerts cover Starter ($149/mo) — everything above is pure profit.'
    },
    sampleOffers: [
      '20% Off Your First Haircut or Style',
      'Complimentary Deep Conditioning or Hot Towel Finish',
      '$15 Off First Balayage or Color Service'
    ],
    faqs: [
      { q: 'Does Perkfinity replace Vagaro, Square, or Booksy?', a: 'No — it works alongside whatever booking tool you already love. Link your existing booking page directly on your Perkfinity profile and measure every booking tap.' },
      { q: 'How do clients join at the salon without slowing down checkout?', a: 'Keep the included 5.5" x 8.5" QR stand at reception or each styling station. Clients scan while waiting or paying — 2 seconds, zero tablets.' },
      { q: 'Can I promote slow Tuesday/Wednesday afternoon specials?', a: 'Yes! Launch unlimited weekday or seasonal perks from your dashboard anytime; joined local followers get notified in their Daily Digest.' },
      { q: 'Do multi-chair salons or multiple barbershop locations work on Perkfinity?', a: 'Yes, Scale ($499/mo) supports up to 5 locations under one brand account, and Enterprise supports 5+ locations.' }
    ]
  },
  {
    slug: 'nail-salons-spas',
    name: 'Nail Salons, Head Spas, Massage & Skincare',
    shortName: 'Nail Salons & Day Spas',
    icon: '💅',
    serviceType: 'Nail Salon, Head Spa & Day Spa Marketing Platform',
    heroTitle: 'Grow Repeat Mani-Pedi, Head Spa & Massage Visits Every Month',
    metaTitle: 'Nail Salon & Day Spa Loyalty & Local SEO | Perkfinity',
    metaDescription: 'Bring local Google searchers and repeat mani-pedi, facial, head spa, and massage guests into your salon for $149/mo flat — 0% commission, zero hardware.',
    heroSub: 'Help local shoppers discover your nail bar, Japanese head spa, massage studio, or skincare suite on Google, AI search, and Perkfinity Map View with instant counter QR rewards.',
    signupCategories: ['Beauty, Spa & Wellness'],
    nicheIds: ['nail_salon', 'japanese_head_spa_scalp', 'holistic_wellness_coaching'],
    keywordRegex: /\b(nail|manicure|pedicure|gel\s+nails|head\s+spa|scalp|massage|facial|waxing|lashes|brow|spa|reiki|holistic)\b/i,
    painPoints: [
      { title: 'Paper Punch Cards Get Lost in Purses', desc: 'Traditional stamp cards go missing after visit #1 and give salons zero way to announce seasonal gel sets or slow-week openings.' },
      { title: 'Coupon Sites Crush Salon Profitability', desc: 'Giving up 50% commission on spa packages leaves almost nothing after technician commission and supplies.' },
      { title: 'Hard to Stand Out in Crowded Strip Plazas', desc: 'Without targeted specialty keywords ("Japanese head spa", "gel-X manicure") on Google, nearby shoppers just pick the first map pin.' }
    ],
    roiMath: {
      headline: 'Zero Margin Split on High-Repeat Spa Appointments',
      detail: 'Keeping 100% of a $75–$150 mani-pedi, massage, or scalp detox visit means 2 visits cover Starter ($149/mo), while every Daily Digest re-visit compounds margin.'
    },
    sampleOffers: [
      '15% Off First Gel Manicure + Pedicure Combo',
      'Complimentary Aromatherapy Scalp Massage Add-On',
      '$20 Off Your First 60-Min Massage or Facial'
    ],
    faqs: [
      { q: 'Does this replace paper punch cards cleanly?', a: 'Yes! Guests scan your counter QR stand with their phone — no lost cards, plus you can push unlimited seasonal promos straight to followers.' },
      { q: 'Do niche terms like Head Spa or Gel-X rank on Google?', a: 'Perkfinity automatically extracts specialty keywords from your offer and bio into your indexed /store/ page metadata and FAQ schema.' },
      { q: 'Can technicians stay focused on clients?', a: 'Yes — 100% self-serve for guests at the reception desk, zero POS changes, and no app training required for technicians.' },
      { q: 'Is guest privacy protected?', a: 'Completely. Personal contact info is never shared with merchants, building instant shopper trust.' }
    ]
  },
  {
    slug: 'restaurants',
    name: 'Restaurants, Bistros, Pizza & Food Trucks',
    shortName: 'Restaurants & Food Trucks',
    icon: '🍽️',
    serviceType: 'Restaurant Marketing, Zero-Commission Loyalty & Local SEO',
    heroTitle: 'Turn Delivery App Diners & Walk-Ins into Direct Regulars — 0% Commission',
    metaTitle: 'Restaurant Loyalty, Local SEO & Zero-Commission Perks | Perkfinity',
    metaDescription: 'Stop paying 30% delivery fees and Groupon cuts. Attract local diners from Google, ChatGPT & Perkfinity Map View with QR table perks for $149/mo flat.',
    heroSub: 'Built for independent restaurants, pizzerias, family dining, fast-casual concepts, and food trucks that want higher direct foot traffic and zero-hardware table loyalty.',
    signupCategories: ['Restaurants & Dining'],
    nicheIds: [],
    keywordRegex: /\b(restaurant|pizza|pizzeria|bistro|grill|kitchen|taco|sushi|indian|thai|italian|burger|diner|food\s+truck|catering|bbq)\b/i,
    painPoints: [
      { title: '30% Delivery App Commissions Drain Kitchen Profit', desc: 'Third-party apps charge up to 30% per order and keep diners on their marketplace instead of ordering direct.' },
      { title: 'Expensive POS Tablet Loyalty Upgrades', desc: 'Adding loyalty modules onto Toast/Clover often adds monthly per-terminal fees and slows lines down during lunch rush.' },
      { title: 'Food Trucks & Rotating Schedules Lose Followers', desc: 'Mobile kitchens need an easy way for fans to scan once at the window and hear where you are parked next.' }
    ],
    roiMath: {
      headline: 'Save Hundreds Monthly vs. 25%–30% Third-Party Commissions',
      detail: 'Redirecting just 10–12 tables or direct online takeout orders away from 30% marketplace commissions saves more than Starter ($149/mo) every single month.'
    },
    sampleOffers: [
      '15% Off First Dine-In or Direct Pickup Order',
      '$5 Off Orders of $35+ (Direct Only)',
      'Free Appetizer or Garlic Knots with Any Entrée'
    ],
    faqs: [
      { q: 'How does Perkfinity drive direct online orders without commissions?', a: 'Your Perkfinity store page and app card include a direct Order URL (Toast, Square, ChowNow, or your own site) plus revealable HI[BRAND] promo codes — with 0% commission taken by Perkfinity.' },
      { q: 'Does it work on existing tables without changing my POS?', a: 'Yes! Print your 5.5" x 8.5" stand once and place it by the register or tables. Diners scan to claim while ordering — zero POS hardware changes.' },
      { q: 'Can food trucks join without a permanent street address?', a: 'Yes! Select Mobile Business when applying; diners discover you across your service city and get alerts whenever you launch fresh weekend perks.' },
      { q: 'Can I advertise in-app or on Google/Yelp reviews too?', a: 'Yes — every store profile links directly to your Google/Yelp reviews and supports optional Web/App Carousel or VIP Takeover spotlights.' }
    ]
  },
  {
    slug: 'cafes-bakeries',
    name: 'Coffee Shops, Cafes, Bakeries, Boba & Juice Bars',
    shortName: 'Cafes, Bakeries & Juice',
    icon: '☕',
    serviceType: 'Cafe, Coffee Shop, Bakery & Smoothie Loyalty & SEO Platform',
    heroTitle: 'Build Morning & Afternoon Habits Without Costly POS Tablets',
    metaTitle: 'Coffee Shop, Cafe, Bakery & Juice Bar Loyalty & SEO | Perkfinity',
    metaDescription: 'Grow daily foot traffic at your coffee shop, bakery, boba spot, or acai/juice bar with 2-second QR counter scans and local Google SEO for $149/mo.',
    heroSub: 'Turn first-time sippers into morning regulars with instant counter QR perks, afternoon pick-me-up placement inside Perkfinity, and Google search discovery.',
    signupCategories: ['Cafes, Bakery & Desserts'],
    nicheIds: [],
    keywordRegex: /\b(coffee|cafe|espresso|bakery|boba|tea|matcha|smoothie|juice|acai|ice\s+cream|gelato|donut|pastry|dessert|frozen\s+yogurt)\b/i,
    painPoints: [
      { title: 'Lines Move Too Fast for Phone-Number Punch-Ins', desc: 'Morning commuters hate typing email addresses or phone numbers on greasy counter tablets while people wait behind them.' },
      { title: 'Invisible to Afternoon "Smoothie / Boba Near Me" Searches', desc: 'Shoppers looking for a quick afternoon drink pick whoever appears highest on maps, Google, and AI answers.' },
      { title: 'Slow Post-Morning Afternoons (2 PM – 5 PM)', desc: 'Cafes surge before 10 AM and sit quiet after lunch unless you send timely afternoon perk offers.' }
    ],
    roiMath: {
      headline: 'Built for High-Frequency $8–$18 Tickets',
      detail: 'Turning just 12–15 new locals into twice-a-week morning or afternoon regulars creates $1,000+ in recurring revenue on a flat $149/mo Starter plan.'
    },
    sampleOffers: [
      '10% Off Your First Smoothie, Acai Bowl or Coffee',
      'Free Flavor Add-On or Size Upgrade on First Visit',
      'Buy 1 Pastry, Get 50% Off Second (Afternoon Happy Hour)'
    ],
    faqs: [
      { q: 'Does scanning slow down my espresso/register counter?', a: 'Not at all — guests point their phone camera at your counter QR stand while in line and simply show the active welcome screen at pickup.' },
      { q: 'Does the Perkfinity app highlight coffee & afternoon drink spots?', a: 'Yes! Our Guided Mood Concierge dynamically spotlights Cafes, Bakery & Desserts in the Morning ("Coffee & breakfast?") and Afternoon ("Afternoon pick-me-up?").' },
      { q: 'How many members are included in Starter and Growth?', a: 'Starter ($149/mo) includes up to 500 VIP members; Growth ($299/mo) scales to 2,500 members plus monthly ROI reports; Scale ($499/mo) is unlimited.' },
      { q: 'Can bakeries also sell nationwide online boxes?', a: 'Yes — Hybrid mode combines your local counter QR stand with digital promo codes for online shipping.' }
    ]
  },
  {
    slug: 'auto-repair',
    name: 'Auto Repair, Mechanics, Tires & Detailing',
    shortName: 'Auto Repair & Detailing',
    icon: '🚗',
    serviceType: 'Auto Repair Shop Local SEO & Customer Retention Software',
    heroTitle: 'Earn Trust & High-Ticket Auto Service Jobs From Local Drivers',
    metaTitle: 'Auto Repair Shop Local SEO & Mechanic Coupons | Perkfinity',
    metaDescription: 'Rank for local oil change, brake, tire, collision & auto detailing searches on Google & AI search. Drive phone calls and GPS directions for $149/mo.',
    heroSub: 'Built for independent mechanics, tire shops, collision centers, car washes, tinting, and auto detailing studios competing against corporate chains for neighborhood drivers.',
    signupCategories: ['Home, Auto & Trade'],
    nicheIds: ['auto_repair', 'car_wash_detailing'],
    keywordRegex: /\b(auto\s+repair|mechanic|smog|collision|brake|tire|car\s+repair|body\s+shop|oil\s+change|transmission|car\s+wash|detailing|ceramic\s+coating|tint)\b/i,
    painPoints: [
      { title: 'Big Chains Outspend Local Shops on Paid Search', desc: 'National tire and lube franchises bid heavily on Google Ads, making customer acquisition pricey for independent garages.' },
      { title: 'Hard to Re-Engage Drivers Between 6-Month Services', desc: 'Once a brake job or smog check finishes, drivers forget your shop name until their next warning light turns on.' },
      { title: 'No Proof Which Ads Drive Real Shop Calls', desc: 'Print mailers rarely tell you whether customers actually clicked for directions or picked up the phone.' }
    ],
    roiMath: {
      headline: 'One Brake Job or Detail Package Pays for Months',
      detail: 'A single $350–$900 repair or ceramic detailing ticket immediately yields 2x–6x your $149/mo flat subscription, while Growth ($299/mo) counts every call and GPS direction click.'
    },
    sampleOffers: [
      '15% Off First Oil Change, Brake or Diagnostic Service',
      '$50 Off Full Interior & Exterior Auto Detailing',
      'Free Multi-Point Safety & AC Check ($75 Value)'
    ],
    faqs: [
      { q: 'How does Perkfinity track whether drivers actually call or get directions?', a: 'On Growth ($299/mo) and Scale ($499/mo), Perkfinity tracks every direct Call Shop, GPS Directions, Website Click, and Order/Booking tap split by Web/SEO vs. App.' },
      { q: 'Does an auto shop need POS integration?', a: 'No! Place your printable QR stand on the service counter so every waiting customer can join for future oil-change or tire reminders.' },
      { q: 'Will my specialty services (smog, collision, ceramic coating) appear on Google?', a: 'Yes — our SEO engine injects your specific automotive services, city, and ZIP keywords into Schema.org AutoRepair/AutoWash JSON-LD and meta tags.' },
      { q: 'Can multi-bay or multi-city auto groups join?', a: 'Yes, Scale supports up to 5 shop locations and Enterprise supports 5+ shops.' }
    ]
  },
  {
    slug: 'home-services',
    name: 'Kitchen/Bath Remodeling, HVAC, Plumbing & Trade Services',
    shortName: 'Home & Trade Services',
    icon: '🔧',
    serviceType: 'Home Services & Contractor Local SEO & Lead Attribution',
    heroTitle: 'Capture High-Intent Homeowner Calls Without $60 Shared Leads',
    metaTitle: 'Home Services, Remodeling, HVAC & Plumber SEO | Perkfinity',
    metaDescription: 'Stop buying expensive shared homeowner leads on Thumbtack or Angi. Get an indexed local SEO page, QR field sign, and tracked phone/quote clicks for $149/mo.',
    heroSub: 'Built for kitchen & bath remodelers, HVAC technicians, plumbers, electricians, water treatment, flooring, solar, and mobile home-service pros seeking direct local inquiries.',
    signupCategories: ['Home, Auto & Trade'],
    nicheIds: [],
    keywordRegex: /\b(remodel\w*|kitchen|bath|contractor|hvac|plumb\w*|electric\w*|roof\w*|landscap\w*|water\s+system|filtration|flooring|handyman|cleaning|solar|pest)\b/i,
    painPoints: [
      { title: 'Shared Lead Sites Sell the Same Homeowner to 5 Competitors', desc: 'Pay-per-lead aggregators charge $40–$120 per lead and force you into a race-to-the-bottom bidding war.' },
      { title: 'Showrooms & Field Trucks Lack Digital Follow-Up', desc: 'Whether a homeowner visits your design showroom or sees your van in their neighborhood, there is no easy 2-second save.' },
      { title: 'Agencies Lock Contractors Into Long Contracts', desc: 'SEO retainers often demand 12-month commitments before showing measurable phone calls or estimate bookings.' }
    ],
    roiMath: {
      headline: 'Exclusive Direct Inquiries at 0% Lead Sharing',
      detail: 'One HVAC tune-up membership, water system install, or bathroom remodel easily yields 5x–50x your annual Perkfinity cost — with month-to-month flexibility and 0% commission.'
    },
    sampleOffers: [
      'Free In-Home Estimate + $250 Off Remodel Project',
      '$49 Seasonal HVAC Tune-Up & Safety Inspection',
      '10% Off First Plumbing, Electrical or Home Service Call'
    ],
    faqs: [
      { q: 'I run a mobile trade business without a retail showroom — can I join?', a: 'Yes! Choose Mobile Business (or Hybrid if you also have a website) and register by your primary service city and ZIP code.' },
      { q: 'Are inquiries shared with competing contractors?', a: 'Never. Every homeowner who clicks Call Business, Email, Website, or Book Estimate on your Perkfinity page reaches YOUR company directly.' },
      { q: 'How do Growth and Scale prove ROI for contractors?', a: 'Growth ($299/mo) logs itemized phone taps, email leads, website visits, GPS showroom directions, and review clicks with monthly summary emails on the 1st of every month.' },
      { q: 'Do I have to sign an annual contract?', a: 'No — Monthly plans are cancelable anytime (or choose Annual to save 15%).' }
    ]
  },
  {
    slug: 'fitness-wellness',
    name: 'Gyms, Pilates, Yoga, Martial Arts & Personal Training',
    shortName: 'Fitness & Movement',
    icon: '💪',
    serviceType: 'Gym, Pilates & Martial Arts Local SEO & Member Perks Software',
    heroTitle: 'Convert Neighborhood Trial Passes Into Long-Term Studio Members',
    metaTitle: 'Gym, Pilates, Yoga & Fitness Studio Marketing & SEO | Perkfinity',
    metaDescription: 'Fill Reformer Pilates, yoga, boxing, martial arts, and gym intro passes via local Google SEO, Map View & counter QR perks at 0% commission.',
    heroSub: 'Help local residents find your fitness studio across Google, AI search, and Perkfinity Map View without paying steep class-aggregator revenue splits.',
    signupCategories: ['Fitness & Movement'],
    nicheIds: [],
    keywordRegex: /\b(gym|fitness|pilates|yoga|martial\s+arts|jiu\s*jitsu|karate|boxing|crossfit|personal\s+train\w*|barre|cycling|spin|studio|stretch)\b/i,
    painPoints: [
      { title: 'Aggregator Apps Cannibalize Full-Price Studio Memberships', desc: 'Discount class apps skim margin on every drop-in and train members to hop studios rather than join.' },
      { title: 'Seasonal January/Summer Churn Needs Local Pipeline', desc: 'Studios need steady local visibility year-round so neighboring residents discover your intro offer right when motivated.' },
      { title: 'Mindbody / Booking Setup Friction for Casual Drop-Ins', desc: 'Walk-ins and event attendees want a 2-second scan to save your studio before filling out a long waiver.' }
    ],
    roiMath: {
      headline: '1–2 Monthly Unlimited Memberships Cover Your Plan',
      detail: 'At $120–$220/mo per unlimited Pilates, gym, or martial arts member, just two new converted locals pay for Starter ($149/mo) every month thereafter.'
    },
    sampleOffers: [
      'First Week Free or 2-for-1 Intro Class Pack',
      '50% Off First Month of Unlimited Classes',
      'Free 1-on-1 Fitness Assessment + Trial Session'
    ],
    faqs: [
      { q: 'Does Perkfinity conflict with Mindbody or Mariana Tek?', a: 'Not at all — link your existing class schedule / intro-offer URL directly on your store page while Perkfinity handles Google SEO, map discovery, and QR capture.' },
      { q: 'Can male and female fitness prospects see tailored offers?', a: 'Perkfinity’s on-device Guided Discovery surfaces Fitness & Movement to local shoppers while Growth/Scale show aggregated gender demographics without exposing PII.' },
      { q: 'Do you take any cut of intro packs or memberships?', a: 'Zero. 0% commission on all class packs, intro passes, and memberships.' },
      { q: 'Can multi-studio fitness brands use Perkfinity?', a: 'Yes — Scale covers up to 5 studios under one brand account.' }
    ]
  },
  {
    slug: 'education-tutoring',
    name: 'Tutoring, K-12 STEM, Coding, Music & Kids Enrichment',
    shortName: 'Education & STEM Academies',
    icon: '📚',
    serviceType: 'Tutoring, STEM Academy & Enrichment Center Local SEO',
    heroTitle: 'Reach Local Parents Searching for STEM, Tutoring & Kids Classes',
    metaTitle: 'Tutoring Center & K-12 STEM Marketing & Local SEO | Perkfinity',
    metaDescription: 'Help local parents find your tutoring center, coding/robotics academy, music school, or test-prep studio on Google, AI search & Perkfinity for $149/mo.',
    heroSub: 'Built for K-12 STEM & robotics centers, math/reading tutors, test prep, music schools, art classes, and swim/enrichment academies looking to grow local family enrollments.',
    signupCategories: ['Education & Learning'],
    nicheIds: [],
    keywordRegex: /\b(tutor\w*|stem|stemtree|robotics|coding|math|kumon|music\s+school|piano|art\s+class|test\s+prep|sat|act|enrichment|academy|learning\s+center|preschool|swim)\b/i,
    painPoints: [
      { title: 'Parents Rely Heavily on Google & Local Recommendations', desc: 'Families compare 2–3 nearby academies on Google and AI search before ever calling for an assessment or trial class.' },
      { title: 'High Cost of Community Mailers With Unmeasured Return', desc: 'Flyer inserts cost hundreds per drop without telling you which parents clicked to book an assessment.' },
      { title: 'Missed Sibling & Cross-Neighborhood Word-of-Mouth', desc: 'Parents visiting nearby cafes, pediatric dentists, or juice bars in the same plaza don’t realize your academy is steps away.' }
    ],
    roiMath: {
      headline: '1 Enrolled Student Pays for Multiple Months',
      detail: 'With average enrichment tuition around $180–$350/month per student, enrolling even one new local family covers Starter ($149/mo) with surplus from month one.'
    },
    sampleOffers: [
      'Free STEM / Coding Assessment + 30% Off First Month',
      'Free Trial Music or Robotics Workshop ($50 Value)',
      '$75 Off First Month of After-School Tutoring'
    ],
    faqs: [
      { q: 'How do local families discover education centers inside Perkfinity?', a: 'Nearby parents browse our interactive Map View, City Deal Hubs (/deals/your-city), Google SEO /store pages, and even co-op local flyers (like INYA & Mission Viejo perks).' },
      { q: 'Is student or parent privacy strictly protected?', a: 'Yes — 100% privacy-first. Perkfinity never shares parent contact details with merchants and blocks consumer sign-ups under compliant age thresholds.' },
      { q: 'Can we link directly to our assessment booking calendar?', a: 'Yes! Your Book / Enroll button links directly to your center’s registration portal with full outbound click tracking on Growth and Scale.' },
      { q: 'Can we share seasonal Summer Camp & Winter Break offers?', a: 'Yes — run unlimited camp and holiday campaigns anytime with zero extra fees.' }
    ]
  },
  {
    slug: 'chiropractors-clinics',
    name: 'Chiropractors, Physical Therapy, Optometry & Wellness Clinics',
    shortName: 'Chiropractic & Specialty Clinics',
    icon: '🩺',
    serviceType: 'Chiropractic, PT, Optometry & Clinic Local SEO Software',
    heroTitle: 'Grow Cash-Pay & Wellness Appointments From Local Search',
    metaTitle: 'Chiropractor, Physical Therapy & Optometry Local SEO | Perkfinity',
    metaDescription: 'Attract local patients looking for chiropractic adjustments, physical therapy, acupuncture, or eye exams on Google & AI search — $149/mo, 0% commission.',
    heroSub: 'Designed for chiropractic practices, physical therapists, sports rehab clinics, optometrists, eyewear boutiques, and acupuncture studios growing high-margin direct care visits.',
    signupCategories: ['Health & Medical'],
    nicheIds: ['chiro_pt_acupuncture', 'optometry_vision'],
    keywordRegex: /\b(chiropract\w*|physical\s+therap\w*|physiotherap\w*|acupunctur\w*|optometr\w*|optician|eyewear|glasses|sports\s+rehab|spinal|wellness\s+clinic)\b/i,
    painPoints: [
      { title: 'High Patient Acquisition Costs on Local Health Directories', desc: 'Paid directory listings and search ads drain clinic marketing budgets before patients even book a consultation.' },
      { title: 'Declining Insurance Reimbursements Squeeze Cash Flow', desc: 'Clinics need direct cash-pay wellness, eyewear, decompression, or sports-recovery clients to stay resilient.' },
      { title: 'No Clear Metric Linking Search Views to Clinic Calls', desc: 'Traditional websites rarely break down exactly how many calls, directions, and bookings came from search.' }
    ],
    roiMath: {
      headline: '2 Wellness or Optical Visits Exceed the Monthly Fee',
      detail: 'Cash-pay chiropractic packages, PT evaluations, or prescription frame orders typically run $120–$450+, covering Starter ($149/mo) in 1–2 patient visits.'
    },
    sampleOffers: [
      '$49 New Patient Consultation, Exam & First Adjustment',
      '20% Off Complete Prescription Glasses & Frames',
      'Complimentary 15-Min Posture / Mobility Screen'
    ],
    faqs: [
      { q: 'What Schema.org types does Perkfinity generate for clinics?', a: 'Perkfinity automatically selects specific schema types like Optician or MedicalBusiness/MedicalClinic tailored to your specialty keywords.' },
      { q: 'Do clinics get patient phone numbers or emails stored on Perkfinity?', a: 'No — Perkfinity’s zero-PII merchant model guarantees you never carry patient contact storage liability for promotional offers.' },
      { q: 'Can patients tap to call our front desk or get GPS directions?', a: 'Yes — phone, directions, website, and online booking buttons sit prominently on your clinic page and are tracked in Growth/Scale.' },
      { q: 'Are annual discounts available?', a: 'Yes — switch to Annual billing to save 15% automatically on Starter, Growth, or Scale.' }
    ]
  },
  {
    slug: 'pet-services',
    name: 'Veterinary Clinics, Pet Grooming & Pet Boutiques',
    shortName: 'Vet Clinics & Pet Grooming',
    icon: '🐾',
    serviceType: 'Veterinary Clinic, Pet Grooming & Pet Care Local SEO Platform',
    heroTitle: 'Connect With Local Pet Parents Seeking Trusted Vet & Grooming Care',
    metaTitle: 'Veterinary & Pet Grooming Local SEO & Loyalty | Perkfinity',
    metaDescription: 'Bring neighborhood pet owners to your vet clinic, pet grooming salon, daycare, or pet boutique with Google & AI search SEO and QR rewards for $149/mo.',
    heroSub: 'Built for independent animal hospitals, mobile/salon dog groomers, boarding facilities, dog training, and neighborhood pet supply boutiques.',
    signupCategories: ['Pet Care & Services'],
    nicheIds: ['veterinary_care'],
    keywordRegex: /\b(veterinar\w*|vet\s+clinic|animal\s+hospital|pet\s+groom\w*|dog\s+groom\w*|pet\s+boutique|doggy\s+daycare|pet\s+board\w*|pet\s+care|pet\s+suppl)\b/i,
    painPoints: [
      { title: 'Corporate Vet & Big-Box Pet Chains Dominate Ads', desc: 'Independent vet clinics and family groomers get buried below corporate ad blocks without rich local SEO content.' },
      { title: '8-Week Grooming Intervals Need Gentle Reminders', desc: 'Pet parents mean to book every 6–8 weeks, then wait 12 weeks unless reminded of a seasonal coat/spa perk.' },
      { title: 'Busy Reception Desks During Drop-Off & Pick-Up', desc: 'Leashed dogs in the lobby make typing info onto counter tablets chaotic — a 2-second QR stand solves it effortlessly.' }
    ],
    roiMath: {
      headline: '2–3 Grooming Visits or 1 Wellness Exam Pays the Month',
      detail: 'Keeping 100% of an $85–$140 full groom or $150+ wellness exam/vaccine visit covers Starter ($149/mo) immediately with 0% commission.'
    },
    sampleOffers: [
      '20% Off First Full-Service Groom or Bath',
      '$25 Off First Comprehensive Vet Wellness Exam',
      'Free Dental Brush or Nail Trim with First Visit'
    ],
    faqs: [
      { q: 'Does Perkfinity support mobile dog groomers too?', a: 'Yes! Mobile pet groomers select Mobile Business during signup and appear across their service cities and ZIP codes.' },
      { q: 'Does it integrate smoothly with our lobby check-in?', a: 'No IT integration needed — display the 5.5" x 8.5" counter stand by reception so pet parents scan with one hand while holding a leash.' },
      { q: 'How does SEO help pet parents find our clinic or groomer?', a: 'Our engine emits VeterinaryCare / LocalBusiness Schema.org markup paired with local keywords ("pet grooming", "vet exam", city & ZIP).' },
      { q: 'Can we share flea/tick season or holiday boarding promos?', a: 'Yes — launch unlimited seasonal perks from your dashboard anytime.' }
    ]
  },
  {
    slug: 'retail-ecommerce',
    name: 'Local Boutiques, Specialty Markets & Online D2C Brands',
    shortName: 'Retail & Online Brands',
    icon: '🛍️',
    serviceType: 'Retail Boutique & Online Brand Promo Code, SEO & Loyalty Platform',
    heroTitle: 'Grow Storefront Foot Traffic & Direct Online Sales — 0% Commission',
    metaTitle: 'Retail Boutique & D2C Brand Loyalty, Promo Codes & SEO | Perkfinity',
    metaDescription: 'Turn shoppers into repeat buyers online (Shopify/WooCommerce promo codes) and in-store (QR counter stands) with indexed Google SEO & ROI tracking for $149/mo.',
    heroSub: 'Designed for fashion & handbag boutiques, gourmet markets, gift shops, creative studios, and direct-to-consumer (D2C) online brands wanting exclusive promo distribution without public coupon-extension leaks.',
    signupCategories: ['Retail & Boutiques', 'Grocery & Gourmet Market', 'Photography & Creative', 'Entertainment & Recreation', 'Professional & Financial'],
    nicheIds: [],
    keywordRegex: /\b(boutique|retail|fashion|handbag|apparel|jewelry|gift\s+shop|market|gourmet|deli|wine|photo\w*|creative|print|arcade|entertainment|online|ecommerce|shopify|enya|inya)\b/i,
    painPoints: [
      { title: 'Browser Extensions Leak Promo Codes to Non-Customers', desc: 'Public coupon codes get scraped by Honey/Rakuten extensions and applied by shoppers who were already buying at full price.' },
      { title: 'High Meta / Instagram ROAS Volatility for D2C & Boutiques', desc: 'Ad costs fluctuate wildly, leaving boutiques and online shops with zero owned audience unless shoppers subscribe.' },
      { title: 'Online + Physical Channels Live in Silos', desc: 'Hybrid shops struggle to connect website checkout shoppers with nearby neighborhood foot traffic.' }
    ],
    roiMath: {
      headline: 'Own High-Margin Direct Sales Online & In-Store',
      detail: 'One $150+ boutique purchase or a handful of gated online promo code orders covers Starter ($149/mo) flat — while you keep 100% margin and zero marketplace cuts.'
    },
    sampleOffers: [
      '20% Off First Order (Exclusive Member Code)',
      '15% Off In-Store or Online Checkout',
      'Free Gift With $75+ Purchase (Local or Nationwide)'
    ],
    faqs: [
      { q: 'How does Perkfinity stop public browser extensions from scraping my promo code?', a: 'Shoppers must join your Perkfinity member list before tapping Claim & Reveal to unlock your verified promo code inside the app or web directory — protecting your margin.' },
      { q: 'Do I have to run a Shopify app or complex plugin?', a: 'No! Simply create the matching promo code (e.g. HIBRAND) in Shopify, WooCommerce, Squarespace, or Wix and paste it into Perkfinity.' },
      { q: 'What if I operate both a physical boutique and an ecommerce store?', a: 'Perkfinity’s Hybrid model supports both your countertop QR stand (with Map View pin) AND online checkout promo codes under one subscription.' },
      { q: 'Can multi-location retail boutiques aggregate reporting?', a: 'Yes — Scale ($499/mo) supports up to 5 locations under one brand account and includes concierge custom SEO copywriting plus POUF lifetime eligibility.' }
    ]
  }
];

const INDUSTRY_MAP = new Map(INDUSTRIES.map(ind => [ind.slug, ind]));

function getIndustryBySlug(slug) {
  return INDUSTRY_MAP.get(slugifyBasic(slug)) || null;
}

function matchMerchantToIndustrySlug(merchant) {
  if (!merchant) return 'retail-ecommerce';
  if (merchant.business_presence === 'online') {
    const text = `${merchant.business_name || ''} ${merchant.promo_description || ''} ${merchant.welcome_offer_text || ''}`;
    for (const ind of INDUSTRIES) {
      if (ind.slug !== 'retail-ecommerce' && ind.keywordRegex && ind.keywordRegex.test(text)) {
        return ind.slug;
      }
    }
    return 'retail-ecommerce';
  }

  const seo = classifyMerchantSEO(merchant);
  for (const ind of INDUSTRIES) {
    if (ind.nicheIds.includes(seo.nicheId)) return ind.slug;
  }

  const combinedText = `${merchant.business_name || ''} ${merchant.promo_description || ''} ${merchant.welcome_offer_text || ''} ${merchant.business_category || ''}`;
  for (const ind of INDUSTRIES) {
    if (ind.slug !== 'home-services' && ind.slug !== 'retail-ecommerce' && ind.keywordRegex && ind.keywordRegex.test(combinedText)) {
      return ind.slug;
    }
  }

  const cat = String(merchant.business_category || '').trim();
  if (cat === 'Restaurants & Dining') return 'restaurants';
  if (cat === 'Cafes, Bakery & Desserts') return 'cafes-bakeries';
  if (cat === 'Hair & Barber Shops') return 'hair-salons-barbers';
  if (cat === 'Beauty, Spa & Wellness') return 'nail-salons-spas';
  if (cat === 'Fitness & Movement') return 'fitness-wellness';
  if (cat === 'Education & Learning') return 'education-tutoring';
  if (cat === 'Pet Care & Services') return 'pet-services';
  if (cat === 'Home, Auto & Trade') return 'home-services';
  if (cat === 'Health & Medical') return 'chiropractors-clinics';
  return 'retail-ecommerce';
}

function resolveB2BLocationInfo(rawSlug, merchants = []) {
  const clean = slugifyBasic(rawSlug);
  if (!clean) return null;
  if (COUNTY_HUBS[clean]) return COUNTY_HUBS[clean];
  if (clean.endsWith('-county')) {
    const name = clean.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return { slug: clean, name, state: 'CA', type: 'county' };
  }
  const cityMatch = (merchants || []).find(m => slugifyBasic(m.city) === clean);
  if (cityMatch) {
    return { slug: clean, name: String(cityMatch.city).trim(), state: cityMatch.state || 'CA', type: 'city' };
  }
  const name = clean.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return { slug: clean, name, state: 'CA', type: 'city' };
}

function filterMerchantsForLocation(allMerchants, locSlug) {
  const clean = slugifyBasic(locSlug);
  const safeAll = Array.isArray(allMerchants) ? allMerchants : [];
  if (!clean) return [];
  const isCounty = isCountySlug(clean);
  return safeAll.filter(m => {
    if (m.business_presence === 'online') return false;
    if (isCounty) {
      const hub = resolveRegionHub(m.city, m.state);
      return hub && hub.slug === clean;
    }
    return slugifyBasic(m.city) === clean;
  });
}

function maxDateStr(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

function fmtIsoDate(d, fallback = '2026-12-05') {
  if (!d) return fallback;
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return fallback;
  const now = new Date();
  return (parsed > now ? now : parsed).toISOString().split('T')[0];
}

function computeQualifiedB2BLocations(localMerchants = [], onlineMerchants = [], templateDate = '2026-12-05') {
  const safeLocal = (Array.isArray(localMerchants) ? localMerchants : []).filter(m => m.business_presence !== 'online');
  const safeOnline = Array.isArray(onlineMerchants) ? onlineMerchants : [];
  const dedupedAll = [];
  const seenIds = new Set();
  [...safeLocal, ...safeOnline].forEach(m => {
    const key = m.id || slugifyBasic(m.business_name);
    if (!key || seenIds.has(key)) return;
    seenIds.add(key);
    dedupedAll.push(m);
  });

  // Tier A locations: cities (>= 1 non-online store) + county hubs (>= 1 store in region)
  const locationMap = new Map();
  const comboMap = new Map();

  function trackLocationAndCombo(locObj, merchant, indSlug, mod) {
    if (!locObj || !locObj.slug) return;
    const prevLoc = locationMap.get(locObj.slug);
    locationMap.set(locObj.slug, {
      slug: locObj.slug,
      name: locObj.name,
      state: locObj.state || 'CA',
      type: locObj.type,
      count: (prevLoc?.count || 0) + 1,
      lastmod: maxDateStr(prevLoc?.lastmod, mod)
    });

    const comboKey = `${indSlug}::${locObj.slug}`;
    const prevCombo = comboMap.get(comboKey);
    comboMap.set(comboKey, {
      industrySlug: indSlug,
      locationSlug: locObj.slug,
      locationName: locObj.name,
      locationState: locObj.state || 'CA',
      locationType: locObj.type,
      count: (prevCombo?.count || 0) + 1,
      lastmod: maxDateStr(prevCombo?.lastmod, mod)
    });
  }

  dedupedAll.forEach(m => {
    if (m.business_presence === 'online') return;
    const mod = maxDateStr(fmtIsoDate(m.updated_at), templateDate);
    const indSlug = matchMerchantToIndustrySlug(m);
    const cSlug = slugifyBasic(m.city);
    if (cSlug && !isCountySlug(cSlug)) {
      trackLocationAndCombo({
        slug: cSlug,
        name: String(m.city).trim(),
        state: m.state || 'CA',
        type: 'city'
      }, m, indSlug, mod);
    }
    const hub = resolveRegionHub(m.city, m.state);
    if (hub && hub.isCountyHub && hub.slug) {
      trackLocationAndCombo({
        slug: hub.slug,
        name: hub.name,
        state: m.state || 'CA',
        type: 'county'
      }, m, indSlug, mod);
    }
  });

  const activeCities = Array.from(locationMap.values())
    .sort((a, b) => (b.count - a.count) || a.name.localeCompare(b.name));

  // Tier B Doorway Guard: strictly >= 3 active stores for any Location × Industry pair
  const qualifiedCombos = Array.from(comboMap.values())
    .filter(c => c.count >= 3)
    .sort((a, b) => (b.count - a.count) || a.locationName.localeCompare(b.locationName));

  return { activeCities, qualifiedCombos };
}

module.exports = {
  INDUSTRIES,
  COUNTY_HUBS,
  slugifyBasic,
  isCountySlug,
  getIndustryBySlug,
  matchMerchantToIndustrySlug,
  resolveB2BLocationInfo,
  filterMerchantsForLocation,
  computeQualifiedB2BLocations
};
