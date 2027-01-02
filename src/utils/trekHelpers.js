/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * Consolidated Trek, Batch Date, Price Formatting, and PII Masking Helpers.
 */

const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
];

export const MONTH_SEASON_METADATA = [
  { monthIndex: 0, name: 'JANUARY', tag: 'NEW YEAR TRAILS' },
  { monthIndex: 1, name: 'FEBRUARY', tag: 'COOL WINTER PEAKS' },
  { monthIndex: 2, name: 'MARCH', tag: 'SPRING & RHODODENDRON' },
  { monthIndex: 3, name: 'APRIL', tag: 'HIMALAYAN HIGH SEASON' },
  { monthIndex: 4, name: 'MAY', tag: 'SUMMER PASSES & SUMMITS' },
  { monthIndex: 5, name: 'JUNE', tag: 'PRE-MONSOON ESCAPES' },
  { monthIndex: 6, name: 'JULY', tag: 'MONSOON RAINFORESTS' },
  { monthIndex: 7, name: 'AUGUST', tag: 'MISTY SHOLA RIDGES' },
  { monthIndex: 8, name: 'SEPTEMBER', tag: 'POST-MONSOON GREENS' },
  { monthIndex: 9, name: 'OCTOBER', tag: 'AUTUMN CLEAR SKIES' },
  { monthIndex: 10, name: 'NOVEMBER', tag: 'CRISP RIDGE TRAILS' },
  { monthIndex: 11, name: 'DECEMBER', tag: 'WINTER & PEAK BATCHES' }
];

/**
 * Formats a numeric price in INR locale (e.g. "₹4,500").
 */
export function formatPriceINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Resolves the effective unit price for a selected batch, falling back to the trek's default offerPrice/price.
 */
export function getBatchPrice(trek, selectedBatch) {
  if (Number(selectedBatch?.price) > 0) return Number(selectedBatch.price);
  return Number(trek?.offerPrice ?? trek?.price ?? 0) || 0;
}

/**
 * Resolves the effective original (strike-through) price for a selected batch, falling back to trek.originalPrice.
 */
export function getBatchOriginalPrice(trek, selectedBatch) {
  if (Number(selectedBatch?.originalPrice) > 0) return Number(selectedBatch.originalPrice);
  return Number(trek?.originalPrice ?? 0) || 0;
}

/**
 * Resolves a matching normalized batch object from either a batch object or batch date string.
 */
export function findBatchByDate(trek, batchOrDateStr) {
  if (!trek) return null;
  if (batchOrDateStr && typeof batchOrDateStr === 'object') return batchOrDateStr;
  const target = String(batchOrDateStr || '').trim();
  if (!target) return null;
  const list = normalizeBatches(trek);
  return (
    list.find((b) => b.date === target) ||
    list.find((b) => b.date.toLowerCase() === target.toLowerCase()) ||
    null
  );
}

/**
 * Derives package-level display pricing (offerPrice & originalPrice) automatically
 * from the lowest-priced available batch (slots > 0), or lowest-priced batch overall if all are sold out.
 */
export function derivePackagePricingFromBatches(batches, fallbackOfferPrice = 0, fallbackOriginalPrice = 0) {
  const list = Array.isArray(batches) ? batches : [];
  const openBatches = list.filter((b) => Number(b?.slots ?? 0) > 0);
  const candidates = openBatches.length > 0 ? openBatches : list;

  let bestOffer = 0;
  let bestOrig = 0;

  for (const b of candidates) {
    const offer = Number(b?.price) > 0 ? Number(b.price) : (Number(fallbackOfferPrice) || 0);
    if (offer > 0 && (bestOffer === 0 || offer < bestOffer)) {
      bestOffer = offer;
      const candidateOrig = Number(b?.originalPrice) > 0
        ? Number(b.originalPrice)
        : (Number(b?.price) > 0 ? Number(b.price) : (Number(fallbackOriginalPrice) || offer));
      bestOrig = candidateOrig > 0 ? candidateOrig : offer;
    }
  }

  if (bestOffer === 0) {
    bestOffer = Number(fallbackOfferPrice) || 0;
    bestOrig = Number(fallbackOriginalPrice) > bestOffer ? Number(fallbackOriginalPrice) : bestOffer;
  }

  return {
    offerPrice: bestOffer,
    originalPrice: bestOrig > 0 ? bestOrig : bestOffer,
  };
}

