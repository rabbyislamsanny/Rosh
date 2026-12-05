export const HERO_IMAGE = '/src/assets/images/hero_khejur_gur_1796464411042.jpg';
export const STORY_IMAGE = '/src/assets/images/story_sap_collection_1796464412178.jpg';
export const JHOLA_IMAGE = '/src/assets/images/product_jhola_gur_1796464410743.jpg';
export const PATALI_IMAGE = '/src/assets/images/product_patali_gur_1796464412075.jpg';
export const DANADAR_IMAGE = '/src/assets/images/product_danadar_gur_1796464411591.jpg';
export const NOLEN_IMAGE = '/src/assets/images/product_nolen_gur_1796464411370.jpg';

export const SEED_CATEGORIES = [
  {
    id: 'cat-jhola',
    name_bn: 'ঝোলা ও নলেন গুড়',
    name_en: 'Liquid & Nolen Jaggery',
    slug: 'jhola-nolen-gur',
    description: 'শীতের তাজা রস থেকে তৈরি তরল ঝোলা ও নলেন খেজুরের গুড়।',
    display_order: 1,
  },
  {
    id: 'cat-patali',
    name_bn: 'পাটালি গুড়',
    name_en: 'Patali Jaggery',
    slug: 'patali-gur',
    description: 'মাটির ছাঁচে হাতে তৈরি ঐতিহ্যবাহী শক্ত ও নরম পাটালি খেজুরের গুড়।',
    display_order: 2,
  },
  {
    id: 'cat-danadar',
    name_bn: 'দানাদার গুড়',
    name_en: 'Danadar Granular Jaggery',
    slug: 'danadar-gur',
    description: 'প্রাকৃতিক দানাযুক্ত ঝরঝরে খেজুরের গুড় — পিঠা ও পায়েসের জন্য আদর্শ।',
    display_order: 3,
  },
];

