import { CURATED_TREKS } from '../data/curatedTreks';

export const DEFAULT_BLOG_COVER =
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80';

export const BLOG_REGIONS = [
  'WESTERN GHATS',
  'HIMALAYAN TRAILS',
  'INTERNATIONAL TREKS',
  'GENERAL',
];

export function slugifyTitle(title = '') {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `story-${Date.now()}`;
}

export function generateExcerpt(content = '', maxLen = 150) {
  const clean = String(content).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > maxLen ? `${clean.slice(0, maxLen).trim()}...` : clean;
}

export function normalizeTrekRegion(trekOrString) {
  if (!trekOrString) return 'GENERAL';
  const raw =
    typeof trekOrString === 'string'
      ? trekOrString
      : [
          trekOrString.region,
          trekOrString.category,
          trekOrString.location,
          trekOrString.tag,
          trekOrString.title,
          trekOrString.id,
        ]
          .filter(Boolean)
          .join(' ');

  const lower = String(raw).toLowerCase();
  if (
    lower.includes('international') ||
    lower.includes('kilimanjaro') ||
    lower.includes('elbrus') ||
    lower.includes('tanzania') ||
    lower.includes('russia') ||
    lower.includes('europe') ||
    lower.includes('africa')
  ) {
    return 'INTERNATIONAL TREKS';
  }
  if (
    lower.includes('himalay') ||
    lower.includes('nepal') ||
    lower.includes('uttarakhand') ||
    lower.includes('himachal') ||
    lower.includes('sikkim') ||
    lower.includes('annapurna') ||
    lower.includes('everest') ||
    lower.includes('ebc') ||
    lower.includes('mardi') ||
    lower.includes('kuari') ||
    lower.includes('goachala') ||
    lower.includes('goechala') ||
    lower.includes('sandhakphu') ||
    lower.includes('sandakphu')
  ) {
    return 'HIMALAYAN TRAILS';
  }
  if (
    lower.includes('western') ||
    lower.includes('kerala') ||
    lower.includes('karnataka') ||
    lower.includes('tamil nadu') ||
    lower.includes('coorg') ||
    lower.includes('wayanad') ||
    lower.includes('munnar') ||
    lower.includes('agasthyar') ||
    lower.includes('brahmagiri') ||
    lower.includes('arippa') ||
    lower.includes('vellagavi') ||
    lower.includes('silent valley') ||
    lower.includes('meeshapulimala') ||
    lower.includes('banasura') ||
    lower.includes('kumaraparvatha')
  ) {
    return 'WESTERN GHATS';
  }
  return 'GENERAL';
}

export function getBlogTimestampMs(val) {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.seconds === 'number') return val.seconds * 1000;
  if (typeof val === 'number') return val;
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatBlogDate(post) {
  if (!post) return '';
  const ms = getBlogTimestampMs(post.publishedAt) || getBlogTimestampMs(post.createdAt);
  if (ms > 0) {
    return new Date(ms).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return post.date || '';
}

export function isBlogApproved(post) {
  if (!post) return false;
  const s = String(post.status || '').toLowerCase().trim();
  return s === 'approved' || s === 'published';
}

export function getBlogAuthorRole(post) {
  if (!post) return 'trekker';
  if (post.authorRole === 'admin' || post.authorRole === 'trekker') {
    return post.authorRole;
  }
  const badge = String(post.authorBadge || '').toLowerCase();
  if (badge.includes('trekker') || badge.includes('community')) {
    return 'trekker';
  }
  return 'admin';
}

export function getBlogCoverUrl(post) {
  return post?.coverImageUrl || post?.coverUrl || DEFAULT_BLOG_COVER;
}

export function getBlogExcerpt(post, maxLen = 150) {
  if (post?.excerpt && String(post.excerpt).trim()) {
    return String(post.excerpt).trim();
  }
  return generateExcerpt(post?.content || '', maxLen);
}

export function getSelectableTreksList(treks = []) {
  const source = Array.isArray(treks) && treks.length > 0 ? treks : CURATED_TREKS;
  const seen = new Set();
  return source
    .filter((t) => {
      if (!t || !t.id || seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    })
    .map((t) => ({
      id: t.id,
      title: t.title || t.name || t.id,
      location: t.location || '',
      region: normalizeTrekRegion(t),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function compressCoverImage(file, maxWidth = 1200, maxBytes = 300 * 1024) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode the image.'));
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const toBlobWithQuality = (q) =>
            new Promise((res) => canvas.toBlob((blob) => res(blob), 'image/jpeg', q));

          const qualities = [0.78, 0.66, 0.54, 0.42, 0.32];
          let chosenBlob = null;
          let chosenQuality = 0.66;

          for (const q of qualities) {
            const blob = await toBlobWithQuality(q);
            if (blob) {
              chosenBlob = blob;
              chosenQuality = q;
              if (blob.size <= maxBytes) break;
            }
          }

          const dataUrl = canvas.toDataURL('image/jpeg', chosenQuality);
          resolve({
            blob: chosenBlob,
            dataUrl,
            sizeBytes: chosenBlob ? chosenBlob.size : dataUrl.length,
          });
        } catch (err) {
          reject(err);
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}
