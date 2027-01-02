/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * DevOps Sub-Website Template Builder:
 * Maps 1-to-1 to public/treks/template/index.html & Silent Valley layout.
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Globe,
  Download,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Zap,
  LayoutTemplate,
  Sparkles,
  Upload,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  DEFAULT_SUBWEBSITE_TEMPLATE,
  POLICY_CATEGORY_OPTIONS,
  slugifySubsiteSlug,
  generateNumberedGalleryPaths,
  generateStandaloneTemplateHtml,
  mapPolicyCategoryToTrekCategory,
  isOneDayDuration,
  sanitizeItineraryDays,
  stripToOneDayItinerary,
  createBlankSubWebsiteTemplate,
} from '../utils/subWebsiteTemplate';

const SAFE_DOC_LIMIT_BYTES = 900_000;

export function estimateDataUrlBytes(val) {
  if (!val || typeof val !== 'string' || !val.startsWith('data:')) return 0;
  const commaIdx = val.indexOf(',');
  const b64 = commaIdx >= 0 ? val.slice(commaIdx + 1) : val;
  return Math.ceil((b64.length * 3) / 4);
}

export function compressImageToBudget(file, { maxWidth = 1000, initialQuality = 0.62, maxBytes = 120 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid JPG, PNG, or WebP image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        let width = Math.min(img.width || maxWidth, maxWidth);
        let height = Math.max(1, Math.round(((img.height || width) * width) / (img.width || width)));
        let quality = initialQuality;
        let result = '';

        for (let attempt = 0; attempt < 9; attempt++) {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(200, width);
          canvas.height = Math.max(120, height);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          result = canvas.toDataURL('image/jpeg', quality);
          if (estimateDataUrlBytes(result) <= maxBytes) {
            break;
          }
          if (quality > 0.28) {
            quality = Math.max(0.24, Number((quality - 0.08).toFixed(2)));
          } else {
            width = Math.round(width * 0.78);
            height = Math.round(height * 0.78);
          }
        }

        resolve({ dataUrl: result, bytes: estimateDataUrlBytes(result) });
      };
      img.onerror = () => reject(new Error('Could not decode selected image file.'));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

function formatKB(bytes) {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function ImageUploadField({
  label,
  value,
  onChange,
  placeholder,
  uploadLabel = 'Upload Local Image',
  maxWidth = 1000,
  initialQuality = 0.62,
  maxBytes = 120 * 1024,
  compact = false,
  clearFallback = '',
}) {
  const fileRef = useRef(null);
  const [compressing, setCompressing] = useState(false);
  const [uploadErr, setUploadErr] = useState('');

  const isDataUrl = typeof value === 'string' && value.startsWith('data:');
  const inlineBytes = isDataUrl ? estimateDataUrlBytes(value) : 0;

  const handleFilePicked = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr('');
    setCompressing(true);
    try {
      const { dataUrl } = await compressImageToBudget(file, { maxWidth, initialQuality, maxBytes });
      onChange(dataUrl);
    } catch (err) {
      setUploadErr(err?.message || 'Compression failed');
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8B949E]">
          {label}
        </label>
      )}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        {isDataUrl ? (
          <div className="flex-1 bg-[#0D1117] border border-emerald-700/50 text-emerald-300 text-xs rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 min-w-0">
            <span className="font-mono truncate">
              Inline JPEG Ready ({formatKB(inlineBytes)} • Firestore Safe)
            </span>
            <button
              type="button"
              onClick={() => onChange(clearFallback)}
              className="text-rose-400 hover:text-rose-300 text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" /> Remove / Clear
            </button>
          </div>
        ) : (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 bg-[#0D1117] border border-[#30363D] focus:border-[#C1571F] focus:ring-1 focus:ring-[#C1571F] text-white text-xs rounded-xl px-3.5 py-2.5 outline-none transition-all font-mono min-w-0"
          />
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFilePicked}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={compressing}
          className={`shrink-0 ${compact ? 'px-3 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'} rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50`}
          title={`Auto-compresses to max ${maxWidth}px (target <= ${Math.round(maxBytes / 1024)} KB)`}
        >
          {compressing ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#FF7A3D]" />
          ) : (
            <Upload className="h-3.5 w-3.5 text-[#FF7A3D]" />
          )}
          <span>{compressing ? 'Compressing...' : `↑ ${uploadLabel}`}</span>
        </button>
      </div>

      {uploadErr && <p className="text-[11px] text-rose-400">{uploadErr}</p>}

      {value && (
        <div className="flex items-center gap-3 p-2 rounded-xl bg-[#0D1117]/80 border border-[#30363D]/80">
          <img
            src={value}
            alt="Preview"
            className="w-16 h-11 rounded-lg object-cover border border-[#30363D] shrink-0 bg-[#161B22]"
            onError={(e) => {
              e.currentTarget.style.opacity = '0.3';
            }}
          />
          <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-2">
            {isDataUrl ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {formatKB(inlineBytes)} • Firestore Safe
              </span>
            ) : (
              <span className="text-[11px] font-mono text-[#8B949E] truncate max-w-[260px]">
                Path / URL: {value}
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(clearFallback)}
              className="text-[11px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
            >
              Remove / Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CollapsibleSection({ id, number, title, subtitle, isOpen, onToggle, children }) {
  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden shadow-lg">
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left bg-[#1C2129] hover:bg-[#222832] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-7 w-7 rounded-lg bg-[#C1571F]/20 border border-[#C1571F]/40 text-[#FF7A3D] font-mono text-xs font-bold flex items-center justify-center shrink-0">
            {number}
          </span>
          <div className="min-w-0">
            <h3 className="font-outfit text-sm font-extrabold text-white uppercase tracking-wider truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-[#8B949E] truncate mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 text-[#FF7A3D] shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-[#8B949E] shrink-0" />
        )}
      </button>
      {isOpen && <div className="p-5 sm:p-6 border-t border-[#30363D]/70 space-y-4">{children}</div>}
    </div>
  );
}

export default function SubWebsiteBuilder({ inventoryList = [] }) {
  const [form, setForm] = useState(() => ({
    ...DEFAULT_SUBWEBSITE_TEMPLATE,
    highlights: DEFAULT_SUBWEBSITE_TEMPLATE.highlights.map((h) => ({ ...h })),
    itineraryDays: DEFAULT_SUBWEBSITE_TEMPLATE.itineraryDays.map((d) => ({
      ...d,
      slots: d.slots.map((s) => ({ ...s })),
    })),
    galleryPhotos: generateNumberedGalleryPaths('trek', 6),
    inclusions: [...DEFAULT_SUBWEBSITE_TEMPLATE.inclusions],
    exclusions: [...DEFAULT_SUBWEBSITE_TEMPLATE.exclusions],
    thingsToCarry: [...DEFAULT_SUBWEBSITE_TEMPLATE.thingsToCarry],
    faqs: DEFAULT_SUBWEBSITE_TEMPLATE.faqs.map((f) => ({ ...f })),
  }));
  const [slugLocked, setSlugLocked] = useState(false);
  const [openSections, setOpenSections] = useState({
    basic: true,
    stats: false,
    overview: false,
    highlights: false,
    itinerary: false,
    gallery: false,
    inclusions: false,
    reach: false,
    faqs: false,
  });

  const [savedTemplates, setSavedTemplates] = useState([]);
  const [selectedExistingSlug, setSelectedExistingSlug] = useState('');
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState(null);

  const resolvedSlugForDisplay = useMemo(
    () => slugifySubsiteSlug(form.slug) || slugifySubsiteSlug(form.title) || '',
    [form.slug, form.title]
  );

  // Build normalized payload preview cleanly for live document size meter & publish check
  const buildTemplatePayload = (sourceForm, slugValue) => ({
    ...sourceForm,
    slug: slugValue,
    title: String(sourceForm.title || '').trim(),
    offerPrice: Number(sourceForm.offerPrice) || 0,
    actualPrice: Number(sourceForm.actualPrice) || 0,
    galleryCount: Number(sourceForm.galleryCount) || (sourceForm.galleryPhotos?.length || 0),
    itineraryDays: sanitizeItineraryDays(sourceForm.itineraryDays, sourceForm.statDuration),
    updatedAt: new Date().toISOString(),
  });

  const livePayloadBytes = useMemo(() => {
    const previewPayload = buildTemplatePayload(form, resolvedSlugForDisplay || 'preview-slug');
    const serialized = JSON.stringify(previewPayload);
    return typeof Blob !== 'undefined' ? new Blob([serialized]).size : serialized.length;
  }, [form, resolvedSlugForDisplay]);

  const livePayloadKB = Math.max(1, Math.round(livePayloadBytes / 1024));
  const isOverSizeLimit = livePayloadBytes > SAFE_DOC_LIMIT_BYTES;
  const isNearSizeLimit = livePayloadBytes > 650_000 && !isOverSizeLimit;

  const loadTemplateDirectory = async () => {
    setIsLoadingTemplates(true);
    try {
      const entriesMap = new Map();

      (inventoryList || []).forEach((pkg) => {
        const s = slugifySubsiteSlug(pkg.slug || pkg.id || pkg.title);
        if (s && pkg.subWebsiteTemplate) {
          entriesMap.set(s, {
            slug: s,
            title: pkg.subWebsiteTemplate.title || pkg.title || s,
            source: 'packages',
            template: pkg.subWebsiteTemplate,
          });
        }
      });

      try {
        const pagesSnap = await getDocs(collection(db, 'subWebsitePages'));
        pagesSnap.docs.forEach((d) => {
          const data = d.data() || {};
          entriesMap.set(d.id, {
            slug: d.id,
            title: data.title || d.id,
            source: 'subWebsitePages',
            template: data,
          });
        });
      } catch (pagesErr) {
        console.warn('subWebsitePages list read notice:', pagesErr?.message);
      }

      try {
        const pkgSnap = await getDocs(collection(db, 'packages'));
        pkgSnap.docs.forEach((d) => {
          const data = d.data() || {};
          if (data.subWebsiteTemplate && !entriesMap.has(d.id)) {
            entriesMap.set(d.id, {
              slug: d.id,
              title: data.subWebsiteTemplate.title || data.title || d.id,
              source: 'packages',
              template: data.subWebsiteTemplate,
            });
          }
        });
      } catch (pkgErr) {
        console.warn('packages template scan notice:', pkgErr?.message);
      }

      setSavedTemplates(Array.from(entriesMap.values()).sort((a, b) => a.title.localeCompare(b.title)));
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  useEffect(() => {
    loadTemplateDirectory();
  }, []);

  const toggleSection = (secKey) => {
    setOpenSections((prev) => ({ ...prev, [secKey]: !prev[secKey] }));
  };

  const syncGalleryPathsToSlug = (prevGallery, nextSlug) => {
    if (!nextSlug || !Array.isArray(prevGallery)) return prevGallery;
    const isAllDefaultTrekPaths = prevGallery.every(
      (item) => typeof item?.url === 'string' && /^\/treks\/(?:trek|[a-z0-9-]+)\/Assets\/gallery\/\d+\.[a-z]+$/i.test(item.url)
    );
    if (!isAllDefaultTrekPaths) return prevGallery;
    return generateNumberedGalleryPaths(nextSlug, prevGallery.length || 6, '', '.jpg').map((g, i) => ({
      ...g,
      caption: prevGallery[i]?.caption || '',
    }));
  };

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !slugLocked) {
        const autoSlug = slugifySubsiteSlug(value);
        next.slug = autoSlug;
        next.galleryPhotos = syncGalleryPathsToSlug(prev.galleryPhotos, autoSlug);
      }
      if (key === 'slug') {
        next.galleryPhotos = syncGalleryPathsToSlug(prev.galleryPhotos, value);
      }
      if (key === 'statDuration' && isOneDayDuration(value)) {
        const cleaned = sanitizeItineraryDays(prev.itineraryDays, value);
        if (cleaned.length > 0) next.itineraryDays = cleaned;
      }
      return next;
    });
  };

  const handleStartBlankTrek = () => {
    setSelectedExistingSlug('');
    setSlugLocked(false);
    setForm(createBlankSubWebsiteTemplate());
    setPublishNotice({
      type: 'info',
      message: 'Started a clean blank trek template (Day 1 only, zero leftover overnight or Day 2 sample slots).',
    });
  };

  const handleApplyOneDayItinerary = () => {
    setForm((prev) => ({
      ...prev,
      itineraryDays: stripToOneDayItinerary(prev.itineraryDays),
    }));
  };

  const handleClearAllItinerary = () => {
    setForm((prev) => ({
      ...prev,
      itineraryDays: [{ dayLabel: 'DAY 1', title: '', slots: [{ time: '', description: '' }] }],
    }));
  };

  const handleLoadExisting = (slugToLoad) => {
    setSelectedExistingSlug(slugToLoad);
    if (!slugToLoad) return;
    const found = savedTemplates.find((item) => item.slug === slugToLoad);
    if (found && found.template) {
      const t = found.template;
      setSlugLocked(true);
      setForm({
        ...DEFAULT_SUBWEBSITE_TEMPLATE,
        ...t,
        slug: t.slug || found.slug,
        highlights: Array.isArray(t.highlights) ? t.highlights.map((h) => ({ ...h })) : [],
        itineraryDays: Array.isArray(t.itineraryDays)
          ? t.itineraryDays.map((d) => ({
              ...d,
              slots: Array.isArray(d.slots) ? d.slots.map((s) => ({ ...s })) : [],
            }))
          : [],
        galleryPhotos: Array.isArray(t.galleryPhotos) ? t.galleryPhotos.map((g) => ({ ...g })) : [],
        inclusions: Array.isArray(t.inclusions) ? [...t.inclusions] : [],
        exclusions: Array.isArray(t.exclusions) ? [...t.exclusions] : [],
        thingsToCarry: Array.isArray(t.thingsToCarry) ? [...t.thingsToCarry] : [],
        faqs: Array.isArray(t.faqs) ? t.faqs.map((f) => ({ ...f })) : [],
      });
      setPublishNotice({
        type: 'info',
        message: `Loaded saved template "${found.title}" (${found.slug}). Batch dates & pricing on existing packages remain untouched on save.`,
      });
    }
  };

  const handleGenerateGallery = () => {
    const cleanSlug = slugifySubsiteSlug(form.slug) || slugifySubsiteSlug(form.title);
    if (!cleanSlug) {
      setPublishNotice({
        type: 'error',
        message: 'Please enter a Trek Title or URL Slug in Section 1 before generating numbered gallery paths.',
      });
      return;
    }
    const customFolder = String(form.galleryFolder || '').trim();
    const effectiveFolder =
      customFolder && !/^\/?treks\/trek\/Assets\/gallery\/?$/i.test(customFolder) ? customFolder : '';

    const generated = generateNumberedGalleryPaths(
      cleanSlug,
      form.galleryCount,
      effectiveFolder,
      form.galleryExt || '.jpg'
    );
    setForm((prev) => ({
      ...prev,
      slug: prev.slug || cleanSlug,
      galleryPhotos: generated,
    }));
  };

  const handlePublishTemplate = async () => {
    const cleanSlug = slugifySubsiteSlug(form.slug) || slugifySubsiteSlug(form.title);
    if (!form.title.trim() || !cleanSlug) {
      setPublishNotice({ type: 'error', message: 'Please provide both Trek Title and a valid URL Slug before publishing.' });
      return;
    }

    const payload = buildTemplatePayload(form, cleanSlug);
    const byteSize = new Blob([JSON.stringify(payload)]).size;
    if (byteSize > SAFE_DOC_LIMIT_BYTES) {
      const overKB = Math.round(byteSize / 1024);
      setPublishNotice({
        type: 'error',
        message: `Publish blocked: Document size is ${overKB.toLocaleString()} KB (limit is 900 KB for Firestore 1 MB safety). Switch extra gallery photos to local /treks/${cleanSlug}/Assets/gallery/ paths or remove a large uploaded image.`,
      });
      return;
    }

    setIsPublishing(true);
    setPublishNotice(null);

    const templateLivePath = `/treks/template/?slug=${encodeURIComponent(cleanSlug)}`;
    let savedToSubWebsitePages = false;
    let savedToPackages = false;

    try {
      await setDoc(doc(db, 'subWebsitePages', cleanSlug), payload, { merge: true });
      savedToSubWebsitePages = true;
    } catch (err) {
      console.warn('subWebsitePages write notice:', err?.message);
    }

    try {
      const pkgRef = doc(db, 'packages', cleanSlug);
      const existingSnap = await getDoc(pkgRef);
      const heroForPkg = String(payload.heroBannerUrl || '');
      const isHeroData = heroForPkg.startsWith('data:');
      if (existingSnap.exists()) {
        // Preserve existing batchDates, prices, and slots while attaching template & route URL
        await setDoc(
          pkgRef,
          {
            slug: cleanSlug,
            policyCategory: payload.policyCategory,
            subWebsiteUrl: templateLivePath,
            detailsUrl: templateLivePath,
            detailsLink: templateLivePath,
            subWebsiteTemplate: payload,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } else {
        await setDoc(pkgRef, {
          id: cleanSlug,
          slug: cleanSlug,
          title: payload.title,
          category: mapPolicyCategoryToTrekCategory(payload.policyCategory),
          policyCategory: payload.policyCategory,
          price: payload.offerPrice || 2999,
          offerPrice: payload.offerPrice || 2999,
          originalPrice: payload.actualPrice || payload.offerPrice || 3600,
          slotsLeft: 10,
          availableSlots: 10,
          location: payload.statReporting || 'Western Ghats',
          duration: payload.statDuration || '2 Days / 1 Night',
          difficulty: payload.statDifficulty || 'Moderate',
          tag: 'NEW EXPEDITION',
          description: payload.tagline,
          image: heroForPkg,
          imageUrl: isHeroData ? '' : heroForPkg,
          bannerImage: isHeroData ? '' : heroForPkg,
          subWebsiteUrl: templateLivePath,
          detailsUrl: templateLivePath,
          detailsLink: templateLivePath,
          subWebsiteTemplate: payload,
          isVisible: true,
          published: true,
          batchDates: [
            {
              date: 'Jul 18, 2026',
              slots: 10,
              price: payload.offerPrice || 2999,
              originalPrice: payload.actualPrice || payload.offerPrice || 3600,
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      savedToPackages = true;
    } catch (pkgErr) {
      console.warn('packages template sync notice:', pkgErr?.message);
    }

    if (!savedToSubWebsitePages && !savedToPackages) {
      setPublishNotice({
        type: 'error',
        message: 'Failed to persist template to Firestore. Ensure you are signed in as Admin/DevOps.',
      });
      setIsPublishing(false);
      return;
    }

    await loadTemplateDirectory();
    setSelectedExistingSlug(cleanSlug);
    setPublishNotice({
      type: 'success',
      slug: cleanSlug,
      url: templateLivePath,
      message: `Published "${payload.title}" (${livePayloadKB} KB)! Live sub-website active at bootpaths.com${templateLivePath}`,
    });
    setIsPublishing(false);
  };

  const handleDownloadStandaloneHtml = () => {
    const cleanSlug = slugifySubsiteSlug(form.slug) || slugifySubsiteSlug(form.title) || 'custom-trek';
    const cleanedForm = {
      ...form,
      slug: cleanSlug,
      itineraryDays: sanitizeItineraryDays(form.itineraryDays, form.statDuration),
    };
    const htmlContent = generateStandaloneTemplateHtml(cleanedForm);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${cleanSlug}-index.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const inputClass =
    'w-full bg-[#0D1117] border border-[#30363D] focus:border-[#C1571F] focus:ring-1 focus:ring-[#C1571F] text-white text-xs rounded-xl px-3.5 py-2.5 outline-none transition-all';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-[#8B949E] mb-1.5';

  const sizeBadgeClass = isOverSizeLimit
    ? 'bg-rose-950/60 border-rose-700/70 text-rose-300'
    : isNearSizeLimit
    ? 'bg-amber-950/60 border-amber-700/70 text-amber-300'
    : 'bg-emerald-950/50 border-emerald-700/50 text-emerald-300';

  return (
    <div className="space-y-6">
      {/* Builder Header & Top Toolbar */}
      <div className="bg-[#161B22] border border-[#30363D] p-5 sm:p-7 rounded-3xl shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-outfit text-sm font-bold uppercase tracking-widest text-[#8B949E] flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4 text-[#FF7A3D]" /> Dynamic Sub-Website Template Builder
            </h2>
            <p className="text-xs text-[#8B949E] mt-1">
              Build and publish Silent Valley-identical sub-websites served live at{' '}
              <code className="text-[#FF7A3D]">bootpaths.com/treks/template/?slug=&lt;slug&gt;</code> without overwriting batch dates or pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live Document Size Meter */}
            <div
              className={`h-10 px-3.5 rounded-xl border text-[11px] font-mono font-bold flex items-center gap-1.5 ${sizeBadgeClass}`}
              title="Estimated Firestore payload size (must stay under 900 KB for 1 MB document safety)"
            >
              {isOverSizeLimit && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
              <span>
                Doc Size: {livePayloadKB} KB / 900 KB {isOverSizeLimit ? 'OVER LIMIT' : 'Safe'}
              </span>
            </div>

            <select
              value={selectedExistingSlug}
              onChange={(e) => handleLoadExisting(e.target.value)}
              className="bg-[#0D1117] border border-[#30363D] text-white text-xs rounded-xl px-3.5 py-2.5 outline-none min-w-[210px]"
            >
              <option value="">
                {isLoadingTemplates ? 'Loading saved templates...' : 'Load / Edit Existing Template...'}
              </option>
              {savedTemplates.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.title} ({item.slug})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleStartBlankTrek}
              className="h-10 px-3.5 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Reset form to a clean 1-Day blank template with zero leftover sample slots"
            >
              <Plus className="h-3.5 w-3.5 text-[#FF7A3D]" />
              <span>New Blank Trek</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadStandaloneHtml}
              className="h-10 px-4 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all"
            >
              <Download className="h-3.5 w-3.5 text-[#FF7A3D]" />
              <span>Download Standalone index.html</span>
            </button>

            <button
              type="button"
              onClick={handlePublishTemplate}
              disabled={isPublishing || isOverSizeLimit}
              className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#C1571F] to-[#E06727] hover:from-[#A84310] hover:to-[#C1571F] text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPublishing ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5" />
                  <span>Publish Live Sub-Website</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isOverSizeLimit && (
          <div className="p-3.5 rounded-2xl border bg-rose-950/40 border-rose-800/60 text-rose-300 text-xs flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Document payload is {livePayloadKB} KB (&gt; 900 KB Firestore safety limit). Switch extra gallery photos to lightweight local <code>/treks/{resolvedSlugForDisplay || 'slug'}/Assets/gallery/</code> paths or clear a large uploaded image before publishing.
            </span>
          </div>
        )}

        {publishNotice && (
          <div
            className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              publishNotice.type === 'error'
                ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                : publishNotice.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                : 'bg-sky-950/40 border-sky-800/60 text-sky-200'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{publishNotice.message}</span>
            </div>
            {publishNotice.url && (
              <a
                href={publishNotice.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-[10px] shrink-0"
              >
                <span>Open Live Sub-Website</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* SECTION 1: BASIC & HERO */}
      <CollapsibleSection
        id="basic"
        number="1"
        title="Basic & Hero Banner"
        subtitle="Trek title, ?slug= route, eyebrow pill, tagline, policy category, Hero upload & base price"
        isOpen={openSections.basic}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Trek Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Kudremukha Rainforest Ridge Trek"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>URL Slug (?slug=...) *</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => {
                setSlugLocked(true);
                updateField('slug', slugifySubsiteSlug(e.target.value));
              }}
              placeholder="e.g. kudremukha-ridge"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className={labelClass}>Hero Eyebrow Pill Text</label>
            <input
              type="text"
              value={form.eyebrow}
              onChange={(e) => updateField('eyebrow', e.target.value)}
              placeholder="KERALA • NILGIRI BIOSPHERE • SPECIAL PERMIT"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Regional Cancellation Category</label>
            <select
              value={form.policyCategory}
              onChange={(e) => updateField('policyCategory', e.target.value)}
              className={inputClass}
            >
              {POLICY_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Hero Tagline Subtitle</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              placeholder="Into the rainforest. Away from the noise. Closer to nature."
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <ImageUploadField
              label="Hero Banner Image (URL or Device Upload — max 1000px, <= 120 KB)"
              value={form.heroBannerUrl}
              onChange={(val) => updateField('heroBannerUrl', val)}
              placeholder={`/treks/${resolvedSlugForDisplay || 'slug'}/images/hero.jpg`}
              uploadLabel="Upload Local Image"
              maxWidth={1000}
              initialQuality={0.62}
              maxBytes={120 * 1024}
              clearFallback=""
            />
          </div>
          <div>
            <label className={labelClass}>Offer Price (₹)</label>
            <input
              type="number"
              min="0"
              value={form.offerPrice}
              onChange={(e) => updateField('offerPrice', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Actual Price (₹)</label>
            <input
              type="number"
              min="0"
              value={form.actualPrice}
              onChange={(e) => updateField('actualPrice', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* SECTION 2: 4-COLUMN HERO STAT STRIP + 5-ITEM SUMMARY BAR */}
      <CollapsibleSection
        id="stats"
        number="2"
        title="Hero 4-Column Stat Strip & 5-Item Summary Bar"
        subtitle="Distance, duration & stay, difficulty & season, reporting point, and best season (batch pricing renders live)"
        isOpen={openSections.stats}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Trek Distance (Main Value)</label>
            <input type="text" value={form.statDistance} onChange={(e) => updateField('statDistance', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Trek Distance (Orange Sub-label)</label>
            <input type="text" value={form.statDistanceSub} onChange={(e) => updateField('statDistanceSub', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Duration &amp; Stay (Main Value)</label>
            <input type="text" value={form.statDuration} onChange={(e) => updateField('statDuration', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Duration &amp; Stay (Sub-label)</label>
            <input type="text" value={form.statDurationSub} onChange={(e) => updateField('statDurationSub', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Difficulty &amp; Season (Main Value)</label>
            <input type="text" value={form.statDifficulty} onChange={(e) => updateField('statDifficulty', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Difficulty &amp; Season (Orange Sub-label)</label>
            <input type="text" value={form.statDifficultySub} onChange={(e) => updateField('statDifficultySub', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Reporting Point (Main Value)</label>
            <input type="text" value={form.statReporting} onChange={(e) => updateField('statReporting', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Reporting Point (Sub-label / Time)</label>
            <input type="text" value={form.statReportingSub} onChange={(e) => updateField('statReportingSub', e.target.value)} className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>5-Item White Summary Bar: Best Season</label>
            <input type="text" value={form.bestSeason} onChange={(e) => updateField('bestSeason', e.target.value)} className={inputClass} />
            <p className="text-[11px] text-[#8B949E] mt-1.5">
              Summary bar displays Best Season, Stay, Trek Distance, Reporting, and Difficulty (live per-batch pricing appears in the Batch Selector card above it).
            </p>
          </div>
        </div>
      </CollapsibleSection>

      {/* SECTION 3: OVERVIEW & PHOTO COLLAGE */}
      <CollapsibleSection
        id="overview"
        number="3"
        title="Overview & Overlapping 2-Photo Collage"
        subtitle="Editorial trail story, collage uploads (<= 80 KB each), and floating highlight badge"
        isOpen={openSections.overview}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          <div>
            <label className={labelClass}>Overview Editorial Heading</label>
            <input type="text" value={form.overviewHeading} onChange={(e) => updateField('overviewHeading', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Trail Story Narrative (Separate paragraphs with a blank line)</label>
            <textarea
              rows={5}
              value={form.overviewNarrative}
              onChange={(e) => updateField('overviewNarrative', e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUploadField
              label="Collage Image 1 (<= 80 KB)"
              value={form.collageImage1}
              onChange={(val) => updateField('collageImage1', val)}
              placeholder="/treks/slug/images/collage-1.jpg"
              uploadLabel="Upload"
              maxWidth={800}
              initialQuality={0.60}
              maxBytes={80 * 1024}
            />
            <ImageUploadField
              label="Collage Image 2 (<= 80 KB)"
              value={form.collageImage2}
              onChange={(val) => updateField('collageImage2', val)}
              placeholder="/treks/slug/images/collage-2.jpg"
              uploadLabel="Upload"
              maxWidth={800}
              initialQuality={0.60}
              maxBytes={80 * 1024}
            />
            <div>
              <label className={labelClass}>Floating Badge Value (e.g. 50 km or 360°)</label>
              <input type="text" value={form.floatingBadgeValue} onChange={(e) => updateField('floatingBadgeValue', e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Floating Badge Label (e.g. Forest Safari)</label>
              <input type="text" value={form.floatingBadgeLabel} onChange={(e) => updateField('floatingBadgeLabel', e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
      </CollapsibleSection>

      {/* SECTION 4: HIGHLIGHTS & OPTIONAL CALLOUT BOX */}
      <CollapsibleSection
        id="highlights"
        number="4"
        title="Why This Experience & Optional Callout Box"
        subtitle="Dynamic highlight cards (with <= 50 KB upload option) + optional emerald callout box"
        isOpen={openSections.highlights}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          {form.highlights.map((hl, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-[#FF7A3D]">HIGHLIGHT #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, highlights: p.highlights.filter((_, i) => i !== idx) }))
                  }
                  className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
              <input
                type="text"
                placeholder="Highlight Title"
                value={hl.title}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    highlights: p.highlights.map((item, i) => (i === idx ? { ...item, title: val } : item)),
                  }));
                }}
                className={inputClass}
              />
              <ImageUploadField
                label="Optional Card Image (<= 50 KB)"
                value={hl.imageUrl || ''}
                onChange={(val) =>
                  setForm((p) => ({
                    ...p,
                    highlights: p.highlights.map((item, i) => (i === idx ? { ...item, imageUrl: val } : item)),
                  }))
                }
                placeholder="Optional Image URL"
                uploadLabel="Upload"
                maxWidth={640}
                initialQuality={0.58}
                maxBytes={50 * 1024}
                compact
              />
              <textarea
                rows={2}
                placeholder="Highlight description"
                value={hl.description}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    highlights: p.highlights.map((item, i) => (i === idx ? { ...item, description: val } : item)),
                  }));
                }}
                className={inputClass}
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                highlights: [...p.highlights, { title: '', description: '', imageUrl: '' }],
              }))
            }
            className="px-4 py-2 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF7A3D]" /> Add Highlight Card
          </button>

          <div className="pt-4 border-t border-[#30363D] space-y-3">
            <label className="flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer">
              <input
                type="checkbox"
                checked={!!form.calloutEnabled}
                onChange={(e) => updateField('calloutEnabled', e.target.checked)}
                className="rounded accent-[#C1571F]"
              />
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span>Include Optional Callout Box inside Overview (e.g., Forest Bathing — Shinrin-Yoku)</span>
            </label>
            {form.calloutEnabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className={labelClass}>Callout Eyebrow</label>
                  <input type="text" value={form.calloutEyebrow} onChange={(e) => updateField('calloutEyebrow', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Callout Heading</label>
                  <input type="text" value={form.calloutTitle} onChange={(e) => updateField('calloutTitle', e.target.value)} className={inputClass} />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Callout Body Text</label>
                  <textarea rows={2} value={form.calloutBody} onChange={(e) => updateField('calloutBody', e.target.value)} className={inputClass} />
                </div>
              </div>
            )}
          </div>
        </div>
      </CollapsibleSection>

      {/* SECTION 5: DAY-BY-DAY ITINERARY */}
      <CollapsibleSection
        id="itinerary"
        number="5"
        title="Day-by-Day Itinerary Timeline"
        subtitle="Dynamic days and time-slot cards matching Silent Valley's vertical orange timeline"
        isOpen={openSections.itinerary}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#30363D]/70">
            <span className="text-[11px] text-[#8B949E]">
              1-day treks automatically strip overnight camp dinner &amp; Day 2 defaults on save/download.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleApplyOneDayItinerary}
                className="px-3 py-1.5 rounded-lg border border-orange-500/40 bg-orange-950/30 hover:bg-orange-950/60 text-orange-300 text-[11px] font-bold cursor-pointer transition-colors"
              >
                1-Day Mode (Single Day 1 Card)
              </button>
              <button
                type="button"
                onClick={handleClearAllItinerary}
                className="px-3 py-1.5 rounded-lg border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-stone-300 text-[11px] font-bold cursor-pointer transition-colors"
              >
                Clear All Slots
              </button>
            </div>
          </div>
          {form.itineraryDays.map((day, dIdx) => (
            <div key={dIdx} className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                  <input
                    type="text"
                    value={day.dayLabel}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({
                        ...p,
                        itineraryDays: p.itineraryDays.map((d, i) => (i === dIdx ? { ...d, dayLabel: val } : d)),
                      }));
                    }}
                    placeholder="DAY 1"
                    className={`${inputClass} !w-28 font-bold text-[#FF7A3D]`}
                  />
                  <input
                    type="text"
                    value={day.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({
                        ...p,
                        itineraryDays: p.itineraryDays.map((d, i) => (i === dIdx ? { ...d, title: val } : d)),
                      }));
                    }}
                    placeholder="Day Title (e.g. Arrival -> Safari -> Camp)"
                    className={inputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, itineraryDays: p.itineraryDays.filter((_, i) => i !== dIdx) }))
                  }
                  className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove Day
                </button>
              </div>

              <div className="space-y-2 pl-3 border-l border-[#30363D]">
                {(day.slots || []).map((slot, sIdx) => (
                  <div key={sIdx} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                    <input
                      type="text"
                      value={slot.time}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((p) => ({
                          ...p,
                          itineraryDays: p.itineraryDays.map((d, i) =>
                            i === dIdx
                              ? { ...d, slots: d.slots.map((s, j) => (j === sIdx ? { ...s, time: val } : s)) }
                              : d
                          ),
                        }));
                      }}
                      placeholder="7:45 AM"
                      className={`${inputClass} sm:!w-32`}
                    />
                    <input
                      type="text"
                      value={slot.description}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((p) => ({
                          ...p,
                          itineraryDays: p.itineraryDays.map((d, i) =>
                            i === dIdx
                              ? { ...d, slots: d.slots.map((s, j) => (j === sIdx ? { ...s, description: val } : s)) }
                              : d
                          ),
                        }));
                      }}
                      placeholder="Activity description"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          itineraryDays: p.itineraryDays.map((d, i) =>
                            i === dIdx ? { ...d, slots: d.slots.filter((_, j) => j !== sIdx) } : d
                          ),
                        }))
                      }
                      className="text-rose-400 hover:text-rose-300 px-2 py-1 text-xs shrink-0 cursor-pointer"
                      aria-label="Remove Time Slot"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      itineraryDays: p.itineraryDays.map((d, i) =>
                        i === dIdx ? { ...d, slots: [...(d.slots || []), { time: '', description: '' }] } : d
                      ),
                    }))
                  }
                  className="text-[11px] font-bold text-[#FF7A3D] hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add Time Slot
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                itineraryDays: [
                  ...p.itineraryDays,
                  { dayLabel: `DAY ${p.itineraryDays.length + 1}`, title: '', slots: [{ time: '', description: '' }] },
                ],
              }))
            }
            className="px-4 py-2 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF7A3D]" /> Add Day
          </button>
        </div>
      </CollapsibleSection>

      {/* SECTION 6: GALLERY (SLUG-AWARE LOCAL PATHS 1-8+ & <= 45 KB AUTO-COMPRESSED UPLOADS) */}
      <CollapsibleSection
        id="gallery"
        number="6"
        title="Photo Gallery (Local Numbered Paths 1–8+ & Inline Upload)"
        subtitle="Use Option A (auto-compressed <= 45 KB) or Option B (zero-bloat local /treks/<slug>/ paths)"
        isOpen={openSections.gallery}
        onToggle={toggleSection}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <span className="text-[11px] text-[#8B949E]">
            Active slug target:{' '}
            <code className="text-[#FF7A3D]">/treks/{resolvedSlugForDisplay || '<enter-slug-in-section-1>'}/Assets/gallery/</code>
          </span>
          <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold ${sizeBadgeClass}`}>
            Doc Size: {livePayloadKB} KB / 900 KB {isOverSizeLimit ? 'OVER LIMIT' : 'Safe'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className={labelClass}>Photo Count (1–20)</label>
              <input
                type="number"
                min="1"
                max="20"
                value={form.galleryCount}
                onChange={(e) => updateField('galleryCount', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Folder Override (optional)</label>
              <input
                type="text"
                value={form.galleryFolder}
                onChange={(e) => updateField('galleryFolder', e.target.value)}
                placeholder={`/treks/${resolvedSlugForDisplay || 'your-slug'}/Assets/gallery/`}
                className={`${inputClass} font-mono`}
              />
            </div>
            <button
              type="button"
              onClick={handleGenerateGallery}
              className="h-10 px-4 rounded-xl bg-[#C1571F] hover:bg-[#A84310] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5" /> Generate Paths (1..N)
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {(form.galleryPhotos || []).map((photo, idx) => {
            const localDefaultPath = `/treks/${resolvedSlugForDisplay || 'trek'}/Assets/gallery/${idx + 1}${form.galleryExt || '.jpg'}`;
            return (
              <div key={idx} className="p-3.5 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#FF7A3D]">
                    PHOTO #{idx + 1} {String(photo.url || '').startsWith('data:') ? '• Option A (Inline Firestore)' : '• Option B (Local Folder Path)'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, galleryPhotos: p.galleryPhotos.filter((_, i) => i !== idx) }))
                    }
                    className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>

                <ImageUploadField
                  value={photo.url}
                  onChange={(val) =>
                    setForm((p) => ({
                      ...p,
                      galleryPhotos: p.galleryPhotos.map((item, i) => (i === idx ? { ...item, url: val } : item)),
                    }))
                  }
                  placeholder={localDefaultPath}
                  uploadLabel="Upload"
                  maxWidth={720}
                  initialQuality={0.52}
                  maxBytes={45 * 1024}
                  compact
                  clearFallback={localDefaultPath}
                />

                <input
                  type="text"
                  value={photo.caption || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((p) => ({
                      ...p,
                      galleryPhotos: p.galleryPhotos.map((item, i) => (i === idx ? { ...item, caption: val } : item)),
                    }));
                  }}
                  placeholder="Optional caption for lightbox & overlay"
                  className={inputClass}
                />
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() =>
            setForm((p) => ({
              ...p,
              galleryPhotos: [
                ...(p.galleryPhotos || []),
                {
                  url: `/treks/${resolvedSlugForDisplay || 'trek'}/Assets/gallery/${(p.galleryPhotos?.length || 0) + 1}${p.galleryExt || '.jpg'}`,
                  caption: '',
                },
              ],
            }))
          }
          className="px-4 py-2 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[#FF7A3D]" /> Add Photo Row
        </button>
      </CollapsibleSection>

      {/* SECTION 7: INCLUSIONS, EXCLUSIONS & THINGS TO CARRY */}
      <CollapsibleSection
        id="inclusions"
        number="7"
        title="Inclusions, Exclusions & Things to Carry"
        subtitle="Renders green top-border Included card, red top-border Excluded card & gear grid"
        isOpen={openSections.inclusions}
        onToggle={toggleSection}
      >
        {[
          { key: 'inclusions', label: 'What is Included', addText: '+ Add Inclusion' },
          { key: 'exclusions', label: 'What is Excluded', addText: '+ Add Exclusion' },
          { key: 'thingsToCarry', label: 'Things to Carry Checklist', addText: '+ Add Gear Item' },
        ].map((group) => (
          <div key={group.key} className="space-y-2 pt-2 first:pt-0">
            <label className={labelClass}>{group.label}</label>
            {(form[group.key] || []).map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={val}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setForm((p) => ({
                      ...p,
                      [group.key]: p[group.key].map((item, i) => (i === idx ? nextVal : item)),
                    }));
                  }}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      [group.key]: p[group.key].filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-rose-400 hover:text-rose-300 px-2 py-1 text-xs cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, [group.key]: [...(p[group.key] || []), ''] }))}
              className="text-[11px] font-bold text-[#FF7A3D] hover:underline flex items-center gap-1 cursor-pointer"
            >
              {group.addText}
            </button>
          </div>
        ))}
      </CollapsibleSection>

      {/* SECTION 8: HOW TO REACH */}
      <CollapsibleSection
        id="reach"
        number="8"
        title="How to Reach (Own Vehicle / Bus / Train)"
        subtitle="Logistics and reporting directions displayed alongside Things to Carry"
        isOpen={openSections.reach}
        onToggle={toggleSection}
      >
        <div className="space-y-3">
          <div>
            <label className={labelClass}>Starting Point / Checkpost Note</label>
            <input type="text" value={form.startingPointNote} onChange={(e) => updateField('startingPointNote', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>By Own Vehicle</label>
            <textarea rows={2} value={form.reachByVehicle} onChange={(e) => updateField('reachByVehicle', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>By Bus</label>
            <textarea rows={2} value={form.reachByBus} onChange={(e) => updateField('reachByBus', e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>By Train</label>
            <textarea rows={2} value={form.reachByTrain} onChange={(e) => updateField('reachByTrain', e.target.value)} className={inputClass} />
          </div>
        </div>
      </CollapsibleSection>

      {/* SECTION 9: FAQS */}
      <CollapsibleSection
        id="faqs"
        number="9"
        title="Frequently Asked Questions"
        subtitle="Warm-tinted accordion rows with orange + icon wired to policy-inject.js"
        isOpen={openSections.faqs}
        onToggle={toggleSection}
      >
        <div className="space-y-3">
          {form.faqs.map((faq, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-[#0D1117] border border-[#30363D] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-[#FF7A3D]">FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, faqs: p.faqs.filter((_, i) => i !== idx) }))}
                  className="text-rose-400 hover:text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
              <input
                type="text"
                placeholder="Question"
                value={faq.question}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    faqs: p.faqs.map((f, i) => (i === idx ? { ...f, question: val } : f)),
                  }));
                }}
                className={inputClass}
              />
              <textarea
                rows={2}
                placeholder="Answer"
                value={faq.answer}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    faqs: p.faqs.map((f, i) => (i === idx ? { ...f, answer: val } : f)),
                  }));
                }}
                className={inputClass}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, faqs: [...p.faqs, { question: '', answer: '' }] }))}
            className="px-4 py-2 rounded-xl border border-[#30363D] bg-[#21262D] hover:bg-[#30363D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF7A3D]" /> Add FAQ
          </button>
        </div>
      </CollapsibleSection>

      {/* Bottom Document Size & Quick Publish Strip */}
      <div className="bg-[#161B22] border border-[#30363D] p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <div className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 ${sizeBadgeClass}`}>
          {isOverSizeLimit && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
          <span>Doc Size: {livePayloadKB} KB / 900 KB {isOverSizeLimit ? 'OVER LIMIT' : 'Safe'}</span>
        </div>
        <button
          type="button"
          onClick={handlePublishTemplate}
          disabled={isPublishing || isOverSizeLimit}
          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#C1571F] to-[#E06727] hover:from-[#A84310] hover:to-[#C1571F] text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Globe className="h-3.5 w-3.5" />
          <span>{isPublishing ? 'Publishing...' : 'Publish Live Sub-Website'}</span>
        </button>
      </div>
    </div>
  );
}