/**
 * Returns card price summary across batches: detects differing batch prices to show "From ₹..."
 */
export function getTrekDisplayPriceInfo(trek) {
  const defaultPrice = Number(trek?.offerPrice ?? trek?.price ?? 0) || 0;
  const defaultOrig = Number(trek?.originalPrice ?? 0) || 0;
  const batches = normalizeBatches(trek);
  if (batches.length === 0) {
    return {
      minPrice: defaultPrice,
      maxPrice: defaultPrice,
      originalPrice: defaultOrig,
      hasMultiplePrices: false,
      label: formatPriceINR(defaultPrice),
    };
  }
  const openBatches = batches.filter((b) => Number(b.slots) > 0);
  const candidateBatches = openBatches.length > 0 ? openBatches : batches;
  const prices = candidateBatches
    .map((b) => getBatchPrice(trek, b))
    .filter((p) => p > 0);

  if (prices.length === 0) {
    return {
      minPrice: defaultPrice,
      maxPrice: defaultPrice,
      originalPrice: defaultOrig,
      hasMultiplePrices: false,
      label: formatPriceINR(defaultPrice),
    };
  }

  const derived = derivePackagePricingFromBatches(candidateBatches, defaultPrice, defaultOrig);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const hasMultiplePrices = new Set(prices).size > 1;
  return {
    minPrice,
    maxPrice,
    originalPrice: derived.originalPrice,
    hasMultiplePrices,
    label: hasMultiplePrices ? `From ${formatPriceINR(minPrice)}` : formatPriceINR(minPrice),
  };
}

/**
 * Normalizes a trek's batch dates into standardized objects:
 * [{ date: "Apr 03, 2027", slots: 10, price?: 4800, originalPrice?: 5200 }, ...]
 * Supports backward compatibility with legacy string entries.
 */
export function normalizeBatches(trek) {
  if (!trek) return [];
  const rawList = trek.batchDates || trek.dates || [];
  const defaultSlots = Number(trek.availableSlots ?? trek.slotsLeft ?? trek.slots ?? 10);
  if (!Array.isArray(rawList)) {
    if (typeof rawList === 'string' && rawList.trim()) {
      return [{ date: rawList.trim(), slots: defaultSlots }];
    }
    if (trek.date && typeof trek.date === 'string' && trek.date.trim()) {
      return [{ date: trek.date.trim(), slots: defaultSlots }];
    }
    return [];
  }
  return rawList
    .map((item) => {
      if (typeof item === 'string') {
        return { date: item.trim(), slots: defaultSlots };
      }
      if (item && typeof item === 'object') {
        const entry = {
          date: String(item.date || item.batchDate || item.startDate || '').trim(),
          slots: item.slots !== undefined ? Number(item.slots) : defaultSlots
        };
        if (Number(item.price) > 0) {
          entry.price = Number(item.price);
        }
        if (Number(item.originalPrice) > 0) {
          entry.originalPrice = Number(item.originalPrice);
        }
        if (item.emiCategory) {
          entry.emiCategory = String(item.emiCategory).trim();
        }
        if (item.label) {
          entry.label = String(item.label).trim();
        }
        return entry;
      }
      return null;
    })
    .filter((b) => b && b.date);
}

/**
 * Returns clean string array of batch dates from a trek object.
 */
