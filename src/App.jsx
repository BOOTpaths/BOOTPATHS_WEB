/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { useState, useEffect } from 'react';
import AdminConsole from './components/AdminConsole';
import DeveloperConsole from './components/DeveloperConsole';
import BlogSection from './components/BlogSection';
import BlogDetailPage from './components/BlogDetailPage';
import StorySubmitModal from './components/StorySubmitModal';
import TrekStoriesSection from './components/TrekStoriesSection';
import { getBlogTimestampMs, normalizeTrekRegion } from './utils/blogHelpers';
import SilentValleyPage from './components/SilentValleyPage';
import LeadCareers from './components/LeadCareers';
import TermsOfService from './components/TermsOfService';
import PrivacyPolicy from './components/PrivacyPolicy';
import RefundPolicy from './components/RefundPolicy';
import UserDashboard from './components/UserDashboard';
import LegalPolicyModal from './components/LegalPolicyModal';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import Navbar from './components/Navbar';
import UpcomingTreks from './components/UpcomingTreks';
import TrekViewerModal from './components/TrekViewerModal';
import { CURATED_TREKS } from './data/curatedTreks';
import { useAuth } from './context/AuthContext';
import { db, auth, googleProvider } from './config/firebase';
import {
  maskGovtId,
  maskGovtIdCard,
  isMasked,
  isTrekCompleted,
  sortTreksChronologically,
  computeAgeFromDob,
  getMaxDobDateString,
  isTrekHiddenOrDraft,
  getBatchDateStrings,
  normalizeBatches,
  findTrekBySlugOrTitle,
  getBatchPrice,
  getBatchOriginalPrice,
  findBatchByDate,
  getFirstOpenBatch,
  normalizeTrekSubsiteUrls,
  normalizeTrekSubsitePath,
  isTestOnlyTrek,
} from './utils/trekHelpers';

const checkIsAdminOrDevSession = (userObj, roleStr, currentUserObj) => {
  const roleClean = String(roleStr || userObj?.role || '').toLowerCase();
  const emailClean = String(currentUserObj?.email || userObj?.email || '').trim().toLowerCase();
  const storageAuth = typeof window !== 'undefined' && (
    sessionStorage.getItem('isAdmin') === 'true' ||
    sessionStorage.getItem('isDevOps') === 'true' ||
    sessionStorage.getItem('dev_bypass') === 'true' ||
    localStorage.getItem('isAdmin') === 'true' ||
    localStorage.getItem('bootpaths_admin_active') === 'true' ||
    localStorage.getItem('bootpaths_developer_mode') === 'true'
  );
  return storageAuth || roleClean === 'admin' || roleClean === 'developer' || roleClean === 'superadmin' || emailClean === 'vzentura2026@gmail.com' || emailClean === 'admin@bootpaths.com';
};
import {
  calculateEmiPlan,
  normalizeTrekCategory,
} from './utils/emiCalculator';
import { collection, onSnapshot, getDoc, getDocs, doc, updateDoc, setDoc, query, orderBy, serverTimestamp, runTransaction } from 'firebase/firestore';
import { signInWithPopup } from 'firebase/auth';
import { 
  Shield, 
  Leaf, 
  Award, 
  Check, 
  Calendar, 
  MapPin, 
  ArrowRight, 
  Clock, 
  Plus, 
  Minus, 
  X, 
  Menu, 
  CheckCircle2, 
  ChevronRight, 
  Sparkles,
  Info,
  ExternalLink,
  Flame,
  AlertTriangle,
  User,
  LogOut,
  Wallet,
  Compass,
  Users
} from 'lucide-react';

const Instagram = (props) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    {...props}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YoutubeIcon = (props) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    {...props}
  >
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

const HERO_MEDIA = [
  {
    type: 'video',
    src: 'landing2.mp4',
    title: 'Wilderness',
    thumbnail: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=150&q=80'
  },
  {
    type: 'video',
    src: 'netravathi.mp4',
    title: 'Netravathi',
    thumbnail: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=150&q=80'
  },
  {
    type: 'video',
    src: 'brahmagiri.mp4',
    title: 'Brahmagiri',
    thumbnail: 'https://images.unsplash.com/photo-1486916856992-e4db22c8df33?auto=format&fit=crop&w=150&q=80'
  },
  {
    type: 'video',
    src: 'vellagavi.mp4',
    title: 'Vellagavi',
    thumbnail: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=150&q=80'
  }
];

const EXPEDITION_RECORDS = [];

const DEFAULT_INSTAGRAM_POSTS = [
  {
    id: 'ig-1',
    title: 'Malayali Trekking Guide',
    url: 'https://instagram.com/bootpaths',
    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=400&q=80',
    likes: '1.2k',
    comments: '42'
  },
  {
    id: 'ig-2',
    title: 'Lock Your Heel In - Boot Guide',
    url: 'https://instagram.com/bootpaths',
    imageUrl: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?auto=format&fit=crop&w=400&q=80',
    likes: '932',
    comments: '18'
  },
  {
    id: 'ig-3',
    title: 'Pre-Booking Started @ Decathlon',
    url: 'https://instagram.com/bootpaths',
    imageUrl: 'https://images.unsplash.com/photo-1486915309851-b0cc1f8a0084?auto=format&fit=crop&w=400&q=80',
    likes: '2.1k',
    comments: '88'
  }
];

const DEFAULT_YOUTUBE_POSTS = [
  {
    id: 'yt-1',
    title: 'Silent Valley Camping Interactive Session',
    url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    imageUrl: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'yt-2',
    title: 'Kudremuk National Park Trek',
    url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=80'
  },
  {
    id: 'yt-3',
    title: 'Look Deep Into Nature',
    url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    imageUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=400&q=80'
  }
];

