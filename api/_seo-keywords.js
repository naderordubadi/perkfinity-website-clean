/**
 * _seo-keywords.js
 *
 * Smart Sub-Category & Real-Life Search Keyword Engine for Perkfinity SEO/GEO.
 * Analyzes a merchant's business_name, promo_description, welcome_offer_text, business_category,
 * and enriched AI fields (seo_niche_headline, seo_summary, seo_keywords) to automatically generate
 * service-first <=68c <title> tags, clean visible H1 subtitles, diverse specialty highlights,
 * grammatical <meta name="description"> tags, and exact Schema.org @type classifications.
 */

const RAW_CATEGORY_NOISE_RE = /^(?:restaurants?\s*&\s*dining|cafes?,?\s*bakery\s*&\s*desserts?|bakery\s*&\s*desserts?|cafes|grocery\s*&\s*gourmet\s*market|hair\s*&\s*barber\s*shops?|beauty,?\s*spa\s*&\s*wellness|fitness\s*&\s*movement|education\s*&\s*learning|health\s*&\s*medical|retail\s*&\s*boutiques?|professional\s*&\s*financial|home,?\s*auto\s*&\s*trade|pet\s*care\s*&\s*services?|entertainment\s*&\s*recreation|photography\s*&\s*creative|online\s*shopping\s*&\s*brand\s*perks|local\s*dining\s*&\s*retail|other)$/i;

const GENERIC_FILLER_HIGHLIGHT_RE = /^(?:dine[- ]in(?:\s+restaurant)?|take[- ]?out|delivery|food\s+delivery|online\s+(?:food\s+)?ordering|table\s+reservations?|free\s+consultation|haircut\s+discount|professional\s+services?|consulting\s+practice|business\s+(?:visibility|growth)|local\s+market|food\s+market|grocery\s+market|gourmet\s+market)$/i;

