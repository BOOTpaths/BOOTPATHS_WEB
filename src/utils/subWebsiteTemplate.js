/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * Shared Sub-Website Template Schema, Default Seed Data & Standalone HTML Exporter
 * matching the Silent Valley sub-website layout from header to footer.
 */
import { STANDALONE_SUBWEBSITE_CSS } from './subWebsiteStyles.js';

export const POLICY_CATEGORY_OPTIONS = [
  { value: '1-2 Day Kerala', dataPolicy: 'kerala', category: 'Western Ghats', label: '1-2 Day Kerala' },
  { value: 'Karnataka', dataPolicy: 'karnataka', category: 'Western Ghats', label: 'Karnataka' },
  { value: 'Himalayan', dataPolicy: 'himalayan', category: 'Himalayas', label: 'Himalayan' },
  { value: 'International', dataPolicy: 'international', category: 'International', label: 'International' },
  { value: 'Special Permit', dataPolicy: 'special', category: 'Western Ghats', label: 'Special Permit' },
];

export function slugifySubsiteSlug(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function mapPolicyCategoryToDataAttr(policyCategory) {
  const lower = String(policyCategory || '').toLowerCase();
  if (lower.includes('special')) return 'special';
  if (lower.includes('international')) return 'international';
  if (lower.includes('himalay')) return 'himalayan';
  if (lower.includes('karnataka')) return 'karnataka';
  return 'kerala';
}

export function mapPolicyCategoryToTrekCategory(policyCategory) {
  const lower = String(policyCategory || '').toLowerCase();
  if (lower.includes('international')) return 'International';
  if (lower.includes('himalay')) return 'Himalayas';
  return 'Western Ghats';
}

export function generateNumberedGalleryPaths(slug, count = 6, folderOverride = '', ext = '.jpg') {
  const cleanSlug = slugifySubsiteSlug(slug) || 'trek';
  const safeCount = Math.max(1, Math.min(20, Number(count) || 6));
  const cleanExt = ext && ext.startsWith('.') ? ext : `.${ext || 'jpg'}`;
  let baseFolder = String(folderOverride || `/treks/${cleanSlug}/Assets/gallery/`).trim();
  if (!baseFolder.endsWith('/')) baseFolder += '/';
  return Array.from({ length: safeCount }, (_, idx) => ({
    url: `${baseFolder}${idx + 1}${cleanExt}`,
    caption: '',
  }));
}

export const DEFAULT_SUBWEBSITE_TEMPLATE = {
  title: '',
  slug: '',
  eyebrow: 'KERALA • WESTERN GHATS • GUIDED EXPEDITION',
  tagline: 'Across mist-wrapped ridges, evergreen valleys, and untouched wilderness trails.',
  policyCategory: '1-2 Day Kerala',
  heroBannerUrl: '/treks/silent-valley/Assets/silent_valley_hero.jpg',
  offerPrice: 2999,
  actualPrice: 3600,
  // Hero 4-col Stat Strip + 5-item Summary Bar
  statDistance: '~14 km Guided Trek',
  statDistanceSub: 'Scenic Ridge & Forest Loop',
  statDuration: '2 Days / 1 Night',
  statDurationSub: 'Base Camp Stay Included',
  statDifficulty: 'Moderate',
  statDifficultySub: 'Oct to Mar Best Window',
  statReporting: 'Base Camp Checkpost',
  statReportingSub: '7:30 AM Day 1',
  bestSeason: 'October to March',
  // Overview & Photo Collage
  overviewHeading: 'An Untouched Sanctuary in the Heart of the Western Ghats',
  overviewNarrative:
    'Trace ancient forest pathways beneath towering emerald canopies, cross crystal-clear mountain streams, and camp under starlit ridges far from crowded tourist circuits.\n\nLed by certified BOOTpaths Trek Leaders and local tribal naturalists, every departure follows strict Leave No Trace stewardship while immersing you in authentic regional ecology.',
  collageImage1: '/treks/silent-valley/Assets/rainforest_canopy.jpg',
  collageImage2: '/treks/silent-valley/Assets/kunthi_river.jpg',
  floatingBadgeValue: '360°',
  floatingBadgeLabel: 'Mountain Panorama',
  // Highlights & Optional Callout
  highlights: [
    {
      title: 'Ancient Evergreen Canopy',
      description: 'Walk through sheltered rainforest corridors rich in endemic flora, birdsong, and crisp mountain air.',
      imageUrl: '/treks/silent-valley/Assets/sairandhri_tower.jpg',
    },
    {
      title: 'Pristine Mountain Streams',
      description: 'Follow cool forest tributaries and misty ridge viewpoints overlooking untouched valley basins.',
      imageUrl: '/treks/silent-valley/Assets/kunthi_river.jpg',
    },
    {
      title: 'Local Naturalist Interpretation',
      description: 'Learn trail ecology, wildlife signs, and indigenous conservation stories from experienced guides.',
      imageUrl: '/treks/silent-valley/Assets/lion_tailed_macaque.jpg',
    },
    {
      title: 'Authentic Wilderness Camp',
      description: 'Unwind with freshly prepared camp meals, bonfire storytelling, and overnight tents or shared base stay.',
      imageUrl: '/treks/silent-valley/Assets/poochipara_trail.jpg',
    },
  ],
  calloutEnabled: true,
  calloutEyebrow: 'Special Highlight Session',
  calloutTitle: 'Forest Bathing — Mindful Immersion in Wild Nature',
  calloutBody:
    'Slow down beneath the forest canopy for a guided sensory walk tuned to birdsong, dappled light, and fresh mountain air—designed to disconnect from daily noise and reconnect with the trail.',
  // Day-by-Day Itinerary
  itineraryDays: [
    {
      dayLabel: 'DAY 1',
      title: 'Arrival -> Trail Briefing -> Forest Camp',
      slots: [
        { time: '7:30 AM', description: 'Reporting at trailhead checkpost, permit verification & warm-up briefing.' },
        { time: '9:00 AM', description: 'Commence guided ascent through shaded shola and evergreen forest corridors.' },
        { time: '1:30 PM', description: 'Packed trail lunch at panoramic ridge viewpoint.' },
        { time: '7:30 PM', description: 'Warm dinner, group reflection, and overnight stay at base camp.' },
      ],
    },
    {
      dayLabel: 'DAY 2',
      title: 'Sunrise Ridge -> Valley Descent -> Departure',
      slots: [
        { time: '6:00 AM', description: 'Optional sunrise walk & morning birdwatching along the meadow edge.' },
        { time: '8:00 AM', description: 'Hearty breakfast and camp pack-up.' },
        { time: '9:00 AM', description: 'Guided descent walk through scenic forest streams back to trailhead.' },
        { time: '2:00 PM', description: 'Conclude trek & depart with trail memories.' },
      ],
    },
  ],
  // Local Numbered Gallery
  galleryCount: 6,
  galleryFolder: '',
  galleryExt: '.jpg',
  galleryPhotos: generateNumberedGalleryPaths('trek', 6),
  // Inclusions, Exclusions & Things to Carry
  inclusions: [
    'Official forest entry permits and sanctuary fees.',
    'Certified BOOTpaths Trek Leader and experienced local guides.',
    'Day 1 Lunch to Day 2 Lunch (wholesome freshly cooked meals).',
    'Overnight campsite tents / shared base accommodation.',
    'Wilderness first-aid kit & safety coordination.',
  ],
  exclusions: [
    'Travel to and from the reporting trailhead point.',
    'Personal trekking gear, footwear, and rain layers.',
    'Additional packaged snacks, beverages, or camera fees.',
    'Medical/travel insurance and unforeseen delay costs.',
  ],
  thingsToCarry: [
    '20L day backpack with rain cover',
    'Sturdy trail/trekking shoes with grip',
    '1.5L reusable water bottle + ORS',
    'Quick-dry T-shirt & trekking pants (avoid jeans)',
    'Lightweight fleece/windcheater layer',
    'Poncho or compact rain jacket',
    'Cap, sunglasses & sunscreen',
    'Government-issued original Photo ID',
  ],
  // How to Reach
  startingPointNote: 'Trailhead Forest Checkpost (Parking available near reporting counter).',
  reachByVehicle: 'Connected via well-paved state highway corridors directly to the trailhead checkpost.',
  reachByBus: 'Reach the nearest district bus hub via KSRTC/state buses, followed by a short local jeep/auto transfer.',
  reachByTrain: 'Alight at the nearest major railway station (~60-90 km away), then connect via bus or cab.',
  // FAQs
  faqs: [
    {
      question: 'Is this trek suitable for first-time beginners?',
      answer: 'Yes! With regular brisk walking preparation before the trip, fit beginners can comfortably complete the trail at our guided group pace.',
    },
    {
      question: 'Are forest entry permits and guide charges included?',
      answer: 'Yes, all necessary Forest Department permissions, entry passes, and guide fees are arranged and covered in your package.',
    },
    {
      question: 'What kind of meals and stay are provided?',
      answer: 'Wholesome, freshly cooked local meals are provided during the trek along with clean shared campsite tents or base-camp lodging.',
    },
  ],
};

const DEFAULT_OVERNIGHT_SLOT_RE = /warm dinner,\s*group reflection,\s*and overnight stay at base camp/i;
const GENERIC_OVERNIGHT_SLOT_RE = /\b(warm dinner|camp dinner|overnight camp|overnight stay|base camp dinner)\b/i;

export function isOneDayDuration(statDuration) {
  const s = String(statDuration || '').trim();
  if (!s) return false;
  if (/\bnight\b|\b\d+\s*n\b|\b1\s*n\b/i.test(s)) return false;
  return /\b(1|one)\s*[- ]?\s*day\b|single\s*day/i.test(s);
}

export function sanitizeItineraryDays(days, statDuration = '', { forceOneDay = false } = {}) {
  const rawDays = Array.isArray(days) ? days : [];
  const singleDay = forceOneDay || isOneDayDuration(statDuration);

  const cleaned = [];
  rawDays.forEach((day, idx) => {
    if (!day) return;
    const label = String(day.dayLabel || `DAY ${idx + 1}`).trim() || `DAY ${idx + 1}`;
    const isDay2Default =
      /^\s*day\s*2\b/i.test(label) &&
      String(day.title || '').trim() === 'Sunrise Ridge -> Valley Descent -> Departure';
    if (singleDay && (isDay2Default || (forceOneDay && !/^\s*day\s*1\b/i.test(label) && idx > 0))) {
      return;
    }

    const slots = (Array.isArray(day.slots) ? day.slots : [])
      .filter((s) => s && (String(s.time || '').trim() || String(s.description || '').trim()))
      .filter((s) => {
        const desc = String(s.description || '').trim();
        if (singleDay && DEFAULT_OVERNIGHT_SLOT_RE.test(desc)) return false;
        if (forceOneDay && GENERIC_OVERNIGHT_SLOT_RE.test(desc)) return false;
        return true;
      })
      .map((s) => ({ time: String(s.time || '').trim(), description: String(s.description || '').trim() }));

    if (slots.length === 0 && !String(day.title || '').trim()) return;

    const normLabel = label.toUpperCase().replace(/\s+/g, ' ');
    const existingSameDay = cleaned.find((d) => d.dayLabel.toUpperCase().replace(/\s+/g, ' ') === normLabel);
    if (existingSameDay) {
      existingSameDay.slots.push(...slots);
      if (!existingSameDay.title && day.title) existingSameDay.title = String(day.title).trim();
    } else {
      cleaned.push({
        dayLabel: label,
        title: String(day.title || '').trim(),
        slots,
      });
    }
  });

  return cleaned;
}

export function stripToOneDayItinerary(days) {
  const sanitized = sanitizeItineraryDays(days, '1 Day', { forceOneDay: true });
  if (sanitized.length === 0) {
    return [{ dayLabel: 'DAY 1', title: '', slots: [{ time: '', description: '' }] }];
  }
  const first = sanitized[0];
  return [
    {
      dayLabel: 'DAY 1',
      title: first.title || '',
      slots: first.slots.length > 0 ? first.slots : [{ time: '', description: '' }],
    },
  ];
}

export function createBlankSubWebsiteTemplate() {
  return {
    ...DEFAULT_SUBWEBSITE_TEMPLATE,
    title: '',
    slug: '',
    highlights: [{ title: '', description: '', imageUrl: '' }],
    calloutEnabled: false,
    calloutTitle: '',
    calloutBody: '',
    itineraryDays: [{ dayLabel: 'DAY 1', title: '', slots: [{ time: '', description: '' }] }],
    galleryCount: 6,
    galleryFolder: '',
    galleryExt: '.jpg',
    galleryPhotos: generateNumberedGalleryPaths('trek', 6),
    inclusions: [''],
    exclusions: [''],
    thingsToCarry: [''],
    faqs: [{ question: '', answer: '' }],
  };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toStandaloneAssetUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^(https?:|data:|blob:|\.?\/)/i.test(s) && !s.startsWith('/')) return s;
  if (s.startsWith('/')) return `https://bootpaths.com${s}`;
  return s;
}