export function getBatchDateStrings(trek) {
  if (!trek) return [];
  const raw = trek.batchDates || trek.dates || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) =>
      typeof item === 'object' && item !== null
        ? String(item.date || item.batchDate || item.startDate || '').trim()
        : String(item || '').trim()
    )
    .filter(Boolean);
}

/**
 * Returns the first batch object with slots > 0 (or null if all batches are sold out).
 */
export function getFirstOpenBatch(trek) {
  if (!trek) return null;
  const batches = normalizeBatches(trek);
  return batches.find((b) => Number(b.slots) > 0) || null;
}

/**
 * Returns whether a trek is an internal admin-only sandbox/test trek.
 */
export function isTestOnlyTrek(trek) {
  return Boolean(
    trek && (
      trek.isTestOnly === true ||
      trek.published === false ||
      trek.id === 'test-sandbox-trek' ||
      trek.slug === 'test-sandbox-trek'
    )
  );
}

/**
 * Generates dynamic future test batch dates (+10, +20, +40, +150 days from today)
 * for the internal admin sandbox booking simulator.
 */
export function buildSandboxTestBatches(baseDate = new Date()) {
  const formatOffset = (daysOut) => {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + daysOut);
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };
  return [
    {
      date: formatOffset(10),
      slots: 5,
      price: 10,
      originalPrice: 100,
      label: '₹10 Live Razorpay Test (Full Payment Only)'
    },
    {
      date: formatOffset(20),
      slots: 0,
      price: 4200,
      originalPrice: 4800,
      label: 'Sold-Out Lock Test (0 Slots)'
    },
    {
      date: formatOffset(40),
      slots: 10,
      price: 4500,
      originalPrice: 5000,
      emiCategory: 'karnataka',
      label: '2-EMI Test (> ₹3,000, 35+ days out)'
    },
    {
      date: formatOffset(150),
      slots: 10,
      price: 60000,
      originalPrice: 65000,
      emiCategory: 'himalayan',
      label: 'Smart EMI Multi-Month Test (150 days out)'
    }
  ];
}

/**
 * Returns whether a trek is in draft, hidden, archived, or unavailable state.
 */
export function isTrekHiddenOrDraft(trek) {
  return Boolean(
    trek && (
      trek.isVisible === false ||
      trek.isHidden === true ||
      trek.isArchived === true ||
      trek.status === 'draft' ||
      trek.status === 'hidden' ||
      trek.available === false ||
      trek.isAvailable === false
    )
  );
}

/**
 * Masks sensitive Govt ID strings to comply with data privacy standards.
 * Aadhaar format: XXXX-XXXX-1234
 */
export function maskGovtId(idType = '', idValue = '') {
  if (!idValue) return 'N/A';
  let raw = String(idValue).trim();

  if (raw.includes('XXXX')) return raw;

  let typeLower = (idType || '').toLowerCase();

  if (!typeLower && raw.includes(':')) {
    const splitIndex = raw.indexOf(':');
    typeLower = raw.substring(0, splitIndex).trim().toLowerCase();
    raw = raw.substring(splitIndex + 1).trim();
    if (raw.includes('XXXX')) return `${idValue.substring(0, splitIndex).trim()}: ${raw}`;
  }

  const clean = raw.replace(/[^a-zA-Z0-9]/g, '');

  if (typeLower.includes('aadhaar') || typeLower.includes('aadhar')) {
    const digits = clean.slice(-4);
    return `XXXX-XXXX-${digits.padStart(4, '0')}`;
  }

  if (typeLower.includes('passport')) {
    if (clean.length <= 4) return clean;
    const visibleSuffix = clean.slice(-3);
    return `${'X'.repeat(Math.max(clean.length - 3, 3))}${visibleSuffix}`;
  }

  if (typeLower.includes('licence') || typeLower.includes('license')) {
    if (clean.length <= 4) return clean;
    const visibleSuffix = clean.slice(-4);
    return `${'X'.repeat(Math.max(clean.length - 4, 4))}-${visibleSuffix}`;
  }

  if (clean.length <= 4) return clean;
  return `XXXX-${clean.slice(-4)}`;
}