export const SEED_PRODUCTS = [
  {
    id: 'prod-jhola-gur',
    category_id: 'cat-jhola',
    name_bn: 'ঝোলা খেজুরের গুড়',
    name_en: 'Jhola Khejur Gur',
    slug: 'jhola-khejur-gur',
    short_description: 'চিনি বা কৃত্রিম রঙ ছাড়াই ভোরের তাজা খেজুরের রসে তৈরি ঘন সোনালি ঝোলা গুড়।',
    full_description:
      'ভোরের কুয়াশাচ্ছন্ন সকালে গাছ থেকে নামানো টাটকা খেজুরের রস মাটির হাঁড়িতে ধীর আঁচে জ্বাল দিয়ে তৈরি হয় আমাদের ঝোলা খেজুরের গুড়। ভাপা পিঠা, চিতই পিঠা, দুধ-চিতই কিংবা সকালের রুটির সাথে এর প্রাকৃতিক ঘ্রাণ ও মোলায়েম স্বাদ অতুলনীয়। প্রতিটি ব্যাচ ফুড-গ্রেড এয়ারটাইট পাত্রে সিল করে পাঠানো হয়।',
    weight_label: '১ কেজি',
    regular_price: 580,
    sale_price: 520,
    stock_quantity: 85,
    is_available: true,
    is_featured: true,
    display_order: 1,
    images: [JHOLA_IMAGE, HERO_IMAGE],
    seo_title: 'ঝোলা খেজুরের গুড় — খাঁটি ও তাজা | Rosh Factory (রস ফ্যাক্টরি)',
    seo_description:
      'বাংলাদেশের ঐতিহ্যবাহী ঝোলা খেজুরের গুড় অনলাইনে অর্ডার করুন রস ফ্যাক্টরি থেকে। সরাসরি গাছিদের কাছ থেকে সংগৃহীত রসে তৈরি।',
    variants: [
      {
        id: 'var-jhola-500g',
        label: '৫০০ গ্রাম',
        weight_grams: 500,
        regular_price: 310,
        sale_price: 280,
        stock_quantity: 40,
        sku: 'RF-JHOLA-500',
        is_default: false,
        display_order: 1,
      },
      {
        id: 'var-jhola-1kg',
        label: '১ কেজি',
        weight_grams: 1000,
        regular_price: 580,
        sale_price: 520,
        stock_quantity: 85,
        sku: 'RF-JHOLA-1000',
        is_default: true,
        display_order: 2,
      },
      {
        id: 'var-jhola-2kg',
        label: '২ কেজি (পারিবারিক প্যাক)',
        weight_grams: 2000,
        regular_price: 1140,
        sale_price: 990,
        stock_quantity: 35,
        sku: 'RF-JHOLA-2000',
        is_default: false,
        display_order: 3,
      },
    ],
  },
  {
    id: 'prod-patali-gur',
    category_id: 'cat-patali',
    name_bn: 'পাটালি খেজুরের গুড়',
    name_en: 'Patali Khejur Gur',
    slug: 'patali-khejur-gur',
    short_description: 'ঐতিহ্যবাহী মাটির ছাঁচে তৈরি হালকা নরম ও ঘ্রাণযুক্ত খাঁটি পাটালি গুড়।',
    full_description:
      'যশোর ও নাটোরের অভিজ্ঞ গাছিদের হাতে তৈরি আমাদের পাটালি খেজুরের গুড় ভাঙলেই ভেতরে নরম সোনালি দানা ও খেজুর রসের মিষ্টি সুবাস পাওয়া যায়। দীর্ঘদিন সংরক্ষণযোগ্য এবং নাস্তা, পায়েস ও বিভিন্ন শীতকালীন পিঠার জন্য অত্যন্ত উপযোগী।',
    weight_label: '১ কেজি',
    regular_price: 620,
    sale_price: 550,
    stock_quantity: 110,
    is_available: true,
    is_featured: true,
    display_order: 2,
    images: [PATALI_IMAGE, HERO_IMAGE],
    seo_title: 'পাটালি খেজুরের গুড় — হাতে তৈরি খাঁটি পাটালি | Rosh Factory',
    seo_description:
      'ঐতিহ্যবাহী পাটালি খেজুরের গুড় কিনুন রস ফ্যাক্টরি থেকে। সারা বাংলাদেশে হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি সুবিধা।',
    variants: [
      {
        id: 'var-patali-1kg',
        label: '১ কেজি',
        weight_grams: 1000,
        regular_price: 620,
        sale_price: 550,
        stock_quantity: 110,
        sku: 'RF-PATALI-1000',
        is_default: true,
        display_order: 1,
      },
      {
        id: 'var-patali-2kg',
        label: '২ কেজি',
        weight_grams: 2000,
        regular_price: 1200,
        sale_price: 1060,
        stock_quantity: 60,
        sku: 'RF-PATALI-2000',
        is_default: false,
        display_order: 2,
      },
      {
        id: 'var-patali-5kg',
        label: '৫ কেজি (গিফট বক্স)',
        weight_grams: 5000,
        regular_price: 2950,
        sale_price: 2550,
        stock_quantity: 20,
        sku: 'RF-PATALI-5000',
        is_default: false,
        display_order: 3,
      },
    ],
  },
  {
    id: 'prod-danadar-gur',
    category_id: 'cat-danadar',
    name_bn: 'দানাদার খেজুরের গুড়',
    name_en: 'Danadar Khejur Gur',
    slug: 'danadar-khejur-gur',
    short_description: 'স্বর্ণালি প্রাকৃতিক দানাযুক্ত ঝরঝরে গুড় — পায়েস, ফিরনি ও চায়ের জন্য সেরা।',
    full_description:
      'গাঢ় ও পরিপক্ব খেজুরের রস বিশেষ যত্নে ঠান্ডা করে তৈরি হয় দানাদার খেজুরের গুড়। মুখে দিলেই গলে যায় এবং চিনির স্বাস্থ্যকর প্রাকৃতিক বিকল্প হিসেবে চা, পায়েস, সেমাই ও পিঠায় দারুণ স্বাদ আনে।',
    weight_label: '১ কেজি',
    regular_price: 600,
    sale_price: 540,
    stock_quantity: 65,
    is_available: true,
    is_featured: true,
    display_order: 3,
    images: [DANADAR_IMAGE, HERO_IMAGE],
    seo_title: 'দানাদার খেজুরের গুড় — প্রাকৃতিক দানাযুক্ত গুড় | Rosh Factory',
    seo_description:
      'পায়েস, পিঠা ও দৈনন্দিন ব্যবহারের জন্য খাঁটি দানাদার খেজুরের গুড় অর্ডার করুন রস ফ্যাক্টরি থেকে।',
    variants: [
      {
        id: 'var-danadar-500g',
        label: '৫০০ গ্রাম',
        weight_grams: 500,
        regular_price: 320,
        sale_price: 290,
        stock_quantity: 45,
        sku: 'RF-DANA-500',
        is_default: false,
        display_order: 1,
      },
      {
        id: 'var-danadar-1kg',
        label: '১ কেজি',
        weight_grams: 1000,
        regular_price: 600,
        sale_price: 540,
        stock_quantity: 65,
        sku: 'RF-DANA-1000',
        is_default: true,
        display_order: 2,
      },
      {
        id: 'var-danadar-2kg',
        label: '২ কেজি',
        weight_grams: 2000,
        regular_price: 1180,
        sale_price: 1040,
        stock_quantity: 30,
        sku: 'RF-DANA-2000',
        is_default: false,
        display_order: 3,
      },
    ],
  },
  {
    id: 'prod-nolen-gur',
    category_id: 'cat-jhola',
    name_bn: 'নলেন খেজুরের গুড়',
    name_en: 'Nolen Khejur Gur',
    slug: 'nolen-khejur-gur',
    short_description: 'শীতের প্রথম দিকের জিরান কাটের রস থেকে তৈরি সুগন্ধি প্রিমিয়াম নলেন গুড়।',
    full_description:
      'নতুন শীতের প্রথম জিরান কাট গাছের মিষ্টি ও সুগন্ধি রস থেকে সীমিত পরিমাণে তৈরি হয় আমাদের সিগনেচার নলেন খেজুরের গুড়। নলেন গুড়ের সন্দেশ, রসগোল্লা, পায়েস ও পিঠার জন্য এটি গুড়প্রেমীদের প্রথম পছন্দ। প্রিমিয়াম সিলড কাঁচের জার ও নিরাপদ প্যাকেজিংয়ে সরবরাহ করা হয়।',
    weight_label: '১ কেজি',
    regular_price: 750,
    sale_price: 680,
    stock_quantity: 50,
    is_available: true,
    is_featured: true,
    display_order: 4,
    images: [NOLEN_IMAGE, JHOLA_IMAGE],
    seo_title: 'নলেন খেজুরের গুড় — প্রিমিয়াম শীতকালীন সংগ্রহ | Rosh Factory',
    seo_description:
      'সুগন্ধি ও খাঁটি নলেন খেজুরের গুড় অর্ডার করুন রস ফ্যাক্টরি থেকে। জিরান কাটের রসে তৈরি সীমিত শীতকালীন ব্যাচ।',
    variants: [
      {
        id: 'var-nolen-500g',
        label: '৫০০ গ্রাম (গ্লাস জার)',
        weight_grams: 500,
        regular_price: 400,
        sale_price: 360,
        stock_quantity: 40,
        sku: 'RF-NOLEN-500',
        is_default: false,
        display_order: 1,
      },
      {
        id: 'var-nolen-1kg',
        label: '১ কেজি',
        weight_grams: 1000,
        regular_price: 750,
        sale_price: 680,
        stock_quantity: 50,
        sku: 'RF-NOLEN-1000',
        is_default: true,
        display_order: 2,
      },
      {
        id: 'var-nolen-2kg',
        label: '২ কেজি',
        weight_grams: 2000,
        regular_price: 1450,
        sale_price: 1290,
        stock_quantity: 25,
        sku: 'RF-NOLEN-2000',
        is_default: false,
        display_order: 3,
      },
    ],
  },
];

