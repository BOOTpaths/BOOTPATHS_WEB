/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * Dynamic Smart EMI (Split Installment) & Cancellation Refund Engine.
 */

const DAY_MS = 1000 * 60 * 60 * 24;

function parseToLocalMidnight(input) {
  if (!input) return null;
  if (input instanceof Date) {
    if (isNaN(input.getTime())) return null;
    return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }
  const str = String(input).trim();
  const ymd = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  }
  const parsed = new Date(str);
  if (isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function addDays(dateObj, days) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function addMonthsClamped(baseDate, monthsToAdd) {
  const targetYear = baseDate.getFullYear();
  const targetMonthRaw = baseDate.getMonth() + monthsToAdd;
  const targetDay = baseDate.getDate();
  const firstOfTarget = new Date(targetYear, targetMonthRaw, 1);
  const lastDayOfTargetMonth = new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth() + 1,
    0
  ).getDate();
  return new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth(),
    Math.min(targetDay, lastDayOfTargetMonth)
  );
}

export function formatEmiDateIso(dateInput) {
  const d = parseToLocalMidnight(dateInput);
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatEmiDateDisplay(dateInput) {
  const d = parseToLocalMidnight(dateInput);
  if (!d) return String(dateInput || 'TBA');
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

/**
 * Normalize raw trek object or category string into one of:
 * "one_two_day" | "karnataka" | "himalayan" | "international" | "special"
 */
export function normalizeTrekCategory(trekOrCategory) {
  if (!trekOrCategory) return 'one_two_day';

  const direct = typeof trekOrCategory === 'string' ? trekOrCategory.trim().toLowerCase() : '';
  if (
    direct === 'one_two_day' ||
    direct === 'karnataka' ||
    direct === 'himalayan' ||
    direct === 'international' ||
    direct === 'special'
  ) {
    return direct;
  }
  if (direct === 'kerala') return 'one_two_day';

  if (typeof trekOrCategory === 'object' && trekOrCategory !== null) {
    const explicit = String(trekOrCategory.emiCategory || trekOrCategory.policyCategory || '').trim().toLowerCase();
    if (explicit) {
      return normalizeTrekCategory(explicit);
    }
  }

  const combined =
    typeof trekOrCategory === 'object'
      ? [
          trekOrCategory.emiCategory,
          trekOrCategory.policyCategory,
          trekOrCategory.id,
          trekOrCategory.slug,
          trekOrCategory.title,
          trekOrCategory.name,
          trekOrCategory.category,
          trekOrCategory.location,
          trekOrCategory.tag,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
      : direct;

  if (
    combined.includes('special permit') ||
    combined.includes('forest permit') ||
    combined.includes('agasthyarkoodam') ||
    combined.includes('agasthya') ||
    combined.includes('silent-valley') ||
    combined.includes('silent valley') ||
    combined.includes('special')
  ) {
    return 'special';
  }

  if (
    combined.includes('international') ||
    combined.includes('kilimanjaro') ||
    combined.includes('elbrus') ||
    combined.includes('tanzania') ||
    combined.includes('russia') ||
    combined.includes('africa') ||
    combined.includes('europe')
  ) {
    return 'international';
  }

  if (
    combined.includes('himalay') ||
    combined.includes('everest') ||
    combined.includes('ebc') ||
    combined.includes('annapurna') ||
    combined.includes('mardi') ||
    combined.includes('goechala') ||
    combined.includes('kuari') ||
    combined.includes('sandakphu') ||
    combined.includes('sandhakphu') ||
    combined.includes('brahmatal') ||
    combined.includes('kedarkantha') ||
    combined.includes('nepal') ||
    combined.includes('sikkim') ||
    combined.includes('uttarakhand')
  ) {
    return 'himalayan';
  }

  if (
    combined.includes('karnataka') ||
    combined.includes('kumaraparvatha') ||
    combined.includes('kodachadri') ||
    combined.includes('kudremukha') ||
    combined.includes('netravathi') ||
    combined.includes('pushpagiri') ||
    combined.includes('chikmagalur') ||
    combined.includes('coorg') ||
    combined.includes('brahmagiri')
  ) {
    return 'karnataka';
  }

  return 'one_two_day';
}

export function getCategoryDisplayLabel(category) {
  switch (category) {
    case 'karnataka':
      return 'Karnataka Expedition';
    case 'himalayan':
      return 'Himalayan Expedition';
    case 'international':
      return 'International Summit';
    case 'special':
      return 'Special Permit Trek';
    case 'one_two_day':
    default:
      return '1–2 Day / Kerala Trail';
  }
}

/**
 * Computes Smart EMI eligibility and exact installment breakdown.
 */
export function calculateEmiPlan({
  trekCategory,
  trek = null,
  totalAmount,
  batchDate,
  bookingDate = new Date(),
  customEmiCount = 2,
}) {
  const explicitOverride = trek?.emiCategory || trek?.policyCategory;
  const category = normalizeTrekCategory(explicitOverride || trek || trekCategory);
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const batchMidnight = parseToLocalMidnight(batchDate);
  const bookingMidnight = parseToLocalMidnight(bookingDate) || parseToLocalMidnight(new Date());

  const daysLeft = batchMidnight
    ? Math.ceil((batchMidnight.getTime() - bookingMidnight.getTime()) / DAY_MS)
    : 0;

  const isSandboxTest = Boolean(
    trek && (
      trek.isTestOnly === true ||
      trek.id === 'test-sandbox-trek' ||
      trek.slug === 'test-sandbox-trek'
    )
  );

  // Admin Sandbox Test Mode EMI Override: unrestricted for any totalAmount >= ₹12
  if (isSandboxTest && cleanTotal >= 12) {
    const allowedCounts = [2, 3, 4, 6];
    const requestedCount = Number(customEmiCount);
    const numEmis = allowedCounts.includes(requestedCount) ? requestedCount : 2;
    const baseAmount = Math.floor(cleanTotal / numEmis);
    const remainder = cleanTotal - baseAmount * numEmis;
    const finalOffsetDays = batchMidnight && daysLeft > 15 ? daysLeft - 15 : Math.max(1, daysLeft);

    const installments = [];
    for (let i = 0; i < numEmis; i++) {
      let dueDateObj;
      let label = `Installment #${i + 1}`;
      if (i === 0) {
        dueDateObj = bookingMidnight;
        label = 'Due Today';
      } else if (i === numEmis - 1) {
        dueDateObj = batchMidnight ? addDays(bookingMidnight, Math.max(i, finalOffsetDays)) : addMonthsClamped(bookingMidnight, i);
        label = 'Final Balance';
      } else {
        const offset = batchMidnight && daysLeft >= numEmis
          ? Math.max(i, Math.round((finalOffsetDays * i) / (numEmis - 1)))
          : i * 30;
        dueDateObj = batchMidnight ? addDays(bookingMidnight, Math.min(offset, Math.max(i, finalOffsetDays - 1))) : addMonthsClamped(bookingMidnight, i);
      }

      const instAmount = i === numEmis - 1 ? baseAmount + remainder : baseAmount;
      installments.push({
        installmentNumber: i + 1,
        amount: instAmount,
        dueDate: formatEmiDateIso(dueDateObj),
        dueDateFormatted: formatEmiDateDisplay(dueDateObj),
        label,
        isDueToday: i === 0,
        status: 'PENDING',
        paidAt: null,
        paymentId: null,
      });
    }

    return {
      eligible: true,
      isSandboxOverride: true,
      supportedEmiCounts: allowedCounts,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      numEmis,
      emi1Amount: installments[0].amount,
      finalCutoffDays: batchMidnight && daysLeft > 15 ? 15 : Math.max(0, daysLeft),
      paymentPlanCode: `TEST_EMI_${numEmis}M`,
      installments,
    };
  }

  if (isSandboxTest && cleanTotal > 0 && cleanTotal < 12) {
    return {
      eligible: false,
      isSandboxOverride: false,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      reason: 'Full payment required (set total ≥ ₹12 to unlock Test Mode EMIs)',
      installments: [],
    };
  }

  if (category === 'special') {
    return {
      eligible: false,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      reason: 'Full payment only for special permit treks',
      installments: [],
    };
  }

  if (!batchMidnight || cleanTotal <= 0) {
    return {
      eligible: false,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      reason: 'Full payment required',
      installments: [],
    };
  }

  // One/Two Day & Karnataka Treks: totalAmount > 3000 AND daysLeft >= 30 -> 2 EMIs
  if (category === 'one_two_day' || category === 'karnataka') {
    if (cleanTotal <= 3000 || daysLeft < 30) {
      return {
        eligible: false,
        category,
        daysLeft,
        totalAmount: cleanTotal,
        reason: 'Full payment required',
        installments: [],
      };
    }

    const emi1Amount = Math.ceil(cleanTotal / 2);
    const emi2Amount = cleanTotal - emi1Amount;
    const emi1Date = bookingMidnight;
    const emi2Date = addDays(batchMidnight, -10);

    return {
      eligible: true,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      numEmis: 2,
      emi1Amount,
      finalCutoffDays: 10,
      paymentPlanCode: 'EMI_2M',
      installments: [
        {
          installmentNumber: 1,
          amount: emi1Amount,
          dueDate: formatEmiDateIso(emi1Date),
          dueDateFormatted: formatEmiDateDisplay(emi1Date),
          label: 'Due Today',
          isDueToday: true,
          status: 'PENDING',
          paidAt: null,
          paymentId: null,
        },
        {
          installmentNumber: 2,
          amount: emi2Amount,
          dueDate: formatEmiDateIso(emi2Date),
          dueDateFormatted: formatEmiDateDisplay(emi2Date),
          label: 'Final Balance (10 days before trek)',
          isDueToday: false,
          status: 'PENDING',
          paidAt: null,
          paymentId: null,
        },
      ],
    };
  }

  // Himalayan & International Treks: daysLeft >= 45 -> max 6 EMIs, final due 15 days before batchDate
  if (category === 'himalayan' || category === 'international') {
    if (daysLeft < 45) {
      return {
        eligible: false,
        category,
        daysLeft,
        totalAmount: cleanTotal,
        reason: 'Full payment required',
        installments: [],
      };
    }

    const numEmis = Math.max(2, Math.min(6, Math.ceil(daysLeft / 30)));
    const baseAmount = Math.floor(cleanTotal / numEmis);
    const remainder = cleanTotal - baseAmount * numEmis;
    const emi1Amount = baseAmount + remainder;
    const finalCutoffDate = addDays(batchMidnight, -15);

    const installments = [];
    for (let i = 0; i < numEmis; i++) {
      let dueDateObj;
      let label = `Installment #${i + 1}`;
      if (i === 0) {
        dueDateObj = bookingMidnight;
        label = 'Due Today';
      } else if (i === numEmis - 1) {
        dueDateObj = finalCutoffDate;
        label = 'Final Balance (15 days before trek)';
      } else {
        const candidateDate = addMonthsClamped(bookingMidnight, i);
        const maxAllowedIntermediate = addDays(finalCutoffDate, -1);
        dueDateObj =
          candidateDate.getTime() > maxAllowedIntermediate.getTime()
            ? maxAllowedIntermediate
            : candidateDate;
      }

      installments.push({
        installmentNumber: i + 1,
        amount: i === 0 ? emi1Amount : baseAmount,
        dueDate: formatEmiDateIso(dueDateObj),
        dueDateFormatted: formatEmiDateDisplay(dueDateObj),
        label,
        isDueToday: i === 0,
        status: 'PENDING',
        paidAt: null,
        paymentId: null,
      });
    }

    return {
      eligible: true,
      category,
      daysLeft,
      totalAmount: cleanTotal,
      numEmis,
      emi1Amount,
      finalCutoffDays: 15,
      paymentPlanCode: `EMI_${numEmis}M`,
      installments,
    };
  }

  return {
    eligible: false,
    category,
    daysLeft,
    totalAmount: cleanTotal,
    reason: 'Full payment required',
    installments: [],
  };
}

/**
 * Computes live cancellation charge & refundable balance matching BOOTpaths' 5-tier slabs.
 * Charge ALWAYS applies on `totalAmount`, subtracted from `amountPaid`.
 */
export function calculateRefundPreview({
  trekCategory,
  trek = null,
  totalAmount,
  amountPaid,
  batchDate,
  cancelDate = new Date(),
}) {
  const explicitOverride = trek?.emiCategory || trek?.policyCategory;
  const category = normalizeTrekCategory(explicitOverride || trek || trekCategory);
  const cleanTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const cleanPaid = Math.max(0, Math.round(Number(amountPaid ?? cleanTotal) || 0));
  const batchMidnight = parseToLocalMidnight(batchDate);
  const cancelMidnight = parseToLocalMidnight(cancelDate) || parseToLocalMidnight(new Date());

  const daysRemaining = batchMidnight
    ? Math.max(0, Math.ceil((batchMidnight.getTime() - cancelMidnight.getTime()) / DAY_MS))
    : 0;

  let refundPercentage = 0;
  let feePercent = 100;
  let tierLabel = 'Non-Refundable';

  if (category === 'one_two_day') {
    if (daysRemaining >= 30) {
      refundPercentage = 95;
      feePercent = 5;
      tierLabel = '30+ Days Before Trek (95% Refund / 5% Fee)';
    } else if (daysRemaining >= 15) {
      refundPercentage = 80;
      feePercent = 20;
      tierLabel = '15+ Days Before Trek (80% Refund / 20% Fee)';
    } else if (daysRemaining >= 7) {
      refundPercentage = 50;
      feePercent = 50;
      tierLabel = '7+ Days Before Trek (50% Refund / 50% Fee)';
    } else {
      refundPercentage = 0;
      feePercent = 100;
      tierLabel = '< 7 Days Before Trek (0% Refund / 100% Fee)';
    }
  } else if (category === 'karnataka') {
    if (daysRemaining >= 30) {
      refundPercentage = 90;
      feePercent = 10;
      tierLabel = '30+ Days Before Trek (90% Refund / 10% Fee)';
    } else if (daysRemaining >= 15) {
      refundPercentage = 70;
      feePercent = 30;
      tierLabel = '15+ Days Before Trek (70% Refund / 30% Fee)';
    } else if (daysRemaining >= 7) {
      refundPercentage = 40;
      feePercent = 60;
      tierLabel = '7+ Days Before Trek (40% Refund / 60% Fee)';
    } else {
      refundPercentage = 0;
      feePercent = 100;
      tierLabel = '< 7 Days Before Trek (0% Refund / 100% Fee)';
    }
  } else if (category === 'himalayan') {
    if (daysRemaining >= 45) {
      refundPercentage = 90;
      feePercent = 10;
      tierLabel = '45+ Days Before Trek (90% Refund / 10% Fee)';
    } else if (daysRemaining >= 30) {
      refundPercentage = 70;
      feePercent = 30;
      tierLabel = '30+ Days Before Trek (70% Refund / 30% Fee)';
    } else if (daysRemaining >= 15) {
      refundPercentage = 50;
      feePercent = 50;
      tierLabel = '15+ Days Before Trek (50% Refund / 50% Fee)';
    } else {
      refundPercentage = 0;
      feePercent = 100;
      tierLabel = '< 15 Days Before Trek (0% Refund / 100% Fee)';
    }
  } else if (category === 'international') {
    if (daysRemaining >= 45) {
      refundPercentage = 85;
      feePercent = 15;
      tierLabel = '45+ Days Before Trek (85% Refund / 15% Fee)';
    } else if (daysRemaining >= 30) {
      refundPercentage = 75;
      feePercent = 25;
      tierLabel = '30+ Days Before Trek (75% Refund / 25% Fee)';
    } else if (daysRemaining >= 15) {
      refundPercentage = 50;
      feePercent = 50;
      tierLabel = '15+ Days Before Trek (50% Refund / 50% Fee)';
    } else {
      refundPercentage = 0;
      feePercent = 100;
      tierLabel = '< 15 Days Before Trek (0% Refund / 100% Fee)';
    }
  } else {
    // Special permit
    refundPercentage = 0;
    feePercent = 100;
    tierLabel = 'Special Permit Trek (Non-Refundable / 0% Refund)';
  }

  const cancellationCharge = Math.round((cleanTotal * feePercent) / 100);
  const refundableAmount = Math.max(0, cleanPaid - cancellationCharge);
  const bonusCreditAmount = Math.round(refundableAmount * 1.5);
  const extraBonusValue = bonusCreditAmount - refundableAmount;

  const expiryDate = new Date(cancelMidnight);
  expiryDate.setFullYear(expiryDate.getFullYear() + 1);
  const formattedExpiry = expiryDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    category,
    categoryLabel: getCategoryDisplayLabel(category),
    daysRemaining,
    refundPercentage,
    feePercent,
    tierLabel,
    totalAmount: cleanTotal,
    amountPaid: cleanPaid,
    cancellationCharge,
    refundableAmount,
    baseRefundAmount: refundableAmount,
    bonusCreditAmount,
    extraBonusValue,
    formattedExpiry,
  };
}