const NICHE_RULES = [
  {
    id: 'veterinary_care',
    test: /\b(veterinar\w*|vet\s+clinic|animal\s+hospital|animal\s+clinic|pet\s+hospital|pet\s+dental)\b/i,
    primaryNiche: 'Veterinary Clinic & Animal Hospital',
    categoryHeading: 'Pet Care, Grooming & Veterinary Deals',
    schemaType: 'VeterinaryCare',
    keywords: [
      'veterinary clinic deals',
      'vet exam coupons',
      'animal hospital specials',
      'pet wellness & vaccine discounts',
      'local vet care offers'
    ]
  },
  {
    id: 'dental_periodontics_ortho',
    test: /\b(dental|dentist|dentistry|perio|periodont\w*|implant|implants|orthodont\w*|invisalign|braces|clear\s+aligner\w*|endodont\w*|root\s+canal|oral\s*(?:&|and)?\s*(?:maxillofacial\s+)?surg\w*|maxillofacial|prosthodont\w*|porcelain\s+veneer\w*|dental\s+veneer\w*|pediatric\s+dent\w*|kids?\s+dent\w*|children'?s\s+dent\w*|pedodont\w*|emergency\s+dent\w*|sedation\s+dent\w*|teeth\s+whitening|gum\s+care|gum\s+treatment|dds|dmd)\b/i,
    primaryNiche: 'Dentist & Family Dental Care',
    categoryHeading: 'Dentist, Periodontist & Dental Care Deals',
    schemaType: 'Dentist',
    keywords: [
      'dental deals',
      'dentist coupons',
      'teeth cleaning & whitening specials',
      'new patient dental exam offers',
      'family dentistry discounts',
      'local dental care deals'
    ]
  },
  {
    id: 'optometry_vision',
    test: /\b(optometr\w*|eye\s+exam|eyewear|glasses|sunglasses|optician|vision\s+center|contact\s+lenses|lasik)\b/i,
    primaryNiche: 'Optometry, Eye Exams & Eyewear',
    categoryHeading: 'Optometry, Eye Exam & Glasses Deals',
    schemaType: 'Optician',
    keywords: [
      'optometrist deals',
      'eye exam coupons',
      'glasses & frames discounts',
      'contact lens specials',
      'vision care offers'
    ]
  },
  {
    id: 'chiro_pt_acupuncture',
    test: /\b(chiropract\w*|physical\s+therap\w*|physiotherap\w*|acupunctur\w*|sports\s+rehab|spinal\s+adjustment)\b/i,
    primaryNiche: 'Chiropractic, Physical Therapy & Rehab',
    categoryHeading: 'Chiropractic, Physical Therapy & Holistic Health Deals',
    schemaType: 'MedicalBusiness',
    keywords: [
      'chiropractor deals',
      'physical therapy coupons',
      'acupuncture specials',
      'spinal adjustment & pain relief offers',
      'sports rehab discounts'
    ]
  },
  {
    id: 'auto_repair',
    test: /\b(auto\s+repair|automotive|mechanic|smog|collision|brake|brakes|tire|tires|car\s+repair|body\s+shop|oil\s+change|transmission|motor|auto\s+body)\b/i,
    primaryNiche: 'Auto Repair & Car Service',
    categoryHeading: 'Auto Repair, Mechanic & Car Service Deals',
    schemaType: 'AutoRepair',
    keywords: [
      'auto repair deals',
      'mechanic coupons',
      'car repair discounts',
      'oil change specials',
      'brake service deals',
      'auto body & collision repair',
      'smog check & car maintenance',
      'automotive service offers'
    ]
  },
  {
    id: 'car_wash_detailing',
    test: /\b(car\s+wash|auto\s+detail\w*|car\s+detail\w*|ceramic\s+coating|window\s+tint\w*|paint\s+protection|ppf)\b/i,
    primaryNiche: 'Car Wash & Auto Detailing',
    categoryHeading: 'Auto Repair, Detailing & Car Service Deals',
    schemaType: 'AutoWash',
    keywords: [
      'car wash deals',
      'auto detailing coupons',
      'ceramic coating specials',
      'interior & exterior car detailing discounts',
      'window tinting offers'
    ]
  },
  {
    id: 'nail_salon',
    test: /\b(nail|nails|manicure|pedicure|mani-pedi|gel\s+nails|acrylic\s+nails|nail\s+spa|nail\s+bar|nail\s+salon|nail\s+saloon)\b/i,
    primaryNiche: 'Nail Salon, Manicure & Pedicure',
    categoryHeading: 'Nail Salon, Manicure & Pedicure Deals',
    schemaType: 'NailSalon',
    keywords: [
      'nail salon deals',
      'manicure & pedicure coupons',
      'gel nails discount',
      'acrylic nails specials',
      'nail spa offers',
      'mani pedi deals'
    ]
  },
  {
    id: 'japanese_head_spa_scalp',
    test: /\b(head\s+spa|japanese\s+head\s+spa|scalp\s+(?:spa|detox|treatment\w*|therap\w*))\b/i,
    primaryNiche: 'Japanese Head Spa & Scalp Treatments',
    categoryHeading: 'Spa, Massage, Skincare & Wellness Deals',
    schemaType: 'DaySpa',
    keywords: [
      'Japanese head spa deals',
      'deep scalp detox specials',
      'head spa & scalp treatment coupons',
      'hair & scalp revitalization offers',
      'relaxation spa discounts'
    ]
  },
  {
    id: 'hair_barber',
    test: /\b(hair|haircut|haircuts|barber|barbershop|hair\s+salon|blowout|balayage|stylist|bestcuts|cuts|colorist|shave)\b/i,
    primaryNiche: 'Hair Salon & Barbershop',
    categoryHeading: 'Hair Salon, Haircut & Barbershop Deals',
    schemaType: 'HairSalon',
    keywords: [
      'haircut deals',
      'hair salon coupons',
      'barbershop discounts',
      'mens & womens haircuts',
      'hair styling & color specials',
      'local salon offers'
    ]
  },
  {
    id: 'dermatology_skin_surgery',
    test: /\b(dermatolog\w*|mohs\s+surg\w*|skin\s+cancer\s+(?:screen\w*|surg\w*)|skin\s+surgery|skincredible)\b/i,
    primaryNiche: 'Dermatology, Skin Surgery & Cosmetic Skincare',
    categoryHeading: 'Dermatology, Skincare & Medical Aesthetics Deals',
    schemaType: 'MedicalClinic',
    keywords: [
      'dermatologist deals',
      'dermatology consultation specials',
      'skin evaluation & skin cancer screening offers',
      'medical & cosmetic dermatology discounts',
      'laser skincare & acne treatment coupons',
      'Botox & aesthetic skincare specials'
    ]
  },
  {
    id: 'med_spa_wellness',
    test: /\b(med\s*(?:&|and)?\s*spa|medspa|medical\s+spa|med\s*(?:&|and)?\s*wellness|botox|(?:lip|dermal|facial|cheek|jawline|cosmetic|aesthetic|injectable)\s+filler\w*|injectable\w*|juvederm|dysport|hydrafacial|laser\s+(?:treatment|hair|skin|removal)|aesthetic\s+(?:medicine|procedure\w*)|dermaplan\w*|dermal|dermfx|b12)\b/i,
    primaryNiche: 'Med Spa, Aesthetics & Skin Treatments',
    categoryHeading: 'Med Spa, Skincare & Aesthetics Deals',
    schemaType: 'DaySpa',
    keywords: [
      'med spa deals',
      'aesthetic treatment specials',
      'Botox & filler discounts',
      'laser skincare coupons',
      'facial & regenerative wellness offers'
    ]
  },
  {
    id: 'holistic_wellness_coaching',
    test: /\b(reiki|energy\s+service|energy\s+healing|energetic\s+healing|sound\s+bath|chakra|breathwork|hypnotherap\w*|life\s+coach\w*|holistic\s+healing)\b/i,
    primaryNiche: 'Holistic Wellness, Skincare & Energy Healing',
    categoryHeading: 'Spa, Holistic Wellness & Self-Care Deals',
    schemaType: 'HealthAndBeautyBusiness',
    keywords: [
      'holistic wellness deals',
      'energy healing & Reiki specials',
      'skincare & facial coupons',
      'mind-body self-care discounts',
      'local wellness studio offers'
    ]
  },
  {
    id: 'clean_skincare_beauty_products',
    test: /\b(hypochlorous|tallow|bakuchiol|astaxanthin|facial\s+spray|body\s+lotion|skin\s+essentials|balm,\s*soap|cleanser)\b/i,
    primaryNiche: 'Clean Skincare & Natural Beauty Products',
    categoryHeading: 'Clean Skincare, Beauty & Self-Care Deals',
    schemaType: 'HealthAndBeautyBusiness',
    keywords: [
      'clean skincare deals',
      'natural skincare & beauty promo codes',
      'facial cleanser & serum discounts',
      'hypochlorous spray & tallow balm specials',
      'nontoxic beauty offers'
    ]
  },
  {
    id: 'spa_skincare_massage',
    test: /\b(day\s*spa|wellness\s+(?:spa|studio|lounge|center)|facial|facials|skincare|skin\s*care|esthetician|aesthetic\w*|massage|waxing|lash|lashes|brow|brows|spa)\b/i,
    primaryNiche: 'Spa, Massage & Skincare',
    categoryHeading: 'Spa, Massage, Skincare & Wellness Deals',
    schemaType: 'DaySpa',
    keywords: [
      'spa deals',
      'day spa coupons',
      'facial & skincare discounts',
      'massage therapy offers',
      'esthetician & beauty specials'
    ]
  },
  {
    id: 'medical_clinic_healthcare',
    test: /\b(medical\s+clinic|urgent\s+care|physician|primary\s+care|pediatric\w*|podiatr\w*|dermatolog\w*|audiolog\w*|hearing\s+aid|medical\s+group)\b/i,
    primaryNiche: 'Medical Clinic & Healthcare Services',
    categoryHeading: 'Medical, Vision & Healthcare Deals',
    schemaType: 'MedicalBusiness',
    keywords: [
      'medical clinic deals',
      'healthcare & doctor specials',
      'new patient exam discounts',
      'local clinic coupons'
    ]
  },
  {
    id: 'art_gallery_cultural',
    test: /\b(art\s+gallery|fine\s+art|paintings?\s+gallery|exhibitions|art\s+studio)\b/i,
    primaryNiche: 'Fine Art Gallery, Fashion & Creative Classes',
    categoryHeading: 'Art Gallery, Boutique & Creative Shopping Deals',
    schemaType: 'ArtGallery',
    keywords: [
      'art gallery deals',
      'fine art & paintings specials',
      'wearable fashion & boutique discounts',
      'painting class & workshop coupons',
      'local gallery events & offers'
    ]
  },
  {
    id: 'photography_creative_design',
    test: /\b(photography|photographer|videograph\w*|web\s+design|website\s+design|graphic\s+design|brand\s+identity|packaging\s+design|visual\s+communication|creative\s+studio|redline\s+design|print\s+shop|branding\s+agency)\b/i,
    primaryNiche: 'Creative Studio, Branding & Design Services',
    categoryHeading: 'Photography, Branding & Creative Service Deals',
    schemaType: 'ProfessionalService',
    keywords: [
      'web design deals',
      'website design & branding discounts',
      'brand identity & graphic design deals',
      'logo design & packaging specials',
      'creative studio coupons'
    ]
  },
  {
    id: 'home_organizing_cleaning',
    test: /\b(home\s+organiz\w*|professional\s+organiz\w*|declutter\w*|downsiz\w*|unpack\w*|house\s+cleaning|maid\s+service|home\s+cleaning|window\s+cleaning|pressure\s+washing|carpet\s+cleaning)\b/i,
    primaryNiche: 'Home Organizing, Decluttering & Home Care',
    categoryHeading: 'Home Organizing, Cleaning & Trade Service Deals',
    schemaType: 'HomeAndConstructionBusiness',
    keywords: [
      'home organizing deals',
      'professional organizer specials',
      'decluttering & home organization discounts',
      'house cleaning & maintenance coupons',
      'local home service offers'
    ]
  },
  {
    id: 'home_services_remodeling',
    test: /\b(kitchen\s*(?:&|and)\s*bath|kitchen\s+remodel\w*|bath(?:room)?\s+remodel\w*|baths|remodel|remodeling|renovation|water\s+system|water\s+systems|filtration|plumbing|plumber|hvac|air\s+conditioning|roofing|solar|flooring|cabinets|contractor|home\s+improvement|handyman|landscaping|pest\s+control|pool\s*(?:&|and)?\s*spa|hot\s+tub|pool\s+service|electrician)\b/i,
    primaryNiche: 'Home Improvement, Remodeling & Home Services',
    categoryHeading: 'Home Improvement, Remodeling & Home Service Deals',
    schemaType: 'HomeAndConstructionBusiness',
    keywords: [
      'home improvement deals',
      'kitchen & bath remodeling discounts',
      'home services coupons',
      'local contractor specials',
      'water filtration & home upgrade offers'
    ]
  },
  {
    id: 'education_tutoring_stem',
    test: /\b(stem|stemtree|tutor|tutoring|academic\s+enrichment|learning\s+center|coding\s+(?:class\w*|camp\w*|academy|school|for\s+kids)|robotics|math\s+(?:tutor\w*|class\w*|program\w*)|science\s+(?:tutor\w*|camp\w*|class\w*)|test\s+prep|sat\s+prep|music\s+school|music\s+lessons|preschool|montessori)\b/i,
    primaryNiche: 'STEM Classes, Tutoring & Kids Education',
    categoryHeading: 'Tutoring, STEM Classes & Education Deals',
    schemaType: 'EducationalOrganization',
    keywords: [
      'tutoring deals',
      'STEM classes for kids',
      'coding & robotics camp discounts',
      'after-school program coupons',
      'math & science tutoring specials',
      'kids learning center offers'
    ]
  },
  {
    id: 'fitness_gym_yoga',
    test: /\b(gym|fitness|yoga|pilates|crossfit|workout|personal\s+training|martial\s+arts|karate|jiu\s+jitsu|kickboxing|barre)\b/i,
    primaryNiche: 'Fitness, Gym & Studio Classes',
    categoryHeading: 'Fitness, Gym, Yoga & Pilates Deals',
    schemaType: 'ExerciseGym',
    keywords: [
      'gym deals',
      'fitness studio coupons',
      'yoga & pilates class discounts',
      'personal training specials',
      'workout membership offers'
    ]
  },
  {
    id: 'smoothie_juice_acai',
    test: /\b(juicy|juice|smoothie|smoothies|acai|açaí|bowl|bowls|pressed\s+juice)\b/i,
    primaryNiche: 'Smoothies, Fresh Juice & Acai Bowls',
    categoryHeading: 'Smoothie, Juice Bar, Coffee & Cafe Deals',
    schemaType: 'CafeOrCoffeeShop',
    keywords: [
      'smoothie deals',
      'fresh juice bar coupons',
      'acai bowl discounts',
      'healthy drinks & cafe specials',
      'juice shop offers'
    ]
  },
  {
    id: 'coffee_tea_chai',
    test: /\b(coffee|espresso|roaster|roasters|chai|tea|matcha|latte|boba|cafe|café)\b/i,
    primaryNiche: 'Coffee, Specialty Tea & Cafe',
    categoryHeading: 'Smoothie, Juice Bar, Coffee & Cafe Deals',
    schemaType: 'CafeOrCoffeeShop',
    keywords: [
      'coffee shop deals',
      'cafe coupons',
      'specialty tea & chai discounts',
      'latte & matcha specials',
      'local coffeehouse offers'
    ]
  },
  {
    id: 'bakery_sweets_dessert',
    test: /\b(sweets|bakery|bakeshop|pastry|pastries|cookie|cookies|cake|cakes|cupcake|dessert|desserts|ice\s+cream|gelato|chocolate|confection|sourdough|jams|preserves)\b/i,
    primaryNiche: 'Bakery, Desserts & Specialty Treats',
    categoryHeading: 'Bakery, Desserts & Sweet Treat Deals',
    schemaType: 'Bakery',
    keywords: [
      'bakery deals',
      'dessert & specialty sweets coupons',
      'homemade jams & treats discounts',
      'pastries & baked goods specials',
      'local bakeshop offers'
    ]
  },
  {
    id: 'indian_restaurant',
    test: /\b(indian|curry|rasoi|sattva|chaska|tandoori|masala|biryani|tikka|naan|chaat)\b/i,
    primaryNiche: 'Indian Restaurant & Dining',
    categoryHeading: 'Restaurant, Dining & Takeout Deals',
    schemaType: 'Restaurant',
    keywords: [
      'Indian restaurant deals',
      'Indian food coupons',
      'curry & biryani specials',
      'lunch & dinner discounts',
      'restaurant takeout offers',
      'local dining deals'
    ]
  },
  {
    id: 'restaurant_dining',
    test: /\b(restaurant|dining|grill|bistro|taco|tacos|mexican|pizza|pizzeria|italian|sushi|ramen|thai|mediterranean|burger|burgers|bbq|deli|eatery|food\s+truck|catering|brunch|breakfast|diner|pancake|pancakes|waffle|omelet|omelette|yolk|steakhouse|seafood|burrito|burritos)\b/i,
    primaryNiche: 'Restaurant & Local Dining',
    categoryHeading: 'Restaurant, Dining & Takeout Deals',
    schemaType: 'Restaurant',
    keywords: [
      'restaurant deals',
      'dining coupons',
      'lunch & dinner specials',
      'takeout & food discounts',
      'local restaurant offers'
    ]
  },
  {
    id: 'artisan_hot_sauce_condiments',
    test: /\b(hot\s+sauce\w*|craft\s+sauce\w*|chili\s+crisp|artisan\s+condiment\w*|spice\s+co)\b/i,
    primaryNiche: 'Artisan Hot Sauce & Gourmet Condiments',
    categoryHeading: 'Grocery, Gourmet Market & Natural Food Deals',
    schemaType: 'GroceryStore',
    keywords: [
      'artisan hot sauce deals',
      'craft hot sauce promo codes',
      'gourmet condiments & pantry specials',
      'clean-ingredient hot sauce discounts',
      'specialty food coupons'
    ]
  },
  {
    id: 'grocery_gourmet_superfoods',
    test: /\b(grocery|gourmet\s+market|butcher|sea\s+moss|seamoss|superfood\w*|organic\s+market|farmers\s+market|health\s+food|specialty\s+food|vitamins|supplements)\b/i,
    primaryNiche: 'Gourmet Market, Grocery & Natural Superfoods',
    categoryHeading: 'Grocery, Gourmet Market & Natural Food Deals',
    schemaType: 'GroceryStore',
    keywords: [
      'gourmet market deals',
      'specialty grocery coupons',
      'sea moss & natural superfood discounts',
      'organic food market specials',
      'local grocery offers'
    ]
  },
  {
    id: 'pet_services',
    test: /\b(pet|dog|cat|grooming|groomer|boarding|doggy\s+daycare|pet\s+supply|pet\s+store|dog\s+walker)\b/i,
    primaryNiche: 'Pet Grooming & Pet Care',
    categoryHeading: 'Pet Care, Grooming & Veterinary Deals',
    schemaType: 'LocalBusiness',
    keywords: [
      'pet grooming deals',
      'dog grooming coupons',
      'pet store discounts',
      'doggy daycare & boarding specials'
    ]
  },
  {
    id: 'dry_cleaning_tailor',
    test: /\b(dry\s+clean\w*|laundry|laundromat|tailor|alterations)\b/i,
    primaryNiche: 'Dry Cleaning, Laundry & Alterations',
    categoryHeading: 'Dry Cleaning, Tailoring & Local Service Deals',
    schemaType: 'DryCleaningOrLaundry',
    keywords: [
      'dry cleaning deals',
      'alterations & tailoring coupons',
      'laundry service discounts',
      'local cleaners specials'
    ]
  },
  {
    id: 'florist_gifts',
    test: /\b(florist|flower\s+shop|flowers|floral|bouquet|gift\s+shop|gift\s+basket\w*)\b/i,
    primaryNiche: 'Florist, Bouquets & Gift Shop',
    categoryHeading: 'Florist, Gift Shop & Boutique Deals',
    schemaType: 'Florist',
    keywords: [
      'florist deals',
      'flower delivery coupons',
      'bouquet & floral arrangement discounts',
      'local gift shop offers'
    ]
  },
  {
    id: 'entertainment_recreation',
    test: /\b(arcade|escape\s+room|bowling|mini\s+golf|golf\s+simulator|entertainment|trampoline|amusement|event\s+venue|cinema)\b/i,
    primaryNiche: 'Entertainment, Games & Recreation',
    categoryHeading: 'Entertainment & Recreation Deals',
    schemaType: 'EntertainmentBusiness',
    keywords: [
      'entertainment deals',
      'recreation & activity coupons',
      'family fun discounts',
      'local event & venue specials'
    ]
  },
  {
    id: 'financial_legal_realestate',
    test: /\b(cpa|tax\s+prep\w*|accounting|bookkeep\w*|financial\s+advis\w*|wealth\s+management|insurance|real\s+estate|realtor|mortgage|escrow|attorney|law\s+firm|legal\s+services|notary)\b/i,
    primaryNiche: 'Financial, Tax, Legal & Real Estate Services',
    categoryHeading: 'Professional, Financial & Business Service Deals',
    schemaType: 'ProfessionalService',
    keywords: [
      'CPA & tax preparation deals',
      'financial advisory & insurance specials',
      'legal & real estate consultation offers',
      'local professional service discounts'
    ]
  },
  {
    id: 'business_consulting_tech',
    test: /\b(consulting|consultant|ucaas|telecom|voip|it\s+services|managed\s+it|cybersecurity|saas|marketing\s+agency|business\s+advisory|b2b|ai\s+solutions?|ai\s+consult\w*|workflow\s+automation)\b/i,
    primaryNiche: 'Business Consulting, IT & Telecom Services',
    categoryHeading: 'Professional, Financial & Business Service Deals',
    schemaType: 'ProfessionalService',
    keywords: [
      'business consulting deals',
      'UCaaS & cloud telecom specials',
      'IT & B2B service discounts',
      'free business consultation offers'
    ]
  },
  {
    id: 'apparel_fashion_retail',
    test: /\b(apparel|clothing|shirt|shirts|hawaiian|fashion|boutique|jewelry|shoes|footwear|handbag|handbags|trading\s+co|retail)\b/i,
    primaryNiche: 'Boutique, Apparel & Specialty Retail',
    categoryHeading: 'Apparel, Boutique & Retail Shopping Deals',
    schemaType: 'ClothingStore',
    keywords: [
      'clothing store deals',
      'boutique coupons',
      'apparel & fashion discounts',
      'local retail shopping offers',
      'promo codes & store specials'
    ]
  }
];

function extractShortOfferHook(offerText) {
  if (!offerText) return 'Exclusive Deal';
  const str = String(offerText).trim();
  const dollarOffMatch = str.match(/\$\d[\d,]*(?:\.\d{1,2})?\s*off\b/i);
  if (dollarOffMatch) return dollarOffMatch[0].replace(/\s+/g, ' ').replace(/off/i, 'Off');

  const pctOffMatch = str.match(/\d+%\s*off\b/i);
  if (pctOffMatch) return pctOffMatch[0].replace(/\s+/g, ' ').replace(/off/i, 'Off');

  const pctContextMatch = str.match(/\b(\d{1,2})%\s+(?:any\b|first\b|all\b|your\b|entire\b|discount\b|on\b|for\b|select\b)/i);
  if (pctContextMatch) return `${pctContextMatch[1]}% Off`;

  if (/\bbogo\b|buy\s+one,?\s+get\s+one/i.test(str)) return 'BOGO Deal';
  if (/\bfree\b.*\b(consultation|exam|assessment|evaluation|estimate|inspection|quote|class|session|trial)\b/i.test(str)) {
    return 'Free Consultation';
  }
  const freeItemMatch = str.match(/\bfree\s+([a-z0-9-]+(?:\s+[a-z0-9-]+){0,2}?)(?=\s+(?:with|on|when|for|over|at|purchase|order)\b|[,.!]|$)/i);
  if (freeItemMatch) {
    const item = freeItemMatch[1]
      .trim()
      .replace(/\b\w/g, c => c.toUpperCase());
    if (item.length >= 3 && item.length <= 22) return `Free ${item}`;
  }
  if (/\bfree\b/i.test(str)) return 'Free Bonus Offer';

  // Strip minimum-purchase thresholds ("orders over $35", "spend $50") before matching $XX price specials
  const withoutThresholds = str
    .replace(/\b(?:on\s+|with\s+)?(?:orders?|purchases?)\s+(?:over|of|above)\s+\$\d[\d,]*(?:\.\d{1,2})?\b/gi, '')
    .replace(/\b(?:over|above|minimum|min\.?|spend(?:ing)?)\s+\$\d[\d,]*(?:\.\d{1,2})?\b/gi, '');

  const forPriceMatch =
    withoutThresholds.match(/\bfor\s+\$(\d[\d,]*(?:\.\d{1,2})?)\b/i) ||
    withoutThresholds.match(/\$(\d[\d,]*(?:\.\d{1,2})?)\b/);
  if (forPriceMatch) return `$${forPriceMatch[1]} Special`;

  return 'Verified Deal';
}

function stripFreebieGiveaways(offerText, rawCat) {
  if (!offerText) return '';
  if (/cafe|bakery|dessert|restaurant|dining|grocery/i.test(rawCat || '')) {
    return offerText;
  }
  return String(offerText).replace(
    /\bfree\s+(?:cup\s+of\s+)?(?:coffee|tea|chai|drink|beverage|smoothie|cookie|pastry|gift|tote|bag|shirt|sample)\b/gi,
    ''
  );
}

function refineMatchedRule(rule, merchantText) {
  if (!rule) return rule;
  if (rule.id === 'dental_periodontics_ortho') {
    const firstLine = merchantText.split(/\n|\.|—/)[0] || '';
    const hasPediatricInName = /\b(pediatric\s+dent\w*|kids?\s+dent\w*|children'?s\s+dent\w*|pedodont\w*)\b/i.test(firstLine);
    const hasOralSurgInName = /\b(oral\s*(?:&|and)?\s*(?:maxillofacial\s+)?surg\w*|maxillofacial|emergency\s+dent\w*)\b/i.test(firstLine);
    const hasPerioInName = /\b(perio|periodont\w*|implant|implants)\b/i.test(firstLine) && !hasOralSurgInName;
    const hasOrthoInName = /\b(orthodont\w*|invisalign|braces|clear\s+aligner\w*)\b/i.test(firstLine);
    const isGeneralFamilyCosmetic = /\b(family\s+dentist\w*|cosmetic\s+dentist\w*|crowns|teeth\s+whitening|wisdom\s+teeth)\b/i.test(merchantText);

    if (hasPediatricInName || (!isGeneralFamilyCosmetic && /\b(pediatric\s+dent\w*|kids?\s+dent\w*|children'?s\s+dent\w*|pedodont\w*)\b/i.test(merchantText))) {
      return {
        ...rule,
        primaryNiche: 'Pediatric Dentist & Kids Dental Care',
        keywords: [
          'pediatric dentist deals',
          'kids dentist & dental exam coupons',
          'children\'s teeth cleaning & fluoride specials',
          'gentle pediatric dentistry discounts',
          'kids dental care offers',
          'dentist coupons'
        ]
      };
    }
    if (hasPerioInName || (!isGeneralFamilyCosmetic && !hasOralSurgInName && /\b(perio|periodont\w*|implant|implants|gum\s+care|gum\s+disease|gingiv\w*)\b/i.test(merchantText))) {
      return {
        ...rule,
        primaryNiche: 'Periodontist, Dental Implants & Dentist',
        keywords: [
          'perio dental deals',
          'periodontist & dental implants specials',
          'dental deals',
          'dentist coupons',
          'new patient dental exam offers',
          'gum care & periodontal treatment discounts',
          'dental implant consultation deals',
          'teeth cleaning & dental care specials'
        ]
      };
    }
    if (hasOrthoInName || (/\b(orthodont\w*|invisalign|braces|clear\s+aligner\w*)\b/i.test(merchantText) && !isGeneralFamilyCosmetic)) {
      return {
        ...rule,
        primaryNiche: 'Orthodontist, Invisalign & Braces',
        keywords: [
          'orthodontist deals',
          'braces & Invisalign discounts',
          'dental deals',
          'dentist coupons',
          'orthodontic consultation specials',
          'teeth alignment offers'
        ]
      };
    }
    if (hasOralSurgInName || (!isGeneralFamilyCosmetic && /\b(oral\s*(?:&|and)?\s*(?:maxillofacial\s+)?surg\w*|maxillofacial|wisdom\s+teeth\s+(?:removal|extract\w*)|tooth\s+extract\w*|sedation\s+dent\w*|emergency\s+dent\w*|endodont\w*|root\s+canal\s+specialist)\b/i.test(merchantText))) {
      return {
        ...rule,
        primaryNiche: 'Oral Surgery, Wisdom Teeth & Emergency Dentist',
        keywords: [
          'oral surgeon & wisdom teeth deals',
          'emergency dentist & toothache coupons',
          'dental implants & tooth extraction specials',
          'sedation & root canal dentistry discounts',
          'urgent dental exam offers',
          'dentist coupons'
        ]
      };
    }
    if (!/\bfamily\s+dent\w*\b/i.test(merchantText) && !/\b(?:wood|stone|brick|cabinet)\s+veneer/i.test(merchantText) && /\b(porcelain\s+veneer\w*|dental\s+veneer\w*|veneer\w*|smile\s+makeover\w*|lumineer\w*|full\s+mouth\s+reconstruct\w*)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Cosmetic Dentist, Veneers & Smile Makeovers',
        keywords: [
          'cosmetic dentist deals',
          'porcelain veneers & smile makeover specials',
          'professional teeth whitening coupons',
          'aesthetic dentistry & crowns discounts',
          'cosmetic dental consultation offers',
          'dentist coupons'
        ]
      };
    }
    if (isGeneralFamilyCosmetic) {
      return {
        ...rule,
        primaryNiche: 'Family & Cosmetic Dentist, Crowns & Teeth Whitening',
        keywords: [
          'family dentist deals',
          'cosmetic dentistry & teeth whitening specials',
          'dental crowns & fillings discounts',
          'root canal & wisdom teeth care offers',
          'dentist coupons',
          'new patient dental consultation deals'
        ]
      };
    }
  }
  if (rule.id === 'home_services_remodeling') {
    if (/\b(kitchen|bath|baths|bathroom|remodel\w*|renovat\w*|cabinet\w*)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Kitchen & Bath Remodeling & Flooring',
        keywords: [
          'kitchen remodel deals',
          'bathroom remodel specials',
          'kitchen & bath remodeling discounts',
          'flooring & cabinet installation offers',
          'home improvement deals',
          'local remodeling contractor coupons'
        ]
      };
    }
    if (/\b(water\s+system\w*|water\s+filtrat\w*|water\s+soften\w*|reverse\s+osmosis)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Water Filtration Systems & Home Improvement',
        keywords: [
          'water filtration system deals',
          'whole house water softener discounts',
          'reverse osmosis drinking water specials',
          'home improvement deals',
          'local water system coupons'
        ]
      };
    }
    if (/\b(pool\s*(?:&|and)?\s*spa|hot\s*tub|pool\s+service|pool\s+cleaning|jacuzzi)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Pool & Spa Service & Maintenance',
        keywords: [
          'pool & spa service deals',
          'pool cleaning & maintenance coupons',
          'hot tub & spa repair specials',
          'home maintenance discounts'
        ]
      };
    }
    if (/\b(plumb\w*|drain|water\s+heater)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Plumbing, Drain & Water Heater Service',
        keywords: [
          'plumber deals',
          'plumbing & drain cleaning coupons',
          'water heater repair specials',
          'emergency plumbing discounts'
        ]
      };
    }
    if (/\b(hvac|air\s+conditioning|heating|furnace|ac\s+repair)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'HVAC, Air Conditioning & Heating Service',
        schemaType: 'HVACBusiness',
        keywords: [
          'HVAC & AC repair deals',
          'air conditioning tune-up coupons',
          'heating & furnace service specials',
          'home comfort discounts'
        ]
      };
    }
  }
  if (rule.id === 'restaurant_dining') {
    if (/\b(pizza|pizzeria)\b/i.test(merchantText.slice(0, 80))) {
      const hasItalian = /\b(italian|italy|pasta|lasagna)\b/i.test(merchantText);
      return {
        ...rule,
        primaryNiche: hasItalian ? 'Pizza, Pasta & Italian Restaurant' : 'Pizza Restaurant & Takeout',
        keywords: [
          'pizza deals',
          'pizzeria & takeout coupons',
          'Italian restaurant & pasta specials',
          'lunch & dinner pizza offers',
          'family pizza & wings discounts',
          'local restaurant vouchers'
        ]
      };
    }
    if (/\b(italian|italy|pasta|risotto|trattoria|osteria|tiramisu|lasagna)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Italian Restaurant & Catering',
        keywords: [
          'Italian restaurant deals',
          'Italian dining coupons',
          'Italian catering specials',
          'pasta & gourmet Italian discounts',
          'lunch & dinner offers',
          'local Italian food vouchers'
        ]
      };
    }
    if (/\b(brunch|breakfast|pancake\w*|omelet\w*|benedict|broken\s+yolk|morning\s+cafe)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Breakfast, Brunch & Daytime Cafe',
        keywords: [
          'breakfast & brunch deals',
          'weekend brunch specials',
          'morning cafe & diner coupons',
          'family breakfast restaurant offers',
          'local brunch discounts'
        ]
      };
    }
    if (/\b(catering|caterer|corporate\s+catering|event\s+catering)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Restaurant & Event Catering',
        keywords: [
          'catering deals',
          'restaurant & event catering coupons',
          'party & corporate catering discounts',
          'dining & food offers',
          'local restaurant vouchers'
        ]
      };
    }
  }
  if (rule.id === 'education_tutoring_stem') {
    if (/\b(stem|stemtree|coding|robotics)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'K-12 STEM Classes, Coding, Robotics & Tutoring',
        keywords: [
          'Stemtree deals & coupons',
          'STEM classes for kids deals',
          'coding & robotics camp discounts',
          'math & science tutoring specials',
          'after-school STEM program offers',
          'homeschool STEM enrichment deals',
          'kids learning center coupons'
        ]
      };
    }
  }
  if (rule.id === 'business_consulting_tech') {
    if (/\b(ucaas|telecom|voip|ccaas|sd-wan|microsoft\s+teams|cybersecurity|cloud\s+migration)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Cloud Voice (UCaaS), Telecom & IT Advisory',
        keywords: [
          'UCaaS & cloud phone system deals',
          'Microsoft Teams Voice & telecom consulting',
          'AI contact center (CCaaS) & SD-WAN advisory',
          'cybersecurity & cloud migration consultation',
          'B2B telecom & IT advisor offers'
        ]
      };
    }
    if (/\b(ai\s+consult\w*|ai\s+solutions?|ai\s+tools?|workflow\s+automation|task\s+automation|understand\s+ai)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Small-Business AI Consulting & Workflow Automation',
        keywords: [
          'small business AI consulting deals',
          'workflow automation & productivity consulting',
          'AI implementation & team training offers',
          'free AI business consultation',
          'marketing & email automation advisory'
        ]
      };
    }
    if (/\b(public\s+relations|\bpr\b|marketing|communications)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Marketing, Public Relations & Business Consulting',
        keywords: [
          'marketing & PR consulting deals',
          'public relations & communications strategy',
          'business consulting specials',
          'free marketing consultation offers'
        ]
      };
    }
  }
  if (rule.id === 'apparel_fashion_retail') {
    if (/\b(handbag\w*|shoulder\s+bag\w*|vegan\s+leather|quilted\s+bag\w*)\b/i.test(merchantText) && !/\b(shirt\w*|hawaiian|surf)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Designer Handbags & Luxury Accessories',
        keywords: [
          'designer handbag promo codes',
          'luxury shoulder bag & tote deals',
          'vegan leather handbag discounts',
          'women\'s accessories coupons',
          'online fashion boutique offers'
        ]
      };
    }
  }
  if (rule.id === 'dermatology_skin_surgery') {
    if (/\b(botox|dysport|filler\w*|halo|bbl|microneedl\w*|laser|coolsculpt\w*|kybella|cosmetic\s+skincare|skincredible)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Botox, Fillers, Laser Skincare & Dermatology',
        keywords: [
          'Botox deals',
          'skincare & cosmetic dermatology deals',
          'dermal filler & laser skincare coupons',
          'dermatologist & skin evaluation specials',
          'HALO & BBL laser resurfacing discounts',
          'RF microneedling & acne treatment offers',
          'Mohs surgery & skin cancer screening'
        ]
      };
    }
  }
  if (rule.id === 'med_spa_wellness') {
    if (/\b(hydrafacial|diamondglow|microneedl\w*|morpheus8?|ipl|photofacial\w*|fraxel|co2\s+laser|laser\s+hair|laser\s+skin|chemical\s+peel\w*|dysport|juvederm|jüvederm|restylane|sculptra|lip\s+filler\w*|dermfx)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Botox, Fillers, Facials & Laser Med Spa',
        keywords: [
          'Botox deals',
          'facial & HydraFacial deals',
          'lip filler & dermal filler deals',
          'med spa deals',
          'Dysport & injectable specials',
          'microneedling & Morpheus8 coupons',
          'laser hair removal & IPL photofacial offers',
          'chemical peel & laser skin resurfacing deals'
        ]
      };
    }
    if (/\b(regenerative|b12|iv\s+therapy|hormone|peptide\w*|longevity|whole\s+person)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Medical Spa, Regenerative Wellness & B12 Aesthetics',
        keywords: [
          'med spa & wellness deals',
          'B12 shot & regenerative wellness specials',
          'medical spa coupons',
          'Botox & aesthetic medicine discounts',
          'holistic med spa & longevity offers',
          'facial & wellness treatment deals'
        ]
      };
    }
  }
  if (rule.id === 'coffee_tea_chai') {
    if (/\b(coffee\s+roaster\w*|roaster\w*|roasted\s+specialty\s+coffee|coffee\s+beans)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Specialty Coffee Roasters & Fresh Coffee Beans',
        keywords: [
          'coffee roaster deals',
          'freshly roasted coffee beans promo codes',
          'specialty coffee discounts',
          'small-batch coffee coupons',
          'local coffee roasters offers'
        ]
      };
    }
    if (/\b(chai|matcha|tea|boba)\b/i.test(merchantText) && !/\b(coffee|espresso|roaster\w*)\b/i.test(merchantText)) {
      return {
        ...rule,
        primaryNiche: 'Specialty Chai, Matcha & Tea',
        keywords: [
          'chai & specialty tea deals',
          'ceremonial matcha discounts',
          'artisan tea & latte coupons',
          'cafe & tea shop specials',
          'local tea offers'
        ]
      };
    }
  }
  return rule;
}