/**
 * Masks composite ID card string formatted as "Type: Number" or standalone number.
 */
export function maskGovtIdCard(idCard = '') {
  if (!idCard) return 'N/A';
  const str = String(idCard).trim();
  if (str.includes('XXXX')) return str;

  if (str.includes(':')) {
    const splitIndex = str.indexOf(':');
    const type = str.substring(0, splitIndex).trim();
    const val = str.substring(splitIndex + 1).trim();
    return `${type}: ${maskGovtId(type, val)}`;
  }

  return maskGovtId('', str);
}

/**
 * Returns whether an ID string contains a masked pattern.
 */
export function isMasked(val = '') {
  return String(val || '').includes('XXXX');
}

/**
 * Returns the 12 months ordered starting from the current month.
 */
export function getOrderedMonthsList(referenceDate = new Date()) {
  const startMonth = referenceDate.getMonth();
  const ordered = [];
  for (let i = 0; i < 12; i++) {
    const idx = (startMonth + i) % 12;
    ordered.push(MONTH_SEASON_METADATA[idx]);
  }
  return ordered;
}

/**
 * Parses a batch date string or batch object into its starting local-midnight Date.
 */
export function parseBatchStartDate(dateInput) {
  if (!dateInput) return null;

  let raw = '';
  if (typeof dateInput === 'object') {
    if (dateInput instanceof Date) {
      if (isNaN(dateInput.getTime())) return null;
      const copy = new Date(dateInput.getTime());
      copy.setHours(0, 0, 0, 0);
      return copy;
    }
    raw = String(dateInput.startDate || dateInput.date || dateInput.batchDate || '').trim();
  } else {
    raw = String(dateInput).trim();
  }

  if (!raw || /tba|coming soon/i.test(raw)) return null;

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    d.setHours(0, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

  let candidate = raw.split(/\s*[–—]\s*|\s+-\s+|\s+to\s+/i)[0].trim();

  const sameMonthRange = candidate.match(/^([A-Za-z]+)\s+(\d{1,2})\s*[-–—]\s*\d{1,2},?\s*(\d{4})$/);
  if (sameMonthRange) {
    candidate = `${sameMonthRange[1]} ${sameMonthRange[2]}, ${sameMonthRange[3]}`;
  }

  const dayFirstRange = candidate.match(/^(\d{1,2})\s*[-–—]\s*\d{1,2}\s+([A-Za-z]+),?\s*(\d{4})$/);
  if (dayFirstRange) {
    candidate = `${dayFirstRange[2]} ${dayFirstRange[1]}, ${dayFirstRange[3]}`;
  }

  const parsed = new Date(candidate);
  if (isNaN(parsed.getTime())) return null;

  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

/**
 * Evaluates whether a trek date string has already passed (strictly before today).
 */
export function isTrekCompleted(dateString) {
  const trekDate = parseBatchStartDate(dateString);
  if (!trekDate) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return trekDate < today;
}

/**
 * Normalizes all batch entries from a trek object with parsed Date & timestamp.
 */
export function getTrekBatchesWithDates(trek) {
  if (!trek) return [];

  const defaultSlots = Number(trek.availableSlots ?? trek.slotsLeft ?? trek.slots ?? 10);
  const rawSources = Array.isArray(trek.batches) && trek.batches.length > 0
    ? trek.batches
    : (Array.isArray(trek.batchDates) && trek.batchDates.length > 0
      ? trek.batchDates
      : (Array.isArray(trek.dates) && trek.dates.length > 0
        ? trek.dates
        : []));

  const collected = [];

  rawSources.forEach((item) => {
    if (!item) return;
    if (typeof item === 'string') {
      const dateStr = item.trim();
      if (!dateStr) return;
      const startDate = parseBatchStartDate(dateStr);
      collected.push({
        date: dateStr,
        startDate,
        timestamp: startDate ? startDate.getTime() : null,
        monthIndex: startDate ? startDate.getMonth() : null,
        year: startDate ? startDate.getFullYear() : null,
        slots: defaultSlots
      });
    } else if (typeof item === 'object') {
      const dateStr = String(item.date || item.batchDate || item.startDate || '').trim();
      const startDate = parseBatchStartDate(item);
      if (!dateStr && !startDate) return;
      collected.push({
        date: dateStr || startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        startDate,
        timestamp: startDate ? startDate.getTime() : null,
        monthIndex: startDate ? startDate.getMonth() : null,
        year: startDate ? startDate.getFullYear() : null,
        slots: item.slots !== undefined ? Number(item.slots) : (item.availableSlots !== undefined ? Number(item.availableSlots) : defaultSlots)
      });
    }
  });

  const topLevelDate = trek.nextBatchDate || trek.date;
  if (collected.length === 0 && topLevelDate) {
    const startDate = parseBatchStartDate(topLevelDate);
    const dateStr = typeof topLevelDate === 'string' ? topLevelDate.trim() : '';
    if (dateStr || startDate) {
      collected.push({
        date: dateStr || startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        startDate,
        timestamp: startDate ? startDate.getTime() : null,
        monthIndex: startDate ? startDate.getMonth() : null,
        year: startDate ? startDate.getFullYear() : null,
        slots: defaultSlots
      });
    }
  }

  return collected;
}

/**
 * Returns the earliest upcoming batch (startDate >= today) for a trek.
 */
export function getNextUpcomingBatch(trek, referenceDate = new Date()) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();

  const batches = getTrekBatchesWithDates(trek);
  const futureBatches = batches
    .filter((b) => b.timestamp !== null && b.timestamp >= todayMs)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (trek?.nextBatchDate) {
    const explicitStart = parseBatchStartDate(trek.nextBatchDate);
    if (explicitStart && explicitStart.getTime() >= todayMs) {
      const explicitEntry = {
        date: String(trek.nextBatchDate).trim(),
        startDate: explicitStart,
        timestamp: explicitStart.getTime(),
        monthIndex: explicitStart.getMonth(),
        year: explicitStart.getFullYear(),
        slots: Number(trek.availableSlots ?? trek.slotsLeft ?? trek.slots ?? 10)
      };
      if (futureBatches.length === 0 || explicitEntry.timestamp < futureBatches[0].timestamp) {
        return explicitEntry;
      }
    }
  }

  if (futureBatches.length === 0) return null;

  const firstWithSlots = futureBatches.find((b) => b.slots > 0);
  return firstWithSlots || futureBatches[0];
}

/**
 * Checks whether a trek has at least one upcoming batch scheduled in the given month (0-11).
 */
export function trekHasBatchInMonth(trek, monthIndex, referenceDate = new Date()) {
  if (monthIndex === null || monthIndex === undefined) return true;

  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();

  const batches = getTrekBatchesWithDates(trek);
  return batches.some(
    (b) => b.timestamp !== null && b.timestamp >= todayMs && b.monthIndex === monthIndex
  );
}

/**
 * Returns the earliest upcoming batch belonging to a specific month (0-11), if any.
 */
export function getNextBatchInMonth(trek, monthIndex, referenceDate = new Date()) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();

  const batches = getTrekBatchesWithDates(trek)
    .filter((b) => b.timestamp !== null && b.timestamp >= todayMs && b.monthIndex === monthIndex)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (batches.length === 0) return null;
  return batches.find((b) => b.slots > 0) || batches[0];
}