export const SEED_WEBSITE_SETTINGS = {
  id: 'default',
  brand_name_en: 'Rosh Factory',
  brand_name_bn: 'রস ফ্যাক্টরি',
  hero_headline: 'শীতের ঐতিহ্য, খেজুরের গুড়ের আসল স্বাদ',
  hero_subtitle:
    'গ্রামবাংলার ঐতিহ্যবাহী খেজুরের গুড়ের স্বাদ পৌঁছে যাক আপনার ঘরে। অভিজ্ঞ গাছিদের সংগৃহীত ভোরের তাজা রস থেকে চিনি ও কৃত্রিম উপাদান ছাড়াই তৈরি।',
  hero_image: HERO_IMAGE,
  hero_primary_cta: 'এখনই অর্ডার করুন',
  hero_secondary_cta: 'আমাদের পণ্য দেখুন',
  about_title: 'রস ফ্যাক্টরির গল্প ও ঐতিহ্য',
  about_story:
    'রস ফ্যাক্টরি শুধুমাত্র বাংলাদেশের ঐতিহ্যবাহী খেজুরের গুড় নিয়ে কাজ করে। প্রতি শীতে আমাদের দক্ষ গাছিরা যশোর ও রাজশাহী অঞ্চলের বাগান থেকে সূর্যোদয়ের আগে মাটির হাঁড়িতে খেজুরের রস সংগ্রহ করেন। কোনো প্রকার চিনি, হাইড্রোজ বা কৃত্রিম ফ্লেভার ছাড়াই পরিচ্ছন্ন ও স্বাস্থ্যসম্মত উপায়ে জ্বাল দিয়ে তৈরি করা হয় ঝোলা, পাটালি, দানাদার ও নলেন গুড়।',
  about_image: STORY_IMAGE,
  why_choose_title: 'কেন বেছে নেবেন রস ফ্যাক্টরি?',
  why_choose_cards: [
    {
      title: 'শুধুমাত্র খেজুরের গুড়',
      description:
        'আমরা কোনো সাধারণ গ্রোসারি নই—আমাদের সম্পূর্ণ মনোযোগ ও দক্ষতা কেবল খাঁটি খেজুরের গুড় উৎপাদনে নিবেদিত।',
    },
    {
      title: 'চিনি ও কেমিক্যালমুক্ত প্রস্তুতি',
      description:
        'রস সংগ্রহ থেকে শুরু করে গুড় তৈরি পর্যন্ত কোনো চিনি, সোডা বা কৃত্রিম রঙ ব্যবহার করা হয় না।',
    },
    {
      title: 'ভোরের তাজা রসের ঘ্রাণ',
      description:
        'গাছ থেকে রস নামানোর কয়েক ঘণ্টার মধ্যেই কাঠের আঁচে জ্বাল দিয়ে গুড় তৈরি করা হয় বলে আসল সুবাস অটুট থাকে।',
    },
    {
      title: 'নিরাপদ প্যাকেজিং ও ক্যাশ অন ডেলিভারি',
      description:
        'লিক-প্রুফ ফুড-গ্রেড পাত্রে প্যাক করে সারা বাংলাদেশে দ্রুত ডেলিভারি ও পণ্য হাতে পেয়ে মূল্য পরিশোধের সুবিধা।',
    },
  ],
  process_title: 'ঐতিহ্যবাহী গুড় তৈরির ধাপসমূহ',
  process_subtitle: 'খেজুর গাছ কাটা থেকে শুরু করে আপনার টেবিলে পৌঁছানো পর্যন্ত প্রতিটি ধাপে যত্ন ও পরিচ্ছন্নতা।',
  process_steps: [
    {
      step: '০১',
      title: 'গাছ কাটা ও হাঁড়ি বাঁধা',
      description: 'অভিজ্ঞ গাছিরা বিকেলে খেজুর গাছের উপরিভাগ পরিষ্কার করে বাঁশের নলি ও মাটির হাঁড়ি বেঁধে দেন।',
    },
    {
      step: '০২',
      title: 'ভোরের টাটকা রস সংগ্রহ',
      description: 'সূর্য ওঠার আগেই কুয়াশাভেজা সকালে গাছ থেকে মিষ্টি ও স্বচ্ছ খেজুরের রস নামানো হয়।',
    },
    {
      step: '০৩',
      title: 'মাটির চুলায় জ্বাল দেওয়া',
      description: 'পরিষ্কার কড়াইয়ে প্রাকৃতিক তাপে রস জ্বাল দিয়ে ফেনা তুলে ঘন ও সোনালি রঙের করা হয়।',
    },
    {
      step: '০৪',
      title: 'ছাঁচে তৈরি ও প্যাকিং',
      description: 'প্রয়োজন অনুযায়ী ঝোলা, পাটালি, দানাদার বা নলেন গুড়ে রূপ দিয়ে স্বাস্থ্যসম্মত পাত্রে সিল করা হয়।',
    },
  ],
  footer_description:
    'রস ফ্যাক্টরি (Rosh Factory) — গ্রামবাংলার খাঁটি ও ঐতিহ্যবাহী খেজুরের গুড়ের বিশ্বস্ত ঠিকানা।',
  copyright_text: '© ২০২৬ Rosh Factory (রস ফ্যাক্টরি)। সর্বস্বত্ব সংরক্ষিত।',
  business_phone: '+880 1700-000000',
  whatsapp_number: '8801700000000',
  facebook_url: 'https://facebook.com',
  instagram_url: 'https://instagram.com',
  business_address: 'হাউজ ২৪, রোড ৭, ধানমন্ডি, ঢাকা-১২০৫, বাংলাদেশ',
  dhaka_delivery_charge: 70,
  outside_dhaka_delivery_charge: 130,
  free_delivery_threshold: 2500,
  min_order_amount: 250,
  currency_symbol: '৳',
  seo_title: 'Rosh Factory (রস ফ্যাক্টরি) — খাঁটি বাংলাদেশি খেজুরের গুড়',
  seo_description:
    'বাংলাদেশের ঐতিহ্যবাহী ঝোলা, পাটালি, দানাদার ও নলেন খেজুরের গুড় অনলাইনে অর্ডার করুন।',
  seo_keywords:
    'খেজুরের গুড়, খাঁটি খেজুরের গুড়, ঝোলা খেজুরের গুড়, পাটালি খেজুরের গুড়, নলেন খেজুরের গুড়',
};