/**
 * Exports a self-contained static HTML file identical in layout to Silent Valley
 * (works both on bootpaths.com and when opened locally from file:///.../Downloads/).
 */
export function generateStandaloneTemplateHtml(data) {
  const d = { ...DEFAULT_SUBWEBSITE_TEMPLATE, ...(data || {}) };
  const slug = slugifySubsiteSlug(d.slug || d.title || 'custom-trek');
  const title = d.title || 'BOOTpaths Guided Expedition';
  const dataPolicy = mapPolicyCategoryToDataAttr(d.policyCategory);
  const encodedWaTitle = encodeURIComponent(`Hi BOOTpaths, I would like to request a callback regarding the ${title}.`);
  const bookHref = `https://bootpaths.com/?book=${encodeURIComponent(slug)}`;

  const highlightsHtml = (Array.isArray(d.highlights) ? d.highlights : [])
    .filter((item) => item && (item.title || item.description))
    .map(
      (item, idx) => `        <div class="hlc">
          ${item.imageUrl ? `<div class="hlc-img-w"><img src="${escapeHtml(toStandaloneAssetUrl(item.imageUrl))}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.closest('.hlc-img-w').style.display='none'"/><div class="hlc-ov"></div><span class="hln">${String(idx + 1).padStart(2, '0')}</span></div>` : ''}
          <div class="hlc-body"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p></div>
        </div>`
    )
    .join('\n');

  const calloutHtml =
    d.calloutEnabled && (d.calloutTitle || d.calloutBody)
      ? `
          <div class="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-5 sm:p-6 my-6 shadow-xs">
            <div class="flex items-start gap-3.5">
              <div class="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-xl shrink-0">&#127795;</div>
              <div>
                <span class="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 block">${escapeHtml(d.calloutEyebrow || 'Special Highlight Session')}</span>
                <h4 class="text-base sm:text-lg font-black text-[#1A1A18] mt-0.5">${escapeHtml(d.calloutTitle)}</h4>
                <p class="text-xs sm:text-sm text-stone-700 leading-relaxed mt-2">${escapeHtml(d.calloutBody)}</p>
              </div>
            </div>
          </div>`
      : '';

  const normalizedItinerary = sanitizeItineraryDays(d.itineraryDays, d.statDuration);
  const itineraryHtml = normalizedItinerary
    .map(
      (day, dayIdx) => `        <div class="bg-white rounded-2xl border border-stone-200 p-6 md:p-8 shadow-sm">
          <div class="flex items-center gap-3 mb-5">
            <span class="bg-[#EB5A0D] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">${escapeHtml(day.dayLabel || `DAY ${dayIdx + 1}`)}</span>
            <h3 class="text-lg md:text-xl font-bold text-[#1A1A18]">${escapeHtml(day.title)}</h3>
          </div>
          <div class="space-y-4 border-l-2 border-orange-200 pl-4 ml-2 text-sm text-stone-700">
${(Array.isArray(day.slots) ? day.slots : [])
  .map(
    (s) =>
      `            <div class="relative"><div class="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-[#EB5A0D]"></div><p class="text-xs font-bold text-orange-600 uppercase">${escapeHtml(s.time)}</p><p>${escapeHtml(s.description)}</p></div>`
  )
  .join('\n')}
          </div>
        </div>`
    )
    .join('\n\n');

  const galleryList =
    Array.isArray(d.galleryPhotos) && d.galleryPhotos.length > 0
      ? d.galleryPhotos
      : generateNumberedGalleryPaths(slug, d.galleryCount || 6, d.galleryFolder, d.galleryExt);

  const galleryHtml = galleryList
    .filter((g) => g && g.url)
    .map(
      (g) =>
        `        <div class="gi" onclick="if (typeof openLightbox === 'function') openLightbox(Array.from(this.parentNode.children).indexOf(this))" style="cursor:pointer;"><img src="${escapeHtml(toStandaloneAssetUrl(g.url))}" alt="${escapeHtml(g.caption || title)}" loading="lazy" onerror="this.closest('.gi')?.remove()"/>${g.caption ? `<div class="gi-ov"><span class="gi-cap">${escapeHtml(g.caption)}</span></div>` : ''}</div>`
    )
    .join('\n');

  const inclusionsHtml = (Array.isArray(d.inclusions) ? d.inclusions : [])
    .filter(Boolean)
    .map((item) => `            <li><span class="chk">&#10003;</span><span>${escapeHtml(item)}</span></li>`)
    .join('\n');

  const exclusionsHtml = (Array.isArray(d.exclusions) ? d.exclusions : [])
    .filter(Boolean)
    .map((item) => `            <li><span class="crs">&#10005;</span><span>${escapeHtml(item)}</span></li>`)
    .join('\n');

  const carryHtml = (Array.isArray(d.thingsToCarry) ? d.thingsToCarry : [])
    .filter(Boolean)
    .map((item) => `            <div>&bull; ${escapeHtml(item)}</div>`)
    .join('\n');

  const faqsHtml = (Array.isArray(d.faqs) ? d.faqs : [])
    .filter((f) => f && (f.question || f.answer))
    .map(
      (f, idx) => `        <div class="faq-item faq-row-warm${idx === 0 ? ' open' : ''}">
          <div class="faq-q" role="button" tabindex="0" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <h4>${escapeHtml(f.question)}</h4>
            <span class="faq-arrow" data-faq-plus="1">+</span>
          </div>
          <div class="faq-a">
            <p>${escapeHtml(f.answer)}</p>
          </div>
        </div>`
    )
    .join('\n');

  const overviewParagraphsHtml = String(d.overviewNarrative || '')
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p, i) => `<p class="${i === 0 ? 'ov-lead' : 'ov-body'}">${escapeHtml(p.trim())}</p>`)
    .join('\n          ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#f8fafc" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <title>${escapeHtml(title)} | BOOTpaths</title>
  <link rel="icon" type="image/png" sizes="192x192" href="https://bootpaths.com/logo.png" />
  <link rel="icon" type="image/png" sizes="96x96" href="https://bootpaths.com/logo.png" />
  <link rel="icon" type="image/png" sizes="48x48" href="https://bootpaths.com/logo.png" />
  <link rel="shortcut icon" href="https://bootpaths.com/logo.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="https://bootpaths.com/logo.png" />
  <meta name="description" content="${escapeHtml(d.tagline)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>${STANDALONE_SUBWEBSITE_CSS}</style>
</head>
<body data-policy="${dataPolicy}">

  <!-- NAVBAR -->
  <header class="navbar fixed top-0 left-0 right-0 z-50 w-full" id="navbar" style="background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid rgba(229, 231, 235, 0.65); padding: 10px 24px;">
    <div class="nav-container flex items-center justify-between w-full max-w-7xl mx-auto">
      <a href="https://bootpaths.com/" class="nav-logo flex items-center gap-2.5 shrink-0 whitespace-nowrap" style="text-decoration: none;">
        <span class="nav-logo-badge" style="width: 34px; height: 34px; border-radius: 50%; background: #ffffff; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); display: inline-flex; align-items: center; justify-content: center; padding: 3px; overflow: hidden;">
          <img src="https://bootpaths.com/logo.png" alt="BOOTpaths" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;" onerror="this.parentElement.style.display='none'" />
        </span>
        <span class="logo-text font-extrabold text-xl tracking-tight whitespace-nowrap"><span style="color: #ea580c; font-weight: 800;">BOOT</span><span style="color: #7c2d12; font-weight: 700;">paths</span></span>
      </a>

      <nav class="nav-menu hidden md:flex shrink-0" id="navMenu" aria-label="Section navigation">
        <ul class="nav-links flex items-center gap-6 font-semibold text-sm whitespace-nowrap" id="navLinks" style="color: #1f2937;">
          <li><a href="#overview" class="hover:text-[#ea580c] transition-colors">Overview</a></li>
          <li><a href="#highlights" class="hover:text-[#ea580c] transition-colors">Highlights</a></li>
          <li><a href="#itinerary" class="hover:text-[#ea580c] transition-colors">Itinerary</a></li>
          <li><a href="#gallery" class="hover:text-[#ea580c] transition-colors">Gallery</a></li>
          <li><a href="#inclusions" class="hover:text-[#ea580c] transition-colors">Inclusions</a></li>
          <li><a href="#faq" class="hover:text-[#ea580c] transition-colors">FAQ</a></li>
        </ul>
      </nav>

      <div class="nav-actions flex items-center gap-3 shrink-0 whitespace-nowrap">
        <a href="https://wa.me/919446102200?text=${encodedWaTitle}" target="_blank" rel="noopener noreferrer" class="nav-callback-btn hidden md:inline-flex items-center gap-1.5 text-white text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap" style="background-color: #10b981; border-radius: 9999px; padding: 0.6rem 1.25rem; text-decoration: none;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          <span>REQUEST CALLBACK</span>
        </a>
        <a href="${bookHref}" onclick="if (window.self !== window.top) { event.preventDefault(); window.parent.postMessage({ type: 'OPEN_BOOKING', trekSlug: '${escapeHtml(slug)}' }, '*'); }" class="nav-cta inline-flex items-center justify-center text-white text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap" style="background-color: #f97316; border-radius: 9999px; padding: 0.6rem 1.35rem; text-decoration: none;">
          BOOK NOW
        </a>
        <a href="https://bootpaths.com/" onclick="if (window.self !== window.top) { event.preventDefault(); window.parent.postMessage({ type: 'CLOSE_PREVIEW' }, '*'); }" class="nav-back-link whitespace-nowrap" style="background: none; border: none; color: #374151; font-size: 0.875rem; font-weight: 500; text-decoration: none;" aria-label="Back to BOOTpaths">
          &larr; Back to BOOTpaths
        </a>
      </div>
    </div>
  </header>

  <!-- HERO -->
  <section class="hero relative flex flex-col items-center justify-center min-h-[92vh] text-center pt-28 pb-16 px-4" id="hero">
    <div class="hero-bg absolute inset-0 overflow-hidden z-0">
      <img src="${escapeHtml(toStandaloneAssetUrl(d.heroBannerUrl))}" alt="${escapeHtml(title)}" class="hero-bg-img w-full h-full object-cover" />
      <div class="hero-overlay absolute inset-0 bg-black/50"></div>
    </div>

    <div class="hero-content relative z-10 max-w-4xl mx-auto flex flex-col items-center">
      <div class="hero-badge bg-white/15 backdrop-blur-md text-white/95 border border-white/20 text-[11px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-5 inline-block">
        <span class="bdot inline-block w-1.5 h-1.5 rounded-full bg-[#EB5A0D] mr-2"></span>${escapeHtml(d.eyebrow)}
      </div>

      <h1 class="hero-title font-extrabold text-4xl md:text-6xl text-white tracking-tight leading-tight mb-4 font-['Open_Sans'] text-center">
        ${escapeHtml(title)}
      </h1>

      <p class="hero-sub text-sm md:text-base text-white/90 max-w-2xl mx-auto leading-relaxed text-center font-normal mb-8 font-['Open_Sans']">
        ${escapeHtml(d.tagline)}
      </p>

      <div class="max-w-5xl mx-auto my-6 px-2 sm:px-4 w-full">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-0 bg-stone-900/65 backdrop-blur-md border border-white/15 rounded-2xl p-4 md:p-6 shadow-2xl divide-y md:divide-y-0 md:divide-x divide-white/10 text-left">
          <div class="flex items-center space-x-3 px-2 sm:px-3 py-2 md:py-0">
            <div class="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wider uppercase text-stone-300">TREK DISTANCE</p>
              <p class="text-sm md:text-base font-bold text-white tracking-tight">${escapeHtml(d.statDistance)}</p>
              <p class="text-[10px] text-orange-300 font-semibold">${escapeHtml(d.statDistanceSub)}</p>
            </div>
          </div>

          <div class="flex items-center space-x-3 px-2 sm:px-3 py-2 md:py-0">
            <div class="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wider uppercase text-stone-300">DURATION &amp; STAY</p>
              <p class="text-sm md:text-base font-bold text-white tracking-tight">${escapeHtml(d.statDuration)}</p>
              <p class="text-[10px] text-stone-300">${escapeHtml(d.statDurationSub)}</p>
            </div>
          </div>

          <div class="flex items-center space-x-3 px-2 sm:px-3 py-2 md:py-0">
            <div class="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wider uppercase text-stone-300">DIFFICULTY &amp; SEASON</p>
              <p class="text-sm md:text-base font-bold text-white tracking-tight">${escapeHtml(d.statDifficulty)}</p>
              <p class="text-[10px] text-orange-300 font-medium">${escapeHtml(d.statDifficultySub)}</p>
            </div>
          </div>

          <div class="flex items-center space-x-3 px-2 sm:px-3 py-2 md:py-0">
            <div class="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </div>
            <div>
              <p class="text-[11px] font-semibold tracking-wider uppercase text-stone-300">REPORTING POINT</p>
              <p class="text-sm md:text-base font-bold text-white tracking-tight">${escapeHtml(d.statReporting)}</p>
              <p class="text-[10px] text-stone-300">${escapeHtml(d.statReportingSub)}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="hero-btns flex flex-wrap items-center justify-center gap-4 mt-2 mb-6">
        <a href="${bookHref}" onclick="if (window.self !== window.top) { event.preventDefault(); window.parent.postMessage({ type: 'OPEN_BOOKING', trekSlug: '${escapeHtml(slug)}' }, '*'); }" class="btn-p bg-[#EB5A0D] hover:bg-[#D44E08] text-white px-7 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md">BOOK THIS TREK</a>
        <a href="https://wa.me/919446102200?text=${encodedWaTitle}" target="_blank" rel="noopener noreferrer" class="btn-wa bg-white/10 hover:bg-white/20 backdrop-blur border border-white/25 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5">REQUEST A CALLBACK</a>
        <a href="#itinerary" onclick="event.preventDefault(); document.getElementById('itinerary')?.scrollIntoView({ behavior: 'smooth' });" class="btn-g bg-transparent hover:bg-white/10 border border-white/20 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all">VIEW ITINERARY</a>
      </div>
    </div>
  </section>

  <!-- 5-ITEM WHITE SUMMARY BAR -->
  <div class="qi-bar">
    <div class="container">
      <div class="qi-grid">
        <div class="qi"><span>&#127807;</span><div><small>Best Season</small><strong>${escapeHtml(d.bestSeason)}</strong></div></div>
        <div class="qi"><span>&#127957;&#65039;</span><div><small>Stay</small><strong>${escapeHtml(d.statDurationSub)}</strong></div></div>
        <div class="qi"><span>&#129406;</span><div><small>Trek Distance</small><strong>${escapeHtml(d.statDistance)}</strong></div></div>
        <div class="qi"><span>&#128205;</span><div><small>Reporting</small><strong>${escapeHtml(d.statReporting)}</strong></div></div>
        <div class="qi"><span>&#9889;</span><div><small>Difficulty</small><strong>${escapeHtml(d.statDifficulty || 'Moderate')}</strong></div></div>
      </div>
    </div>
  </div>

  <!-- OVERVIEW SECTION -->
  <section class="overview section" id="overview">
    <div class="container">
      <div class="ov-layout">
        <div class="ov-text">
          <div class="stag">About the Trail</div>
          <h2 class="stitle">${escapeHtml(d.overviewHeading)}</h2>
          ${overviewParagraphsHtml}
          ${calloutHtml}
        </div>
        <div class="ov-vis">
          <div class="img-stack">
            <img src="${escapeHtml(toStandaloneAssetUrl(d.collageImage1))}" alt="${escapeHtml(title)}" class="si1"/>
            <img src="${escapeHtml(toStandaloneAssetUrl(d.collageImage2))}" alt="${escapeHtml(title)}" class="si2"/>
            <div class="img-float rounded-2xl px-5 py-3 min-w-[120px] w-auto h-auto text-center shadow-lg border-4 border-white"><span class="text-xl font-extrabold leading-none whitespace-nowrap block">${escapeHtml(d.floatingBadgeValue)}</span><small class="text-[10px] md:text-xs font-medium leading-tight mt-1 block">${escapeHtml(d.floatingBadgeLabel)}</small></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- HIGHLIGHTS SECTION -->
  <section class="highlights section" id="highlights">
    <div class="container">
      <div class="sh center">
        <div class="stag">Why This Experience</div>
        <h2 class="stitle">Trail Highlights</h2>
        <p class="ssub">${escapeHtml(d.tagline)}</p>
      </div>
      <div class="hl-grid">
${highlightsHtml}
      </div>
    </div>
  </section>

  <!-- ITINERARY SECTION -->
  <section class="itinerary section" id="itinerary">
    <div class="container">
      <div class="sh center">
        <div class="stag">Day-by-Day Plan</div>
        <h2 class="stitle">Detailed Expedition Itinerary</h2>
        <p class="ssub">${escapeHtml(d.statDuration)} &bull; Reporting at ${escapeHtml(d.statReporting)} (${escapeHtml(d.statReportingSub)})</p>
      </div>
      <div class="max-w-4xl mx-auto space-y-6">
${itineraryHtml}
      </div>
    </div>
  </section>

  <!-- GALLERY SECTION -->
  <section class="gallery section" id="gallery">
    <div class="container">
      <div class="sh center">
        <div class="stag">Trail Moments</div>
        <h2 class="stitle">${escapeHtml(title)} Gallery</h2>
        <p class="ssub">Snapshots captured along the expedition route</p>
      </div>
      <div class="gallery-grid">
${galleryHtml}
      </div>
    </div>
  </section>

  <div class="gallery-lightbox" id="galleryLightbox" onclick="if (event.target === this) closeLightbox()">
    <div class="lightbox-content">
      <button class="lightbox-close" onclick="closeLightbox()" aria-label="Close Lightbox">&times;</button>
      <button class="lightbox-prev" onclick="changeLightbox(-1)" aria-label="Previous image">&#10094;</button>
      <button class="lightbox-next" onclick="changeLightbox(1)" aria-label="Next image">&#10095;</button>
      <img src="" alt="" id="lightboxImg" />
      <div class="lightbox-info">
        <span id="lightboxCaption"></span>
        <span id="lightboxIndex"></span>
      </div>
    </div>
  </div>

  <!-- INCLUSIONS & EXCLUSIONS -->
  <section class="ie-section section" id="inclusions">
    <div class="container">
      <div class="sh center">
        <div class="stag">${escapeHtml(d.policyCategory || 'Package Details')}</div>
        <h2 class="stitle">Inclusions &amp; Exclusions</h2>
        <p class="ssub">Everything covered and excluded for your upcoming departure</p>
      </div>

      <div class="ie-grid">
        <div class="iec inc-card">
          <div class="iec-h"><span>&#9989;</span><h3>What is Included</h3></div>
          <ul>
${inclusionsHtml}
          </ul>
        </div>

        <div class="iec exc-card">
          <div class="iec-h"><span>&#10060;</span><h3>What is Excluded</h3></div>
          <ul>
${exclusionsHtml}
          </ul>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
        <div class="bg-white rounded-2xl border border-[#E7E7E4] p-6 sm:p-7 shadow-sm">
          <span class="text-[11px] font-bold uppercase tracking-widest text-[#EB5A0D]">Gear Checklist</span>
          <h3 class="text-xl font-extrabold text-[#1A1A18] mt-1 mb-4">Things to Carry</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#52524E]">
${carryHtml}
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-[#E7E7E4] p-6 sm:p-7 shadow-sm space-y-3 text-xs text-[#52524E]">
          <span class="text-[11px] font-bold uppercase tracking-widest text-[#EB5A0D]">Getting There</span>
          <h3 class="text-xl font-extrabold text-[#1A1A18] mt-1">How to Reach</h3>
          <p class="font-semibold text-[#1A1A18]">${escapeHtml(d.startingPointNote)}</p>
          <p><strong>By Own Vehicle:</strong> ${escapeHtml(d.reachByVehicle)}</p>
          <p><strong>By Bus:</strong> ${escapeHtml(d.reachByBus)}</p>
          <p><strong>By Train:</strong> ${escapeHtml(d.reachByTrain)}</p>
        </div>
      </div>
    </div>
  </section>

  <!-- FAQ SECTION -->
  <section class="faq section" id="faq">
    <div class="container">
      <div class="sh center">
        <div class="stag">Got Questions?</div>
        <h2 class="stitle">Frequently Asked Questions</h2>
        <p class="ssub">Everything you need to know about ${escapeHtml(title)}</p>
      </div>
      <div class="faq-list max-w-4xl mx-auto">
${faqsHtml}
      </div>
    </div>
  </section>

  <!-- COMMUNITY FIELD NOTES -->
  <section id="bp-trekker-stories-section" data-bp-fallback="1" style="background:#faf9f6;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;font-family:inherit;box-sizing:border-box;">
    <div style="max-width:1120px;margin:0 auto;padding:56px 20px;box-sizing:border-box;">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px;">
        <div style="min-width:220px;">
          <span style="display:block;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#C85A17;">Community Field Notes</span>
          <h2 style="margin:4px 0 0;font-size:26px;font-weight:900;line-height:1.2;color:#1A1A18;">Trekker Stories from This Trail</h2>
        </div>
        <a href="https://bootpaths.com/#blogs" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:12px 22px;border-radius:9999px;background:#C85A17;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;box-shadow:0 4px 12px rgba(200,90,23,0.22);flex-shrink:0;">
          &#9998; Share Your Trail Story
        </a>
      </div>
      <div style="background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:16px;padding:40px 24px;text-align:center;">
        <div style="width:52px;height:52px;margin:0 auto 14px;border-radius:9999px;background:#FFF4EC;border:1px solid rgba(200,90,23,0.2);display:flex;align-items:center;justify-content:center;color:#C85A17;font-size:22px;">&#129517;</div>
        <h3 style="margin:0;font-size:19px;font-weight:800;color:#1A1A18;">Be the first to share your story</h3>
        <p style="margin:8px auto 0;max-width:460px;font-size:13.5px;line-height:1.6;color:#64748b;">Completed this trail recently? Share your route notes, sunrise photos, and gear tips with fellow trekkers.</p>
        <a href="https://bootpaths.com/#blogs" target="_blank" rel="noopener noreferrer" style="margin-top:20px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 20px;min-height:44px;border-radius:9999px;background:#FAF8F5;border:1px solid rgba(200,90,23,0.35);color:#C85A17;font-size:13px;font-weight:700;text-decoration:none;">Write a Story &rarr;</a>
      </div>
    </div>
  </section>

  <!-- FOOTER -->
  <footer class="bg-[#0b0f17] text-stone-300 border-t border-white/10 pt-16 pb-24 px-6 sm:px-10" style="padding-bottom: calc(6rem + env(safe-area-inset-bottom));">
    <div class="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
      <div class="space-y-5">
        <div class="flex items-center gap-3">
          <img src="https://bootpaths.com/logo.png" alt="BOOTpaths Logo" class="w-9 h-9 rounded-lg bg-white p-1 object-contain" onerror="this.style.display='none'" />
          <span class="text-xl font-extrabold tracking-tight text-white">BOOT<span class="text-orange-500">paths</span></span>
        </div>
        <p class="text-sm text-stone-400 leading-relaxed">
          Walking the Western Ghats and the world's most breathtaking paths with ethical stewardship, indigenous tribal guides, and deep environmental respect.
        </p>
        <div class="flex flex-wrap items-center gap-[10px] pt-1" style="display: flex; flex-wrap: wrap; gap: 10px;">
          <a href="https://www.youtube.com/@BOOTpaths2025" target="_blank" rel="noopener noreferrer" aria-label="BOOTpaths on YouTube" class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-red-950/80 hover:bg-red-700 text-white text-xs font-semibold border border-red-500/30 transition-all"><svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg><span>YouTube</span></a>
          <a href="https://www.instagram.com/bootpaths/" target="_blank" rel="noopener noreferrer" aria-label="BOOTpaths on Instagram" class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 hover:opacity-95 text-white text-xs font-semibold shadow-md transition-all"><svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg><span>Instagram</span></a>
          <a href="https://www.facebook.com/share/19rS7r9DJZ/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" aria-label="BOOTpaths on Facebook" class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-blue-950/85 hover:bg-blue-700 text-white text-xs font-semibold border border-blue-500/30 transition-all"><svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg><span>Facebook</span></a>
          <a href="https://wa.me/919446102200?text=Hi%20BOOTpaths%2C%20I%20would%20like%20to%20know%20more%20about%20your%20treks." target="_blank" rel="noopener noreferrer" aria-label="BOOTpaths on WhatsApp" style="background: #16a34a; color: #ffffff;" class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full hover:opacity-95 hover:-translate-y-0.5 text-white text-xs font-semibold border border-emerald-400/30 shadow-md transition-all"><svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.7c.974.538 1.95.823 2.791.824h.001c3.182 0 5.769-2.587 5.769-5.768 0-3.181-2.586-5.767-5.771-5.767zm3.376 8.21c-.144.405-.837.774-1.17.824-.312.045-.718.067-2.316-.593-1.805-.747-2.955-2.58-3.044-2.7-.09-.12-1.748-2.327-1.748-4.439 0-2.112 1.107-3.15 1.498-3.57.391-.42.853-.526 1.138-.526.284 0 .568.002.818.014.266.012.622-.101.974.743.363.87 1.242 3.03 1.349 3.249.106.219.178.474.036.755-.143.282-.214.457-.427.707-.213.25-.45.559-.643.75-.213.21-.436.438-.187.865.249.427 1.104 1.82 2.368 2.946 1.626 1.448 2.997 1.897 3.424 2.11.427.213.676.178.925-.107.25-.284 1.066-1.242 1.35-1.668.284-.427.569-.356.96-.213.391.142 2.488 1.173 2.915 1.386.427.213.711.32.818.498.107.178.107 1.032-.037 1.437z"/></svg><span>WhatsApp</span></a>
        </div>
      </div>

      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">QUICK LINKS</h4>
        <ul class="space-y-2.5 text-sm text-stone-400">
          <li><a href="#overview" class="hover:text-orange-400 transition-colors">About the Trek</a></li>
          <li><a href="#highlights" class="hover:text-orange-400 transition-colors">Trek Highlights</a></li>
          <li><a href="#itinerary" class="hover:text-orange-400 transition-colors">Itinerary</a></li>
          <li><a href="#gallery" class="hover:text-orange-400 transition-colors">Gallery</a></li>
          <li><a href="#inclusions" class="hover:text-orange-400 transition-colors">Inclusions</a></li>
          <li><a href="#faq" class="hover:text-orange-400 transition-colors">FAQs</a></li>
          <li><a href="${bookHref}" onclick="if (window.self !== window.top) { event.preventDefault(); window.parent.postMessage({ type: 'OPEN_BOOKING', trekSlug: '${escapeHtml(slug)}' }, '*'); }" class="text-orange-400 hover:text-orange-300 font-medium transition-colors">Book Now</a></li>
        </ul>
      </div>

      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">OTHER TREKS</h4>
        <ul class="space-y-2.5 text-sm text-stone-400">
          <li><a href="https://bootpaths.com/?trek=silent-valley" target="_top" class="hover:text-orange-400 transition-colors">Silent Valley Forest Trek</a></li>
          <li><a href="https://bootpaths.com/?trek=Banasura" target="_top" class="hover:text-orange-400 transition-colors">Banasura Hill Trek</a></li>
          <li><a href="https://bootpaths.com/?trek=meesapulimala" target="_top" class="hover:text-orange-400 transition-colors">Meesapulimala Summit Trek</a></li>
          <li><a href="https://bootpaths.com/?trek=kuari-pass" target="_top" class="hover:text-orange-400 transition-colors">Kuari Pass Winter Trek</a></li>
        </ul>
      </div>

      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-white mb-4">CONTACT <span class="text-orange-500">BOOTPATHS</span></h4>
        <ul class="space-y-2.5 text-sm text-stone-400">
          <li><a href="mailto:bootpaths@gmail.com" class="hover:text-white transition-colors">&#9993;&#65039; bootpaths@gmail.com</a></li>
          <li><a href="tel:+919446102200" class="hover:text-white transition-colors">&#128241; +91 9446102200</a></li>
          <li><a href="https://wa.me/919446102200" target="_blank" rel="noopener noreferrer" class="hover:text-emerald-400 transition-colors">&#128172; WhatsApp: +91 9446102200</a></li>
          <li><a href="https://wa.me/919895452187" target="_blank" rel="noopener noreferrer" class="hover:text-emerald-400 transition-colors">&#128172; WhatsApp: +91 9895452187</a></li>
          <li><a href="https://wa.me/918848998470" target="_blank" rel="noopener noreferrer" class="hover:text-emerald-400 transition-colors">&#128172; WhatsApp: +91 8848998470</a></li>
          <li class="text-stone-400 pt-1">&#128338; Mon–Sat: 8:00 AM – 8:00 PM IST</li>
        </ul>
      </div>
    </div>

    <div class="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
      <p>&copy; 2026 BOOTpaths Trekking Expeditions. All rights reserved.</p>
      <p class="text-stone-400">Zero-Plastic Sanctuary &bull; Respect Wilderness</p>
    </div>
  </footer>

  <script>
    (function () {
      var lbIdx = 0;
      var lbItems = [];
      function updateLb() {
        var cur = lbItems[lbIdx];
        if (!cur) return;
        var imgEl = document.getElementById('lightboxImg');
        var capEl = document.getElementById('lightboxCaption');
        var numEl = document.getElementById('lightboxIndex');
        if (imgEl) imgEl.src = cur.src;
        if (capEl) capEl.textContent = cur.caption || cur.alt || '';
        if (numEl) numEl.textContent = (lbIdx + 1) + ' / ' + lbItems.length;
      }
      window.openLightbox = function (idx) {
        var cards = Array.from(document.querySelectorAll('.gallery-grid .gi'));
        lbItems = cards.map(function (card) {
          var img = card.querySelector('img');
          var cap = card.querySelector('.gi-cap');
          return { src: img ? img.src : '', alt: img ? img.alt : '', caption: cap ? cap.textContent : '' };
        }).filter(function (item) { return item.src; });
        if (lbItems.length === 0) return;
        lbIdx = Math.max(0, Math.min(idx || 0, lbItems.length - 1));
        updateLb();
        var modal = document.getElementById('galleryLightbox');
        if (modal) modal.classList.add('active');
      };
      window.closeLightbox = function () {
        var modal = document.getElementById('galleryLightbox');
        if (modal) modal.classList.remove('active');
      };
      window.changeLightbox = function (dir) {
        if (lbItems.length <= 1) return;
        lbIdx = (lbIdx + dir + lbItems.length) % lbItems.length;
        updateLb();
      };
      document.addEventListener('click', function (e) {
        var trigger = e.target.closest('.faq-q');
        if (!trigger) return;
        var item = trigger.closest('.faq-item');
        if (!item) return;
        var wasOpen = item.classList.contains('open');
        var parent = item.closest('.faq-list') || document;
        parent.querySelectorAll('.faq-item').forEach(function (sib) {
          sib.classList.remove('open');
          var q = sib.querySelector('.faq-q');
          if (q) q.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    })();
  </script>
  <script src="https://bootpaths.com/treks/policy-inject.js" defer></script>
</body>
</html>
`;
}