export function getTrekFeaturedRank(trek) {
  if (!trek) return 3;
  if (trek.featured || trek.isFeatured || trek.popular || trek.isPopular) return 0;

  const tag = String(trek.tag || trek.badge || trek.badgeTag || '').toUpperCase();
  if (
    tag.includes('POPULAR') ||
    tag.includes('NEW YEAR') ||
    tag.includes('PREMIUM') ||
    tag.includes('KING')
  ) {
    return 1;
  }
  if (tag.includes('FILLING FAST') || tag.includes('LIMITED') || tag.includes('RIDGE') || tag.includes('CURZON')) {
    return 2;
  }
  return 3;
}

export function getTrekAvailabilityRank(trek) {
  const badge = String(trek.badge || trek.tag || trek.badgeTag || '').toLowerCase();
  const status = String(trek.status || '').toLowerCase();
  const isExplicitlyDraft = Boolean(trek.isDraft || trek.isHidden || trek.draft || trek.hidden || trek.isVisible === false);
  const isExplicitlyUnavailable = trek.available === false || trek.isAvailable === false;
  const isSoldOut = Number(trek.slots ?? trek.availableSlots ?? trek.slotsLeft ?? 1) <= 0;

  const isUnavailable =
    isExplicitlyDraft ||
    isExplicitlyUnavailable ||
    isSoldOut ||
    status === 'draft' ||
    status === 'hidden' ||
    status === 'unavailable' ||
    badge.includes('draft') ||
    badge.includes('hidden') ||
    badge.includes('unavailable') ||
    badge.includes('sold out');

  return isUnavailable ? 1 : 0;
}