export const SEED_TESTIMONIALS = [
  {
    id: 'rev-1',
    customer_name: 'তানভীর আহমেদ',
    customer_location: 'উত্তরা, ঢাকা',
    rating: 5,
    quote:
      'গত শীতে রস ফ্যাক্টরি থেকে ২ কেজি পাটালি আর ১ কেজি নলেন গুড় নিয়েছিলাম। প্যাকেট খোলার সাথে সাথেই পুরো ঘরে খেজুর গুড়ের মিষ্টি ঘ্রাণ ছড়িয়ে পড়েছিল।',
    product_name: 'পাটালি খেজুরের গুড়',
    is_active: true,
    display_order: 1,
  },
  {
    id: 'rev-2',
    customer_name: 'নুসরাত জাহান মীম',
    customer_location: 'ধানমন্ডি, ঢাকা',
    rating: 5,
    quote:
      'ঝোলা গুড়টা চিতই পিঠা আর পায়েসের জন্য একদম পারফেক্ট ছিল। কোনো চিনির কড়কড়ে ভাব নেই, একদম মসৃণ ও প্রাকৃতিক স্বাদ।',
    product_name: 'ঝোলা খেজুরের গুড়',
    is_active: true,
    display_order: 2,
  },
  {
    id: 'rev-3',
    customer_name: 'মাহমুদুল হাসান',
    customer_location: 'চট্টগ্রাম',
    rating: 5,
    quote:
      'ঢাকার বাইরে ডেলিভারি নিয়েও প্যাকেজিং খুব মজবুত পেয়েছি। এক ফোঁটা গুড়ও নষ্ট বা লিক হয়নি। পরিবারের সবাই খুব পছন্দ করেছে।',
    product_name: 'নলেন খেজুরের গুড়',
    is_active: true,
    display_order: 3,
  },
  {
    id: 'rev-4',
    customer_name: 'ফারহানা ইয়াসমিন',
    customer_location: 'সিলেট',
    rating: 5,
    quote:
      'দানাদার গুড় দিয়ে দুধের পায়েস রান্না করেছিলাম—স্বাদ ও রঙ দুটোই অসাধারণ হয়েছে।',
    product_name: 'দানাদার খেজুরের গুড়',
    is_active: true,
    display_order: 4,
  },
];