const SPECIALTY_TERM_EXTRACTORS = [
  { test: /\bperiodontist\b|\bperiodontal\b/i, term: 'periodontist & gum care' },
  { test: /\bdental\s+implant/i, term: 'dental implants' },
  { test: /\bpreventive\s+gum\s+care\b/i, term: 'preventive gum care' },
  { test: /\bsmile\s+transformation/i, term: 'smile restoration' },
  { test: /\bfamily\s+dentist\w*\b/i, term: 'family & cosmetic dentistry' },
  { test: /^(?!.*\bfamily\s+dentist\w*\b).*\bcosmetic\s+dentist\w*\b/is, term: 'cosmetic & aesthetic dentistry' },
  { test: /\bcrowns?\b|\bendodont\w*\b|\broot\s+(?:canal|treatment)\b/i, term: 'crowns, fillings & endodontics' },
  { test: /\bteeth\s+whitening\b/i, term: 'professional teeth whitening' },
  { test: /\binvisalign\b/i, term: 'Invisalign clear aligners' },
  { test: /\borthodont\w*\b|\bbraces\b|\baligners?\b/i, term: 'braces, clear aligners & orthodontic consultations' },
  { test: /\bpediatric\s+dent\w*\b|\bkids?\s+dent\w*\b|\bchildren'?s\s+dent\w*\b|\bpedodont\w*\b/i, term: 'pediatric dentistry & kids dental care' },
  { test: /\boral\s*(?:&|and)?\s*(?:maxillofacial\s+)?surg\w*\b|\bmaxillofacial\b|\bwisdom\s+teeth\s+(?:removal|extract\w*)\b|\bsedation\s+dent\w*\b/i, term: 'oral surgery, wisdom teeth removal & sedation dentistry' },
  { test: /\b(?:porcelain|dental|cosmetic)\s+veneer\w*\b|\bsmile\s+makeover\w*\b|\blumineer\w*\b/i, term: 'porcelain veneers & smile makeovers' },
  { test: /\bemergency\s+dent\w*\b|\burgent\s+dent\w*\b|\bsame-day\s+dent\w*\b/i, term: 'same-day emergency dental care' },
  { test: /\bcollision\s+repair\b|\bauto\s+body\b/i, term: 'auto body & collision repair' },
  { test: /\bsmog\s+station\b|\bsmog\b/i, term: 'smog inspection' },
  { test: /\bsynthetic\s+oil\s+change\b|\boil\s+change\b/i, term: 'full synthetic oil changes' },
  { test: /\bauto\s+repair\s+and\s+tires\b|\blms\s+auto\b|\btires\b.*\brepair\b/i, term: 'tires, brakes & certified auto repair' },
  { test: /\bhvac\b|\bheating\s*(?:&|and)\s*air\s+conditioning\b/i, term: 'heating & air conditioning (HVAC)' },
  { test: /\bresidential\s+and\s+light\s+commercial\b|\bac\s+repair\b/i, term: 'residential & commercial HVAC service' },
  { test: /\breverse\s+osmosis\b|\bwhole-home\s+softening\b|\bwater\s+filtrat\w*\b|\bwater\s+systems?\b/i, term: 'whole-home water softeners, filtration & reverse osmosis' },
  { test: /\bwearable\s+fashion\b|\bdesigner\s+clothing\b/i, term: 'wearable fashion & boutique art' },
  { test: /\bpainting\s+classes\b|\bworkshops\b/i, term: 'painting classes & workshops' },
  { test: /\bhandbags?\b|\bshoulder\s+bags?\b/i, term: 'designer handbags & shoulder bags' },
  { test: /\bvegan\s+leather\b|\bjacquard\b|\btotes?\b/i, term: 'vegan leather & structured totes' },
  { test: /\bbrand\s+identity\b/i, term: 'brand identity design' },
  { test: /\bpackaging\s+design\b/i, term: 'packaging design' },
  { test: /\bvisual\s+communication\b/i, term: 'visual communication' },
  { test: /\bpublic\s+relations\b|\bmarketing\s*(?:,|&|and)\s*public\s+relations\b/i, term: 'marketing & public relations consulting' },
  { test: /\bcommunications\s+advisory\b|\beducational\s+program/i, term: 'communications & program strategy' },
  { test: /\bworkflow\s+automation\b|\bai\s+(?:solutions?|consult\w*|tools?)\b|\bunderstand\s+ai\b/i, term: 'small-business AI consulting & workflow automation' },
  { test: /\bdeclutter/i, term: 'home decluttering' },
  { test: /\bkitchens,\s*closets\b|\bhome\s+organization\b|\borganizing\s+your\s+home\b/i, term: 'closet, garage & kitchen organizing' },
  { test: /\bkitchen\s+(?:and|&)\s+bathroom\s+remodel/i, term: 'kitchen & bathroom remodeling' },
  { test: /\bflooring\s+installation/i, term: 'flooring installation' },
  { test: /\bsea\s*moss\b|\bseamoss\b/i, term: 'natural sea moss & ocean superfoods' },
  { test: /\bhomemade\s+jams\b|\bpreserves\b/i, term: 'homemade jams & fruit preserves' },
  { test: /\bhot\s+sauces?\b/i, term: 'small-batch clean-ingredient hot sauce' },
  { test: /\bcoffee\s+roaster\w*\b|\broasted\s+specialty\s+coffee\b|\bcoffee\s+beans\b/i, term: 'freshly roasted specialty coffee beans' },
  { test: /\bcinnamon\s+rolls?\b|\bsweet\s+pastries\b/i, term: 'homemade cinnamon rolls & sweet pastries' },
  { test: /\bcheesecake\w*\b/i, term: 'handcrafted small-batch cheesecakes' },
  { test: /\btea\s+craftsmanship\b|\bloose-leaf\s+tea\b|\btealucky\b/i, term: 'sustainable artisan & specialty teas' },
  { test: /\bchai\b|\bassam\s+black\s+tea\b/i, term: 'fresh-ground Indian masala chai' },
  { test: /\bmatcha\b/i, term: 'ceremonial matcha' },
  { test: /\bhead\s+spa\b|\bscalp\s+(?:detox|care|treatment)/i, term: 'Japanese head spa & deep scalp detox' },
  { test: /\btallow\b/i, term: 'grass-fed tallow balms & clean skincare' },
  { test: /\bhypochlorous\b/i, term: 'hypochlorous acid facial spray' },
  { test: /\bgreen\s+chemistry\b|\bbakuchiol\b/i, term: 'green-chemistry cleansers & body care' },
  { test: /\breiki\b/i, term: 'Reiki energy healing' },
  { test: /\bdermatolog\w*\b/i, term: 'board-certified medical & surgical dermatology' },
  { test: /\bskin\s+evaluation\b|\bskin\s+cancer\b|\bmohs\b/i, term: 'skin evaluations & skin cancer checks' },
  { test: /\bb12\b|\bregenerative\s+therap\w*\b/i, term: 'B12 shots & regenerative wellness' },
  { test: /\baesthetic\s+(?:medicine|procedure)/i, term: 'aesthetic medicine & injectables' },
  { test: /\bbotox\b|\bdysport\b|\bxeomin\b|\bdaxxify\b/i, term: 'Botox & Dysport' },
  { test: /\b(?:lip|dermal|facial|cheek|jawline|cosmetic|aesthetic)\s+filler\w*\b|\bjuvederm\b|\bjüvederm\b|\brestylane\b|\bsculptra\b/i, term: 'lip & dermal fillers' },
  { test: /\bhydrafacial\b|\bdiamondglow\b/i, term: 'HydraFacial & DiamondGlow facials' },
  { test: /\bmorpheus8?\b/i, term: 'Morpheus8 microneedling' },
  { test: /\brf\s+microneedl\w*\b/i, term: 'RF microneedling' },
  { test: /^(?!.*\bmorpheus8?\b)(?!.*\brf\s+microneedl\w*\b).*\bmicroneedl\w*\b/is, term: 'microneedling treatments' },
  { test: /\bhalo\b.*\blaser|\bbbl\b.*\blaser|\blaser\s+dermatolog\w*/i, term: 'HALO & BBL laser skin resurfacing' },
  { test: /\bkybella\b|\bpdo\s+thread|\bthread\s+lift/i, term: 'Kybella, PRF & PDO thread lifts' },
  { test: /\bipl\b|\bphotofacial\w*\b|\bfraxel\b|\bco2\s+laser\b|\blaser\s+skin\b/i, term: 'IPL photofacials & laser resurfacing' },
  { test: /\blaser\s+hair\s+removal\b/i, term: 'laser hair removal' },
  { test: /\bchemical\s+peel\w*\b|\bdermaplan\w*\b/i, term: 'chemical peels & facial skincare' },
  { test: /\bcoolsculpt\w*\b|\bemsculpt\b|\bbody\s+contour\w*\b/i, term: 'CoolSculpting & body contouring' },
  { test: /\bhawaiian\s+shirts\b/i, term: 'USA-made Hawaiian shirts' },
  { test: /\btandoor\w*\b|\bbiryani\w*\b|\btikka\s+masala\b|\bbutter\s+chicken\b/i, term: 'tandoori specialties, curries & biryani' },
  { test: /\bnaans?\b|\bchaats?\b|\blunch\s+combos?\b/i, term: 'freshly baked naan & Indian lunch specials' },
  { test: /\bweekday\s+breakfast\b|\bweekend\s+brunch\b|\bbrunch\s+destination\b/i, term: 'weekday breakfast & weekend brunch' },
  { test: /\bpizzas?\b|\bhand-tossed\b/i, term: 'hand-tossed & gourmet pizza' },
  { test: /\bgluten-free\s+(?:pizza|crust|pasta)\b/i, term: 'gluten-free crust & vegan options' },
  { test: /\blasagna\b|\bravioli\b|\bpasta\b/i, term: 'homemade pasta & Italian entrees' },
  { test: /\bitalian\b|\bitaly\b/i, term: 'authentic Italian dining' },
  { test: /\bcatering\b/i, term: 'event & party catering' },
  { test: /\bgourmet\s+(?:dining|cuisine|entrees?|meals?|kitchen)\b/i, term: 'gourmet dining' },
  { test: /\bsmoothie\w*\b|\bacai\b/i, term: 'fresh fruit smoothies & acai bowls' },
  { test: /\bboba\b|\bfresh\s+juices?\b/i, term: 'boba teas & fresh-squeezed juices' },
  { test: /\bhaircut\w*\b|\bbarber/i, term: 'men\'s & women\'s haircuts & styling' },
  { test: /\bstem\b|\bstemtree\b/i, term: 'K-12 STEM classes & one-on-one enrichment' },
  { test: /\bcoding\b|\brobotics\b|\belectronics\b/i, term: 'coding, robotics & electronics programs' },
  { test: /\btutor\w*\b|\bmath\w*\b.*\bscience\b/i, term: 'math & science tutoring' },
  { test: /\bafter-school\b|\bsummer\s+camps?\b|\bhomeschool\w*\b/i, term: 'after-school programs, STEM camps & homeschooling' },
  { test: /\bvoip\b|\bucaas\b|\btelecom\b/i, term: 'UCaaS cloud voice & telecom advisory' },
  { test: /\bmicrosoft\s+teams\b|\bccaas\b|\bsd-wan\b|\bcybersecurity\b/i, term: 'Microsoft Teams Voice, CCaaS & SD-WAN' }
];

function extractDynamicSpecialtyTerms(bName, desc, offer) {
  const fullText = `${bName} ${desc} ${offer}`;
  const found = [];
  for (const item of SPECIALTY_TERM_EXTRACTORS) {
    if (item.test.test(fullText)) {
      found.push(item.term);
      if (found.length >= 10) break;
    }
  }
  return found;
}

function isMostlyAllCaps(str) {
  const letters = String(str || '').replace(/[^A-Za-z]/g, '');
  if (letters.length < 12) return false;
  const upper = letters.replace(/[^A-Z]/g, '').length;
  return upper / letters.length > 0.75;
}

const NON_SENTENCE_ABBREV_RE = /^(?:dr|mr|mrs|ms|prof|rev|hon|st|mt|jr|sr|inc|co|ltd|corp|llc|est|vs|no|dept|ste|suite|apt|ave|blvd|rd|ln|ct|pl)$/i;

function isRealSentenceEnd(str, index) {
  const ch = str[index];
  if (ch === '!' || ch === '?') return true;
  if (ch !== '.') return false;
  const before = str.slice(0, index);
  // Ignore single uppercase initials ("Ajay B.", "Christen S.") or dotted acronyms ("U.S.", "D.D.S.")
  if (/(?:^|[\s(])(?:[A-Z]\.)*[A-Z]$/.test(before)) return false;
  const wordMatch = before.match(/([A-Za-z]+)$/);
  if (wordMatch && NON_SENTENCE_ABBREV_RE.test(wordMatch[1])) return false;
  return true;
}

function findLastRealSentenceEnd(str, minIndex) {
  const matches = [...str.matchAll(/[.!?](?=\s|$)/g)];
  for (let i = matches.length - 1; i >= 0; i--) {
    const idx = matches[i].index;
    if (idx < minIndex) break;
    if (isRealSentenceEnd(str, idx)) return idx;
  }
  return -1;
}

function findFirstRealSentenceEnd(str) {
  const matches = [...str.matchAll(/[.!](?=\s)/g)];
  for (const m of matches) {
    if (isRealSentenceEnd(str, m.index)) return m.index;
  }
  return -1;
}

function cleanFallbackWordCut(s) {
  return String(s || '')
    // Strip trailing incomplete honorific ("...by Dr.") or middle-initial name stub ("...and Dr. Christen S.")
    .replace(/\s+(?:(?:and|with|along\s+with|by)\s+)?(?:Dr|Mr|Mrs|Ms|Prof)\.\s*$/i, '')
    .replace(/\s+(?:(?:and|with|along\s+with|by)\s+)?(?:(?:Dr|Mr|Mrs|Ms|Prof)\.\s+)?(?:[A-Z][a-z'-]+\s+)*[A-Z]\.\s*$/, '')
    // Strip trailing new-clause starter right after a comma/semicolon ("...Bergman, our practice")
    .replace(/[;,]\s+(?:our|we|they|it|where|which|who)(?:\s+\w+)?\s*$/i, '')
    // Strip dangling prepositions, conjunctions, articles, auxiliaries, and transitive lead-in verbs
    .replace(/\s+\b(?:for|to|with|and|or|of|in|on|at|by|from|the|a|an|our|their|your|is|are|was|were|as|that|which|has|have|can|will|offers?|provides?|serves?|features?|specializes?|delivers?|brings?|includes?|featuring|offering|providing|serving)\s*$/i, '')
    .replace(/[.,;:\s]+$/, '');
}

function buildSmartBioSnippet(bName, desc) {
  if (!desc) return '';
  let paragraphs = String(desc).split(/\n+/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  while (paragraphs.length > 1) {
    const first = paragraphs[0];
    const restLen = paragraphs.slice(1).join(' ').length;
    if (restLen < 80) break;
    const isShortHeading = first.length <= 55 && !first.endsWith('.') && !/\.\s/.test(first);
    const isIntroBanner = /^(?:welcome\s+to|greetings\s+from|what\s+we\s+stand\s+for|our\s+philosophy|our\s+[\w\s]{2,25}\s+journey|glow\s+with)\b/i.test(first);
    if (isShortHeading || isIntroBanner || isMostlyAllCaps(first)) {
      paragraphs.shift();
      continue;
    }
    break;
  }

  let clean = paragraphs.join(' ').replace(/\s+/g, ' ').trim();
  if (isMostlyAllCaps(clean)) {
    clean = clean.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, m => m.toUpperCase());
  }

  // Skip repetitive "Welcome to <Business Name> [in City][,|.|!]" intro if deeper bio follows
  const welcomePrefixRe = /^welcome\s+to\s+[^.!]+(?:[.,!]\s*|\s+(?:where|in)\s+)/i;
  if (welcomePrefixRe.test(clean) && clean.length > 140) {
    const firstSentenceEnd = findFirstRealSentenceEnd(clean);
    if (firstSentenceEnd > 0 && firstSentenceEnd < clean.length - 60) {
      clean = clean.slice(firstSentenceEnd + 1).trim();
      clean = clean.replace(/^(?:since|est\.?|established)\s+\d{4}[.,]?\s+/i, '').trim();
    }
  }
  if (clean.length <= 155) {
    return ' ' + clean.replace(/[.,;:\s]+$/, '') + '.';
  }
  const cut = clean.slice(0, 155);
  // Prefer ending cleanly at a complete sentence boundary if one exists after char 55
  const lastSent = findLastRealSentenceEnd(cut, 55);
  if (lastSent >= 55) {
    return ' ' + cut.slice(0, lastSent + 1).trim();
  }
  const lastSpace = cut.lastIndexOf(' ');
  const trimmed = cleanFallbackWordCut(lastSpace > 90 ? cut.slice(0, lastSpace) : cut);
  return ' ' + trimmed + '.';
}

function fallbackRuleForCategory(rawCat) {
  const cat = (rawCat || '').trim();
  const map = [
    { re: /restaurants?\s*&\s*dining/i, id: 'restaurant_dining' },
    { re: /cafes?,?\s*bakery/i, id: 'coffee_tea_chai' },
    { re: /grocery|gourmet\s*market/i, id: 'grocery_gourmet_superfoods' },
    { re: /hair\s*&\s*barber/i, id: 'hair_barber' },
    { re: /beauty,?\s*spa\s*&\s*wellness/i, id: 'spa_skincare_massage' },
    { re: /fitness\s*&\s*movement/i, id: 'fitness_gym_yoga' },
    { re: /education\s*&\s*learning/i, id: 'education_tutoring_stem' },
    { re: /health\s*&\s*medical/i, id: 'medical_clinic_healthcare' },
    { re: /retail\s*&\s*boutiques/i, id: 'apparel_fashion_retail' },
    { re: /professional\s*&\s*financial/i, id: 'business_consulting_tech' },
    { re: /home,?\s*auto\s*&\s*trade/i, id: 'home_services_remodeling' },
    { re: /pet\s*care/i, id: 'pet_services' },
    { re: /entertainment\s*&\s*recreation/i, id: 'entertainment_recreation' },
    { re: /photography\s*&\s*creative/i, id: 'photography_creative_design' }
  ];
  for (const entry of map) {
    if (entry.re.test(cat)) {
      const rule = NICHE_RULES.find(r => r.id === entry.id);
      if (rule) return rule;
    }
  }
  return {
    id: 'local_business',
    primaryNiche: cat.replace(/^🏪\s*/, '') || 'Local Business',
    categoryHeading: 'Local Shopping & Service Deals',
    schemaType: 'LocalBusiness',
    keywords: [
      'local business deals',
      'store coupons',
      'member discounts',
      'neighborhood specials'
    ]
  };
}

function extractPrimaryTitleLabel(effectivePrimaryNiche, aiKeywords = [], matchedRule = {}, rawCat = '') {
  if (matchedRule.id === 'local_business' && !effectivePrimaryNiche) return '';
  if (matchedRule.id === 'local_perks_platform') return 'Local Perks';

  let raw = String(effectivePrimaryNiche || '').trim();
  // Take first primary clause before comma, pipe, or middle dot
  let firstClause = raw.split(/[,|·]/)[0].trim();

  // Preserve compound Pizza + Cafe / Italian or Juice + Smoothie when the broad headline lists them across commas
  if (/^pizza$/i.test(firstClause) && /\bcafe\b/i.test(raw)) {
    firstClause = 'Pizza & Cafe';
  } else if (/^(?:fresh(?:-squeezed)?\s+)?juices?$/i.test(firstClause) && /\bsmoothie/i.test(raw)) {
    firstClause = 'Juice & Smoothie';
  }

  const normalizers = [
    [/^heating\s*(?:&|and)\s*air\s*conditioning$/i, 'HVAC & AC Repair'],
    [/^water\s+treatment\s+systems?(?:\s+design)?$/i, 'Water Treatment'],
    [/^kitchen\s*(?:&|and)\s*bathroom\s*remodeling$/i, 'Kitchen & Bath'],
    [/^botox$/i, 'Botox & Med Spa'],
    [/^dermatology\s+clinic$/i, 'Dermatology'],
    [/^stem\s+education\s+center$/i, 'STEM Tutoring'],
    [/^business\s+technology\s+solutions$/i, 'Business IT & AI'],
    [/^business\s+consulting.*$/i, 'Business Consulting'],
    [/^mexican\s+and\s+italian\s+food\s+catering.*$/i, 'Catering & Food'],
    [/^homemade\s+jam.*$/i, 'Artisan Jams'],
    [/^hawaiian\s+shirts.*$/i, 'Hawaiian Shirts'],
    [/^luxury\s+handbags.*$/i, 'Luxury Handbags'],
    [/^chai\s*(?:&|and)\s*matcha.*$/i, 'Chai & Matcha'],
    [/^fine\s+art\s+gallery.*$/i, 'Art Gallery'],
    [/^graphic\s+design.*$/i, 'Graphic Design'],
    [/^holistic\s+skincare.*$/i, 'Holistic Skincare'],
    [/^periodontist.*$/i, 'Dental Implants'],
    [/^med\s+spa.*$/i, 'Med Spa'],
    [/^professional\s+home\s+organizers.*$/i, 'Home Organizing'],
    [/^hair\s+salon\s*&\s*barbershop$/i, 'Hair Salon'],
    [/^specialty\s+pizzas?$/i, 'Pizza'],
    [/^complete\s+auto\s+repair$/i, 'Auto Repair'],
    [/^tire\s+shop$/i, 'Tires & Wheels'],
    [/^privacy-first\s+local\s+perks.*$/i, 'Local Perks']
  ];

  for (const [re, replacement] of normalizers) {
    if (re.test(firstClause)) {
      firstClause = replacement;
      break;
    }
  }

  // Fallback to first broad AI keyword if headline was generic Local Business
  if (!firstClause || /^local\s+business$/i.test(firstClause)) {
    const cleanAi = (aiKeywords[0] || '').trim();
    firstClause = cleanAi || String(rawCat || '').split(/[,&/]/)[0].trim();
  }

  if (firstClause.length > 22) {
    firstClause = firstClause.replace(/^(?:complete|professional|authentic|full-service|local)\s+/i, '').trim();
  }
  if (firstClause.length > 24 && /\s+(?:&|and)\s+/i.test(firstClause)) {
    firstClause = firstClause.split(/\s+(?:&|and)\s+/i)[0].trim();
  }
  if (firstClause.length > 24) {
    const cut = firstClause.slice(0, 24);
    const sp = cut.lastIndexOf(' ');
    firstClause = (sp >= 10 ? cut.slice(0, sp) : cut).trim();
  }
  return firstClause;
}

function buildCleanEntityTopics({ aiKeywords = [], extractedTerms = [], ruleKeywords = [] }) {
  const topics = [];
  const seen = new Set();
  const pushTopic = (raw) => {
    let clean = String(raw || '')
      .replace(/\s+/g, ' ')
      .replace(/\s+(?:deals?|offers?|perks?|coupons?|vouchers?|discounts?|specials?)$/i, '')
      .replace(/\s*(?:&|and)\s*$/i, '')
      .trim();
    if (!clean || clean.length < 3 || /\bin-store$/i.test(clean)) return;
    if (RAW_CATEGORY_NOISE_RE.test(clean)) return;
    const low = clean.toLowerCase();
    if (seen.has(low)) return;
    seen.add(low);
    topics.push(clean);
  };

  aiKeywords.forEach(pushTopic);
  extractedTerms.forEach(pushTopic);
  ruleKeywords.forEach(pushTopic);
  return topics.slice(0, 12);
}

function trimBrandForTitle(brand, maxChars) {
  if (!brand || brand.length <= maxChars) return brand;
  if (maxChars <= 6) return brand.slice(0, Math.max(1, maxChars)).trim();
  const cut = brand.slice(0, maxChars);
  const sp = cut.lastIndexOf(' ');
  const trimmed = (sp >= 6 ? cut.slice(0, sp) : cut).replace(/[,\-&|:\s]+$/, '').trim();
  return trimmed || cut.trim();
}

function stripDuplicateCityFromBrand(bName, city) {
  let clean = String(bName || '')
    .replace(/\s+as\s+it\s+is$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!city) return clean;
  const escCity = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = clean.replace(new RegExp(`\\s+(?:of|in|at)\\s+${escCity}$`, 'i'), '').trim();
  return stripped.length >= 3 ? stripped : clean;
}

function buildOptimalStoreTitle({ bName, titleLabel, city, state, isOnlineOnlyNoCity }) {
  const MAX_LEN = 68;
  const cleanBrand = stripDuplicateCityFromBrand(bName, isOnlineOnlyNoCity ? '' : city);
  const shortLabel = (titleLabel && /\s*(?:&|and)\s*/i.test(titleLabel))
    ? titleLabel.split(/\s*(?:&|and)\s*/i)[0].trim()
    : titleLabel;
  const cleanState = String(state || '').trim().toUpperCase();
  const hasRealCity = Boolean(city && city !== 'Local Area');
  const cityWithState = (hasRealCity && cleanState && !new RegExp(`\\b${cleanState}\\b`, 'i').test(city))
    ? `${city}, ${cleanState}`
    : city;

  if (isOnlineOnlyNoCity) {
    if (titleLabel) {
      const c1 = `${titleLabel} Promo Codes & Deals — ${cleanBrand}`;
      if (c1.length <= MAX_LEN) return c1;
      const c2 = `${shortLabel} Deals & Codes — ${cleanBrand}`;
      if (c2.length <= MAX_LEN) return c2;
      const c3 = `${shortLabel} Deals — ${cleanBrand}`;
      if (c3.length <= MAX_LEN) return c3;
      const prefix = `${shortLabel} Deals — `;
      return prefix + trimBrandForTitle(cleanBrand, MAX_LEN - prefix.length);
    }
    const base = `${cleanBrand} Promo Codes & Deals`;
    return `${base} | Perkfinity`.length <= MAX_LEN ? `${base} | Perkfinity` : trimBrandForTitle(base, MAX_LEN);
  }

  if (titleLabel) {
    const c1State = `${titleLabel} Deals in ${cityWithState} — ${cleanBrand}`;
    if (c1State.length <= MAX_LEN) return c1State;
    const c2State = `${shortLabel} Deals in ${cityWithState} — ${cleanBrand}`;
    if (c2State.length <= MAX_LEN) return c2State;

    const prefixFullState = `${titleLabel} Deals in ${cityWithState} — `;
    if (MAX_LEN - prefixFullState.length >= 14) {
      return prefixFullState + trimBrandForTitle(cleanBrand, MAX_LEN - prefixFullState.length);
    }
    const prefixState = `${shortLabel} Deals in ${cityWithState} — `;
    if (MAX_LEN - prefixState.length >= 12) {
      return prefixState + trimBrandForTitle(cleanBrand, MAX_LEN - prefixState.length);
    }

    const c1City = `${titleLabel} Deals in ${city} — ${cleanBrand}`;
    if (c1City.length <= MAX_LEN) return c1City;
    const c2City = `${shortLabel} Deals in ${city} — ${cleanBrand}`;
    if (c2City.length <= MAX_LEN) return c2City;

    const prefix = `${shortLabel} Deals in ${city} — `;
    if (MAX_LEN - prefix.length >= 8) {
      return prefix + trimBrandForTitle(cleanBrand, MAX_LEN - prefix.length);
    }
    const shortPrefix = `${shortLabel} in ${cityWithState} — `;
    if (MAX_LEN - shortPrefix.length >= 8) {
      return shortPrefix + trimBrandForTitle(cleanBrand, MAX_LEN - shortPrefix.length);
    }
    const minPrefix = `${shortLabel} in ${city} — `;
    return minPrefix + trimBrandForTitle(cleanBrand, Math.max(8, MAX_LEN - minPrefix.length));
  }

  const fbStatePrefix = `Local Deals in ${cityWithState} — `;
  if (`${fbStatePrefix}${cleanBrand}`.length <= MAX_LEN) {
    return `${fbStatePrefix}${cleanBrand}`;
  }
  const fbPrefix = `Local Deals in ${city} — `;
  return `${fbPrefix}${cleanBrand}`.length <= MAX_LEN
    ? `${fbPrefix}${cleanBrand}`
    : fbPrefix + trimBrandForTitle(cleanBrand, Math.max(8, MAX_LEN - fbPrefix.length));
}

function buildH1Subtitle({ effectivePrimaryNiche, hasSpecificNiche, city, state, isOnlineOnlyNoCity }) {
  const cleanNiche = String(effectivePrimaryNiche || '')
    .replace(/\s+(?:deals?|coupons?|discounts?|offers?|specials?|promo\s+codes?)\s*$/i, '')
    .trim();

  if (isOnlineOnlyNoCity) {
    return hasSpecificNiche && cleanNiche
      ? `${cleanNiche} · Nationwide Member Perks`
      : 'Verified Brand · Nationwide Member Perks';
  }
  const locSuffix = [city, state].filter(Boolean).join(', ');
  if (!hasSpecificNiche || !cleanNiche) {
    return locSuffix ? `Verified Local Partner · ${locSuffix}` : 'Verified Local Partner';
  }
  let nicheText = cleanNiche;
  if (nicheText.length > 58) {
    const cut = nicheText.slice(0, 58);
    const lastComma = cut.lastIndexOf(',');
    const lastSpace = cut.lastIndexOf(' ');
    if (lastComma >= 24) {
      nicheText = cut.slice(0, lastComma).trim();
    } else if (lastSpace >= 24) {
      nicheText = cut.slice(0, lastSpace).trim();
    } else {
      nicheText = cut.trim();
    }
  }
  return locSuffix ? `${nicheText} · ${locSuffix}` : nicheText;
}

function classifyMerchantSEO(m) {
  const bName = m.business_name || m.merchant_name || 'Local Business';
  const rawCityClean = String(m.city || '').split(',')[0].trim();
  const effectivePresence = m.business_presence || (!rawCityClean && m.welcome_promo_code ? 'online' : '');
  const isOnlineOnlyNoCity = effectivePresence === 'online' && !rawCityClean;
  const city = rawCityClean || (isOnlineOnlyNoCity ? '' : 'Local Area');
  const state = (m.state || 'CA').trim();
  const zip = m.postal_code || '';
  const offer = m.welcome_offer_text || 'Exclusive Member Perk';
  const desc = m.promo_description || '';
  const aiHeadline = (m.seo_niche_headline || '').trim();
  const aiSummary = (m.seo_summary || '').trim();
  const aiKeywords = Array.isArray(m.seo_keywords)
    ? m.seo_keywords.map(k => String(k || '').trim()).filter(Boolean)
    : [];
  const rawCat = m.business_category || (isOnlineOnlyNoCity ? 'Online Shopping & Brand Perks' : 'Local Dining & Retail');

  const offerForMatching = stripFreebieGiveaways(offer, rawCat);
  const aiContext = [aiHeadline, aiSummary, aiKeywords.join(', ')].filter(Boolean).join(' ');
  const nameAndDesc = `${bName} ${desc} ${aiContext}`.trim();
  const nameDescOffer = `${bName} ${desc} ${aiContext} ${offerForMatching}`.trim();
  const combinedText = `${nameDescOffer} ${rawCat}`;

  let matchedRule = null;

  // Stage 0: Compound disambiguation guards (prevent keyword collisions across industries)
  if (/^perkfinity$/i.test(bName.trim())) {
    matchedRule = {
      id: 'local_perks_platform',
      primaryNiche: 'Privacy-First Local Perks & Brand Rewards',
      categoryHeading: 'Local Shopping & Service Deals',
      schemaType: 'LocalBusiness',
      keywords: [
        'local perks & deals',
        'instant in-store discounts',
        'verified online promo codes',
        'privacy-first shopping rewards'
      ]
    };
  } else if (/\b(head\s+spa|japanese\s+head\s+spa|scalp\s+(?:spa|detox|treatment\w*|therap\w*))\b/i.test(nameDescOffer)) {
    matchedRule = NICHE_RULES.find(r => r.id === 'japanese_head_spa_scalp');
  } else if (/\b(pool\s*(?:&|and)?\s*spa|hot\s*tub|pool\s*service|pool\s*cleaning|jacuzzi)\b/i.test(nameDescOffer)) {
    matchedRule = NICHE_RULES.find(r => r.id === 'home_services_remodeling');
  } else if (/\b(veterinar\w*|vet\s+clinic|animal\s+hospital|animal\s+clinic|pet\s+hospital|pet\s+dental)\b/i.test(nameAndDesc)) {
    matchedRule = NICHE_RULES.find(r => r.id === 'veterinary_care');
  } else if (/\b(home\s+organiz\w*|professional\s+organiz\w*|declutter\w*|downsiz\w*|unpack\w*|house\s+cleaning|maid\s+service|home\s+cleaning|window\s+cleaning|pressure\s+washing|carpet\s+cleaning)\b/i.test(nameAndDesc)) {
    matchedRule = NICHE_RULES.find(r => r.id === 'home_organizing_cleaning');
  } else if (
    /\b(art\s+gallery|fine\s+art|paintings?\s+gallery)\b/i.test(nameAndDesc) ||
    (/\bgallery\b/i.test(bName) && !/\b(auto|car|tire|nail|hair|dental|eye|photo|photography|kitchen|bath|flooring|carpet)\b/i.test(`${bName} ${rawCat}`))
  ) {
    matchedRule = NICHE_RULES.find(r => r.id === 'art_gallery_cultural');
  }

  // Stage 1A: Match on business_name alone (highest-signal, zero bio noise)
  if (!matchedRule) {
    matchedRule = NICHE_RULES.find(r => r.test.test(bName));
  }

  // Stage 1: Match on business_name + full promo_description (immune to promo bonus noise)
  if (!matchedRule) {
    matchedRule = NICHE_RULES.find(r => r.test.test(nameAndDesc));
  }

  // Stage 2: Match including sanitized welcome_offer_text
  if (!matchedRule) {
    matchedRule = NICHE_RULES.find(r => r.test.test(nameDescOffer));
  }

  // Stage 3: Match including official business_category
  if (!matchedRule) {
    matchedRule = NICHE_RULES.find(r => r.test.test(combinedText));
  }

  // Guard: brick-and-mortar Day Spas offering in-person massages/waxing/esthetician services should stay DaySpa rather than skincare product retail
  if (matchedRule && matchedRule.id === 'clean_skincare_beauty_products') {
    if (/\b(day\s*spa|massage|waxing|esthetician|lash\w*|brow\w*)\b/i.test(nameAndDesc)) {
      matchedRule = NICHE_RULES.find(r => r.id === 'spa_skincare_massage') || matchedRule;
    }
  }

  // Guard: restaurants/pizzerias/brunch spots with "Cafe" in the name (e.g. "Main Street Pizza and Cafe", "Broken Yolk Cafe")
  if (matchedRule && matchedRule.id === 'coffee_tea_chai') {
    const coreCopy = `${bName} ${offerForMatching} ${desc}`;
    const hasRestaurantInName = /\b(pizza|pizzeria|bistro|grill|restaurant|trattoria|taqueria|steakhouse|sushi|ramen|bbq|burger|burgers|curry)\b/i.test(bName);
    const hasExplicitCoffeeTea = /\b(coffee|espresso|roaster|roasters|chai|tea|matcha|latte|cappuccino|boba)\b/i.test(coreCopy);
    const isDiningByCategoryOrCopy = /restaurant|dining/i.test(rawCat) ||
      /\b(restaurant|dining|grill|bistro|taco|tacos|mexican|pizza|pizzeria|italian|sushi|ramen|thai|mediterranean|burger|burgers|bbq|deli|eatery|catering|brunch|breakfast|diner|pancake|pancakes|waffle|omelet|omelette|yolk|steakhouse|seafood|burrito|burritos)\b/i.test(coreCopy);
    if (hasRestaurantInName || (!hasExplicitCoffeeTea && isDiningByCategoryOrCopy)) {
      matchedRule = NICHE_RULES.find(r => r.id === 'restaurant_dining') || matchedRule;
    }
  }

  // Fallback mapping across all 15 official signup/apply categories
  if (!matchedRule) {
    matchedRule = fallbackRuleForCategory(rawCat);
  }

  // Apply specialty sub-niche refinement (e.g., periodontist / dental implants vs general dentist)
  matchedRule = refineMatchedRule(matchedRule, `${bName} ${desc} ${aiContext} ${offer}`);

  const extractedTerms = extractDynamicSpecialtyTerms(bName, `${desc} ${aiContext}`.trim(), offer);
  const dynamicTerms = [];
  const seenDyn = new Set();
  const pushDynamic = (t) => {
    const clean = String(t || '').trim();
    if (!clean || RAW_CATEGORY_NOISE_RE.test(clean)) return;
    const low = clean.toLowerCase();
    if (seenDyn.has(low)) return;
    seenDyn.add(low);
    dynamicTerms.push(clean);
  };
  aiKeywords.forEach(pushDynamic);
  extractedTerms.forEach(pushDynamic);

  // Merge AI-extracted service keywords ahead of generic rule keywords so /store, /deals, & schema highlight real services
  const serviceKeywords = [];
  const seenSvc = new Set();
  const pushSvc = (kw) => {
    const clean = String(kw || '').trim();
    if (!clean || RAW_CATEGORY_NOISE_RE.test(clean)) return;
    const low = clean.toLowerCase();
    if (seenSvc.has(low)) return;
    seenSvc.add(low);
    serviceKeywords.push(clean);
  };
  aiKeywords.filter(kw => !RAW_CATEGORY_NOISE_RE.test(kw)).slice(0, 4).forEach(kw => {
    const formatted = /\b(deals?|offers?|perks?|coupons?|vouchers?|discounts?|specials?)$/i.test(kw) ? kw : `${kw} deals`;
    pushSvc(formatted);
  });
  matchedRule.keywords.forEach(pushSvc);
  dynamicTerms.forEach(pushSvc);

  let effectivePrimaryNiche = matchedRule.primaryNiche;
  if (aiHeadline && matchedRule.id !== 'local_perks_platform') {
    let cleanedHead = aiHeadline;
    if (city) {
      const escCity = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      cleanedHead = cleanedHead.replace(new RegExp(`\\s+(?:in|near|at)\\s+${escCity}\\b.*$`, 'i'), '').trim();
    }
    if (cleanedHead.length >= 4) {
      effectivePrimaryNiche = cleanedHead;
    }
  }

  const shortOffer = extractShortOfferHook(offer);

  // Option A (Service-First) 4-layer SEO: concise <=68 char <title>, aligned <h1> subtitle, and clean entity topics
  const hasSpecificNiche = (matchedRule.id !== 'local_business' || Boolean(aiHeadline)) && effectivePrimaryNiche;
  const primaryTitleLabel = hasSpecificNiche
    ? extractPrimaryTitleLabel(effectivePrimaryNiche, aiKeywords, matchedRule, rawCat)
    : '';
  const pageTitle = buildOptimalStoreTitle({
    bName,
    titleLabel: primaryTitleLabel,
    city,
    state,
    isOnlineOnlyNoCity
  });
  const h1Subtitle = buildH1Subtitle({
    effectivePrimaryNiche,
    hasSpecificNiche,
    city,
    state,
    isOnlineOnlyNoCity
  });
  const cleanEntityTopics = buildCleanEntityTopics({
    aiKeywords,
    extractedTerms,
    ruleKeywords: matchedRule.keywords
  });

  const broadHeadTerm = resolveBroadHeadTerm(matchedRule, effectivePrimaryNiche);
  const visibleHighlights = buildVisibleHighlights({
    dynamicTerms,
    cleanEntityTopics,
    broadHeadTerm
  });

  const fullRawBio = String(aiSummary || desc || '').replace(/\s+/g, ' ').trim();
  let cleanDescSnippet = buildSmartBioSnippet(bName, stripLeadingBrandLocationClause(bName, city, state, fullRawBio));
  const cleanOfferForMeta = String(offer || '').trim().replace(/\.+$/, '').trim();
  const baseMeta = isOnlineOnlyNoCity
    ? `${cleanOfferForMeta} at ${bName}. Verified ${bName} promo codes, discount codes, special offers & deals on Perkfinity.`
    : `${cleanOfferForMeta} at ${bName} in ${city}, ${state}${zip ? ' ' + zip : ''}. Verified local deals, special offers, coupons & discounts on Perkfinity.`;
  let metaDescription = `${baseMeta}${cleanDescSnippet}`;
  if (metaDescription.length > 280) {
    const cut = metaDescription.slice(0, 279);
    const minBioSentIdx = baseMeta.length + 25;
    const lastSent = findLastRealSentenceEnd(cut, minBioSentIdx);
    if (lastSent >= minBioSentIdx) {
      metaDescription = cut.slice(0, lastSent + 1).trim();
    } else {
      const sp = cut.lastIndexOf(' ');
      const wordCut = sp > baseMeta.length + 20 ? cut.slice(0, sp) : cut;
      const lastComma = wordCut.lastIndexOf(',');
      // Ignore a comma that is strictly "City, ST" (e.g. "Mission Viejo, CA ...") rather than a list separator
      const afterLastComma = lastComma > -1 ? wordCut.slice(lastComma + 1).trim() : '';
      const isStateAbbrevComma = /^[A-Z]{2}(?:\s+\d{5})?\b/.test(afterLastComma);
      let cleaned;
      if (lastComma > baseMeta.length + 25 && !isStateAbbrevComma) {
        const commaSafe = cleanFallbackWordCut(wordCut.slice(0, lastComma));
        const bioPart = commaSafe.slice(baseMeta.length);
        const tailAfterBioComma = bioPart.includes(',') ? bioPart.slice(bioPart.lastIndexOf(',') + 1).trim() : '';
        const bioCommaIsState = /^[A-Z]{2}(?:\s+\d{5})?\b/.test(tailAfterBioComma);
        // If cutting an Oxford/3-item list left "Verb A, B" with no conjunction, turn final ", " into " & "
        const fixedBioPart = (/,/.test(bioPart) && !bioCommaIsState && !/\b(?:and|or)\b|&/i.test(tailAfterBioComma))
          ? bioPart.replace(/,\s*([^,]+)$/, ' & $1')
          : bioPart;
        cleaned = baseMeta + fixedBioPart;
      } else {
        // Strip trailing incomplete "in <Half City>" or "and <word>" if cut mid-phrase
        const withoutBrokenTail = wordCut
          .replace(/\s+(?:in|near|across|throughout|around|serving)\s+(?:[A-Z][a-z]+\s*){1,2}$/, '')
          .replace(/\s+(?:and|or|&)\s+[a-z'-]+$/i, '');
        cleaned = cleanFallbackWordCut(withoutBrokenTail);
      }
      metaDescription = cleaned.length > baseMeta.length + 18 ? (cleaned + '.') : baseMeta;
    }
  }

  return {
    nicheId: matchedRule.id,
    primaryNiche: effectivePrimaryNiche,
    primaryTitleLabel,
    broadHeadTerm,
    h1Subtitle,
    categoryHeading: matchedRule.categoryHeading,
    schemaType: matchedRule.schemaType,
    shortOffer,
    pageTitle,
    metaDescription,
    cleanEntityTopics,
    visibleHighlights,
    serviceKeywords,
    dynamicTerms
  };
}

function resolveBroadHeadTerm(matchedRule, effectivePrimaryNiche) {
  const id = matchedRule && matchedRule.id;
  const niche = String(effectivePrimaryNiche || '');
  if (!id || id === 'local_business' || id === 'local_perks_platform') return '';
  if (id === 'auto_repair') return 'auto repair';
  if (id === 'car_wash_detailing') return 'auto detailing';
  if (id === 'dental_periodontics_ortho') {
    if (/orthodont/i.test(niche)) return 'orthodontist';
    if (/pediatric/i.test(niche)) return 'pediatric dentist';
    return 'dentist';
  }
  if (id === 'veterinary_care') return 'veterinary care';
  if (id === 'optometry_vision') return 'optometrist';
  if (id === 'chiro_pt_acupuncture') return 'chiropractic care';
  if (id === 'nail_salon') return 'nail salon';
  if (id === 'japanese_head_spa_scalp') return 'Japanese head spa';
  if (id === 'hair_barber') return 'haircuts & hair salon';
  if (id === 'dermatology_skin_surgery') return 'dermatologist';
  if (id === 'med_spa_wellness') return 'med spa';
  if (id === 'holistic_wellness_coaching') return 'holistic skincare';
  if (id === 'clean_skincare_beauty_products') return 'natural skincare';
  if (id === 'spa_skincare_massage') return 'day spa';
  if (id === 'medical_clinic_healthcare') return 'medical clinic';
  if (id === 'art_gallery_cultural') return 'fine art gallery';
  if (id === 'photography_creative_design') return 'web & graphic design';
  if (id === 'home_organizing_cleaning') return 'home organizing';
  if (id === 'home_services_remodeling') {
    if (/\bhvac|air\s+conditioning\b/i.test(niche)) return 'HVAC & AC repair';
    if (/\bwater\b/i.test(niche)) return 'water filtration';
    if (/\bplumb/i.test(niche)) return 'plumbing service';
    if (/\bpool/i.test(niche)) return 'pool & spa service';
    return 'kitchen & bathroom remodeling';
  }
  if (id === 'education_tutoring_stem') return 'STEM tutoring';
  if (id === 'fitness_gym_yoga') return 'gym & fitness';
  if (id === 'smoothie_juice_acai') return 'smoothies & juice bar';
  if (id === 'coffee_tea_chai') {
    if (/roaster/i.test(niche)) return 'specialty coffee';
    if (/chai|matcha|tea/i.test(niche) && !/coffee/i.test(niche)) return 'chai & specialty tea';
    return 'coffee & cafe';
  }
  if (id === 'bakery_sweets_dessert') {
    if (/\bjams?|preserves\b/i.test(niche)) return 'homemade jams & preserves';
    if (/cheesecake/i.test(niche)) return 'gourmet cheesecakes';
    return 'bakery & pastries';
  }
  if (id === 'indian_restaurant') return 'Indian restaurant';
  if (id === 'restaurant_dining') {
    if (/\bpizza\b/i.test(niche)) return 'pizza';
    if (/\bitalian\b/i.test(niche)) return 'Italian restaurant';
    if (/\bbreakfast|brunch\b/i.test(niche)) return 'breakfast & brunch';
    if (/\bcatering\b/i.test(niche)) return 'food catering';
    return 'restaurant dining';
  }
  if (id === 'artisan_hot_sauce_condiments') return 'craft hot sauce';
  if (id === 'grocery_gourmet_superfoods') {
    if (/sea\s*moss/i.test(niche)) return 'natural sea moss';
    return 'specialty grocery';
  }
  if (id === 'pet_services') return 'pet grooming';
  if (id === 'dry_cleaning_tailor') return 'dry cleaning & alterations';
  if (id === 'florist_gifts') return 'florist & bouquets';
  if (id === 'entertainment_recreation') return 'family entertainment';
  if (id === 'financial_legal_realestate') return 'financial & tax advisory';
  if (id === 'business_consulting_tech') {
    if (/ucaas|voip|cloud\s+phone/i.test(niche)) return 'cloud phone & VoIP';
    if (/\bai\b/i.test(niche)) return 'business AI consulting';
    if (/marketing|\bpr\b/i.test(niche)) return 'marketing & PR consulting';
    return 'business consulting';
  }
  if (id === 'apparel_fashion_retail') {
    if (/handbag/i.test(niche)) return 'luxury handbags';
    if (/hawaiian/i.test(niche)) return 'Hawaiian shirts';
    return 'boutique apparel';
  }
  return '';
}

function buildVisibleHighlights({ dynamicTerms = [], cleanEntityTopics = [], broadHeadTerm = '' }) {
  const pool = [];
  const seen = new Set();
  const addCandidate = (raw, allowFiller = false) => {
    const clean = String(raw || '').trim();
    if (!clean || clean.length < 3) return;
    if (RAW_CATEGORY_NOISE_RE.test(clean)) return;
    if (!allowFiller && GENERIC_FILLER_HIGHLIGHT_RE.test(clean)) return;
    const low = clean.toLowerCase();
    if (seen.has(low)) return;
    seen.add(low);
    pool.push(clean);
  };

  dynamicTerms.forEach(t => addCandidate(t, false));
  if (pool.length < 4) {
    cleanEntityTopics.forEach(t => addCandidate(t, false));
  }

  // Pick up to 5 diverse highlights; avoid spending >2 slots on auto-body/paint/frame variants before engine/brakes
  const selected = [];
  let bodyPaintFrameCount = 0;
  for (const item of pool) {
    const isBodyPaintFrame = /\b(?:collision|auto\s+body|auto\s+paint|paint\s+repair|frame\s+repair)\b/i.test(item);
    if (isBodyPaintFrame) {
      if (bodyPaintFrameCount >= 2) continue;
      bodyPaintFrameCount++;
    }
    selected.push(item);
    if (selected.length >= 5) break;
  }

  if (broadHeadTerm) {
    const joinedLow = selected.join(' | ').toLowerCase();
    const subParts = broadHeadTerm
      .toLowerCase()
      .split(/\s*(?:&|\band\b)\s*/)
      .map(p => p.trim())
      .filter(Boolean);
    const allPartsCovered = subParts.length > 0 && subParts.every(part => {
      const singular = part.replace(/s\b/g, '');
      return joinedLow.includes(part) || (singular.length >= 4 && joinedLow.includes(singular));
    });
    if (!allPartsCovered) {
      selected.unshift(broadHeadTerm);
      if (selected.length > 5) selected.pop();
    }
  }

  return selected.slice(0, 5);
}

function stripLeadingBrandLocationClause(bName, city, state, rawText) {
  let text = String(rawText || '').trim();
  if (!text || !bName) return text;

  const escBName = bName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escCity = city ? city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const escState = state ? state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const leadVerbLookahead = '(?=(?:is|are|offers?|provides?|serves?|features?|specializes?|delivers?|welcomes?|helps?|brings?)\\b)';

  // 1. Strip "<Brand or Brand DBA Variant> in <City>[, <State>] " when directly followed by a predicate verb
  //    (e.g. "Chaska India in Laguna Niguel, CA offers...", "Sattva Indian Rasoi in Mission Viejo, CA offers...", "All Smiles of Laguna in Laguna Niguel, CA offers...")
  if (escCity) {
    const firstWord = bName.trim().split(/[\s|&-]+/)[0] || '';
    const escFirst = firstWord.length >= 3 ? firstWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : escBName;
    const brandInCityRe = new RegExp(
      `^(?:The\\s+)?${escFirst}[\\w'&|.\\s-]{0,36}?\\s+in\\s+${escCity}(?:,?\\s*${escState})?[,:]?\\s+${leadVerbLookahead}`,
      'i'
    );
    if (brandInCityRe.test(text)) {
      const stripped = text
        .replace(brandInCityRe, '')
        .replace(/^is\s+(?:a|an)\s+/i, '')
        .trim();
      if (stripped.length >= 24) {
        return stripped.charAt(0).toUpperCase() + stripped.slice(1);
      }
    }

    // Also handle "Located in <City>, <State>, <Brand> serves..."
    const locatedLeadRe = new RegExp(
      `^Located\\s+in\\s+${escCity}(?:,?\\s*${escState})?,\\s+${escBName}\\s+${leadVerbLookahead}`,
      'i'
    );
    if (locatedLeadRe.test(text)) {
      const stripped = text.replace(locatedLeadRe, '').trim();
      if (stripped.length >= 24) {
        return stripped.charAt(0).toUpperCase() + stripped.slice(1);
      }
    }
  }

  // 2. Strip exact "<Brand>[,:] <is/offers/provides/...>" (requiring verb/punctuation boundary so "Chaska India" is never half-stripped)
  const exactBrandVerbRe = new RegExp(`^(?:The\\s+)?${escBName}(?:[,:]\\s+|\\s+${leadVerbLookahead})`, 'i');
  if (exactBrandVerbRe.test(text)) {
    const stripped = text
      .replace(exactBrandVerbRe, '')
      .replace(/^is\s+(?:a|an)\s+/i, '')
      .trim();
    if (stripped.length >= 24) {
      return stripped.charAt(0).toUpperCase() + stripped.slice(1);
    }
  }

  return text;
}

module.exports = {
  NICHE_RULES,
  classifyMerchantSEO,
  extractShortOfferHook
};