/**
 * Sorts treks chronologically by earliest upcoming batch date (ascending: nearest first).
 */
export function sortTreksChronologically(treksList, referenceDate = new Date()) {
  return [...(treksList || [])].sort((a, b) => {
    const availA = getTrekAvailabilityRank(a);
    const availB = getTrekAvailabilityRank(b);
    if (availA !== availB) {
      return availA - availB;
    }

    const nextA = getNextUpcomingBatch(a, referenceDate);
    const nextB = getNextUpcomingBatch(b, referenceDate);

    if (nextA && nextB) {
      if (nextA.timestamp !== nextB.timestamp) {
        return nextA.timestamp - nextB.timestamp;
      }
    } else if (nextA && !nextB) {
      return -1;
    } else if (!nextA && nextB) {
      return 1;
    }

    const featA = getTrekFeaturedRank(a);
    const featB = getTrekFeaturedRank(b);
    if (featA !== featB) {
      return featA - featB;
    }

    return 0;
  });
}

export const getMonthName = (monthIndex) => MONTH_NAMES[monthIndex] || '';

/**
 * Computes integer age in years from a YYYY-MM-DD (or parseable) DOB string.
 */
export function computeAgeFromDob(dob, fallbackAge = '') {
  if (dob && typeof dob === 'string' && dob.trim()) {
    const trimmed = dob.trim();
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    let birthDate = null;
    if (isoMatch) {
      birthDate = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    } else {
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) birthDate = parsed;
    }

    if (birthDate && !isNaN(birthDate.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age >= 0 && age <= 120) {
        return age;
      }
    }
  }

  if (fallbackAge !== undefined && fallbackAge !== null && fallbackAge !== '' && !isNaN(Number(fallbackAge))) {
    return Number(fallbackAge);
  }
  return '';
}

/**
 * Returns max YYYY-MM-DD date string corresponding to a minimum age (default 10 years).
 */
export function getMaxDobDateString(minAge = 10) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - minAge);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Normalizes legacy duplicate sub-website paths to their canonical Linux/GitHub Pages folder case.
 */