export const SEED_FAQS = [
  {
    id: 'faq-1',
    question: 'আপনাদের খেজুরের গুড়ে কি কোনো চিনি বা কৃত্রিম উপাদান মেশানো হয়?',
    answer:
      'না। রস ফ্যাক্টরির প্রতিটি ব্যাচ সরাসরি গাছিদের সংগৃহীত খাঁটি খেজুরের রস জ্বাল দিয়ে তৈরি হয়। এতে কোনো সাদা চিনি, হাইড্রোজ, ফিটকিরি বা কৃত্রিম রঙ মেশানো হয় না।',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'faq-2',
    question: 'অর্ডার করার কত দিনের মধ্যে ডেলিভারি পাব?',
    answer:
      'ঢাকার ভেতরে সাধারণত ২৪ থেকে ৪৮ ঘণ্টার মধ্যে এবং ঢাকার বাইরে সারা বাংলাদেশে ২ থেকে ৪ কর্মদিবসের মধ্যে হোম ডেলিভারি পৌঁছে দেওয়া হয়।',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'faq-3',
    question: 'কিভাবে মূল্য পরিশোধ করতে হবে? অগ্রিম টাকা দিতে হবে কি?',
    answer:
      'সারা বাংলাদেশেই সম্পূর্ণ ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে। পণ্য হাতে পেয়ে যাচাই করে তারপর ডেলিভারি ম্যানের কাছে মূল্য পরিশোধ করতে পারবেন।',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'faq-4',
    question: 'ঝোলা গুড় ও নলেন গুড় ডেলিভারির সময় লিক হওয়ার ভয় আছে কি?',
    answer:
      'আমরা প্রতিটি তরল গুড় ফুড-গ্রেড ইনডাকশন সিলড কৌটা বা গ্লাস জারে বাবল র‍্যাপ ও মজবুত কার্টনে প্যাক করি, যাতে পরিবহনের সময় কোনোভাবেই লিক না হয়।',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'faq-5',
    question: 'বাসায় খেজুরের গুড় কতদিন এবং কিভাবে সংরক্ষণ করা যায়?',
    answer:
      'পাটালি ও দানাদার গুড় শুষ্ক ও ঠান্ডা স্থানে এয়ারটাইট পাত্রে ৬ মাস পর্যন্ত ভালো থাকে। ঝোলা বা নলেন গুড় ফ্রিজে রাখলে সারা বছর তাজা ও সুগন্ধি থাকে।',
    display_order: 5,
    is_active: true,
  },
];