const normalizeRouteHash = (rawHash) => {
  if (!rawHash || rawHash === '#' || rawHash === '#/') return '';
  if (/^#\/(terms|privacy|refund)\/?$/i.test(rawHash)) {
    return rawHash.replace(/\/$/, '');
  }
  return rawHash.replace(/^#\//, '#').replace(/[#\/]+$/, '');
};

const clearRouteHash = (setHashFn) => {
  if (typeof window !== 'undefined') {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  if (setHashFn) setHashFn('');
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(Boolean(window.Razorpay)), 2500);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function App() {
  // Authentication State (declared at top so all effects/hooks safely reference authLoading, user, userRole, currentUser)
  const { currentUser, userData, userRole: contextUserRole, setUserRole: setContextUserRole, authLoading, logout, walletBalance: contextWalletBalance, isAdmin } = useAuth();
  const [user, setUser] = useState(null); // { name: 'John Doe', email: 'john@example.com', initials: 'JD', photo: null }
  const [userRole, setUserRole] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const [treks, setTreks] = useState([]);
  const [socialFeeds, setSocialFeeds] = useState([]);
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [selectedMonthFilter, setSelectedMonthFilter] = useState(null);
  const [selectedRegionFilter, setSelectedRegionFilter] = useState(null);
  const [storyModalState, setStoryModalState] = useState({
    isOpen: false,
    initialTrek: null,
    editingBlog: null,
    forceOfficial: false,
  });
  const [storyToast, setStoryToast] = useState('');
  const [currentHash, setCurrentHash] = useState(() =>
    typeof window !== 'undefined' ? normalizeRouteHash(window.location.hash) : ''
  );
  const [pathnameState, setPathnameState] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [isTermsRoute, setIsTermsRoute] = useState(typeof window !== 'undefined' ? window.location.pathname.endsWith('/terms') : false);
  const [isPrivacyRoute, setIsPrivacyRoute] = useState(typeof window !== 'undefined' ? window.location.pathname.endsWith('/privacy') : false);
  const [isRefundRoute, setIsRefundRoute] = useState(typeof window !== 'undefined' ? window.location.pathname.endsWith('/refund') : false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState(null);
  const [activePolicyCategory, setActivePolicyCategory] = useState(null);
  const [hasAgreedToTerms, setHasAgreedToTerms] = useState(false);
  const [expeditionViews, setExpeditionViews] = useState([]);
  const [heroImage, setHeroImage] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bootpaths_hero_banner') || null;
    }
    return null;
  });

  useEffect(() => {
    const cached = typeof window !== 'undefined' ? localStorage.getItem('bootpaths_hero_banner') : null;
    if (cached) setHeroImage(cached);

    const unsub = onSnapshot(doc(db, 'app_settings', 'hero_banner'), (snap) => {
      if (snap.exists() && snap.data()?.imageUrl) {
        const url = snap.data().imageUrl;
        setHeroImage(url);
        if (typeof window !== 'undefined') {
          localStorage.setItem('bootpaths_hero_banner', url);
        }
      } else if (snap.exists() && snap.data()?.imageUrl === '') {
        setHeroImage(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('bootpaths_hero_banner');
        }
      }
    }, (err) => {
      console.warn('Hero banner snapshot notice:', err);
    });
    return () => unsub();
  }, []);

  const [featureFlags, setFeatureFlags] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bootpaths_feature_flags');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
    }
    return {
      enableLeadApplications: false,
      enableExpeditionViews: false,
      enableSocialFeeds: false,
      enableCommunityBlogs: false,
      enableMaintenanceMode: false,
      maintenanceMode: false,
      dynamicPhotoGallery: true
    };
  });
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);

  // Realtime Live Sync for Feature Flags & Maintenance System
  useEffect(() => {
    const flagsDocRef = doc(db, 'app_settings', 'feature_flags');
    const unsub = onSnapshot(flagsDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const flags = docSnap.data();
        setFeatureFlags(flags);
        const isMaintenance = Boolean(flags.maintenanceMode || flags.enableMaintenanceMode);
        setIsMaintenanceMode(isMaintenance);
        if (typeof window !== 'undefined') {
          localStorage.setItem('bootpaths_feature_flags', JSON.stringify(flags));
          localStorage.setItem('bootpaths_maintenance_mode', String(isMaintenance));
        }
      }
    }, (err) => console.warn('Flags listener:', err));
    return () => unsub();
  }, []);

  // Emergency preview parameter check (?preview=dev_key)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('preview') === 'dev_key') {
        sessionStorage.setItem('dev_bypass', 'true');
      }
    }
  }, []);

  useEffect(() => {
    // Clean up bare trailing '#' or '#/' on initial load so it doesn't interfere with routing/state
    if (typeof window !== 'undefined' && (window.location.hash === '#' || window.location.hash === '#/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const handleHashChange = () => {
      if (window.location.hash === '#' || window.location.hash === '#/') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      setCurrentHash(normalizeRouteHash(window.location.hash));
      setPathnameState(window.location.pathname);
      setIsTermsRoute(window.location.pathname.endsWith('/terms'));
      setIsPrivacyRoute(window.location.pathname.endsWith('/privacy'));
      setIsRefundRoute(window.location.pathname.endsWith('/refund'));
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  // Scroll to top when loading the blog details page or silent valley page
  useEffect(() => {
    if (
      currentHash === '#blogs' ||
      currentHash.startsWith('#blog-') ||
      currentHash.startsWith('#blog/') ||
      currentHash === '#silent-valley' ||
      pathnameState.endsWith('/blogs') ||
      pathnameState.includes('/blogs/')
    ) {
      window.scrollTo(0, 0);
    }
  }, [currentHash, pathnameState]);

  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  // Auto-slide Hero Media
  useEffect(() => {
    const mediaLength = expeditionViews.length > 0 ? expeditionViews.length : HERO_MEDIA.length;
    if (mediaLength <= 1) return;
    const interval = setInterval(() => {
      setActiveHeroIndex((prev) => (prev + 1) % mediaLength);
    }, 6000);
    return () => clearInterval(interval);
  }, [activeHeroIndex, expeditionViews.length]);

  const [showAllTreks, setShowAllTreks] = useState(false);
  const [blogs, setBlogs] = useState([]);
  const [leadApplications, setLeadApplications] = useState([]);

  // Subscribe to live packages collection in Firestore with guaranteed fallback & finally resolution
  useEffect(() => {
    let isMounted = true;
    const CANONICAL_IDS = new Set([
      ...CURATED_TREKS.map(t => t.id),
      ...CURATED_TREKS.map(t => t.slug).filter(Boolean),
    ]);

    const mergeWithCurated = (docs) => {
      if (!docs || docs.length === 0) return CURATED_TREKS.map(normalizeTrekSubsiteUrls);
      const firestoreMap = new Map(docs.map(d => [d.id, d]));
      return CURATED_TREKS.map(ct => {
        const live = firestoreMap.get(ct.id) || (ct.slug ? firestoreMap.get(ct.slug) : null);
        return normalizeTrekSubsiteUrls(live ? { ...ct, ...live } : ct);
      });
    };

    // Safety fallback timer so network/Firestore hangs never leave UI stuck on LOADING TRAILS...
    const safetyTimer = setTimeout(() => {
      if (!isMounted) return;
      setTreks((prev) => (prev && prev.length > 0 ? prev : CURATED_TREKS));
      setLoadingPackages(false);
    }, 3500);

    const fetchPackagesOnce = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'packages'));
        if (!isMounted) return;
        const docs = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() || {};
          if (CANONICAL_IDS.has(docSnap.id) || data.subWebsiteTemplate || String(data.subWebsiteUrl || '').includes('/treks/template')) {
            docs.push({ id: docSnap.id, ...data });
          }
        });
        if (docs.length === 0) {
          console.info('Firestore packages collection returned 0 canonical documents; using local curated catalog.');
        }
        setTreks(mergeWithCurated(docs));
      } catch (err) {
        console.error('Firestore packages getDocs error, falling back to curated catalog:', err);
        if (isMounted) {
          setTreks((prev) => (prev && prev.length > 0 ? prev : CURATED_TREKS));
        }
      } finally {
        if (isMounted) {
          setLoadingPackages(false);
        }
      }
    };

    fetchPackagesOnce();

    let unsub = () => {};
    try {
      unsub = onSnapshot(
        collection(db, 'packages'),
        (snapshot) => {
          if (!isMounted) return;
          const docs = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() || {};
            if (CANONICAL_IDS.has(docSnap.id) || data.subWebsiteTemplate || String(data.subWebsiteUrl || '').includes('/treks/template')) {
              docs.push({ id: docSnap.id, ...data });
            }
          });
          setTreks(mergeWithCurated(docs));
          setLoadingPackages(false);
        },
        (err) => {
          console.error('Firestore packages onSnapshot error, falling back to curated catalog:', err);
          if (isMounted) {
            setTreks((prev) => (prev && prev.length > 0 ? prev : CURATED_TREKS));
            setLoadingPackages(false);
          }
        }
      );
    } catch (err) {
      console.error('Failed to attach Firestore packages listener:', err);
      if (isMounted) {
        setTreks((prev) => (prev && prev.length > 0 ? prev : CURATED_TREKS));
        setLoadingPackages(false);
      }
    }

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      unsub();
    };
  }, []);

  // Subscribe to live blogs collection in Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'blogs'), (snapshot) => {
      const docs = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      // Sort by publishedAt / createdAt descending in memory without requiring a Firestore composite index
      docs.sort((a, b) => (
        getBlogTimestampMs(b.publishedAt || b.createdAt) - getBlogTimestampMs(a.publishedAt || a.createdAt)
      ));
      setBlogs(docs);
    }, (err) => {
      console.warn('Blogs snapshot error:', err);
    });
    return () => unsub();
  }, []);

  // Subscribe to live leadApplications collection in Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'leadApplications'), (snapshot) => {
      const docs = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      // Sort by date or submittedAt descending
      docs.sort((a, b) => new Date(b.submittedAt || b.date) - new Date(a.submittedAt || a.date));
      setLeadApplications(docs);
    }, (err) => {
      console.warn('LeadApplications snapshot error:', err);
    });
    return () => unsub();
  }, []);


  // Subscribe to live expeditionViews collection in Firestore
  useEffect(() => {
    try {
      const q = query(collection(db, 'expeditionViews'), orderBy('order', 'asc'));
      const unsub = onSnapshot(q, (snapshot) => {
        const docs = [];
        snapshot.forEach((doc) => {
          docs.push({ id: doc.id, ...doc.data() });
        });
        setExpeditionViews(docs);
      }, (err) => {
        console.warn('ExpeditionViews snapshot error:', err);
      });
      return () => unsub();
    } catch (e) {
      console.warn('Failed to listen to expeditionViews:', e.message);
    }
  }, []);

  // Subscribe to live socialFeeds collection in Firestore
  useEffect(() => {
    try {
      const unsub = onSnapshot(collection(db, 'socialFeeds'), (snapshot) => {
        const docs = [];
        snapshot.forEach((doc) => {
          docs.push({ id: doc.id, ...doc.data() });
        });
        docs.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
        setSocialFeeds(docs);
      }, (err) => {
        console.warn('socialFeeds snapshot error:', err);
      });
      return () => unsub();
    } catch (e) {
      console.warn('Failed to listen to socialFeeds:', e.message);
    }
  }, []);

  const [detailedTrek, setDetailedTrek] = useState(null);
  const [activePreviewTrek, setActivePreviewTrek] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedTrek, setSelectedTrek] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');

  // Handle URL deep-linking (?trek=<slug>) for in-page TrekViewerModal
  useEffect(() => {
    const checkUrlForTrek = () => {
      const params = new URLSearchParams(window.location.search);
      const trekParam = params.get('trek');
      const isBookingParam = params.get('book') === '1' || params.get('book') === 'true';
      if (trekParam && !isBookingParam) {
        const cleanSlug = trekParam.replace(/[^a-zA-Z0-9._-]/g, '');
        const candidateList = (treks && treks.length > 0) ? treks : CURATED_TREKS;
        const matched = findTrekBySlugOrTitle(candidateList, cleanSlug);
        const normalizedMatched = matched ? normalizeTrekSubsiteUrls(matched) : null;
        const isSandboxTarget = isTestOnlyTrek(normalizedMatched) || /^test-sandbox(?:-trek)?$/i.test(cleanSlug);
        const adminAllowed = checkIsAdminOrDevSession(user, userRole, currentUser);

        if (isSandboxTarget && !adminAllowed) {
          if (!authLoading) {
            window.history.replaceState({}, '', '/');
            setActivePreviewTrek(null);
          }
          return;
        }

        const isHidden = (isSandboxTarget && adminAllowed) ? false : isTrekHiddenOrDraft(normalizedMatched);
        const rawSubUrl = String(
          normalizedMatched?.subWebsiteUrl ||
          normalizedMatched?.detailsUrl ||
          normalizedMatched?.detailsLink ||
          `/treks/${cleanSlug}/index.html`
        ).trim();
        const isTemplateUrl = /\/treks\/template(?:\/index\.html|\/)?(?:\?|$)/i.test(rawSubUrl);
        const basePreviewUrl = isTemplateUrl
          ? (rawSubUrl.includes('slug=') ? rawSubUrl : `/treks/template/?slug=${encodeURIComponent(cleanSlug)}`)
          : normalizeTrekSubsitePath(rawSubUrl);
        const versionedPreviewUrl = basePreviewUrl.includes('v=')
          ? basePreviewUrl
          : `${basePreviewUrl}${basePreviewUrl.includes('?') ? '&' : '?'}v=2`;
        const previewUrl = (isSandboxTarget && adminAllowed)
          ? `${versionedPreviewUrl}&isAdminPreview=true`
          : isHidden
          ? `${versionedPreviewUrl}&previewOnly=1`
          : versionedPreviewUrl;

        setActivePreviewTrek({
          ...(normalizedMatched || {}),
          title: normalizedMatched?.title || cleanSlug.replace(/-/g, ' ').toUpperCase(),
          slug: cleanSlug,
          previewUrl
        });
      } else {
        setActivePreviewTrek(null);
      }
    };

    checkUrlForTrek();
    window.addEventListener('popstate', checkUrlForTrek);
    return () => window.removeEventListener('popstate', checkUrlForTrek);
  }, [treks, authLoading, user, userRole, currentUser]);

  // Handle URL query parameter (?book=<trekId> or #book=<trekId> or ?trek=<slug>&book=1) to preselect trek & scroll to booking widget
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkUrlForBooking = () => {
      const urlParams = new URLSearchParams(window.location.search);
      let bookQuery = urlParams.get('book');
      const trekParam = urlParams.get('trek');
      const targetBatchParam = urlParams.get('batch') || urlParams.get('batchDate') || urlParams.get('date');

      if ((bookQuery === '1' || bookQuery === 'true') && trekParam) {
        bookQuery = trekParam;
      }

      if (!bookQuery && window.location.hash) {
        const hashStr = window.location.hash.replace(/^#\/?/, '');
        if (hashStr.startsWith('book=')) {
          bookQuery = hashStr.replace('book=', '');
        } else if (hashStr.startsWith('book/')) {
          bookQuery = hashStr.replace('book/', '');
        } else if (hashStr.startsWith('booking=')) {
          bookQuery = hashStr.replace('booking=', '');
        }
      }

      if (bookQuery) {
        const candidateList = (treks && treks.length > 0) ? treks : CURATED_TREKS;
        const matched = findTrekBySlugOrTitle(candidateList, bookQuery);
        const isSandboxBook = isTestOnlyTrek(matched) || /^test-sandbox(?:-trek)?$/i.test(bookQuery);
        const adminAllowed = checkIsAdminOrDevSession(user, userRole, currentUser);

        if (isSandboxBook && !adminAllowed) {
          if (!authLoading) {
            window.history.replaceState({}, '', '/');
          }
          return;
        }

        if (matched && (!isTrekHiddenOrDraft(matched) || (isSandboxBook && adminAllowed))) {
          setSelectedTrek(matched);
          const normalizedMatchedBatches = normalizeBatches(matched);
          const openMatchBatches = normalizedMatchedBatches.filter(b => Number(b.slots) > 0);
          let chosenBatchDate = '';
          if (targetBatchParam && openMatchBatches.length > 0) {
            const foundOpen = openMatchBatches.find(b =>
              b.date.toLowerCase().includes(targetBatchParam.toLowerCase()) ||
              targetBatchParam.toLowerCase().includes(b.date.toLowerCase())
            );
            if (foundOpen) chosenBatchDate = foundOpen.date;
          }
          if (!chosenBatchDate && openMatchBatches.length > 0) {
            chosenBatchDate = openMatchBatches[0].date;
          }
          setSelectedDate(chosenBatchDate);
          setNumTrekkers(1);
          setCoTrekkers([]);

          setTimeout(() => {
            const widget = document.getElementById('booking-widget') || document.getElementById('trek-select');
            if (widget) {
              widget.scrollIntoView({ behavior: 'smooth' });
            }
          }, 350);
        }
      }
    };

    checkUrlForBooking();
    window.addEventListener('popstate', checkUrlForBooking);
    window.addEventListener('hashchange', checkUrlForBooking);
    return () => {
      window.removeEventListener('popstate', checkUrlForBooking);
      window.removeEventListener('hashchange', checkUrlForBooking);
    };
  }, [treks, authLoading, user, userRole, currentUser]);

  useEffect(() => {
    if (treks.length > 0 && !selectedTrek) {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        let bookQuery = urlParams.get('book');
        const trekParam = urlParams.get('trek');
        if ((bookQuery === '1' || bookQuery === 'true' || !bookQuery) && trekParam) {
          bookQuery = trekParam;
        }
        if (!bookQuery && window.location.hash) {
          const hashStr = window.location.hash.replace(/^#\/?/, '');
          if (hashStr.startsWith('book=')) bookQuery = hashStr.replace('book=', '');
          else if (hashStr.startsWith('book/')) bookQuery = hashStr.replace('book/', '');
        }
        if (bookQuery) {
          const matched = findTrekBySlugOrTitle(treks, bookQuery);
          const isSandboxInit = isTestOnlyTrek(matched) || /^test-sandbox(?:-trek)?$/i.test(bookQuery);
          if (matched && (!isTrekHiddenOrDraft(matched) || (isSandboxInit && checkIsAdminOrDevSession(user, userRole, currentUser)))) {
            setSelectedTrek(matched);
            const firstOpen = getFirstOpenBatch(matched);
            setSelectedDate(firstOpen ? firstOpen.date : '');
            return;
          }
        }
      }
      const firstOpenTrek = treks.find(t => !isTrekHiddenOrDraft(t) && !isTestOnlyTrek(t)) || treks.find(t => !isTestOnlyTrek(t)) || treks[0];
      setSelectedTrek(firstOpenTrek);
    }
  }, [treks, selectedTrek]);

  const [numTrekkers, setNumTrekkers] = useState(1);
  const [coTrekkers, setCoTrekkers] = useState([]);
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isVerifyingBatch, setIsVerifyingBatch] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState('');
  const [confirmedPaymentSummary, setConfirmedPaymentSummary] = useState(null);
  const [paymentMode, setPaymentMode] = useState('FULL'); // 'FULL' | 'EMI'
  const [sandboxEmiCount, setSandboxEmiCount] = useState(2); // 2 | 3 | 4 | 6 in Test Mode >= ₹12
  
  // Checkout Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const isCareersEnabled = !!(featureFlags?.enableLeadApplications);

  // Customer Dashboard State & BOOTpaths Wallet
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('bookings'); // 'bookings', 'profile', or 'wallet'
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [expeditionRecords, setExpeditionRecords] = useState(EXPEDITION_RECORDS);
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [useWalletCredit, setUseWalletCredit] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    dob: '',
    age: '',
    gender: '',
    whatsapp: '',
    mobile: '',
    hometown: '',
    dietary: '',
    fitnessLevel: '',
    govtId: '',
    idCardNumber: '',
    emergencyName: '',
    emergencyContact: '',
    emergencyPhone: '',
    isProfileComplete: false
  });

  // Client Security Guard
  useEffect(() => {
    if (import.meta.env.PROD) {
      console.clear();
      console.log(
        '%c STOP! BOOTpaths Security Policy Active.',
        'color: #C1571F; font-size: 20px; font-weight: bold;'
      );
    }

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'F12') {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) {
        e.preventDefault();
        return;
      }
      // Shortcut: Ctrl + Alt + D (Direct DevOps Backdoor)
      if (e.ctrlKey && e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        sessionStorage.setItem("dev_bypass", "true");
        sessionStorage.setItem("isDevOps", "true");
        sessionStorage.setItem("isAdmin", "true");
        localStorage.setItem("userRole", "devops");
        localStorage.setItem("bootpaths_developer_mode", "true");
        window.location.hash = "#devops";
        window.location.reload();
        return;
      }
      // Ctrl + Shift + A (Emergency Admin Access Shortcut)
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        if (userRole === 'admin' || userRole === 'developer') {
          window.location.hash = '#admin';
        } else {
          alert('Access Denied: Administrative privileges required.');
        }
        return;
      }
      // Ctrl + Shift + D (Developer Access Shortcut)
      if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        sessionStorage.setItem("dev_bypass", "true");
        sessionStorage.setItem("isDevOps", "true");
        sessionStorage.setItem("isAdmin", "true");
        localStorage.setItem("userRole", "devops");
        localStorage.setItem("bootpaths_developer_mode", "true");
        window.location.hash = "#devops";
        window.location.reload();
        return;
      }
    };
 
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
 
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [user, userRole]);

  useEffect(() => {
    const handleDevShortcut = (e) => {
      // Shortcut: Ctrl + Alt + D
      if (e.ctrlKey && e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        sessionStorage.setItem("dev_bypass", "true");
        sessionStorage.setItem("isDevOps", "true");
        sessionStorage.setItem("isAdmin", "true");
        localStorage.setItem("userRole", "devops");
        localStorage.setItem("bootpaths_developer_mode", "true");
        window.location.hash = "#devops";
        window.location.reload();
      }
    };
    window.addEventListener('keydown', handleDevShortcut);
    return () => window.removeEventListener('keydown', handleDevShortcut);
  }, []);

  // Synchronize local user session and profileData with Firestore userData
  useEffect(() => {
    if (userData) {
      setUser({
        uid: userData.uid,
        name: userData.name,
        email: userData.email,
        initials: userData.initials,
        photo: userData.photoURL || null,
        role: userData.role || 'hiker'
      });
      setUserRole(userData.role || 'hiker');
      if (userData.profile || userData.fullName) {
        const prof = userData.profile || userData;
        const computedAge = computeAgeFromDob(prof.dob, prof.age);
        const isComplete = Boolean(
          (prof.fullName || userData.name)?.trim() &&
          (prof.dob || computedAge) &&
          Number(computedAge) >= 10 &&
          prof.gender &&
          (prof.whatsapp || prof.mobile)?.trim() &&
          prof.hometown?.trim() &&
          prof.dietary &&
          (prof.healthAssessment || prof.fitnessLevel) &&
          (prof.govtId || prof.idCardNumber || prof.idNumber)?.trim() &&
          (prof.emergencyName || prof.emergencyContact)?.trim() &&
          prof.emergencyPhone?.trim()
        );

        setProfileData({
          fullName: prof.fullName || userData.name || '',
          email: prof.email || userData.email || '',
          dob: prof.dob || '',
          age: computedAge !== '' ? computedAge : '',
          gender: prof.gender || '',
          whatsapp: prof.whatsapp || prof.mobile || '',
          mobile: prof.whatsapp || prof.mobile || '',
          hometown: prof.hometown || '',
          dietary: prof.dietary || '',
          healthAssessment: prof.healthAssessment || prof.fitnessLevel || '',
          healthOtherDetails: prof.healthOtherDetails || '',
          fitnessLevel: prof.fitnessLevel || prof.healthAssessment || '',
          idType: prof.idType || 'Aadhaar Card',
          govtId: prof.govtId || prof.idNumber || '',
          idNumber: prof.idNumber || prof.govtId || '',
          idCardNumber: prof.idCardNumber || '',
          emergencyName: prof.emergencyName || prof.emergencyContact || '',
          emergencyContact: prof.emergencyName || prof.emergencyContact || '',
          emergencyPhone: prof.emergencyPhone || '',
          isProfileComplete: isComplete
        });
      } else {
        setProfileData({
          fullName: userData.name || '',
          email: userData.email || '',
          dob: '',
          age: '',
          gender: '',
          whatsapp: '',
          mobile: '',
          hometown: '',
          dietary: '',
          fitnessLevel: '',
          govtId: '',
          idCardNumber: '',
          emergencyName: '',
          emergencyContact: '',
          emergencyPhone: '',
          isProfileComplete: false
        });
      }
    } else if (!currentUser) {
      setUser(prev => (prev && prev.uid.startsWith('guest-')) ? prev : null);
      setUserRole(null);
    }
  }, [currentUser, userData]);

  // Auto-fill booking form credentials from Hiker Vital Profile
  useEffect(() => {
    if (profileData) {
      if (profileData.fullName) setName(profileData.fullName);
      else if (user?.name) setName(user.name);

      if (profileData.email) setEmail(profileData.email);
      else if (user?.email) setEmail(user.email);

      if (profileData.whatsapp || profileData.mobile) {
        setPhone(profileData.whatsapp || profileData.mobile);
      }
    }
  }, [profileData, user]);

  // Synchronize wallet balance with Firestore for logged-in users
  useEffect(() => {
    if (user && !user.uid.startsWith('guest-')) {
      setWalletBalance(contextWalletBalance || 0);
    }
  }, [user, contextWalletBalance]);

  // Handle Cancellation Confirmation from Dashboard
  const handleConfirmCancellation = async ({ booking, refundOption, cancelDetails, cancelledAt: passedCancelledAt }) => {
    const targetBatchDate = booking.batchDate || booking.date || booking.selectedDate || '';
    if (isTrekCompleted(targetBatchDate)) {
      alert("This expedition date has already passed and can no longer be cancelled.");
      return;
    }

    const isPreviouslyConfirmed = (booking.status || booking.bookingStatus || '').toLowerCase() === 'confirmed';
    const headcount = Number(booking.trekkerCount || booking.trekkersCount || booking.headcount || booking.trekkers || 1) || 1;
    const cancelledAt = passedCancelledAt || new Date().toISOString();

    setExpeditionRecords(prev => prev.map(rec => 
      rec.id === booking.id ? {
        ...rec,
        status: 'CANCELLED',
        bookingStatus: 'CANCELLED',
        cancelledBy: 'user',
        cancelledAt
      } : rec
    ));

    // Update cancelled status in Firestore bookings collection (NEVER overwrite bookedAt or createdAt)
    try {
      await setDoc(doc(db, 'bookings', booking.id), {
        status: 'CANCELLED',
        bookingStatus: 'CANCELLED',
        cancelledBy: 'user',
        cancelledAt
      }, { merge: true });
    } catch (err) {
      console.warn('Firestore booking cancellation sync notice:', err.message);
    }

    // Atomically restore trekkerCount back to that exact batch's slots inside batchDates via runTransaction
    const trekTitle = booking.trekDestination || booking.title || booking.trekName || booking.trekTitle || '';
    if (isPreviouslyConfirmed) {
      const trekId = booking.trekId || booking.packageId;
      const matchedTrek = (treks || []).find(
        (t) =>
          (trekId && t.id === trekId) ||
          (trekTitle && ((t.title && t.title.toLowerCase() === trekTitle.toLowerCase()) || (t.name && t.name.toLowerCase() === trekTitle.toLowerCase())))
      );
      const targetTrekId = trekId || matchedTrek?.id;

      if (targetTrekId) {
        try {
          const pkgRef = doc(db, 'packages', targetTrekId);
          const updatedPkgState = await runTransaction(db, async (transaction) => {
            const pkgSnap = await transaction.get(pkgRef);
            if (!pkgSnap.exists()) return null;
            const pkgData = pkgSnap.data() || {};
            const currentBatches = normalizeBatches(pkgData);
            let matchedBatchFound = false;
            const updatedBatches = currentBatches.map((b) => {
              if (targetBatchDate && b.date === targetBatchDate) {
                matchedBatchFound = true;
                return { ...b, slots: (Number(b.slots) || 0) + headcount };
              }
              return b;
            });

            const currentTopSlots = Number(pkgData.availableSlots ?? pkgData.slotsLeft ?? 0) || 0;
            const matchedAfter = updatedBatches.find((b) => b.date === targetBatchDate);
            const nextTopSlots = currentTopSlots + headcount;

            transaction.update(pkgRef, {
              slotsLeft: nextTopSlots,
              availableSlots: matchedBatchFound && matchedAfter && currentBatches[0]?.date === targetBatchDate
                ? matchedAfter.slots
                : nextTopSlots,
              ...(updatedBatches.length > 0 ? { batchDates: updatedBatches } : {})
            });

            return {
              slotsLeft: nextTopSlots,
              availableSlots: matchedBatchFound && matchedAfter && currentBatches[0]?.date === targetBatchDate
                ? matchedAfter.slots
                : nextTopSlots,
              batchDates: updatedBatches
            };
          });

          if (updatedPkgState) {
            setTreks?.((prev) =>
              prev.map((t) =>
                t.id === targetTrekId
                  ? {
                      ...t,
                      slotsLeft: updatedPkgState.slotsLeft,
                      availableSlots: updatedPkgState.availableSlots,
                      ...(updatedPkgState.batchDates.length > 0 ? { batchDates: updatedPkgState.batchDates } : {})
                    }
                  : t
              )
            );
          }
        } catch (slotErr) {
          console.warn('Firestore slot restoration transaction notice:', slotErr);
        }
      }
    }

    // Sync cancellation to Google Sheets webhook (preserves Booked At in Col A, updates Status in Col R & Cancelled At in Col S)
    try {
      const webhookUrl = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";
      const isTestCancel = Boolean(booking.isTestBooking || booking.trekId === 'test-sandbox-trek' || /sandbox booking simulator/i.test(trekTitle || ''));
      const rawCancelDest = trekTitle || "Unassigned_Treks";
      const cancelSheetDest = (isTestCancel && !rawCancelDest.startsWith('[TEST]')) ? `[TEST] ${rawCancelDest}` : rawCancelDest;
      fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_STATUS",
          bookingId: booking.bookingId || booking.displayId || booking.id,
          trekDestination: cancelSheetDest,
          trekTitle: cancelSheetDest,
          isTestBooking: isTestCancel,
          batchDate: targetBatchDate,
          bookedAt: booking.bookedAt || (typeof booking.createdAt === 'string' ? booking.createdAt : ''),
          newStatus: "CANCELLED",
          status: "CANCELLED",
          cancelledAt,
          cancelledBy: "user"
        })
      }).catch((err) => console.error("Google Sheet cancellation sync error:", err));
    } catch (sheetErr) {
      console.warn("Google Sheet webhook notice:", sheetErr);
    }

    if (refundOption === 'bonus_credit') {
      const bonusCredit = cancelDetails.bonusCreditAmount;
      const newBalance = walletBalance + bonusCredit;
      setWalletBalance(newBalance);
      
      const newTxn = {
        id: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        date: new Date().toISOString().split('T')[0],
        type: 'credit',
        amount: bonusCredit,
        desc: `+₹${bonusCredit.toLocaleString('en-IN')} - 50% Bonus Cancellation Credit for ${booking.id}`,
        expiry: cancelDetails.formattedExpiry,
        trekRef: booking.id
      };
      setWalletTransactions(prev => [newTxn, ...prev]);

      // Sync to Firestore if user logged in
      if (user && user.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            walletBalance: newBalance
          });
        } catch (err) {
          console.warn('Firestore User Wallet Notice:', err.message);
        }
      }

      setDashboardTab('wallet');
    } else {
      const cashRefund = cancelDetails.baseRefundAmount;
      alert(`Standard cash refund of ₹${cashRefund.toLocaleString('en-IN')} (Base ${cancelDetails.refundPercentage}%) has been initiated to your original payment method.`);
    }
  };

  // Auto-trigger auth modal after 15 seconds if not logged in or modal not opened manually
  useEffect(() => {
    const hasSeenPopup = localStorage.getItem('bootpaths_popup_seen') === 'true';
    if (hasSeenPopup || user || isAuthModalOpen) {
      return;
    }

    const timer = setTimeout(() => {
      setIsAuthModalOpen(true);
      localStorage.setItem('bootpaths_popup_seen', 'true');
    }, 15000);

    return () => clearTimeout(timer);
  }, [user, isAuthModalOpen]);

  // Dynamic booking details
  const currentPackageData = selectedTrek ? (treks.find(t => t.id === selectedTrek.id) || selectedTrek) : null;
  const normalizedBatchList = currentPackageData ? normalizeBatches(currentPackageData) : [];
  const openBatches = normalizedBatchList.filter(b => Number(b.slots) > 0);
  const hasOpenBatches = openBatches.length > 0;
  const availableBatchDates = currentPackageData ? getBatchDateStrings(currentPackageData) : [];
  const selectedBatchObj = currentPackageData
    ? (findBatchByDate(currentPackageData, selectedDate) || (selectedDate ? null : (openBatches[0] || normalizedBatchList[0] || null)))
    : null;
  const unitPrice = currentPackageData ? getBatchPrice(currentPackageData, selectedBatchObj) : 0;
  const unitOriginalPrice = currentPackageData ? getBatchOriginalPrice(currentPackageData, selectedBatchObj) : 0;
  const isCustomBatchPrice = Boolean(
    currentPackageData &&
    Number(selectedBatchObj?.price) > 0 &&
    Number(selectedBatchObj.price) !== Number(currentPackageData.offerPrice ?? currentPackageData.price ?? 0)
  );
  const currentSlotsLeft = selectedBatchObj && selectedBatchObj.slots !== undefined
    ? Number(selectedBatchObj.slots)
    : (currentPackageData ? Number(currentPackageData.availableSlots ?? currentPackageData.slotsLeft ?? currentPackageData.slots ?? 0) : 0);
  const isSelectedBatchSoldOut = !selectedBatchObj || currentSlotsLeft <= 0;
  const isReservationBlocked = !hasOpenBatches || isSelectedBatchSoldOut || numTrekkers > currentSlotsLeft;
  const totalPrice = currentPackageData ? (unitPrice * numTrekkers) : 0;
  const appliedWalletDiscount = (useWalletCredit && walletBalance > 0) ? Math.min(walletBalance, totalPrice) : 0;
  const finalPayablePrice = Math.max(0, totalPrice - appliedWalletDiscount);
  const resolvedBatchForEmi = selectedDate || (openBatches[0]?.date || '') || currentPackageData?.date || '';
  const isBookingAdmin = Boolean(isAdmin || checkIsAdminOrDevSession(user, userRole, currentUser));
  const emiPlan = calculateEmiPlan({
    trek: selectedBatchObj?.emiCategory ? { ...currentPackageData, emiCategory: selectedBatchObj.emiCategory } : currentPackageData,
    trekCategory: selectedBatchObj?.emiCategory || currentPackageData?.category,
    totalAmount: finalPayablePrice,
    batchDate: resolvedBatchForEmi,
    customEmiCount: sandboxEmiCount,
  });
  const isEmiSelected = paymentMode === 'EMI' && emiPlan.eligible;
  const payableNowAmount = isEmiSelected ? emiPlan.emi1Amount : finalPayablePrice;

  useEffect(() => {
    if (!emiPlan.eligible && paymentMode === 'EMI') {
      setPaymentMode('FULL');
    }
  }, [emiPlan.eligible, paymentMode]);

  // Auto-sync selectedDate strictly to the first batch with slots > 0 (never leaving a 0-slot batch selected when open ones exist)
  useEffect(() => {
    if (!currentPackageData) return;
    if (openBatches.length === 0) {
      if (selectedDate !== '') {
        setSelectedDate('');
      }
      return;
    }
    const matchingSelected = selectedDate ? findBatchByDate(currentPackageData, selectedDate) : null;
    if (!matchingSelected || Number(matchingSelected.slots) <= 0) {
      setSelectedDate(openBatches[0].date);
    }
  }, [selectedTrek ? selectedTrek.id : null, normalizedBatchList.map(b => `${b.date}:${b.slots}`).join('|')]);

  // Clamp numTrekkers and coTrekkers if remaining slots on selected batch drop below numTrekkers
  useEffect(() => {
    if (currentSlotsLeft > 0 && numTrekkers > currentSlotsLeft) {
      setNumTrekkers(currentSlotsLeft);
      setCoTrekkers(prev => prev.slice(0, Math.max(0, currentSlotsLeft - 1)));
    }
  }, [currentSlotsLeft, numTrekkers]);

  // Stepper handlers for the on-page reservation widget
  const handleWidgetIncrement = () => {
    if (currentSlotsLeft <= 0 || numTrekkers >= currentSlotsLeft) return;
    const nextCount = numTrekkers + 1;
    setNumTrekkers(nextCount);
    setCoTrekkers(prev => [
      ...prev,
      {
        fullName: '',
        dob: '',
        age: '',
        gender: 'Male',
        idType: 'Aadhaar Card',
        idNumber: '',
        dietary: 'Standard Veg',
        healthAssessment: 'Fit and prepared for high-altitude trek'
      }
    ]);
  };

  const handleWidgetDecrement = () => {
    if (numTrekkers > 1) {
      const nextCount = numTrekkers - 1;
      setNumTrekkers(nextCount);
      setCoTrekkers(prev => prev.slice(0, -1));
    }
  };

  // Handle trek change in the widget
  const handleTrekChange = (trekId) => {
    const trek = treks.find(t => t.id === trekId);
    if (trek) {
      setSelectedTrek(trek);
      const firstOpen = getFirstOpenBatch(trek);
      setSelectedDate(firstOpen ? firstOpen.date : '');
      setNumTrekkers(1);
      setCoTrekkers([]);
    }
  };

  // Auth & CTA flow triggers
  const handleTrigger = (action) => {
    if (!user) {
      setPendingAction(action);
      setIsAuthModalOpen(true);
      localStorage.setItem('bootpaths_popup_seen', 'true');
    } else {
      executeAction(action);
    }
  };

  const executeAction = (action) => {
    if (action.type === 'book_trek') {
      setSelectedTrek(action.payload);
      const openList = normalizeBatches(action.payload).filter(b => Number(b.slots) > 0);
      const matchingOpenRequested = action.batchDate
        ? openList.find(b => b.date.toLowerCase() === String(action.batchDate).toLowerCase())
        : null;
      const chosenDate = matchingOpenRequested
        ? matchingOpenRequested.date
        : (openList[0]?.date || '');
      setSelectedDate(chosenDate);
      setNumTrekkers(1);
      setCoTrekkers([]);
      const widget = document.getElementById('booking-widget');
      if (widget) {
        setTimeout(() => {
          widget.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else if (action.type === 'explore_trails') {
      const upcoming = document.getElementById('upcoming-treks');
      if (upcoming) {
        setTimeout(() => {
          upcoming.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else if (action.type === 'nav_book') {
      const widget = document.getElementById('booking-widget');
      if (widget) {
        setTimeout(() => {
          widget.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else if (action.type === 'share_story') {
      setStoryModalState({
        isOpen: true,
        initialTrek: action.initialTrek || null,
        editingBlog: null,
        forceOfficial: Boolean(action.forceOfficial),
      });
    }
  };

  const showStoryToast = (msg) => {
    setStoryToast(msg);
    setTimeout(() => {
      setStoryToast((prev) => (prev === msg ? '' : prev));
    }, 6000);
  };

  const handleOpenShareStory = (initialTrek = null, forceOfficial = false) => {
    setStoryModalState({
      isOpen: true,
      initialTrek,
      editingBlog: null,
      forceOfficial: Boolean(forceOfficial),
    });
  };

  const handleSelectBlogStory = (post) => {
    if (!post) return;
    const slugOrId = post.slug || post.id;
    window.location.hash = `#blog/${slugOrId}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Support deep link ?shareStory=<trekIdOrSlug>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const shareSlug = params.get('shareStory');
    if (shareSlug) {
      const candidateList = (treks && treks.length > 0) ? treks : CURATED_TREKS;
      const matched = findTrekBySlugOrTitle(candidateList, shareSlug);
      const initialTrek = matched
        ? {
            trekId: matched.id,
            trekName: matched.title || matched.name,
            region: normalizeTrekRegion(matched),
          }
        : {
            trekId: shareSlug,
            trekName: shareSlug.replace(/-/g, ' '),
            region: 'GENERAL',
          };
      const url = new URL(window.location.href);
      url.searchParams.delete('shareStory');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      handleOpenShareStory(initialTrek);
    }
  }, [treks, user]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn('Logout error:', err.message);
    }
    sessionStorage.removeItem("isAdmin");
    sessionStorage.removeItem("isDevOps");
    sessionStorage.removeItem("dev_bypass");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("isDevOps");
    localStorage.removeItem("userRole");
    localStorage.removeItem("bootpaths_admin_active");
    localStorage.removeItem("bootpaths_developer_mode");
    setUser(null);
    setUserRole(null);
  };



  // Keep compatibility with card calls and batch selection
  const handleBookNow = (trekOrSlug, targetBatchDate) => {
    if (!trekOrSlug) return;

    let targetTrek = null;
    if (typeof trekOrSlug === 'object' && trekOrSlug !== null) {
      targetTrek = trekOrSlug;
    } else if (typeof trekOrSlug === 'string') {
      const candidateList = (treks && treks.length > 0) ? treks : CURATED_TREKS;
      targetTrek = findTrekBySlugOrTitle(candidateList, trekOrSlug);
    }

    if (!targetTrek) {
      targetTrek = (treks && treks.length > 0) ? treks[0] : CURATED_TREKS[0];
    }

    if (isTrekHiddenOrDraft(targetTrek) && !(isTestOnlyTrek(targetTrek) && checkIsAdminOrDevSession(user, userRole, currentUser))) {
      return;
    }

    handleTrigger({ type: 'book_trek', payload: targetTrek, batchDate: targetBatchDate });
  };

  // Global listener for OPEN_BOOKING events dispatched from iframes or sub-sites
  useEffect(() => {
    const handleGlobalMessage = (event) => {
      if (event.data && (event.data.type === 'OPEN_BOOKING' || event.data.type === 'BOOK_NOW' || event.data.type === 'TRIGGER_BOOKING')) {
        handleBookNow(event.data.trekSlug || event.data.trekId, event.data.batchDate || event.data.date || event.data.batch);
      }
    };
    window.addEventListener('message', handleGlobalMessage);
    return () => window.removeEventListener('message', handleGlobalMessage);
  }, [treks, user, userRole, currentUser]);

  const handleOpenTrekPreview = (trek) => {
    if (!trek) {
      return;
    }

    const normalizedTrek = normalizeTrekSubsiteUrls(trek);
    const isSandboxTarget = isTestOnlyTrek(normalizedTrek);
    const adminAllowed = checkIsAdminOrDevSession(user, userRole, currentUser);
    if (isSandboxTarget && !adminAllowed) {
      return;
    }

    const rawFolder = String(
      normalizedTrek.subWebsiteUrl ||
      normalizedTrek.detailsLink ||
      normalizedTrek.detailsUrl ||
      normalizedTrek.details_url ||
      normalizedTrek.slug ||
      normalizedTrek.folderName ||
      (normalizedTrek.title || normalizedTrek.name || '').toLowerCase().replace(/\s+/g, '-')
    ).trim();
    const templateSlugMatch = rawFolder.match(/\/treks\/template\/?(?:index\.html)?\?slug=([^&#]+)/i);
    const cleanSlug = templateSlugMatch
      ? decodeURIComponent(templateSlugMatch[1])
      : String(rawFolder).replace(/^\/?treks\//, '').replace(/\/index\.html$/, '').replace(/\/$/, '');
    const baseUrl = templateSlugMatch
      ? `/treks/template/?slug=${encodeURIComponent(cleanSlug)}`
      : String(rawFolder).startsWith('http')
      ? rawFolder
      : normalizeTrekSubsitePath(`/treks/${cleanSlug}/index.html`);
    const versionedBaseUrl = baseUrl.includes('v=')
      ? baseUrl
      : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}v=2`;
    const formattedUrl = (isSandboxTarget && adminAllowed)
      ? `${versionedBaseUrl}&isAdminPreview=true`
      : isTrekHiddenOrDraft(normalizedTrek)
      ? `${versionedBaseUrl}&previewOnly=1`
      : versionedBaseUrl;

    // Update address bar to ?trek=<slug> so copying the URL shares this exact trek
    const newUrl = `${window.location.pathname}?trek=${encodeURIComponent(cleanSlug)}`;
    window.history.pushState({ trekSlug: cleanSlug }, '', newUrl);

    setActivePreviewTrek({ ...normalizedTrek, slug: cleanSlug, previewUrl: formattedUrl });
  };

  const handleCloseTrekPreview = () => {
    window.history.pushState({}, '', window.location.pathname);
    setActivePreviewTrek(null);
  };

  const handleGetDetails = handleOpenTrekPreview;

  // Live Firestore batch capacity guard right before opening Razorpay Checkout
  const verifyLiveBatchCapacityBeforeCheckout = async (resolvedTrek, targetDateStr, requestedCount) => {
    if (!resolvedTrek || !targetDateStr) {
      return { ok: false, reason: 'No active batch selected.' };
    }
    if (Number(requestedCount) <= 0) {
      return { ok: false, reason: 'Invalid trekker count.' };
    }

    const currentBatch = findBatchByDate(resolvedTrek, targetDateStr);
    if (!currentBatch || Number(currentBatch.slots) <= 0 || Number(requestedCount) > Number(currentBatch.slots)) {
      return { ok: false, reason: 'Sorry, this batch is sold out or does not have enough seats remaining. Please choose another date.' };
    }

    if (!resolvedTrek.id) return { ok: true };

    try {
      setIsVerifyingBatch(true);
      const freshSnap = await getDoc(doc(db, 'packages', resolvedTrek.id));
      if (freshSnap.exists()) {
        const freshData = { ...resolvedTrek, ...freshSnap.data(), id: freshSnap.id };
        const freshBatches = normalizeBatches(freshData);
        // Sync React state so the batch list updates immediately in UI
        setTreks(prev => (prev || []).map(t => (t.id === freshSnap.id ? normalizeTrekSubsiteUrls({ ...t, ...freshData }) : t)));
        if (selectedTrek && selectedTrek.id === freshSnap.id) {
          setSelectedTrek(prev => normalizeTrekSubsiteUrls({ ...(prev || {}), ...freshData }));
        }

        const matchedFreshBatch = findBatchByDate(freshData, targetDateStr);
        const latestSlots = matchedFreshBatch
          ? Number(matchedFreshBatch.slots ?? 0)
          : Number(freshData.availableSlots ?? freshData.slotsLeft ?? freshData.slots ?? 0);

        if (latestSlots <= 0 || latestSlots < Number(requestedCount)) {
          const nextOpen = freshBatches.find(b => Number(b.slots) > 0);
          setSelectedDate(nextOpen ? nextOpen.date : '');
          return {
            ok: false,
            reason: 'Sorry, this batch just filled up. Please choose another date.'
          };
        }
      }
      return { ok: true };
    } catch (err) {
      console.warn('Pre-flight batch slot check notice:', err);
      return { ok: true };
    } finally {
      setIsVerifyingBatch(false);
    }
  };

  // Start Razorpay Checkout Simulation with Mandatory Profile Gate Check & Live Batch Check
  const handleCheckoutInit = async (e) => {
    e.preventDefault();

    if (isTrekHiddenOrDraft(selectedTrek) && !(isTestOnlyTrek(selectedTrek) && checkIsAdminOrDevSession(user, userRole, currentUser))) {
      alert('Registrations are not open yet for this trail.');
      return;
    }

    if (isReservationBlocked) {
      alert('This batch is sold out. Please select another available batch date.');
      return;
    }

    if (!user || !user.uid || user.uid.startsWith('guest-')) {
      setIsAuthModalOpen(true);
      return;
    }

    const prof = profileData || {};
    const computedProfAge = computeAgeFromDob(prof.dob, prof.age);
    const isComplete = Boolean(
      (prof.fullName || user.name)?.trim() &&
      (prof.dob || computedProfAge) &&
      Number(computedProfAge) >= 10 &&
      prof.gender &&
      (prof.whatsapp || prof.mobile)?.trim() &&
      prof.hometown?.trim() &&
      prof.dietary &&
      (prof.healthAssessment || prof.fitnessLevel) &&
      (prof.govtId || prof.idCardNumber || prof.idNumber)?.trim() &&
      (prof.emergencyName || prof.emergencyContact)?.trim() &&
      prof.emergencyPhone?.trim()
    );

    if (!isComplete) {
      alert("Please complete your Hiker Vital Profile credentials (including DOB) before booking a trek slot.");
      setDashboardTab('profile');
      setIsDashboardOpen(true);
      return;
    }

    const errors = {};
    if (!name.trim()) errors.name = 'Full name is required';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) errors.email = 'Valid email is required';
    if (!phone.trim() || phone.length < 10) errors.phone = '10-digit phone number is required';
    if (!hasAgreedToTerms) errors.terms = 'You must agree to the Terms of Service to book';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Validation check on all co-trekkers
    for (let i = 0; i < coTrekkers.length; i++) {
      const t = coTrekkers[i];
      const tAge = computeAgeFromDob(t.dob, t.age);
      if (!t.fullName || !t.fullName.trim() || (!t.dob && !t.age) || !tAge || Number(tAge) < 10 || !t.idNumber || !t.idNumber.trim()) {
        alert(`Please enter all required details (Name, valid DOB, Govt ID) for Trekker #${i + 2} before proceeding to payment.`);
        return;
      }
    }

    const preflight = await verifyLiveBatchCapacityBeforeCheckout(currentPackageData || selectedTrek, selectedDate, numTrekkers);
    if (!preflight.ok) {
      alert(preflight.reason);
      return;
    }

    setFormErrors({});
    setIsRazorpayModalOpen(true);
    setIsProcessingPayment(true);

    // Simulate standard Razorpay SDK loading / overlay showing
    setTimeout(() => {
      setIsProcessingPayment(false);
    }, 1800);
  };

  const getResolvedBookingTrek = () => {
    if (selectedTrek && (selectedTrek.title || selectedTrek.name)) {
      return selectedTrek;
    }
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const bookParam = urlParams.get('book');
      const trekParam = urlParams.get('trek');
      const slugQuery = trekParam || (bookParam && bookParam !== '1' && bookParam !== 'true' ? bookParam : '');
      if (slugQuery) {
        const candidateList = (treks && treks.length > 0) ? treks : CURATED_TREKS;
        const matched = findTrekBySlugOrTitle(candidateList, slugQuery);
        if (matched) return matched;
      }
    }
    return selectedTrek || null;
  };

  // Handle successful payment ONLY after Razorpay returns razorpay_payment_id
  const handleBookingSuccess = async ({ paymentId, amount }) => {
    if (!paymentId) {
      setIsProcessingPayment(false);
      return;
    }
    setIsProcessingPayment(true);
    
    // Construct full roster: strictly masked govtId in Firestore, raw ID ONLY in Google Sheets POST payload
    let sessionRawId = {};
    try {
      const storedRaw = sessionStorage.getItem('bootpaths_hiker_raw_id');
      if (storedRaw) sessionRawId = JSON.parse(storedRaw);
    } catch (e) {}

    const leadIdType = sessionRawId?.idType || profileData?.idType || 'Aadhaar Card';
    const leadIdSource = profileData?.idNumber || profileData?.govtId || profileData?.idCardNumber || '';
    const rawLeadIdForSheets = String((!isMasked(sessionRawId?.idNumber) ? sessionRawId.idNumber : '') || (!isMasked(leadIdSource) ? leadIdSource : '') || leadIdSource).trim();
    const maskedLeadId = maskGovtId(leadIdType, leadIdSource);
    const maskedLeadCard = maskGovtIdCard(profileData?.idCardNumber || `${leadIdType}: ${maskedLeadId}`);
    const computedLeadAge = computeAgeFromDob(profileData?.dob, profileData?.age);

    const leadTrekker = {
      fullName: name || user?.name || profileData?.fullName || 'Lead Trekker',
      name: name || user?.name || profileData?.fullName || 'Lead Trekker',
      email: email || user?.email || profileData?.email || 'N/A',
      whatsapp: phone || user?.phone || profileData?.whatsapp || 'N/A',
      dob: profileData?.dob || '',
      age: computedLeadAge !== '' ? computedLeadAge : 'N/A',
      gender: profileData?.gender || 'Male',
      idType: leadIdType,
      govtId: maskedLeadId,
      idNumber: maskedLeadId,
      idCardNumber: maskedLeadCard,
      dietary: profileData?.dietary || 'Standard Veg',
      healthAssessment: profileData?.healthAssessment || 'Fit and prepared for high-altitude trek',
      role: 'Lead Trekker',
      isLead: true
    };

    const coTrekkersFormatted = coTrekkers.map((t, idx) => {
      const maskedId = maskGovtId(t.idType, t.idNumber.trim());
      const tComputedAge = computeAgeFromDob(t.dob, t.age);
      return {
        fullName: t.fullName.trim(),
        name: t.fullName.trim(),
        dob: t.dob || '',
        age: tComputedAge !== '' ? tComputedAge : 'N/A',
        gender: t.gender || 'Male',
        idType: t.idType || 'Aadhaar Card',
        govtId: maskedId,
        idNumber: maskedId,
        idCardNumber: `${t.idType || 'Aadhaar Card'}: ${maskedId}`,
        dietary: t.dietary || 'Standard Veg',
        healthAssessment: t.healthAssessment || 'Fit and prepared for high-altitude trek',
        role: `Co-Trekker #${idx + 2}`,
        isLead: false
      };
    });

    const resolvedTrekkers = [leadTrekker, ...coTrekkersFormatted];
    const unmaskedTrekkersForWebhook = [
      {
        ...leadTrekker,
        govtId: rawLeadIdForSheets || maskedLeadId,
        idNumber: rawLeadIdForSheets || maskedLeadId,
        idCardNumber: `${leadIdType}: ${rawLeadIdForSheets || maskedLeadId}`
      },
      ...coTrekkersFormatted.map((ct, idx) => {
        const rawCoId = String(coTrekkers[idx]?.idNumber || '').trim();
        return {
          ...ct,
          govtId: rawCoId || ct.govtId,
          idNumber: rawCoId || ct.idNumber,
          idCardNumber: `${ct.idType}: ${rawCoId || ct.govtId}`
        };
      })
    ];

    // Resolve trek destination and batch date reliably (never fall back to "General Trek" if trek exists)
    const resolvedTrek = getResolvedBookingTrek();
    const resolvedTrekTitle = String(
      resolvedTrek?.title || resolvedTrek?.name || ''
    ).trim();
    const fallbackDates = getBatchDateStrings(resolvedTrek);
    const resolvedBatchDate = String(
      selectedDate ||
      (fallbackDates.length > 0 ? fallbackDates[0] : '') ||
      resolvedTrek?.batchDates?.[0]?.date ||
      resolvedTrek?.date ||
      ''
    ).trim();

    const newBookingId = `BP-${Math.floor(100000 + Math.random() * 900000)}`;
    const bookedAtIso = new Date().toISOString();
    const bookedBatchObj = findBatchByDate(resolvedTrek, resolvedBatchDate);
    const bookedUnitPrice = getBatchPrice(resolvedTrek, bookedBatchObj) || unitPrice || 0;
    const bookedOriginalUnitPrice = getBatchOriginalPrice(resolvedTrek, bookedBatchObj) || unitOriginalPrice || 0;
    const resolvedPlan = (amount !== undefined && isEmiSelected && Number(amount) === emiPlan.emi1Amount) || (paymentMode === 'EMI' && emiPlan.eligible);
    const bookingTotalAmount = resolvedPlan ? emiPlan.totalAmount : finalPayablePrice;
    const paidAmount = Number(amount ?? (resolvedPlan ? emiPlan.emi1Amount : bookingTotalAmount)) || 0;
    const balanceDue = Math.max(0, bookingTotalAmount - paidAmount);
    const paymentPlan = resolvedPlan ? (emiPlan.paymentPlanCode || `EMI_${emiPlan.numEmis || 2}M`) : 'FULL';
    const emiSchedule = resolvedPlan
      ? (emiPlan.installments || []).map((inst, idx) =>
          idx === 0
            ? { ...inst, status: 'PAID', paidAt: bookedAtIso, paymentId }
            : { ...inst, status: 'PENDING', paidAt: null, paymentId: null }
        )
      : [];

    const isTestSandboxBooking = isTestOnlyTrek(resolvedTrek) || /sandbox booking simulator/i.test(resolvedTrekTitle);
    const newRecord = {
      id: newBookingId,
      bookingId: newBookingId,
      displayId: newBookingId,
      trekId: resolvedTrek?.id || '',
      isTestBooking: isTestSandboxBooking,
      trekCategory: normalizeTrekCategory(resolvedTrek),
      title: resolvedTrekTitle || 'Unassigned_Treks',
      trekName: resolvedTrekTitle || 'Unassigned_Treks',
      trekDestination: resolvedTrekTitle || 'Unassigned_Treks',
      date: resolvedBatchDate,
      batchDate: resolvedBatchDate,
      trekkers: numTrekkers,
      trekkerCount: numTrekkers,
      trekkersCount: numTrekkers,
      trekkersList: resolvedTrekkers,
      dob: profileData?.dob || '',
      age: computedLeadAge !== '' ? computedLeadAge : 'N/A',
      govtId: maskedLeadId,
      idCardNumber: maskedLeadCard,
      price: bookingTotalAmount,
      unitPrice: bookedUnitPrice,
      originalUnitPrice: bookedOriginalUnitPrice,
      totalPrice: bookingTotalAmount,
      totalAmount: bookingTotalAmount,
      amountPaid: paidAmount,
      balanceDue,
      paymentPlan,
      emiSchedule,
      walletDiscountApplied: appliedWalletDiscount,
      userName: name || user?.name || 'Trek Participant',
      userEmail: email || user?.email || '',
      userPhone: phone || user?.phone || '',
      status: 'Confirmed',
      bookingStatus: 'CONFIRMED',
      paymentStatus: balanceDue > 0 ? 'PARTIAL_EMI' : 'SUCCESS',
      paymentId,
      bookedAt: bookedAtIso
    };
    
    setExpeditionRecords(prev => [newRecord, ...prev]);

    // Save booking to Firestore bookings collection with bookedAt + serverTimestamp createdAt
    if (user && user.uid) {
      try {
        await setDoc(doc(db, 'bookings', newBookingId), {
          ...newRecord,
          userId: user.uid,
          bookedAt: bookedAtIso,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.error('Firestore booking sync error:', err);
      }
    }

    // Atomically decrement batch slots ONLY after confirmed payment via runTransaction
    const targetTrekId = resolvedTrek?.id;
    const bookedHeadcount = Math.max(1, Number(numTrekkers) || 1);
    if (targetTrekId && resolvedTrekTitle) {
      try {
        const pkgRef = doc(db, 'packages', targetTrekId);
        const updatedPkgState = await runTransaction(db, async (transaction) => {
          const pkgSnap = await transaction.get(pkgRef);
          const pkgData = pkgSnap.exists() ? (pkgSnap.data() || {}) : resolvedTrek;
          const currentBatches = normalizeBatches(pkgData);
          const updatedBatches = currentBatches.map((b) =>
            b.date === resolvedBatchDate
              ? { ...b, slots: Math.max(0, (Number(b.slots) || 0) - bookedHeadcount) }
              : b
          );
          const matchedBatchAfter = updatedBatches.find((b) => b.date === resolvedBatchDate);
          const currentTopSlots = Number(pkgData.availableSlots ?? pkgData.slotsLeft ?? 0) || 0;
          const nextTopSlots = Math.max(0, currentTopSlots - bookedHeadcount);

          if (pkgSnap.exists()) {
            transaction.update(pkgRef, {
              slotsLeft: nextTopSlots,
              availableSlots: matchedBatchAfter && currentBatches[0]?.date === resolvedBatchDate
                ? matchedBatchAfter.slots
                : nextTopSlots,
              ...(updatedBatches.length > 0 ? { batchDates: updatedBatches } : {})
            });
          }

          return {
            slotsLeft: nextTopSlots,
            availableSlots: matchedBatchAfter ? matchedBatchAfter.slots : nextTopSlots,
            batchDates: updatedBatches
          };
        });

        setTreks((prev) =>
          (prev || []).map((t) =>
            t.id === targetTrekId
              ? {
                  ...t,
                  slotsLeft: updatedPkgState.slotsLeft,
                  availableSlots: updatedPkgState.availableSlots,
                  ...(updatedPkgState.batchDates.length > 0 ? { batchDates: updatedPkgState.batchDates } : {})
                }
              : t
          )
        );
      } catch (slotErr) {
        console.warn('Firestore slot decrement transaction notice:', slotErr);
      }
    }

    // Background POST request to Google Apps Script Web App Webhook (ONLY on confirmed payment; unmasked Govt ID retained for forest permits)
    try {
      const webhookUrl = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";
      const sheetsLeadCard = `${leadIdType}: ${rawLeadIdForSheets || maskedLeadId}`;
      const rawSheetTitle = resolvedTrekTitle || "Unassigned_Treks";
      const sheetTrekName = (isTestSandboxBooking && !rawSheetTitle.startsWith('[TEST]'))
        ? `[TEST] ${rawSheetTitle}`
        : rawSheetTitle;
      fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: newBookingId,
          paymentId,
          bookedAt: bookedAtIso,
          timestamp: new Date(bookedAtIso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          isTestBooking: isTestSandboxBooking,
          fullName: name || user?.name || "Trek Participant",
          email: email || user?.email || "N/A",
          phone: phone || user?.phone || "N/A",
          dob: profileData?.dob || "",
          age: computedLeadAge !== '' ? computedLeadAge : "N/A",
          gender: profileData?.gender || "N/A",
          hometown: profileData?.hometown || "N/A",
          dietary: profileData?.dietary || "Standard Veg",
          healthAssessment: profileData?.healthAssessment || "Fit and prepared for high-altitude trek",
          emergencyName: profileData?.emergencyName || "N/A",
          emergencyPhone: profileData?.emergencyPhone || "N/A",
          trekDestination: sheetTrekName,
          trekTitle: sheetTrekName,
          trekName: sheetTrekName,
          batchDate: resolvedBatchDate,
          date: resolvedBatchDate,
          trekkersCount: newRecord.trekkersCount || 1,
          unitPrice: bookedUnitPrice,
          originalUnitPrice: bookedOriginalUnitPrice,
          paymentPlan,
          totalAmount: bookingTotalAmount,
          amountPaid: paidAmount,
          balanceDue,
          totalPrice: bookingTotalAmount,
          status: "CONFIRMED",
          govtId: rawLeadIdForSheets || maskedLeadId,
          idNumber: rawLeadIdForSheets || maskedLeadId,
          idCardNumber: sheetsLeadCard,
          trekkers: unmaskedTrekkersForWebhook
        })
      }).catch((err) => console.error("Google Sheet Sync Error:", err));
    } catch (sheetErr) {
      console.warn("Google Sheet Trigger Error:", sheetErr);
    }

    // Deduct wallet balance if credit discount was applied
    if (appliedWalletDiscount > 0) {
      setWalletBalance(prev => Math.max(0, prev - appliedWalletDiscount));
      const debitTxn = {
        id: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
        date: new Date().toISOString().split('T')[0],
        type: 'debit',
        amount: appliedWalletDiscount,
        desc: `-₹${appliedWalletDiscount.toLocaleString('en-IN')} - Redeemed for ${resolvedTrekTitle || 'Trek'} (${newBookingId})`,
        expiry: 'N/A',
        trekRef: newBookingId
      };
      setWalletTransactions(prev => [debitTxn, ...prev]);
      setUseWalletCredit(false);
    }

    setConfirmedPaymentSummary({
      trekTitle: resolvedTrekTitle || 'BOOTpaths Trek',
      batchDate: resolvedBatchDate,
      trekkers: numTrekkers,
      paymentPlan,
      totalAmount: bookingTotalAmount,
      amountPaid: paidAmount,
      balanceDue,
      nextInstallment: emiSchedule.find((i) => i.status === 'PENDING') || null,
    });
    setName('');
    setEmail('');
    setPhone('');
    setHasAgreedToTerms(false);
    setNumTrekkers(1);
    setPaymentMode('FULL');
    
    setConfirmedBookingId(newBookingId);
    setIsProcessingPayment(false);
    setPaymentSuccess(true);
  };

  // Launch Razorpay Checkout for paying the next pending EMI installment from UserDashboard
  const handlePayNextEmi = async (booking, nextInstallment) => {
    if (!booking || !nextInstallment) return;
    const installmentAmount = Math.round(Number(nextInstallment.amount) || 0);
    if (installmentAmount <= 0) return;

    const razorpayKey = (import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_TcJLNqT26Th7Rg').trim();
    const sdkReady = await loadRazorpayScript();
    if (!sdkReady || typeof window === 'undefined' || !window.Razorpay) {
      alert('Unable to load Razorpay Checkout SDK. Please check your connection and try again.');
      return;
    }

    const trekTitle = booking.trekDestination || booking.title || booking.trekName || 'BOOTpaths Trek';
    const batchDate = booking.batchDate || booking.date || booking.selectedDate || '';

    const options = {
      key: razorpayKey,
      amount: Math.round(installmentAmount * 100),
      currency: 'INR',
      name: 'BOOTpaths Expeditions',
      description: `EMI #${nextInstallment.installmentNumber} - ${trekTitle} (${booking.bookingId || booking.id})`,
      image: '/logo.png',
      handler: async function (response) {
        if (!response || !response.razorpay_payment_id) {
          alert('Payment was not completed.');
          return;
        }
        const paidAtIso = new Date().toISOString();
        const paymentId = response.razorpay_payment_id;
        const totalAmt = Number(booking.totalAmount ?? booking.totalPrice ?? booking.price ?? 0);
        const currentPaid = Number(booking.amountPaid ?? 0);
        const newAmountPaid = Math.min(totalAmt || (currentPaid + installmentAmount), currentPaid + installmentAmount);
        const newBalanceDue = Math.max(0, totalAmt - newAmountPaid);
        const updatedSchedule = (Array.isArray(booking.emiSchedule) ? booking.emiSchedule : []).map((inst) =>
          Number(inst.installmentNumber) === Number(nextInstallment.installmentNumber)
            ? { ...inst, status: 'PAID', paidAt: paidAtIso, paymentId }
            : inst
        );

        setExpeditionRecords((prev) =>
          prev.map((rec) =>
            rec.id === booking.id
              ? {
                  ...rec,
                  amountPaid: newAmountPaid,
                  balanceDue: newBalanceDue,
                  emiSchedule: updatedSchedule,
                  paymentStatus: newBalanceDue === 0 ? 'SUCCESS' : 'PARTIAL_EMI',
                }
              : rec
          )
        );

        try {
          await setDoc(
            doc(db, 'bookings', booking.id),
            {
              amountPaid: newAmountPaid,
              balanceDue: newBalanceDue,
              emiSchedule: updatedSchedule,
              paymentStatus: newBalanceDue === 0 ? 'SUCCESS' : 'PARTIAL_EMI',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          console.error('Firestore EMI installment update error:', err);
          alert('Payment captured, but Firestore sync encountered a warning: ' + err.message);
        }

        try {
          const webhookUrl = 'https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec';
          const isTestEmiBooking = Boolean(booking.isTestBooking || booking.trekId === 'test-sandbox-trek' || /sandbox booking simulator/i.test(trekTitle || ''));
          const emiSheetDest = (isTestEmiBooking && !String(trekTitle).startsWith('[TEST]')) ? `[TEST] ${trekTitle}` : trekTitle;
          fetch(webhookUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'EMI_INSTALLMENT_PAYMENT',
              bookingId: booking.bookingId || booking.displayId || booking.id,
              trekDestination: emiSheetDest,
              trekTitle: emiSheetDest,
              isTestBooking: isTestEmiBooking,
              batchDate,
              paymentPlan: booking.paymentPlan || 'EMI',
              totalAmount: totalAmt,
              amountPaid: newAmountPaid,
              balanceDue: newBalanceDue,
              installmentNumber: nextInstallment.installmentNumber,
              installmentPaidAmount: installmentAmount,
              paymentId,
              paidAt: paidAtIso,
              status: 'CONFIRMED',
            }),
          }).catch((err) => console.error('Google Sheet EMI sync error:', err));
        } catch (sheetErr) {
          console.warn('Google Sheet EMI webhook notice:', sheetErr);
        }

        alert(
          `EMI #${nextInstallment.installmentNumber} (₹${installmentAmount.toLocaleString('en-IN')}) received! Remaining balance: ₹${newBalanceDue.toLocaleString('en-IN')}.`
        );
      },
      prefill: {
        name: booking.userName || user?.name || '',
        email: booking.userEmail || user?.email || '',
        contact: booking.userPhone || '',
      },
      notes: {
        bookingId: booking.bookingId || booking.id,
        installmentNumber: String(nextInstallment.installmentNumber),
      },
      theme: { color: '#EB5A0D' },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        alert(`EMI Payment failed: ${response.error?.description || 'Transaction declined.'}`);
      });
      rzp.open();
    } catch (err) {
      console.error('Razorpay EMI checkout launch error:', err);
      alert('Unable to open Razorpay Checkout. Please try again.');
    }
  };

  // Launch Razorpay Checkout standard iframe modal overlay
  const handleProceedToPay = async () => {
    const resolvedTrek = getResolvedBookingTrek();
    const resolvedTrekTitle = String(resolvedTrek?.title || resolvedTrek?.name || '').trim();
    const fallbackOpen = getFirstOpenBatch(resolvedTrek);
    const resolvedBatchDate = String(
      selectedDate || (fallbackOpen ? fallbackOpen.date : '') || resolvedTrek?.date || ''
    ).trim();

    if (!resolvedTrek || !resolvedBatchDate || isReservationBlocked) {
      setIsRazorpayModalOpen(false);
      setIsProcessingPayment(false);
      alert('Sorry, this batch is sold out. Please choose another date.');
      return;
    }

    // Re-fetch live Firestore batch slots immediately before opening Razorpay Checkout
    const preflight = await verifyLiveBatchCapacityBeforeCheckout(resolvedTrek, resolvedBatchDate, numTrekkers);
    if (!preflight.ok) {
      setIsProcessingPayment(false);
      setIsRazorpayModalOpen(false);
      alert(preflight.reason);
      return;
    }

    const payableAmount = payableNowAmount;
    const amountInPaise = Math.round(payableAmount * 100);
    const razorpayKey = (import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_TcJLNqT26Th7Rg').trim();

    setIsProcessingPayment(true);
    const sdkReady = await loadRazorpayScript();
    if (!sdkReady || typeof window === 'undefined' || !window.Razorpay) {
      setIsProcessingPayment(false);
      alert('Unable to load Razorpay Checkout SDK. Please check your connection and try again.');
      return;
    }

    const options = {
      key: razorpayKey,
      amount: amountInPaise,
      currency: 'INR',
      name: 'BOOTpaths Expeditions',
      description: `${resolvedTrekTitle || 'BOOTpaths Trek Booking'} - ${resolvedBatchDate || 'Scheduled Batch'} (${numTrekkers} ${numTrekkers === 1 ? 'Trekker' : 'Trekkers'})`,
      image: '/logo.png',
      handler: async function (response) {
        if (!response || !response.razorpay_payment_id) {
          setIsProcessingPayment(false);
          alert('Payment was not completed. No booking has been confirmed.');
          return;
        }
        await handleBookingSuccess({
          paymentId: response.razorpay_payment_id,
          amount: payableAmount
        });
      },
      modal: {
        ondismiss: () => {
          console.info('Razorpay checkout closed before payment completion.');
          setIsProcessingPayment(false);
        }
      },
      prefill: {
        name: name || (user?.name || ''),
        email: email || (user?.email || ''),
        contact: phone || ''
      },
      notes: {
        trekId: resolvedTrek?.id || '',
        trekTitle: resolvedTrekTitle,
        batchDate: resolvedBatchDate,
        numTrekkers: String(numTrekkers)
      },
      theme: { color: '#EB5A0D' }
    };
    
    try {
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        setIsProcessingPayment(false);
        alert(`Payment failed: ${response.error?.description || 'Transaction declined. Please try again.'}`);
      });
      rzp.open();
    } catch (err) {
      console.error('Razorpay checkout launch error:', err);
      setIsProcessingPayment(false);
      alert('Unable to open Razorpay Checkout. Please try again.');
    }
  };

  // Reset checkout flow
  const handleCloseSuccess = () => {
    setIsRazorpayModalOpen(false);
    setPaymentSuccess(false);
    setDashboardTab('bookings');
    setIsDashboardOpen(true); // Open dashboard to view the confirmed booking
  };

  const hasDevBypass = typeof window !== 'undefined' && sessionStorage.getItem('dev_bypass') === 'true';

  const isUserAdmin = isAdmin || 
                      userRole === 'admin' || 
                      userRole === 'developer' || 
                      userRole === 'superadmin' || 
                      userRole === 'devops' || 
                      userData?.role === 'admin' || 
                      userData?.role === 'developer' || 
                      userData?.role === 'superadmin' || 
                      userData?.role === 'devops' || 
                      user?.role === 'admin' || 
                      user?.role === 'developer' || 
                      user?.role === 'superadmin' || 
                      user?.role === 'devops' || 
                      currentUser?.email === 'admin@bootpaths.com' ||
                      currentUser?.email === 'vzentura2026@gmail.com' ||
                      user?.email === 'admin@bootpaths.com' ||
                      user?.email === 'vzentura2026@gmail.com' ||
                      userData?.email === 'admin@bootpaths.com' ||
                      userData?.email === 'vzentura2026@gmail.com' ||
                      (typeof window !== 'undefined' && (
                        sessionStorage.getItem('dev_bypass') === 'true' ||
                        sessionStorage.getItem('isAdmin') === 'true' ||
                        sessionStorage.getItem('isDevOps') === 'true' ||
                        localStorage.getItem('bootpaths_developer_mode') === 'true'
                      ));

  const sysControls = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('bootpaths_system_controls') || '{}') : {};
  const isLockoutActive = !!(sysControls.lockout || sysControls.emergencyKillSwitch);
  const isMaintenanceActive = isMaintenanceMode || isLockoutActive || !!(featureFlags?.enableMaintenanceMode) || !!(featureFlags?.maintenanceMode);
  const isAdminRoute = currentHash.startsWith('#admin') || currentHash.startsWith('#dev-ops') || currentHash.startsWith('#devops') || currentHash.startsWith('#dev');
  const isBypassed = isUserAdmin || isAdminRoute || hasDevBypass;

  const devBanner = (isMaintenanceActive && isBypassed && !isAdminRoute) ? (
    <div className="fixed bottom-4 right-4 z-50 bg-amber-500 text-slate-900 font-bold px-4 py-2 rounded-xl shadow-lg text-xs flex items-center gap-2 border border-amber-300">
      <span>🚧 Maintenance Mode is Active (Bypassed for Admin)</span>
    </div>
  ) : null;

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    // Check session bypass immediately
    const hasSessionAccess = typeof window !== 'undefined' && (
      sessionStorage.getItem('isAdmin') === 'true' || 
      sessionStorage.getItem('isDevOps') === 'true' || 
      sessionStorage.getItem('dev_bypass') === 'true' || 
      localStorage.getItem('isAdmin') === 'true' ||
      localStorage.getItem('bootpaths_admin_active') === 'true' ||
      localStorage.getItem('bootpaths_developer_mode') === 'true'
    );

    const isAuthorizedEmail = 
      currentUser?.email === 'admin@bootpaths.com' || 
      currentUser?.email === 'vzentura2026@gmail.com' ||
      user?.email === 'admin@bootpaths.com' ||
      user?.email === 'vzentura2026@gmail.com';

    if (hasSessionAccess || isAuthorizedEmail) {
      setIsCheckingAuth(false);
      return;
    }

    // Only if auth has finished loading:
    if (!authLoading) {
      setIsCheckingAuth(false);
    }
  }, [currentUser, authLoading, user]);

  // Maintenance Mode Guard Check
  if (isMaintenanceActive && !isBypassed) {
    return (
      <div className="min-h-screen bg-[#1A1A18] text-[#F3ECDD] font-sans flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
        {/* Background Ambient Glow */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[#C1571F]/15 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-72 h-72 rounded-full bg-amber-500/10 blur-[100px] pointer-events-none" />

        <div className="relative z-10 max-w-lg mx-auto flex flex-col items-center">
          {/* Logo Badge */}
          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-[#F3ECDD]/20 p-3 mb-8 shadow-xl backdrop-blur-md flex items-center justify-center">
            <img src="/logo.png" alt="BOOTpaths" className="w-full h-full object-contain" />
          </div>

          <span className="px-3.5 py-1 rounded-full bg-[#C1571F]/20 text-[#C1571F] border border-[#C1571F]/40 text-xs font-black tracking-widest uppercase mb-4 flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5" /> SYSTEM MAINTENANCE
          </span>

          <h1 className="font-outfit text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white mb-4">
            Under Scheduled Upgrade
          </h1>

          <p className="text-sm text-[#F3ECDD]/70 leading-relaxed mb-8 max-w-md">
            Our expedition reservations and trail logging systems are currently undergoing planned maintenance to improve high-season performance. We will be back live shortly!
          </p>

          {/* Admin Access CTA */}
          <button
            onClick={() => {
              if ((currentUser || user) && isUserAdmin) {
                window.location.hash = '#admin';
              } else {
                setIsAuthModalOpen(true);
              }
            }}
            className="h-11 px-6 rounded-xl bg-[#C1571F] hover:bg-[#A84310] text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
          >
            <span>Administrator Access</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Modal render for Admin Sign In during Maintenance Mode */}
        <AuthModal 
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={(newUser) => {
            setUser(newUser);
            setUserRole(newUser.role);
            setContextUserRole(newUser.role);
            setName(newUser.name);
            setEmail(newUser.email);
            setIsAuthModalOpen(false);

            if (newUser.role === 'developer' || newUser.email === 'vzentura2026@gmail.com') {
              window.location.hash = '#dev-ops';
            } else if (newUser.role === 'admin' || newUser.email === 'admin@bootpaths.com' || newUser.email === 'vzentura2026@gmail.com' || sessionStorage.getItem('dev_bypass') === 'true') {
              window.location.hash = '#admin';
            } else {
              if (pendingAction) {
                executeAction(pendingAction);
                setPendingAction(null);
              } else {
                setIsDashboardOpen(true);
              }
            }
          }}
        />

        {/* Footer info */}
        <div className="absolute bottom-6 text-[11px] text-[#F3ECDD]/40 font-mono">
          © {new Date().getFullYear()} BOOTpaths Ecotourism Portal
        </div>
      </div>
    );
  }

  if (isTermsRoute || currentHash === '#/terms' || currentHash === '#terms') {
    return (
      <>
        <TermsOfService 
          onClose={() => {
            if (isTermsRoute) {
              window.history.pushState(null, '', '/');
              setIsTermsRoute(false);
            } else {
              window.location.hash = '';
            }
          }}
          isFullPage={true}
        />
        {devBanner}
      </>
    );
  }

  if (isPrivacyRoute || currentHash === '#/privacy' || currentHash === '#privacy') {
    return (
      <>
        <PrivacyPolicy 
          onClose={() => {
            if (isPrivacyRoute) {
              window.history.pushState(null, '', '/');
              setIsPrivacyRoute(false);
            } else {
              window.location.hash = '';
            }
          }}
        />
        <LegalPolicyModal
          isOpen={Boolean(activePolicy)}
          onClose={() => setActivePolicy(null)}
          policy={activePolicy}
          activePolicy={activePolicy}
        />
        {devBanner}
      </>
    );
  }

  if (isRefundRoute || currentHash === '#/refund' || currentHash === '#refund') {
    return (
      <>
        <RefundPolicy 
          onClose={() => {
            if (isRefundRoute) {
              window.history.pushState(null, '', '/');
              setIsRefundRoute(false);
            } else {
              window.location.hash = '';
            }
          }}
        />
        <LegalPolicyModal
          isOpen={Boolean(activePolicy)}
          onClose={() => setActivePolicy(null)}
          policy={activePolicy}
          activePolicy={activePolicy}
        />
        {devBanner}
      </>
    );
  }

  const isDevOpsRoute = currentHash === '#devops' || 
                        currentHash === '#dev' || 
                        currentHash === '#dev-ops' || 
                        (typeof window !== 'undefined' && (
                          normalizeRouteHash(window.location.hash) === '#devops' || 
                          normalizeRouteHash(window.location.hash) === '#dev' || 
                          normalizeRouteHash(window.location.hash) === '#dev-ops'
                        ));

  const authEmailClean = (currentUser?.email || user?.email || userData?.email || "").trim().toLowerCase();
  const hasSessionAuth = typeof window !== 'undefined' && (
    sessionStorage.getItem('isAdmin') === 'true' || 
    sessionStorage.getItem('isDevOps') === 'true' || 
    sessionStorage.getItem('dev_bypass') === 'true' ||
    localStorage.getItem('isAdmin') === 'true' ||
    localStorage.getItem('bootpaths_admin_active') === 'true' ||
    localStorage.getItem('bootpaths_developer_mode') === 'true'
  );

  const isWhitelistedUser = 
    authEmailClean === "vzentura2026@gmail.com" || 
    authEmailClean === "admin@bootpaths.com";

  const isAuthorized = isWhitelistedUser || hasSessionAuth;

  const activeAdminUser = user || currentUser || (hasSessionAuth ? {
    uid: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'devops-master-uid' : 'admin-master-uid',
    name: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'DevOps Lead Engineer' : 'Administrator',
    displayName: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'DevOps Lead Engineer' : 'Administrator',
    email: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'vzentura2026@gmail.com' : 'admin@bootpaths.com',
    initials: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'VZ' : 'BA',
    role: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'superadmin' : 'admin'
  } : null);

  if (isDevOpsRoute) {
    if (isCheckingAuth || authLoading) {
      return (
        <div className="min-h-screen bg-[#1A1A18] flex flex-col items-center justify-center text-white font-mono">
          <div className="w-10 h-10 border-4 border-[#C1571F] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xs uppercase tracking-widest text-[#F3ECDD]/60">Verifying DevOps credentials...</p>
        </div>
      );
    }
    if (!isAuthorized) {
      clearRouteHash(setCurrentHash);
      return null;
    }
    return (
      <DeveloperConsole 
        user={activeAdminUser} 
        onExit={() => { 
          clearRouteHash(setCurrentHash);
          window.location.reload(); 
        }} 
      />
    );
  }

  if (currentHash === '#admin' || currentHash.startsWith('#admin')) {
    if (isCheckingAuth || authLoading) {
      return (
        <div className="min-h-screen bg-[#1A1A18] flex flex-col items-center justify-center text-white font-mono">
          <div className="w-10 h-10 border-4 border-[#C1571F] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xs uppercase tracking-widest text-[#F3ECDD]/60">Verifying Admin credentials...</p>
        </div>
      );
    }

    if (!isAuthorized) {
      return (
        <div className="min-h-screen bg-[#1A1A18] text-[#F3ECDD] font-sans flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[#C1571F]/15 blur-[120px] pointer-events-none" />
          <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-[#F3ECDD]/20 p-3 mb-6 shadow-xl backdrop-blur-md flex items-center justify-center">
              <img src="/logo.png" alt="BOOTpaths" className="w-full h-full object-contain" />
            </div>
            <h2 className="font-outfit text-2xl sm:text-3xl font-black text-white mb-3">Admin Portal Access</h2>
            <p className="text-xs text-[#F3ECDD]/70 mb-6 leading-relaxed">
              Please sign in with administrator credentials to access the console.
            </p>
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="h-11 w-full px-6 rounded-xl bg-[#C1571F] hover:bg-[#A84310] text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <span>Sign In as Admin</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => clearRouteHash(setCurrentHash)}
                className="text-xs text-[#F3ECDD]/50 hover:text-[#F3ECDD] transition-all py-1 cursor-pointer"
              >
                ← Return to Homepage
              </button>
            </div>
          </div>

          <AuthModal 
            isOpen={isAuthModalOpen || (!isAuthorized && (currentHash === '#admin' || currentHash.startsWith('#admin')))}
            onClose={() => {
              setIsAuthModalOpen(false);
            }}
            initialNotice="Please sign in with administrator credentials to access the console."
            onAuthSuccess={(newUser) => {
              const newEmail = (newUser?.email || "").trim().toLowerCase();
              if (newEmail === 'vzentura2026@gmail.com' || newEmail === 'admin@bootpaths.com') {
                setUser(newUser);
                setUserRole(newUser.role || 'admin');
                setContextUserRole(newUser.role || 'admin');
                setIsAuthModalOpen(false);
                window.location.hash = '#admin';
              } else {
                setUser(newUser);
                setUserRole(newUser.role);
                setContextUserRole(newUser.role);
                setIsAuthModalOpen(false);
                clearRouteHash(setCurrentHash);
              }
            }}
          />
        </div>
      );
    }

    return (
      <AdminConsole 
        user={activeAdminUser}
        treks={treks} 
        setTreks={setTreks} 
        blogs={blogs}
        setBlogs={setBlogs}
        isCareersEnabled={isCareersEnabled}
        leadApplications={leadApplications}
        setLeadApplications={setLeadApplications}
        expeditionViews={expeditionViews}
        onOpenSandboxPreview={(sandboxPkg) => {
          clearRouteHash(setCurrentHash);
          handleOpenTrekPreview(sandboxPkg);
        }}
        onReturnToSite={() => clearRouteHash(setCurrentHash)} 
      />
    );
  }

  const blogPathMatch = pathnameState.match(/\/blogs\/([^/?#]+)/i);
  const isStandaloneBlogsIndex =
    currentHash === '#blogs' ||
    pathnameState.replace(/\/+$/, '').endsWith('/blogs');

  const isAdminSession =
    userRole === 'admin' ||
    userRole === 'developer' ||
    user?.role === 'admin' ||
    user?.role === 'developer' ||
    user?.email === 'admin@bootpaths.com' ||
    user?.email === 'vzentura2026@gmail.com' ||
    (typeof window !== 'undefined' && sessionStorage.getItem('dev_bypass') === 'true');

  if (currentHash.startsWith('#blog-') || currentHash.startsWith('#blog/') || blogPathMatch) {
    const blogId = blogPathMatch
      ? blogPathMatch[1]
      : currentHash.startsWith('#blog/')
      ? currentHash.replace('#blog/', '')
      : currentHash.replace('#blog-', '');
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-autumn-bark font-sans selection:bg-autumn-maple selection:text-black">
        
        {/* 1. NAVIGATION BAR */}
        <Navbar
          isCareersEnabled={isCareersEnabled}
          user={user}
          userRole={userRole}
          handleLogout={handleLogout}
          setIsDashboardOpen={setIsDashboardOpen}
          setIsAuthModalOpen={setIsAuthModalOpen}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          treks={treks}
          blogs={blogs}
          selectedMonthFilter={selectedMonthFilter}
          onSelectMonthFilter={setSelectedMonthFilter}
          onSelectRegionFilter={(region) => {
            setSelectedRegionFilter(region);
            setShowAllTreks(true);
          }}
          onSelectTrek={(trek) => {
            setSelectedTrek(trek);
            const trekDates = getBatchDateStrings(trek);
            setSelectedDate(trekDates.length > 0 ? trekDates[0] : '');
            setNumTrekkers(1);
            window.location.hash = '#upcoming-treks';
            setTimeout(() => {
              document.getElementById('upcoming-treks')?.scrollIntoView({ behavior: 'smooth' });
            }, 150);
          }}
          onOpenAuth={(action) => {
            setPendingAction(action);
            setIsAuthModalOpen(true);
          }}
        />

        {/* Standalone Blog Detail Page content */}
        <BlogDetailPage 
          blogId={blogId} 
          blogs={blogs}
          treks={treks}
          onSelectBlog={handleSelectBlogStory}
          onShareStory={(initialTrek) => handleOpenShareStory(initialTrek)}
          onSelectTrek={(trek) => {
            if (blogPathMatch) window.history.pushState(null, '', '/');
            window.location.hash = '';
            handleGetDetails(trek);
          }}
          onBack={() => {
            if (blogPathMatch) {
              window.history.pushState(null, '', '/blogs');
              setPathnameState('/blogs');
            }
            window.location.hash = '#blogs';
          }} 
        />

        {/* FOOTER */}
        <Footer onOpenPolicy={setActivePolicy} isCareersEnabled={isCareersEnabled} />

        {/* AUTHENTICATION MODAL */}
        <AuthModal 
          isOpen={isAuthModalOpen} 
          onClose={() => setIsAuthModalOpen(false)} 
          onAuthSuccess={(newUser) => {
            setUser(newUser);
            setUserRole(newUser.role);
            setContextUserRole(newUser.role);
            setName(newUser.name);
            setEmail(newUser.email);
            setIsAuthModalOpen(false);
            if (pendingAction) {
              executeAction(pendingAction);
              setPendingAction(null);
            }
          }}
          defaultAction={pendingAction || 'login'}
        />

        {/* STORY SUBMISSION MODAL */}
        <StorySubmitModal
          isOpen={storyModalState.isOpen}
          onClose={() => setStoryModalState({ isOpen: false, initialTrek: null, editingBlog: null, forceOfficial: false })}
          user={user}
          isAdmin={isAdminSession}
          treks={treks}
          initialTrek={storyModalState.initialTrek}
          editingBlog={storyModalState.editingBlog}
          forceOfficial={storyModalState.forceOfficial}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onSuccessToast={showStoryToast}
        />

        {/* LEGAL POLICY MODAL OVERLAY */}
        <LegalPolicyModal
          isOpen={Boolean(activePolicy)}
          onClose={() => setActivePolicy(null)}
          policy={activePolicy}
          activePolicy={activePolicy}
        />
        {storyToast && (
          <div className="fixed bottom-6 right-6 z-[110] max-w-sm rounded-2xl bg-emerald-700 text-white px-5 py-3.5 shadow-2xl border border-emerald-500/40 text-xs font-bold leading-relaxed animate-in fade-in slide-in-from-bottom-4">
            {storyToast}
          </div>
        )}
        {devBanner}
      </div>
    );
  }

  if (isStandaloneBlogsIndex) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-autumn-bark font-sans selection:bg-autumn-maple selection:text-black">
        <Navbar
          isCareersEnabled={isCareersEnabled}
          user={user}
          userRole={userRole}
          handleLogout={handleLogout}
          setIsDashboardOpen={setIsDashboardOpen}
          setIsAuthModalOpen={setIsAuthModalOpen}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          treks={treks}
          blogs={blogs}
          selectedMonthFilter={selectedMonthFilter}
          onSelectMonthFilter={setSelectedMonthFilter}
          onSelectRegionFilter={(region) => {
            setSelectedRegionFilter(region);
            setShowAllTreks(true);
            if (pathnameState !== '/') {
              window.history.pushState(null, '', '/');
              setPathnameState('/');
            }
          }}
          onSelectTrek={(trek) => {
            if (pathnameState !== '/') {
              window.history.pushState(null, '', '/');
              setPathnameState('/');
            }
            setSelectedTrek(trek);
            const trekDates = getBatchDateStrings(trek);
            setSelectedDate(trekDates.length > 0 ? trekDates[0] : '');
            setNumTrekkers(1);
            window.location.hash = '#upcoming-treks';
            setTimeout(() => {
              document.getElementById('upcoming-treks')?.scrollIntoView({ behavior: 'smooth' });
            }, 150);
          }}
          onOpenAuth={(action) => {
            setPendingAction(action);
            setIsAuthModalOpen(true);
          }}
        />

        <BlogSection
          standalone
          blogs={blogs}
          treks={treks}
          user={user}
          onShareStory={(initialTrek) => handleOpenShareStory(initialTrek)}
          onSelectBlog={handleSelectBlogStory}
        />

        <Footer onOpenPolicy={setActivePolicy} isCareersEnabled={isCareersEnabled} />

        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={(newUser) => {
            setUser(newUser);
            setUserRole(newUser.role);
            setContextUserRole(newUser.role);
            setName(newUser.name);
            setEmail(newUser.email);
            setIsAuthModalOpen(false);
            if (pendingAction) {
              executeAction(pendingAction);
              setPendingAction(null);
            }
          }}
          defaultAction={pendingAction || 'login'}
        />

        <StorySubmitModal
          isOpen={storyModalState.isOpen}
          onClose={() => setStoryModalState({ isOpen: false, initialTrek: null, editingBlog: null, forceOfficial: false })}
          user={user}
          isAdmin={isAdminSession}
          treks={treks}
          initialTrek={storyModalState.initialTrek}
          editingBlog={storyModalState.editingBlog}
          forceOfficial={storyModalState.forceOfficial}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onSuccessToast={showStoryToast}
        />

        <LegalPolicyModal
          isOpen={Boolean(activePolicy)}
          onClose={() => setActivePolicy(null)}
          policy={activePolicy}
          activePolicy={activePolicy}
        />
        {storyToast && (
          <div className="fixed bottom-6 right-6 z-[110] max-w-sm rounded-2xl bg-emerald-700 text-white px-5 py-3.5 shadow-2xl border border-emerald-500/40 text-xs font-bold leading-relaxed animate-in fade-in slide-in-from-bottom-4">
            {storyToast}
          </div>
        )}
        {devBanner}
      </div>
    );
  }

  if (currentHash === '#silent-valley') {
    const svTrek = treks.find(t => t.id === 'silent-valley' || t.title?.toLowerCase().includes('silent valley')) || {
      id: 'silent-valley',
      title: 'Silent Valley Forest Trek & Camping',
      price: 4000,
      duration: '2 Days / 1 Night',
      altitude: '~15 km (3 km + 12 km)',
      location: 'Mukkali, Palakkad',
      originalPrice: 4500,
      slotsLeft: 12
    };

    return (
      <>
        <SilentValleyPage 
          packageData={svTrek}
          blogs={blogs}
          onSelectBlog={handleSelectBlogStory}
          onShareStory={(initialTrek) =>
            handleOpenShareStory(
              initialTrek || {
                trekId: svTrek.id || 'silent-valley',
                trekName: svTrek.title || 'Silent Valley Forest Trek & Camping',
                region: 'WESTERN GHATS',
              }
            )
          }
          onBack={() => {
            window.location.hash = '#upcoming-treks';
          }}
          onOpenBookingModal={() => {
            if (isTrekHiddenOrDraft(svTrek)) return;
            setSelectedTrek(svTrek);
            const svDates = getBatchDateStrings(svTrek);
            setSelectedDate(svDates.length > 0 ? svDates[0] : '');
            setNumTrekkers(1);
            window.location.hash = '#upcoming-treks';
            setTimeout(() => {
              document.getElementById('upcoming-treks')?.scrollIntoView({ behavior: 'smooth' });
            }, 200);
          }}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={(newUser) => {
            setUser(newUser);
            setUserRole(newUser.role);
            setContextUserRole(newUser.role);
            setName(newUser.name);
            setEmail(newUser.email);
            setIsAuthModalOpen(false);
          }}
          defaultAction="login"
        />
        <StorySubmitModal
          isOpen={storyModalState.isOpen}
          onClose={() => setStoryModalState({ isOpen: false, initialTrek: null, editingBlog: null, forceOfficial: false })}
          user={user}
          isAdmin={isAdminSession}
          treks={treks}
          initialTrek={storyModalState.initialTrek}
          editingBlog={storyModalState.editingBlog}
          forceOfficial={storyModalState.forceOfficial}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onSuccessToast={showStoryToast}
        />
        <LegalPolicyModal
          isOpen={Boolean(activePolicy)}
          onClose={() => setActivePolicy(null)}
          policy={activePolicy}
          activePolicy={activePolicy}
        />
        {storyToast && (
          <div className="fixed bottom-6 right-6 z-[10000] max-w-sm rounded-2xl bg-emerald-700 text-white px-5 py-3.5 shadow-2xl border border-emerald-500/40 text-xs font-bold leading-relaxed animate-in fade-in slide-in-from-bottom-4">
            {storyToast}
          </div>
        )}
        {devBanner}
      </>
    );
  }

  const activeHeroMedia = expeditionViews.length > 0 ? expeditionViews : HERO_MEDIA;

  return (
    <div className="min-h-screen bg-autumn-mist text-autumn-bark font-sans selection:bg-autumn-maple selection:text-black">
      
      {/* 1. NAVIGATION BAR */}
      <Navbar
        isCareersEnabled={isCareersEnabled}
        user={user}
        userRole={userRole}
        handleLogout={handleLogout}
        setIsDashboardOpen={setIsDashboardOpen}
        setIsAuthModalOpen={setIsAuthModalOpen}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        treks={treks}
        blogs={blogs}
        selectedMonthFilter={selectedMonthFilter}
        onSelectMonthFilter={setSelectedMonthFilter}
        onSelectRegionFilter={(region) => {
          setSelectedRegionFilter(region);
          setShowAllTreks(true);
        }}
        onSelectTrek={(trek) => {
          setSelectedTrek(trek);
          const trekDates = getBatchDateStrings(trek);
          setSelectedDate(trekDates.length > 0 ? trekDates[0] : '');
          setNumTrekkers(1);
          window.location.hash = '#upcoming-treks';
          setTimeout(() => {
            document.getElementById('upcoming-treks')?.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }}
      />

      {/* 2. HERO SECTION */}
      <section className="relative flex min-h-[calc(100vh-80px)] items-center justify-center overflow-hidden py-16 px-6 md:px-12">
        {heroImage ? (
          <div className="absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out z-0 opacity-100">
            <img
              src={heroImage}
              alt="BOOTpaths Custom Hero Banner"
              className="h-full w-full object-cover animate-in fade-in duration-500"
            />
          </div>
        ) : (
          activeHeroMedia.map((media, idx) => {
            const isActive = idx === activeHeroIndex;
            const mediaUrl = media.url || media.mediaUrl || media.src;
            const mediaType = media.type || media.mediaType || (mediaUrl && mediaUrl.toLowerCase().includes('.mp4') ? 'video' : 'image');
            const isVideo = mediaType === 'video' || (mediaUrl && mediaUrl.toLowerCase().includes('.mp4'));
            const key = media.id || media.url || media.src;
            return (
              <div
                key={key}
                className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out z-0 ${
                  isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                {isVideo ? (
                  <video
                    src={mediaUrl}
                    className="h-full w-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={media.title || 'Expedition View'}
                    className="h-full w-full object-cover animate-in fade-in zoom-in-105 duration-1000"
                  />
                )}
              </div>
            );
          })
        )}
        {/* Advanced Gradient Overlays - Light Uniform Tint */}
        <div className="absolute inset-0 z-10 bg-stone-950/20"></div>

        {/* Dynamic Background Glow Elements */}
        <div className="absolute top-1/4 left-1/4 h-[300px] w-[300px] rounded-full bg-autumn-maple/10 blur-[100px] z-10"></div>
        <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] rounded-full bg-emerald-800/10 blur-[120px] z-10"></div>

        {/* Hero Content */}
        <div className="relative z-20 mx-auto w-full max-w-5xl text-center md:text-left">
          
         {/* Trust Badge / Decathlon Pill
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F3ECDD]/10 bg-[#3A2A1E]/40 py-1.5 px-4 backdrop-blur-md transition-colors hover:border-autumn-maple/30">
            <span className="flex h-2 w-2 rounded-full bg-autumn-maple animate-ping"></span>
            <span className="font-outfit text-xs font-bold tracking-widest uppercase text-[#F3ECDD]/80">
              Official Trekking Partner with <span className="text-autumn-maple font-extrabold">Decathlon</span>
            </span>
          </div>*/}

          {/* Main Slogan */}
          <h1 className="mt-8 font-outfit text-4xl font-black leading-none tracking-tight text-[#F3ECDD] sm:text-6xl md:text-7xl lg:text-8xl drop-shadow-lg">
            Every Step, <br />
            <span className="bg-gradient-to-r from-autumn-maple via-autumn-amber to-autumn-rhodo bg-clip-text text-transparent">
              a new story
            </span>
          </h1>

          {/* Value Proposition */}
          <p className="mt-6 max-w-xl font-sans text-base leading-relaxed text-[#F3ECDD] md:text-lg drop-shadow-md">
            <span className="font-bold text-[#F3ECDD]">Come green. Leave gold.</span> Safe, Responsible, and Quality Treks in the Western Ghats led by Certified Mountaineers. Backed by premium gear partnership and zero-waste ecotourism benchmarks.
          </p>

          {/* Key Facts Summary Banner (Eco-Tourism Portal style) */}
          <div className="mt-10 grid max-w-3xl grid-cols-2 gap-4 rounded-xl border border-[#F3ECDD]/10 bg-[#3A2A1E]/40 p-4 backdrop-blur-sm sm:grid-cols-4">
            <div className="flex flex-col border-r border-[#F3ECDD]/10 pr-4">
              <span className="font-outfit text-lg font-bold text-autumn-maple">100%</span>
              <span className="text-xxs uppercase tracking-wider text-[#F3ECDD]/60">Experienced Leads</span>
            </div>
            <div className="flex flex-col border-r border-[#F3ECDD]/10 pr-4 sm:border-r">
              <span className="font-outfit text-lg font-bold text-autumn-maple">Zero Waste</span>
              <span className="text-xxs uppercase tracking-wider text-[#F3ECDD]/60">Green Trail Policy</span>
            </div>
            <div className="flex flex-col border-r border-[#F3ECDD]/10 pr-4 sm:pr-0 sm:border-r-0 md:border-r md:pr-4">
              <span className="font-outfit text-lg font-bold text-autumn-maple">Safety First</span>
              <span className="text-xxs uppercase tracking-wider text-[#F3ECDD]/60">First-Aid Kits</span>
            </div>
            <div className="flex flex-col">
              <span className="font-outfit text-lg font-bold text-autumn-maple">Inclusivity</span>
              <span className="text-xxs uppercase tracking-wider text-[#F3ECDD]/60">Safe Spaces</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row sm:justify-start">
            <button 
              onClick={() => handleTrigger({ type: 'explore_trails' })}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-autumn-maple px-8 font-outfit text-sm font-bold uppercase tracking-wider text-[#F3ECDD] transition-all duration-300 hover:bg-[#a44717] hover:shadow-[0_0_30px_rgba(193,87,31,0.4)] focus:outline-none focus:ring-2 focus:ring-autumn-maple"
            >
              Explore Trails
              <ArrowRight className="h-4.5 w-4.5 transition-transform hover:translate-x-1" />
            </button>

          </div>

        </div>

        {/* Floating Tiles Grid Switcher */}
        <div className="hidden md:flex absolute bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-8 z-20 backdrop-blur-md bg-[#3A2A1E]/60 border border-[#C1571F]/30 rounded-2xl p-2.5 shadow-2xl flex-col items-center sm:items-start max-w-[95vw] sm:max-w-sm">
          <div className="text-[9px] font-bold uppercase tracking-widest text-[#F3ECDD]/60 mb-2 px-1">
            Expedition Views
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar max-w-full">
            {activeHeroMedia.map((media, idx) => {
              const isActive = idx === activeHeroIndex;
              const mediaUrl = media.url || media.mediaUrl || media.src;
              const mediaType = media.type || media.mediaType || (mediaUrl && mediaUrl.toLowerCase().includes('.mp4') ? 'video' : 'image');
              const isVideo = mediaType === 'video' || (mediaUrl && mediaUrl.toLowerCase().includes('.mp4'));
              const key = media.id || media.url || media.src;
              return (
                <button
                  key={key}
                  onClick={() => setActiveHeroIndex(idx)}
                  className={`relative h-12 w-16 sm:h-14 sm:w-20 rounded-xl overflow-hidden border transition-all duration-300 group shrink-0 cursor-pointer ${
                    isActive 
                      ? 'border-[#C1571F] ring-2 ring-[#C1571F] scale-105 shadow-[0_0_15px_rgba(193,87,31,0.5)]' 
                      : 'border-[#F3ECDD]/20 opacity-70 hover:opacity-100'
                  }`}
                >
                  {isVideo ? (
                    <video
                      src={mediaUrl}
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt={media.title || 'View Tile'}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/35 flex items-end p-1">
                    <span className="text-[7px] sm:text-[8px] font-bold text-white uppercase tracking-wider truncate block w-full text-center bg-black/50 py-0.5 rounded">
                      {media.title}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. THE BOOTpaths ADVANTAGE */}
      <section id="advantage" className="relative border-y border-autumn-bark/10 bg-autumn-mist py-24 px-6 md:px-12">
        <div className="mx-auto max-w-7xl">
          
          <div className="text-center">
            <span className="font-outfit text-xs font-bold tracking-widest uppercase text-autumn-maple">
              The BOOTpaths Standard
            </span>
            <h2 className="mt-3 font-outfit text-3xl font-black tracking-tight text-autumn-bark sm:text-4xl md:text-5xl">
              Why Wilderness Lovers Trek With Us
            </h2>
            <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-autumn-maple"></div>
          </div>

          {/* 3-Column Feature Section */}
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            
            {/* Advantage 1 */}
            <div className="group relative rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/20 p-8 backdrop-blur-sm transition-all duration-300 hover:border-autumn-bark/10 hover:bg-[#EFE8D6]/40 hover:-translate-y-1">
              <div className="absolute top-0 left-8 h-[2px] w-20 bg-autumn-maple transition-all duration-300 group-hover:w-36"></div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-autumn-maple/10 text-autumn-maple">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="mt-6 font-outfit text-xl font-bold text-autumn-bark">
                Certified Mountaineers
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-autumn-bark/70">
                Our outdoor leads are certified in wilderness medicine (WFR/WAFA) and advanced mountaineering. Safety-first protocols mean oxygen, sat-communicators, and backup systems are standard on every batch.
              </p>
              <ul className="mt-6 flex flex-col gap-2.5">
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  Himalayan Mountaineering Institute Alum
                </li>
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  Wilderness First Aid (WFA) Certified
                </li>
              </ul>
            </div>

            {/* Advantage 2 */}
            <div className="group relative rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/20 p-8 backdrop-blur-sm transition-all duration-300 hover:border-autumn-bark/10 hover:bg-[#EFE8D6]/40 hover:-translate-y-1">
              <div className="absolute top-0 left-8 h-[2px] w-20 bg-autumn-maple transition-all duration-300 group-hover:w-36"></div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-autumn-maple/10 text-autumn-maple">
                <Leaf className="h-6 w-6" />
              </div>
              <h3 className="mt-6 font-outfit text-xl font-bold text-autumn-bark">
                Responsible Travel
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-autumn-bark/70">
                We practice strictly eco-conscious trekking. Our "Green Trails" initiative ensures zero inorganic waste is left behind. Trekkers receive reusable canvas collection bags for minor path cleanups.
              </p>
              <ul className="mt-6 flex flex-col gap-2.5">
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  100% Trash Backing Commitment
                </li>
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  Support for local tribal community guides
                </li>
              </ul>
            </div>

            {/* Advantage 3 */}
            <div className="group relative rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/20 p-8 backdrop-blur-sm transition-all duration-300 hover:border-autumn-bark/10 hover:bg-[#EFE8D6]/40 hover:-translate-y-1">
              <div className="absolute top-0 left-8 h-[2px] w-20 bg-autumn-maple transition-all duration-300 group-hover:w-36"></div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-autumn-maple/10 text-autumn-maple">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-6 font-outfit text-xl font-bold text-autumn-bark">
                Inclusivity
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-autumn-bark/70">
                We believe the wilderness belongs to everyone. Our expeditions are mindfully designed to welcome solo travelers, beginners, diverse age groups, and women trekkers in a supportive, judgment-free community.
              </p>
              <ul className="mt-6 flex flex-col gap-2.5">
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  Dedicated female trek leads & safe environments
                </li>
                <li className="flex items-center gap-2 text-xs text-autumn-bark/80">
                  <Check className="h-4 w-4 text-autumn-maple shrink-0" />
                  Beginner-friendly pacing with zero gatekeeping
                </li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* 4. UPCOMING TREKS GALLERY */}
      <UpcomingTreks
        treks={treks}
        blogs={blogs}
        loading={loadingPackages}
        showAllTreks={showAllTreks}
        setShowAllTreks={setShowAllTreks}
        onGetDetails={handleGetDetails}
        onOpenTrekPreview={handleOpenTrekPreview}
        onBookNow={handleBookNow}
        onSelectBlog={handleSelectBlogStory}
        onShareStory={(initialTrek) => handleOpenShareStory(initialTrek)}
        userRole={userRole}
        selectedMonthFilter={selectedMonthFilter}
        onResetMonthFilter={() => setSelectedMonthFilter(null)}
        selectedRegionFilter={selectedRegionFilter}
        onSelectRegionFilter={(region) => {
          setSelectedRegionFilter(region);
          setShowAllTreks(true);
        }}
      />

      {/* 5. INTERACTIVE SLOT BOOKING WIDGET */}
      <section id="booking-widget" className="relative border-t border-autumn-bark/10 bg-autumn-mist py-24 px-6 md:px-12">
        {/* Abstract mountain wireframe background glow */}
        <div className="absolute bottom-0 right-0 h-[400px] w-[500px] bg-autumn-maple/5 blur-[150px] pointer-events-none"></div>
        
        <div className="mx-auto max-w-5xl">
          
          <div className="text-center">
            <span className="font-outfit text-xs font-bold tracking-widest uppercase text-autumn-maple">
              Instant Booking System
            </span>
            <h2 className="mt-3 font-outfit text-3xl font-black tracking-tight text-autumn-bark sm:text-4xl">
              Live Slot Reservation Widget
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm text-autumn-bark/70">
              Check real-time batch vacancies, calculate prices dynamically, and trigger instant authorization.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            
            {/* Left: Input Selection Column (7 cols) */}
            <div className="rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/20 p-8 backdrop-blur-sm lg:col-span-7">
              <h3 className="font-outfit text-lg font-bold text-autumn-bark mb-6 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-autumn-maple" />
                Select Destination & Batch
              </h3>

              <form onSubmit={handleCheckoutInit} className="space-y-6">
                
                {/* Trek Selection */}
                <div>
                  <label htmlFor="trek-select" className="block text-xs font-bold uppercase tracking-wider text-autumn-bark/70 mb-2">
                    Select Trek
                  </label>
                  <select 
                    id="trek-select"
                    className="w-full h-12 rounded-lg border border-autumn-bark/10 bg-autumn-mist px-4 text-sm text-autumn-bark transition-colors focus:border-autumn-maple focus:outline-none"
                    value={selectedTrek ? selectedTrek.id : ''}
                    onChange={(e) => handleTrekChange(e.target.value)}
                    disabled={treks.length === 0}
                  >
                    {(() => {
                      const selectableTreks = sortTreksChronologically(
                        (treks || []).filter((t) => {
                          if (isTestOnlyTrek(t)) return isBookingAdmin;
                          return !isTrekHiddenOrDraft(t);
                        })
                      );
                      if (selectableTreks.length === 0) {
                        return <option value="" disabled>No active treks available</option>;
                      }
                      return selectableTreks.map((t) => {
                        const isSandboxOpt = isTestOnlyTrek(t);
                        return (
                          <option key={t.id} value={t.id}>
                            {isSandboxOpt ? '[TEST] Sandbox Booking Simulator (₹10)' : `${t.title} (₹${t.price})`}
                          </option>
                        );
                      });
                    })()}
                  </select>
                </div>

                {/* Grid of Dates & Trekkers count */}
                <div className="grid gap-6 sm:grid-cols-2">
                  
                  {/* Date selection */}
                  <div>
                    <label htmlFor="date-select" className="block text-xs font-bold uppercase tracking-wider text-autumn-bark/70 mb-2">
                      Available Batch Date
                    </label>
                    <select
                      id="date-select"
                      className="w-full h-12 rounded-lg border border-autumn-bark/10 bg-autumn-mist px-4 text-sm text-autumn-bark transition-colors focus:border-autumn-maple focus:outline-none disabled:opacity-60"
                      value={hasOpenBatches ? selectedDate : ''}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      disabled={normalizedBatchList.length === 0 || !hasOpenBatches}
                    >
                      {normalizedBatchList.length === 0 ? (
                        <option value="" disabled>All upcoming batches are currently sold out</option>
                      ) : (
                        <>
                          {!hasOpenBatches && (
                            <option value="" disabled>All upcoming batches are currently sold out</option>
                          )}
                          {normalizedBatchList.map((batchMeta, idx) => {
                            const dateStr = batchMeta.date;
                            let formattedDate = dateStr;
                            if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                              const parsedDate = new Date(dateStr + 'T00:00:00');
                              formattedDate = parsedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                            }
                            const batchUnitPrice = getBatchPrice(currentPackageData, batchMeta);
                            const batchSlots = Number(batchMeta.slots ?? 0);
                            const isSoldOutOption = batchSlots <= 0;
                            const priceLabel = batchUnitPrice > 0
                              ? ` — ₹${batchUnitPrice.toLocaleString('en-IN')}`
                              : '';
                            const slotsLabel = isSoldOutOption
                              ? ' (SOLD OUT)'
                              : ` (${batchSlots} ${batchSlots === 1 ? 'slot' : 'slots'})`;
                            return (
                              <option key={idx} value={dateStr} disabled={isSoldOutOption}>
                                {`${formattedDate}${priceLabel}${slotsLabel}`}
                              </option>
                            );
                          })}
                        </>
                      )}
                    </select>
                    {normalizedBatchList.length > 0 && !hasOpenBatches && (
                      <p className="mt-1.5 text-[11px] font-bold text-red-600">
                        All upcoming batches are currently sold out.
                      </p>
                    )}
                  </div>

                  {/* Trekkers Count */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-autumn-bark/70 mb-2">
                      Number of Trekkers
                    </label>
                    <div className="flex h-12 items-center rounded-lg border border-autumn-bark/10 bg-autumn-mist px-2">
                      <button 
                        type="button"
                        onClick={handleWidgetDecrement}
                        disabled={numTrekkers <= 1 || !hasOpenBatches || isSelectedBatchSoldOut}
                        className="flex h-8 w-8 items-center justify-center rounded bg-[#EFE8D6] text-autumn-bark/80 transition-colors hover:bg-[#EFE8D6]/70 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="flex-1 text-center font-outfit text-base font-bold text-autumn-bark">
                        {numTrekkers}
                      </span>
                      <button 
                        type="button"
                        onClick={handleWidgetIncrement}
                        disabled={currentSlotsLeft <= 0 || numTrekkers >= currentSlotsLeft || !hasOpenBatches}
                        className="flex h-8 w-8 items-center justify-center rounded bg-[#EFE8D6] text-autumn-bark/80 transition-colors hover:bg-[#EFE8D6]/70 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                </div>

                <hr className="border-autumn-bark/10 my-4" />

                {/* Personal Information for Checkout */}
                <h3 className="font-outfit text-sm font-bold uppercase tracking-wider text-autumn-bark/70 mb-4">
                  Lead Trekker Details
                </h3>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="user-name" className="block text-xxs font-bold uppercase tracking-wider text-autumn-bark5 mb-1">
                      Full Name
                    </label>
                    <input 
                      type="text" 
                      id="user-name"
                      placeholder="Enter full name" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full h-11 rounded-lg border bg-autumn-mist px-4 text-xs text-autumn-bark transition-colors focus:border-autumn-maple focus:outline-none ${
                        formErrors.name ? 'border-red-500/50 focus:border-red-500' : 'border-autumn-bark/10'
                      }`}
                    />
                    {formErrors.name && <p className="text-red-455 text-xxs mt-1">{formErrors.name}</p>}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="user-email" className="block text-xxs font-bold uppercase tracking-wider text-autumn-bark5 mb-1">
                        Email Address
                      </label>
                      <input 
                        type="email" 
                        id="user-email"
                        placeholder="trekker@gmail.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full h-11 rounded-lg border bg-autumn-mist px-4 text-xs text-autumn-bark transition-colors focus:border-autumn-maple focus:outline-none ${
                          formErrors.email ? 'border-red-500/50 focus:border-red-500' : 'border-autumn-bark/10'
                        }`}
                      />
                      {formErrors.email && <p className="text-red-455 text-xxs mt-1">{formErrors.email}</p>}
                    </div>

                    <div>
                      <label htmlFor="user-phone" className="block text-xxs font-bold uppercase tracking-wider text-autumn-bark5 mb-1">
                        Contact Phone (WhatsApp)
                      </label>
                      <input 
                        type="tel" 
                        id="user-phone"
                        placeholder="10-digit number" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={`w-full h-11 rounded-lg border bg-autumn-mist px-4 text-xs text-autumn-bark transition-colors focus:border-autumn-maple focus:outline-none ${
                          formErrors.phone ? 'border-red-500/50 focus:border-red-500' : 'border-autumn-bark/10'
                        }`}
                      />
                      {formErrors.phone && <p className="text-red-455 text-xxs mt-1">{formErrors.phone}</p>}
                    </div>
                  </div>
                </div>

                {/* Dynamic Co-Trekkers Form Cards */}
                {coTrekkers.length > 0 && (
                  <div className="space-y-4 my-4">
                    {coTrekkers.map((trekker, index) => (
                      <div key={index} className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-600">
                          Trekker #{index + 2} Credentials
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Full Legal Name *"
                            value={trekker.fullName}
                            onChange={(e) => {
                              const updated = [...coTrekkers];
                              updated[index].fullName = e.target.value;
                              setCoTrekkers(updated);
                            }}
                            className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                            required
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex flex-col">
                              <input
                                type="date"
                                max={getMaxDobDateString(10)}
                                title="Date of Birth (DOB *)"
                                value={trekker.dob || ''}
                                onChange={(e) => {
                                  const updated = [...coTrekkers];
                                  updated[index].dob = e.target.value;
                                  updated[index].age = computeAgeFromDob(e.target.value, updated[index].age);
                                  setCoTrekkers(updated);
                                }}
                                className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                                required
                              />
                              {trekker.dob && computeAgeFromDob(trekker.dob) !== '' && (
                                <span className="text-[10px] text-[#C1571F] font-semibold mt-0.5 px-1">
                                  Age: {computeAgeFromDob(trekker.dob)} yrs
                                </span>
                              )}
                            </div>
                            <select
                              value={trekker.gender}
                              onChange={(e) => {
                                const updated = [...coTrekkers];
                                updated[index].gender = e.target.value;
                                setCoTrekkers(updated);
                              }}
                              className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={trekker.idType}
                              onChange={(e) => {
                                const updated = [...coTrekkers];
                                updated[index].idType = e.target.value;
                                setCoTrekkers(updated);
                              }}
                              className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                            >
                              <option value="Aadhaar Card">Aadhaar Card</option>
                              <option value="Passport">Passport</option>
                              <option value="Driving Licence">Driving Licence</option>
                              <option value="Voter ID">Voter ID</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Govt ID Number *"
                              value={trekker.idNumber}
                              onChange={(e) => {
                                const updated = [...coTrekkers];
                                updated[index].idNumber = e.target.value;
                                setCoTrekkers(updated);
                              }}
                              className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                              required
                            />
                          </div>
                          <select
                            value={trekker.healthAssessment}
                            onChange={(e) => {
                              const updated = [...coTrekkers];
                              updated[index].healthAssessment = e.target.value;
                              setCoTrekkers(updated);
                            }}
                            className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                          >
                            <option value="Fit and prepared for high-altitude trek">Fit and prepared for high-altitude trek</option>
                            <option value="Reasonably fit; need basic guidance">Reasonably fit; need basic guidance</option>
                            <option value="Has health concerns to discuss">Has health concerns to discuss</option>
                            <option value="On regular medication">On regular medication</option>
                            <option value="Have special needs / support required">Have special needs / support required</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Terms of Service Checkbox */}
                <div className="mt-4">
                  <div className="flex items-start gap-2.5">
                    <input 
                      type="checkbox" 
                      id="agree-tos" 
                      checked={hasAgreedToTerms} 
                      onChange={(e) => setHasAgreedToTerms(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-autumn-bark/20 text-[#C1571F] focus:ring-[#C1571F] accent-[#C1571F]"
                    />
                    <label htmlFor="agree-tos" className="text-xxs text-autumn-bark/70 leading-normal">
                      I have read and agree to the{' '}
                      <button 
                        type="button" 
                        onClick={() => setActivePolicy('terms')}
                        className="text-[#C1571F] font-bold hover:underline bg-transparent border-none p-0 inline-block align-baseline cursor-pointer"
                      >
                        BOOTpaths Terms of Service
                      </button>
                    </label>
                  </div>
                  {formErrors.terms && <p className="text-red-455 text-xxs mt-1">{formErrors.terms}</p>}
                </div>

                {/* Razorpay Trigger Button */}
                <button
                  type="submit"
                  disabled={isReservationBlocked || isVerifyingBatch}
                  className={`mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg font-outfit text-sm font-bold uppercase tracking-wider transition-all duration-300 ${
                    isReservationBlocked
                      ? 'bg-stone-300 text-stone-600 cursor-not-allowed shadow-none'
                      : 'bg-[#EB5A0D] text-white hover:bg-[#D44E08] hover:shadow-[0_0_20px_rgba(235,90,13,0.3)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
                  }`}
                >
                  {isVerifyingBatch ? (
                    'Checking Batch Availability...'
                  ) : isReservationBlocked ? (
                    'BATCH SOLD OUT'
                  ) : isEmiSelected ? (
                    <>
                      {`PAY EMI 1 (₹${emiPlan.emi1Amount.toLocaleString('en-IN')}) & RESERVE SEAT`}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      <span>Secure Reservation</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

            </div>

            {/* Right: Dynamic Pricing Card Column (5 cols) */}
            {!selectedTrek ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/30 p-8 backdrop-blur-sm lg:col-span-5 py-24 text-center">
                <Compass className="h-12 w-12 text-[#C1571F] animate-pulse mb-3" />
                <p className="text-xs text-autumn-bark/60 uppercase tracking-widest font-bold">Select a trek destination</p>
                <p className="text-xxs text-autumn-bark/40 mt-1 max-w-xs">Available vacancies and dynamic pricing details will load instantly.</p>
              </div>
            ) : (
              <div className="flex flex-col justify-between rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/30 p-8 backdrop-blur-sm lg:col-span-5">
                <div>
                  <span className="font-mono text-xxs text-autumn-maple border border-autumn-maple/20 bg-autumn-maple/5 px-2 py-0.5 rounded">
                    Live Vacancy Check
                  </span>
                  
                  {/* Selected Trek Info */}
                  <h3 className="mt-4 font-outfit text-2xl font-black text-autumn-bark">
                    {selectedTrek.title}
                  </h3>
                  <span className="text-xs text-autumn-bark/70 block mt-1.5 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-autumn-bark/50" />
                    {selectedTrek.location}
                  </span>

                  <div className="mt-6 space-y-4">
                    <div className="flex justify-between text-xs py-1.5 border-b border-autumn-bark/10">
                      <span className="text-autumn-bark/50">Trip Duration</span>
                      <span className="text-autumn-bark/80 font-semibold">{selectedTrek.duration}</span>
                    </div>
                    <div className="flex justify-between text-xs py-1.5 border-b border-autumn-bark/10">
                      <span className="text-autumn-bark/50">Altitude Reached</span>
                      <span className="text-autumn-bark/80 font-mono font-semibold">{selectedTrek.altitude}</span>
                    </div>
                    <div className="flex justify-between text-xs py-1.5 border-b border-autumn-bark/10">
                      <span className="text-autumn-bark/50">
                        Trek Cost (Per Trekker)
                        {isCustomBatchPrice && (
                          <span className="ml-1.5 text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-[#C1571F]/10 text-[#C1571F]">
                            Batch Rate
                          </span>
                        )}
                      </span>
                      <span className="text-autumn-bark/80 font-bold">
                        {unitOriginalPrice > unitPrice && (
                          <span className="text-autumn-bark/40 line-through mr-1.5 font-normal">
                            ₹{unitOriginalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                        ₹{unitPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Real-time Vacancy Warning */}
                  <div className={`mt-6 rounded-lg border p-4 ${
                    currentSlotsLeft <= 0
                      ? 'border-red-500/30 bg-red-500/10'
                      : currentSlotsLeft <= 5
                      ? 'border-orange-500/30 bg-orange-500/10'
                      : 'border-autumn-maple/10 bg-autumn-maple/5'
                  }`}>
                    <div className="flex gap-3">
                      {currentSlotsLeft <= 0 ? (
                        <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                      ) : currentSlotsLeft <= 5 ? (
                        <Flame className="h-5 w-5 text-orange-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-5 w-5 text-autumn-maple shrink-0" />
                      )}
                      <div>
                        <h4 className={`text-xs font-bold uppercase tracking-wider ${
                          currentSlotsLeft <= 0
                            ? 'text-red-600'
                            : currentSlotsLeft <= 5
                            ? 'text-orange-600'
                            : 'text-autumn-maple'
                        }`}>
                          {currentSlotsLeft <= 0
                            ? 'SOLD OUT'
                            : currentSlotsLeft <= 5
                            ? 'HIGH DEMAND!'
                            : 'Slots Available'}
                        </h4>
                        <p className="text-xxs text-autumn-bark/80 mt-1 leading-relaxed">
                          {currentSlotsLeft <= 0
                            ? 'This batch is fully booked. Please select another date or request a callback for the next batch.'
                            : currentSlotsLeft <= 5
                            ? `Only ${currentSlotsLeft} ${currentSlotsLeft === 1 ? 'vacancy' : 'vacancies'} left. Prices may rise shortly for this batch.`
                            : `${currentSlotsLeft} slots remaining on selected dates.`}
                        </p>
                        {currentSlotsLeft <= 0 && (
                          <a
                            href={`https://wa.me/919446102200?text=${encodeURIComponent(`Hi BOOTpaths, please notify me when the next batch opens for ${selectedTrek?.title || 'this trek'}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-red-700 hover:text-red-800 underline underline-offset-2"
                          >
                            Request Callback for Next Batch &rarr;
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* BOOTpaths Wallet Credit Checkout Application */}
                  {walletBalance > 0 && (
                    <div className="mt-4 p-3.5 rounded-xl border border-[#C1571F]/30 bg-[#C1571F]/5 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={useWalletCredit}
                            onChange={(e) => setUseWalletCredit(e.target.checked)}
                            className="h-4 w-4 rounded border-[#3A2A1E]/20 text-[#C1571F] focus:ring-[#C1571F] accent-[#C1571F]"
                          />
                          <span className="text-xs font-bold text-autumn-bark flex items-center gap-1.5">
                            <Wallet className="h-3.5 w-3.5 text-[#C1571F]" />
                            Apply BOOTpaths Wallet Credit
                          </span>
                        </label>
                        <span className="text-xs font-extrabold text-[#C1571F]">
                          ₹{walletBalance.toLocaleString('en-IN')} Available
                        </span>
                      </div>
                      {useWalletCredit && (
                        <div className="text-xxs text-emerald-700 font-bold flex items-center justify-between pt-1 border-t border-[#C1571F]/10">
                          <span>Discount Applied:</span>
                          <span>-₹{appliedWalletDiscount.toLocaleString('en-IN')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Dynamic Price Display */}
                <div className="mt-8 border-t border-autumn-bark/10 pt-6">
                  <div className="flex items-end justify-between">
                    <div>
                      <span className="text-xxs uppercase tracking-wider text-autumn-bark/50">Total Price</span>
                      <div className="text-xxs text-autumn-bark/50 mt-0.5">
                        ₹{unitPrice.toLocaleString('en-IN')} x {numTrekkers} {numTrekkers === 1 ? 'Trekker' : 'Trekkers'}
                      </div>
                    </div>
                    <div className="text-right">
                      {appliedWalletDiscount > 0 ? (
                        <span className="text-xs text-emerald-700 font-bold block line-through opacity-75">
                          ₹{totalPrice.toLocaleString('en-IN')}
                        </span>
                      ) : (unitOriginalPrice > unitPrice && (
                        <span className="text-xs text-autumn-bark/45 font-semibold block line-through">
                          ₹{(unitOriginalPrice * numTrekkers).toLocaleString('en-IN')}
                        </span>
                      ))}
                      <span className="font-outfit text-3xl font-black text-autumn-bark block">
                        ₹{finalPayablePrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xxs text-autumn-bark/50 uppercase tracking-widest block mt-0.5">
                        + Inclusive of Taxes
                      </span>
                    </div>
                  </div>

                  {/* Smart EMI Two-Option Payment Selector & Schedule */}
                  <div className="mt-5 pt-5 border-t border-autumn-bark/10 space-y-3">
                    {emiPlan.eligible ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-autumn-bark/60">
                            Choose Payment Plan
                          </span>
                          {emiPlan.isSandboxOverride && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              🧪 Test Mode EMI Override (≥ ₹12)
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setPaymentMode('FULL')}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                              !isEmiSelected
                                ? 'border-[#C1571F] bg-white ring-2 ring-[#C1571F]/30 shadow-xs'
                                : 'border-autumn-bark/15 bg-white/60 hover:bg-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wider text-autumn-bark/60 block">
                              Pay in Full
                            </span>
                            <span className="font-outfit text-base font-black text-autumn-bark block mt-0.5">
                              ₹{finalPayablePrice.toLocaleString('en-IN')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMode('EMI')}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                              isEmiSelected
                                ? 'border-[#C1571F] bg-[#FFF4EC] ring-2 ring-[#C1571F]/30 shadow-xs'
                                : 'border-autumn-bark/15 bg-white/60 hover:bg-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C1571F] block">
                              Smart EMI — 0% Interest
                            </span>
                            <span className="font-outfit text-base font-black text-[#C1571F] block mt-0.5">
                              Pay ₹{emiPlan.emi1Amount.toLocaleString('en-IN')} today
                            </span>
                            <span className="text-[10px] text-autumn-bark/65 block">
                              {emiPlan.numEmis} monthly installments
                            </span>
                          </button>
                        </div>

                        {emiPlan.isSandboxOverride && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 mr-1">
                              Test Split:
                            </span>
                            {(emiPlan.supportedEmiCounts || [2, 3, 4, 6]).map((cnt) => (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => {
                                  setSandboxEmiCount(cnt);
                                  setPaymentMode('EMI');
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                                  isEmiSelected && Number(emiPlan.numEmis) === cnt
                                    ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                                    : 'bg-amber-50 text-amber-900 border-amber-300/80 hover:bg-amber-100'
                                }`}
                              >
                                {cnt} EMIs
                              </button>
                            ))}
                          </div>
                        )}

                        {isEmiSelected && (
                          <div className="rounded-xl border border-[#C1571F]/25 bg-white p-4 space-y-3 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1A18]">
                                Installment Schedule ({emiPlan.numEmis} EMIs · 0% Interest)
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                0% Interest
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {emiPlan.installments.map((inst) => (
                                <div
                                  key={inst.installmentNumber}
                                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs border ${
                                    inst.isDueToday
                                      ? 'bg-[#FFF4EC] border-[#C1571F]/30 font-bold text-[#1A1A18]'
                                      : 'bg-[#FAF8F5] border-autumn-bark/10 text-autumn-bark/80'
                                  }`}
                                >
                                  <div>
                                    <span className="font-bold">EMI {inst.installmentNumber}</span>
                                    <span className="text-[10px] ml-2 text-autumn-bark/60">
                                      {inst.isDueToday ? 'Due Today' : `Due ${inst.dueDateFormatted}`}
                                    </span>
                                  </div>
                                  <span className={inst.isDueToday ? 'text-[#C1571F] font-black' : 'font-bold'}>
                                    ₹{inst.amount.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <p className="text-[10px] leading-relaxed text-[#52524E] bg-[#FAF8F5] border border-autumn-bark/10 rounded-lg p-2.5">
                              At any point, cancellation charges apply on the total trek fee per our Cancellation &amp; Refund Policy. Remaining installments must be cleared by their due date (final EMI 10 days prior for Kerala/Karnataka, 15 days prior for Himalayan/International).
                            </p>
                          </div>
                        )}
                      </>
                    ) : resolvedBatchForEmi ? (
                      <div className="rounded-lg border border-autumn-bark/15 bg-white/70 px-3 py-2 text-[11px] text-autumn-bark/75 font-medium">
                        {emiPlan.reason}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* 6. SOCIAL MEDIA COMMUNITY FEED */}
      {featureFlags.enableSocialFeeds && (
        <section id="community" className="relative border-t border-autumn-bark/10 bg-[#F3ECDD] py-24 px-6 md:px-12">
          <div className="mx-auto max-w-7xl font-sans">
          
          {/* Instagram Feed Section */}
          <div className="space-y-12">
            <div className="text-center">
              <span className="font-outfit text-xs font-bold tracking-widest uppercase text-autumn-maple">
                Community Vibes
              </span>
              <h2 className="mt-3 font-outfit text-3xl font-black tracking-tight text-autumn-bark sm:text-4xl">
                Catch the Vibe on Instagram
              </h2>
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <a 
                  href="https://instagram.com/bootpaths" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-autumn-maple font-outfit text-lg font-bold hover:underline"
                >
                  <Instagram className="h-5 w-5" />
                  @bootpaths
                  <ExternalLink className="h-3.5 w-3.5 text-autumn-bark/50" />
                </a>
                <a 
                  href="https://instagram.com/bootpaths" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C1571F] text-[#F3ECDD] font-outfit text-xs font-bold uppercase tracking-wider hover:bg-[#a44717] transition-colors"
                >
                  Follow @bootpaths
                </a>
              </div>
            </div>

            {/* Instagram Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
              {(socialFeeds.filter(item => item.type === 'instagram').length > 0 
                ? socialFeeds.filter(item => item.type === 'instagram')
                : DEFAULT_INSTAGRAM_POSTS
              ).map((post) => (
                <a 
                  key={post.id}
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative block aspect-square overflow-hidden rounded-2xl bg-autumn-mist border border-autumn-bark/10 cursor-pointer shadow-md hover:shadow-lg transition-all duration-300"
                >
                  {post.thumbnailUrl || post.imageUrl ? (
                    <img 
                      src={post.thumbnailUrl || post.imageUrl} 
                      alt={post.title} 
                      className="h-full w-full object-cover object-center transition-transform duration-505 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#3A2A1E] to-[#C1571F] flex flex-col items-center justify-center gap-3 p-4 transition-all duration-505 group-hover:scale-105">
                      <div className="w-16 h-16 rounded-full overflow-hidden bg-[#2A1D14] flex items-center justify-center shadow-lg border border-[#C1571F]/30">
                        <img 
                          src="/logo.png" 
                          alt="BOOTpaths Logo" 
                          className="w-full h-full object-cover scale-105" 
                        />
                      </div>
                      <span className="font-outfit text-sm font-extrabold tracking-tight text-[#F3ECDD]">
                        BOOT<span className="text-[#C1571F]">paths</span>
                      </span>
                    </div>
                  )}
                  {/* Grid Overlay on Hover */}
                  <div className="absolute inset-0 bg-[#3A2A1E]/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex flex-col items-center justify-center p-6 text-center z-10 gap-3">
                    <Instagram className="h-8 w-8 text-[#C1571F]" />
                    <h4 className="font-outfit text-sm font-extrabold text-[#F3ECDD] leading-snug">
                      {post.title}
                    </h4>
                    <div className="flex items-center gap-4 text-xs font-bold text-[#F3ECDD]/80">
                      <span>♥ {post.likes || '1.1k'}</span>
                      <span>💬 {post.comments || '24'}</span>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[#C1571F] bg-[#F3ECDD] px-3 py-1 rounded-full mt-2">
                      View Post
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* YouTube Section */}
          <div className="mt-24 space-y-12 pt-24 border-t border-autumn-bark/10">
            <div className="text-center">
              <span className="font-outfit text-xs font-bold tracking-widest uppercase text-autumn-maple">
                Trail Stories
              </span>
              <h2 className="mt-3 font-outfit text-3xl font-black tracking-tight text-autumn-bark sm:text-4xl">
                Trail Stories on YouTube
              </h2>
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <a 
                  href="https://youtube.com/@BOOTpaths2025" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-autumn-maple font-outfit text-lg font-bold hover:underline"
                >
                  <YoutubeIcon className="h-5 w-5 text-red-600" />
                  @BOOTpaths2025
                  <ExternalLink className="h-3.5 w-3.5 text-autumn-bark/50" />
                </a>
                <a 
                  href="https://youtube.com/@BOOTpaths2025?sub_confirmation=1" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-600 text-white font-outfit text-xs font-bold uppercase tracking-wider hover:bg-red-700 transition-colors"
                >
                  Subscribe @BOOTpaths2025
                </a>
              </div>
            </div>

            {/* YouTube Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
              {(socialFeeds.filter(item => item.type === 'youtube').length > 0 
                ? socialFeeds.filter(item => item.type === 'youtube')
                : DEFAULT_YOUTUBE_POSTS
              ).map((video) => (
                <a 
                  key={video.id}
                  href={video.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative block overflow-hidden rounded-2xl bg-autumn-mist border border-autumn-bark/10 cursor-pointer shadow-md hover:shadow-lg transition-all duration-300"
                >
                  <div className="aspect-video relative overflow-hidden">
                    {video.thumbnailUrl || video.imageUrl ? (
                      <img 
                        src={video.thumbnailUrl || video.imageUrl} 
                        alt={video.title} 
                        className="h-full w-full object-cover object-center transition-transform duration-505 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#3A2A1E] to-[#C1571F] flex flex-col items-center justify-center gap-3 p-4 transition-all duration-505 group-hover:scale-105">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-[#2A1D14] flex items-center justify-center shadow-lg border border-[#C1571F]/30">
                          <img 
                            src="/logo.png" 
                            alt="BOOTpaths Logo" 
                            className="w-full h-full object-cover scale-105" 
                          />
                        </div>
                        <span className="font-outfit text-xs font-extrabold tracking-tight text-[#F3ECDD]">
                          BOOT<span className="text-[#C1571F]">paths</span>
                        </span>
                      </div>
                    )}
                    {/* Play Button Overlay */}
                    <div className="absolute inset-0 bg-[#3A2A1E]/30 flex items-center justify-center group-hover:bg-[#3A2A1E]/60 transition-all duration-300">
                      <div className="h-14 w-14 rounded-full bg-[#F3ECDD] text-[#C1571F] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <svg className="h-6 w-6 fill-current translate-x-0.5" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-autumn-mist">
                    <h4 className="font-outfit text-sm font-extrabold text-autumn-bark line-clamp-2 leading-snug group-hover:text-autumn-maple transition-colors">
                      {video.title}
                    </h4>
                    <span className="inline-flex items-center gap-1 mt-3 text-[10px] font-bold text-autumn-bark/50 uppercase tracking-widest">
                      <YoutubeIcon className="h-3.5 w-3.5 text-red-600" />
                      Watch on YouTube
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Decathlon Partner Spotlight */}
          <div className="mt-24 rounded-xl border border-autumn-bark/10 bg-[#EFE8D6]/20 p-8 text-center max-w-4xl mx-auto backdrop-blur-sm">
            <div className="flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-12">
              <div className="font-outfit text-2xl font-black uppercase tracking-wider text-autumn-bark/80">
                BOOT<span className="text-autumn-maple">paths</span>
              </div>
              <div className="h-px w-12 bg-stone-800 sm:h-8 sm:w-px"></div>
              <div className="flex items-center gap-2 font-outfit text-lg font-bold tracking-widest text-autumn-bark/70 uppercase">
                <span>Trekking Partner</span>
                <span className="px-2 py-0.5 bg-autumn-maple text-[#F3ECDD] text-xxs font-extrabold rounded">DECATHLON</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-autumn-bark/50 leading-relaxed max-w-2xl mx-auto">
              Our trekkers enjoy access to exclusive trail gears and product tests at local Decathlon centers. Join our weekend workshops for trail hacks, map reading, and hiking pack essentials.
            </p>
          </div>

        </div>
      </section>
      )}

      <LeadCareers 
        isCareersEnabled={isCareersEnabled}
      />

      {featureFlags.enableCommunityBlogs && (
        <BlogSection 
          blogs={blogs} 
          treks={treks}
          user={user} 
          onShareStory={(initialTrek) => handleOpenShareStory(initialTrek)}
          onSelectBlog={handleSelectBlogStory}
        />
      )}

      {/* FOOTER */}
      <Footer onOpenPolicy={setActivePolicy} isCareersEnabled={isCareersEnabled} />

      {/* TERMS OF SERVICE MODAL OVERLAY */}
      {isTermsModalOpen && (
        <TermsOfService 
          onClose={() => setIsTermsModalOpen(false)} 
          isFullPage={false} 
        />
      )}

      {/* RAZORPAY SECURE PAYMENT PORTAL SIMULATOR MODAL */}
      {isRazorpayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-autumn-mist/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          
          <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-autumn-bark/10 bg-[#EFE8D6] shadow-2xl animate-in zoom-in-95 duration-250">
            
            {/* Razorpay Top Banner */}
            <div className="bg-autumn-mist p-6 flex justify-between items-center border-b border-autumn-bark/10">
              <div className="flex items-center gap-3">
                <img 
                  src="/logo.png" 
                  alt="BOOTpaths" 
                  className="h-8 w-auto object-contain"
                />
                <div>
                  <span className="block text-[8px] text-autumn-bark/50 tracking-wider uppercase font-bold mt-0.5">RAZORPAY SECURE API</span>
                </div>
              </div>
              <button 
                onClick={() => { setIsProcessingPayment(false); setIsRazorpayModalOpen(false); }}
                className="h-8 w-8 rounded-full bg-[#EFE8D6] flex items-center justify-center text-autumn-bark/70 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Simulated Payment content */}
            {!paymentSuccess ? (
              <div className="p-6">
                {isProcessingPayment ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-4 text-center">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-autumn-bark/10 border-t-emerald-500"></div>
                    <div>
                      <h4 className="text-sm font-bold text-autumn-bark/80 uppercase tracking-widest">Processing Transaction</h4>
                      <p className="text-xxs text-autumn-bark/50 mt-1">Please do not refresh or close this window.</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Bill summary */}
                    <div className="rounded-lg bg-stone-955 p-4 mb-6">
                      <span className="text-xxs uppercase tracking-wider text-autumn-bark/50 block">Secure Payment Request For</span>
                      <span className="text-xs font-bold text-autumn-bark/80 block mt-1">{selectedTrek ? (selectedTrek.title || selectedTrek.name) : ''}</span>
                      <span className="text-xxs text-autumn-bark5 mt-0.5 block">
                        Batch Date: {selectedDate && !isNaN(new Date(selectedDate).getTime()) ? new Date(selectedDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                      </span>
                      <span className="text-xxs text-autumn-bark5 block">Trekkers: {numTrekkers}</span>
                      
                      <div className="mt-4 pt-3 border-t border-autumn-bark/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-autumn-bark/70">
                          <span>Total Trek Fee</span>
                          <span className="font-bold">₹{finalPayablePrice.toLocaleString('en-IN')}</span>
                        </div>
                        {emiPlan.eligible && (
                          <div className="space-y-1.5 pt-1">
                            {emiPlan.isSandboxOverride && (
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  🧪 Test Mode EMI Override (≥ ₹12)
                                </span>
                                <div className="flex items-center gap-1">
                                  {(emiPlan.supportedEmiCounts || [2, 3, 4, 6]).map((cnt) => (
                                    <button
                                      key={cnt}
                                      type="button"
                                      onClick={() => {
                                        setSandboxEmiCount(cnt);
                                        setPaymentMode('EMI');
                                      }}
                                      className={`px-2 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                        isEmiSelected && Number(emiPlan.numEmis) === cnt
                                          ? 'bg-amber-600 text-white border-amber-700'
                                          : 'bg-amber-50 text-amber-900 border-amber-300/80'
                                      }`}
                                    >
                                      {cnt} EMIs
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPaymentMode('FULL')}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                                  !isEmiSelected ? 'bg-[#C1571F] text-white border-[#C1571F]' : 'bg-white text-autumn-bark/70 border-autumn-bark/15'
                                }`}
                              >
                                Full (₹{finalPayablePrice.toLocaleString('en-IN')})
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaymentMode('EMI')}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                                  isEmiSelected ? 'bg-[#C1571F] text-white border-[#C1571F]' : 'bg-white text-autumn-bark/70 border-autumn-bark/15'
                                }`}
                              >
                                EMI 1 (₹{emiPlan.emi1Amount.toLocaleString('en-IN')})
                              </button>
                            </div>
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xxs text-autumn-bark/70 font-bold uppercase">
                            {isEmiSelected ? `Pay EMI 1 Today (${emiPlan.numEmis} EMIs)` : 'Payable Amount'}
                          </span>
                          <span className="font-outfit text-xl font-black text-autumn-maple">
                            ₹{payableNowAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Payer details review */}
                    <div className="text-xxs text-autumn-bark/50 space-y-1 mb-6 border-b border-autumn-bark/10 pb-4">
                      <div><span className="font-bold text-autumn-bark/70">Payer Name:</span> {name}</div>
                      <div><span className="font-bold text-autumn-bark/70">Email:</span> {email}</div>
                      <div><span className="font-bold text-autumn-bark/70">Phone:</span> {phone}</div>
                    </div>

                    {/* Pay Button */}
                    <button
                      onClick={handleProceedToPay}
                      disabled={isReservationBlocked || isVerifyingBatch}
                      className={`w-full flex h-11 items-center justify-center gap-2 rounded font-outfit text-xs font-bold uppercase tracking-widest transition-colors ${
                        isReservationBlocked
                          ? 'bg-stone-300 text-stone-600 cursor-not-allowed'
                          : 'bg-autumn-maple text-[#F3ECDD] hover:bg-[#a44717] cursor-pointer disabled:opacity-60'
                      }`}
                    >
                      {isVerifyingBatch
                        ? 'VERIFYING SLOTS...'
                        : isReservationBlocked
                        ? 'BATCH SOLD OUT'
                        : isEmiSelected
                        ? `PAY EMI 1 (₹${emiPlan.emi1Amount.toLocaleString('en-IN')}) & RESERVE SEAT →`
                        : `PROCEED TO PAY ₹${payableNowAmount.toLocaleString('en-IN')}`}
                    </button>

                    {/* Direct Fallback Link */}
                    {!isReservationBlocked && (
                      <div className="mt-4 text-center">
                        <span className="text-xxs text-autumn-bark/40 block mb-2">— OR USE BACKUP DIRECT LINK —</span>
                        <a
                          href={`https://razorpay.me/@bootpaths?amount=${payableNowAmount}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex w-full h-11 items-center justify-center rounded border border-[#C1571F] text-[#C1571F] font-outfit text-xs font-bold uppercase tracking-wider transition-colors hover:bg-[#C1571F] hover:text-[#3A2A1E]"
                        >
                          🔗 Pay Direct via Razorpay.me ↗
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Success screen state */
              <div className="p-8 text-center animate-in fade-in duration-300">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-autumn-maple/10 text-autumn-maple mb-6">
                  <CheckCircle2 className="h-8 w-8 stroke-[2.5]" />
                </div>
                
                <h3 className="font-outfit text-xl font-black text-autumn-bark uppercase tracking-wide">
                  Trek Booked Successfully!
                </h3>
                <p className="text-xxs text-autumn-bark/70 mt-2">
                  Booking ID: <span className="font-mono font-bold text-autumn-maple uppercase">{confirmedBookingId || 'CONFIRMED'}</span>
                </p>

                <div className="rounded-lg bg-stone-955 p-4 my-6 text-left space-y-2">
                  <div className="text-xxs text-autumn-bark/70"><span className="font-bold text-autumn-bark/80">Destination:</span> {confirmedPaymentSummary?.trekTitle || (selectedTrek ? (selectedTrek.title || selectedTrek.name) : '')}</div>
                  <div className="text-xxs text-autumn-bark/70">
                    <span className="font-bold text-autumn-bark/80">Date:</span> {(() => {
                      const dVal = confirmedPaymentSummary?.batchDate || selectedDate;
                      return dVal && !isNaN(new Date(dVal).getTime()) ? new Date(dVal).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : (dVal || '');
                    })()}
                  </div>
                  <div className="text-xxs text-autumn-bark/70"><span className="font-bold text-autumn-bark/80">Trekkers:</span> {confirmedPaymentSummary?.trekkers || numTrekkers}</div>
                  <div className="text-xxs text-autumn-bark/70"><span className="font-bold text-autumn-bark/80">Payment Plan:</span> {confirmedPaymentSummary?.paymentPlan || 'FULL'}</div>
                  <div className="text-xxs text-autumn-bark/70"><span className="font-bold text-autumn-bark/80">Amount Paid Now:</span> ₹{Number(confirmedPaymentSummary?.amountPaid ?? payableNowAmount).toLocaleString('en-IN')}</div>
                  {confirmedPaymentSummary && confirmedPaymentSummary.balanceDue > 0 && (
                    <div className="text-xxs text-[#C1571F] font-bold">
                      Remaining Balance: ₹{confirmedPaymentSummary.balanceDue.toLocaleString('en-IN')}
                      {confirmedPaymentSummary.nextInstallment ? ` (Next EMI due ${confirmedPaymentSummary.nextInstallment.dueDateFormatted})` : ''}
                    </div>
                  )}
                </div>

                <div className="text-xxs text-autumn-bark5 bg-[#EFE8D6]/50 p-3.5 rounded border border-autumn-bark/10 leading-relaxed mb-6">
                  📢 <span className="font-bold text-autumn-bark/70">Next Steps:</span> A confirmation summary and Decathlon prep list have been dispatched to your email & WhatsApp. Our mountaineering crew will contact you shortly for details.
                </div>

                <button
                  onClick={handleCloseSuccess}
                  className="w-full flex h-11 items-center justify-center rounded bg-stone-955 border border-autumn-bark/10 text-autumn-bark/80 font-outfit text-xs font-bold uppercase tracking-wider transition-colors hover:bg-[#EFE8D6] hover:text-white"
                >
                  Close & Back to Site
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* CONDITIONAL TREK DETAILS & ITINERARY MODAL */}
      {detailedTrek && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-autumn-maple/20 bg-autumn-mist text-autumn-bark shadow-2xl animate-in zoom-in-95 duration-300 max-h-[85vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#EFE8D6] p-5 flex justify-between items-center border-b border-autumn-bark/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-autumn-maple/10 flex items-center justify-center text-autumn-maple">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-outfit text-base font-bold uppercase tracking-wider text-autumn-bark">
                    {detailedTrek.title}
                  </h3>
                  <span className="text-[10px] uppercase tracking-widest text-[#6E7042] font-semibold">
                    Expedition Details & Itinerary
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setDetailedTrek(null)}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-autumn-bark/10 text-autumn-bark/60 hover:text-autumn-bark transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm leading-relaxed">
              
              {/* Quick Specs */}
              <div className="grid grid-cols-2 gap-4 bg-[#EFE8D6]/40 p-4 rounded-xl border border-autumn-bark/5">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-autumn-bark/50 tracking-wider">Duration</span>
                  <span className="font-outfit text-sm font-semibold text-autumn-bark">{detailedTrek.duration}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-autumn-bark/50 tracking-wider">Difficulty</span>
                  <span className="font-outfit text-sm font-semibold text-autumn-maple uppercase">{detailedTrek.difficulty}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-autumn-bark/50 tracking-wider">Altitude</span>
                  <span className="font-outfit text-sm font-semibold text-autumn-bark">{detailedTrek.altitude || 'N/A'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-autumn-bark/50 tracking-wider">Location</span>
                  <span className="font-outfit text-sm font-semibold text-autumn-bark">{detailedTrek.location || 'Western Ghats'}</span>
                </div>
              </div>

              {/* Day-by-Day Itinerary */}
              <div>
                <h4 className="font-outfit text-xs font-bold uppercase tracking-wider text-autumn-maple mb-3 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" /> Day-by-Day Plan
                </h4>
                <div className="space-y-4 border-l-2 border-[#6E7042]/20 pl-4 ml-2 animate-in fade-in duration-200">
                  <div className="relative">
                    <span className="absolute -left-[23px] top-1 h-3.5 w-3.5 rounded-full bg-[#6E7042] border-2 border-autumn-mist"></span>
                    <span className="font-outfit text-xs font-bold uppercase text-[#6E7042]">Day 1: Base Camp Ascent</span>
                    <p className="text-xs text-autumn-bark/80 mt-1">
                      Register with forest guards, ascend through shola forest patches and misty ridges to the wilderness base camp. Setup camp and enjoy a warm local dinner.
                    </p>
                  </div>
                  <div className="relative">
                    <span className="absolute -left-[23px] top-1 h-3.5 w-3.5 rounded-full bg-[#6E7042] border-2 border-autumn-mist"></span>
                    <span className="font-outfit text-xs font-bold uppercase text-[#6E7042]">Day 2: Peak Bid & Descent</span>
                    <p className="text-xs text-autumn-bark/80 mt-1">
                      Summit bid at sunrise to witness panoramic views above the clouds. Retrace steps back to the trailhead, collect ecotourism certifications, and depart.
                    </p>
                  </div>
                </div>

                {detailedTrek && detailedTrek.itineraryDocUrl && (
                  <a 
                    href={detailedTrek.itineraryDocUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 px-4 my-3 bg-autumn-bark/10 hover:bg-autumn-bark/20 text-autumn-bark font-semibold rounded-xl text-sm transition-colors border border-autumn-bark/20"
                  >
                    <span>📄</span> View / Download Full Itinerary (PDF / Doc) ↗
                  </a>
                )}
              </div>

              {/* Inclusions */}
              <div>
                <h4 className="font-outfit text-xs font-bold uppercase tracking-wider text-autumn-maple mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Inclusions
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {((detailedTrek && detailedTrek.inclusion) || []).map((inc, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-autumn-bark/90">
                      <Check className="h-4.5 w-4.5 text-autumn-maple shrink-0" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Packing List */}
              <div>
                <h4 className="font-outfit text-xs font-bold uppercase tracking-wider text-autumn-maple mb-2 flex items-center gap-1.5">
                  <Info className="h-4 w-4" /> Recommended Packing List
                </h4>
                <ul className="list-disc pl-5 text-xs text-autumn-bark/80 space-y-1">
                  <li>20L to 30L rugged backpack with rain cover</li>
                  <li>Trekking shoes with solid grip (Decathlon Quechua recommended)</li>
                  <li>Re-usable water bottle (minimum 2 Litres)</li>
                  <li>Rain poncho or windproof jacket for wet weather</li>
                  <li>Headlamp or lightweight torch (with spare batteries)</li>
                </ul>
              </div>

              {/* Trekker Stories from This Trail */}
              {detailedTrek && (
                <TrekStoriesSection
                  variant="trek"
                  trekId={detailedTrek.id}
                  trekName={detailedTrek.title || detailedTrek.name}
                  region={normalizeTrekRegion(detailedTrek)}
                  blogs={blogs}
                  onSelectBlog={(post) => {
                    setDetailedTrek(null);
                    handleSelectBlogStory(post);
                  }}
                  onShareStory={(initialTrek) => {
                    setDetailedTrek(null);
                    handleOpenShareStory(initialTrek);
                  }}
                />
              )}

            </div>

            {/* Modal Footer */}
            <div className="bg-[#EFE8D6]/40 p-5 border-t border-autumn-bark/10 flex gap-3 shrink-0">
              <button 
                onClick={() => setDetailedTrek(null)}
                className="flex-1 h-11 inline-flex items-center justify-center rounded-lg border border-autumn-bark/20 hover:bg-autumn-bark/5 text-autumn-bark/80 font-outfit text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Close Itinerary
              </button>
              {isTrekHiddenOrDraft(detailedTrek) ? (
                <div className="flex-1 h-11 px-3 inline-flex items-center justify-center rounded-lg bg-stone-100 border border-stone-300 text-stone-700 font-outfit text-[11px] font-bold text-center cursor-not-allowed">
                  Registrations Not Open Yet — Trail details available for preview only
                </div>
              ) : (
                <button 
                  onClick={() => {
                    const trek = detailedTrek;
                    setDetailedTrek(null);
                    handleBookNow(trek);
                  }}
                  className="flex-1 h-11 inline-flex items-center justify-center rounded-lg bg-[#EB5A0D] hover:bg-[#D44E08] text-white font-outfit text-xs font-extrabold uppercase tracking-wider transition-all duration-300 shadow-md cursor-pointer"
                >
                  Book This Trek
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* IN-PAGE INTERACTIVE TREK VIEWER OVERLAY MODAL */}
      <TrekViewerModal 
        isOpen={!!activePreviewTrek} 
        onClose={handleCloseTrekPreview} 
        trekTitle={activePreviewTrek?.title || activePreviewTrek?.name || "Expedition Details"} 
        trekUrl={activePreviewTrek?.previewUrl}
        isHidden={isTestOnlyTrek(activePreviewTrek) && checkIsAdminOrDevSession(user, userRole, currentUser) ? false : isTrekHiddenOrDraft(activePreviewTrek)}
        onOpenPolicy={(tab, category) => {
          setActivePolicyCategory(category || null);
          setActivePolicy(tab || 'refund');
        }}
        onOpenStorySubmit={(initialTrek) => {
          const trekData = activePreviewTrek || {};
          handleOpenShareStory({
            trekId: initialTrek?.trekId || trekData.id || trekData.slug || null,
            trekName: initialTrek?.trekName || trekData.title || trekData.name || 'General Trail Story',
            region: initialTrek?.region || normalizeTrekRegion(trekData),
          });
        }}
        onBookNow={(trekOrSlug) => {
          if (isTrekHiddenOrDraft(activePreviewTrek) && !(isTestOnlyTrek(activePreviewTrek) && checkIsAdminOrDevSession(user, userRole, currentUser))) return;
          const target = trekOrSlug || activePreviewTrek;
          handleCloseTrekPreview();
          handleBookNow(target);
        }}
      />

      {/* CONDITIONAL AUTHENTICATION MODAL COMPONENT */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(newUser) => {
          setUser(newUser);
          setUserRole(newUser.role);
          setContextUserRole(newUser.role);
          setName(newUser.name);
          setEmail(newUser.email);
          setIsAuthModalOpen(false);
          
          if (pendingAction && pendingAction.type === 'share_story') {
            executeAction(pendingAction);
            setPendingAction(null);
          } else if (newUser.role === 'developer') {
            window.location.hash = '#dev-ops';
          } else if (newUser.role === 'admin') {
            window.location.hash = '#admin';
          } else {
            if (pendingAction) {
              executeAction(pendingAction);
              setPendingAction(null);
            } else {
              setIsDashboardOpen(true);
            }
          }
        }}
      />

      {/* CUSTOMER PROFILE & BOOKING HISTORY DASHBOARD */}
      <UserDashboard 
        isOpen={isDashboardOpen}
        onClose={() => setIsDashboardOpen(false)}
        user={user}
        handleLogout={handleLogout}
        dashboardTab={dashboardTab}
        setDashboardTab={setDashboardTab}
        expeditionRecords={expeditionRecords}
        setExpeditionRecords={setExpeditionRecords}
        walletBalance={walletBalance}
        walletTransactions={walletTransactions}
        onConfirmCancellation={handleConfirmCancellation}
        onPayNextEmi={handlePayNextEmi}
        profileData={profileData}
        setProfileData={setProfileData}
        isSavingProfile={isSavingProfile}
        onSaveProfile={async (e) => {
          e.preventDefault();
          if (!user || !user.uid) return;
          setIsSavingProfile(true);
          try {
            const selectedHealth = profileData.healthAssessment || profileData.fitnessLevel || "Fit and prepared for high-altitude trek";
            const selectedHealthOther = profileData.healthOtherDetails?.trim() || "";
            const resolvedFitness = selectedHealth === "Other:" && selectedHealthOther
              ? `Other: ${selectedHealthOther}`
              : selectedHealth;

            const selectedIdType = profileData.idType || "Aadhaar Card";
            const rawIdInput = (profileData.idNumber !== undefined ? profileData.idNumber : (profileData.govtId || profileData.idCardNumber || "")).trim();
            const rawIdNum = rawIdInput.includes(":") ? rawIdInput.slice(rawIdInput.indexOf(":") + 1).trim() : rawIdInput;
            const maskedIdNum = maskGovtId(selectedIdType, rawIdNum);
            const formattedIdCard = `${selectedIdType}: ${maskedIdNum}`;
            const computedAge = computeAgeFromDob(profileData.dob, profileData.age);

            const profilePayload = {
              fullName: (profileData.fullName || user.name || '').trim(),
              email: (profileData.email || user.email || '').trim(),
              dob: (profileData.dob || '').trim(),
              age: Number(computedAge) || 0,
              gender: profileData.gender || '',
              whatsapp: (profileData.whatsapp || profileData.mobile || '').trim(),
              mobile: (profileData.whatsapp || profileData.mobile || '').trim(),
              hometown: (profileData.hometown || '').trim(),
              dietary: profileData.dietary || 'Standard Veg',
              healthAssessment: selectedHealth,
              healthOtherDetails: selectedHealthOther,
              fitnessLevel: resolvedFitness,
              idType: selectedIdType,
              govtId: maskedIdNum,
              idNumber: maskedIdNum,
              idCardNumber: formattedIdCard,
              emergencyName: (profileData.emergencyName || profileData.emergencyContact || '').trim(),
              emergencyContact: (profileData.emergencyName || profileData.emergencyContact || '').trim(),
              emergencyPhone: (profileData.emergencyPhone || '').trim(),
              isProfileComplete: Boolean(
                (profileData.fullName || user.name)?.trim() &&
                (profileData.dob || computedAge) &&
                Number(computedAge) >= 10 &&
                profileData.gender &&
                (profileData.whatsapp || profileData.mobile)?.trim() &&
                profileData.hometown?.trim() &&
                profileData.dietary &&
                selectedHealth &&
                (selectedHealth !== "Other:" || selectedHealthOther) &&
                maskedIdNum &&
                (profileData.emergencyName || profileData.emergencyContact)?.trim() &&
                profileData.emergencyPhone?.trim()
              ),
              updatedAt: new Date().toISOString()
            };

            await setDoc(doc(db, 'users', user.uid), {
              ...profilePayload,
              profile: profilePayload,
              name: profilePayload.fullName || user.name
            }, { merge: true });

            try {
              localStorage.setItem("bootpaths_hiker_profile", JSON.stringify(profilePayload));
              if (rawIdNum && !isMasked(rawIdNum)) {
                sessionStorage.setItem("bootpaths_hiker_raw_id", JSON.stringify({
                  idType: selectedIdType,
                  idNumber: rawIdNum
                }));
              }
            } catch (cacheErr) {
              console.warn("Could not cache profile in localStorage:", cacheErr);
            }

            setProfileData(prev => ({ ...prev, ...profilePayload }));

            try {
              const unmaskedForSheets = rawIdNum && !isMasked(rawIdNum) ? rawIdNum : maskedIdNum;
              await fetch("https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec", {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "HIKER_PROFILE",
                  timestamp: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
                  userId: user.uid,
                  fullName: profilePayload.fullName,
                  email: profilePayload.email,
                  dob: profilePayload.dob,
                  age: profilePayload.age,
                  gender: profilePayload.gender,
                  whatsapp: profilePayload.whatsapp,
                  hometown: profilePayload.hometown,
                  dietary: profilePayload.dietary,
                  healthAssessment: resolvedFitness,
                  fitnessLevel: resolvedFitness,
                  idType: selectedIdType,
                  govtId: unmaskedForSheets,
                  idNumber: unmaskedForSheets ? `'${unmaskedForSheets}` : "N/A",
                  idCardNumber: `${selectedIdType}: ${unmaskedForSheets}`,
                  emergencyName: profilePayload.emergencyName,
                  emergencyPhone: profilePayload.emergencyPhone
                })
              });
            } catch (sheetErr) {
              console.warn('Google Sheets hiker registry webhook notice:', sheetErr);
            }
          } catch (err) {
            console.error('Profile save error:', err);
          } finally {
            setIsSavingProfile(false);
          }
        }}
      />

      {/* LEGAL POLICY MODAL OVERLAY */}
      <LegalPolicyModal
        isOpen={Boolean(activePolicy)}
        onClose={() => { setActivePolicy(null); setActivePolicyCategory(null); }}
        policy={activePolicy}
        activePolicy={activePolicy}
        defaultRefundCategory={activePolicyCategory || 'kerala'}
      />

      {/* TREKKER STORY SUBMISSION MODAL */}
      <StorySubmitModal
        isOpen={storyModalState.isOpen}
        onClose={() => setStoryModalState({ isOpen: false, initialTrek: null, editingBlog: null, forceOfficial: false })}
        user={user}
        isAdmin={isAdminSession}
        treks={treks}
        initialTrek={storyModalState.initialTrek}
        editingBlog={storyModalState.editingBlog}
        forceOfficial={storyModalState.forceOfficial}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSuccessToast={showStoryToast}
      />

      {/* STORY CONFIRMATION TOAST */}
      {storyToast && (
        <div className="fixed bottom-6 right-6 z-[110] max-w-sm rounded-2xl bg-emerald-700 text-white px-5 py-3.5 shadow-2xl border border-emerald-500/40 text-xs font-bold leading-relaxed animate-in fade-in slide-in-from-bottom-4">
          {storyToast}
        </div>
      )}

      {/* DEVELOPER INDICATOR BANNER */}
      {devBanner}

    </div>
  );
}