export function normalizeTrekSubsitePath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return rawPath || '';
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return trimmed
    .replace(/\/treks\/meeshapulimala\//gi, '/treks/meesapulimala/')
    .replace(/\/treks\/silent-valley\/silent\s+valley\//gi, '/treks/silent-valley/')
    .replace(/\/treks\/silentvalley\//gi, '/treks/silent-valley/')
    .replace(/\/treks\/banasura\//g, '/treks/Banasura/')
    .replace(/\/treks\/kumaraparvatha\/images\/kp_hero\.jpg/gi, '/treks/kumaraparvatha/images/hero.jpeg')
    .replace(/\/treks\/annapurna-base-camp\/images\/abc-hero\.jpg/gi, '/treks/annapurna-base-camp/images/abc-sanctuary-hero.jpg');
}

/**
 * Returns a trek object with canonical subWebsiteUrl, detailsUrl, detailsLink, and local image paths.
 */
export function normalizeTrekSubsiteUrls(trek) {
  if (!trek || typeof trek !== 'object') return trek;
  const next = { ...trek };
  const urlFields = ['subWebsiteUrl', 'detailsUrl', 'detailsLink', 'details_url'];
  urlFields.forEach((field) => {
    if (next[field]) {
      next[field] = normalizeTrekSubsitePath(next[field]);
    }
  });
  const canonicalUrl = next.subWebsiteUrl || next.detailsUrl || next.detailsLink || next.details_url;
  if (canonicalUrl) {
    next.subWebsiteUrl = canonicalUrl;
    if (!next.detailsUrl) next.detailsUrl = canonicalUrl;
    if (!next.detailsLink) next.detailsLink = canonicalUrl;
  }
  ['image', 'imageUrl', 'bannerImage', 'cardImage', 'coverImage', 'thumbnail'].forEach((field) => {
    if (next[field]) {
      next[field] = normalizeTrekSubsitePath(next[field]);
    }
  });
  return next;
}

/**
 * Finds a matching trek in candidateList by slug, id, folderName, detailsLink/Url, or title/name.
 */
export function findTrekBySlugOrTitle(candidateList, queryStr) {
  if (!Array.isArray(candidateList) || candidateList.length === 0 || !queryStr) return null;
  const cleanQuery = String(queryStr).toLowerCase().trim().replace(/[^a-z0-9]/g, '');
  if (!cleanQuery) return null;

  const extractKeys = (t) => {
    const rawSubUrl = String(t.subWebsiteUrl || t.detailsLink || t.detailsUrl || t.details_url || '');
    const querySlugMatch = rawSubUrl.match(/[?&](?:slug|trek)=([^&#]+)/i);
    const slugFromQuery = querySlugMatch ? decodeURIComponent(querySlugMatch[1]) : '';
    const folderFromUrl = rawSubUrl
      .replace(/^\/?treks\//, '')
      .replace(/\/index\.html.*$/, '')
      .replace(/\?.*$/, '')
      .replace(/\/$/, '');
    return [
      t.id,
      t.slug,
      slugFromQuery,
      ...(Array.isArray(t.aliases) ? t.aliases : []),
      t.folderName,
      folderFromUrl && folderFromUrl !== 'template' ? folderFromUrl : '',
      t.title,
      t.name
    ]
      .filter(Boolean)
      .map((val) => String(val).toLowerCase().trim().replace(/[^a-z0-9]/g, ''))
      .filter(Boolean);
  };

  // Prefer exact matches before falling back to partial substring matches
  const exact = candidateList.find((t) => extractKeys(t).includes(cleanQuery));
  if (exact) return exact;

  return (
    candidateList.find((t) =>
      extractKeys(t).some((key) => key.includes(cleanQuery) || cleanQuery.includes(key))
    ) || null
  );
}

/**
 * Formats an ISO timestamp, Firestore Timestamp, or date string for display in IST.
 */
export function formatBookingDateTime(val) {
  if (!val) return '';
  let dateObj = null;
  if (typeof val?.toMillis === 'function') {
    dateObj = new Date(val.toMillis());
  } else if (typeof val?.seconds === 'number') {
    dateObj = new Date(val.seconds * 1000);
  } else if (val instanceof Date) {
    dateObj = val;
  } else {
    const str = String(val).trim();
    if (!str) return '';
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      dateObj = parsed;
    } else {
      return str;
    }
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata'
  });
}
