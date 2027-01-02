/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { auth, db, storage } from '../config/firebase';
import { doc, getDoc, updateDoc, setDoc, deleteDoc, collection, addDoc, serverTimestamp, onSnapshot, getDocs, runTransaction } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { CURATED_TREKS, canonicalTreksSeedList } from '../data/curatedTreks';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  X, 
  Check, 
  LogOut, 
  KeyRound, 
  ShieldAlert, 
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon, 
  Sparkles, 
  Calendar, 
  MapPin, 
  Mountain, 
  Tag, 
  AlertTriangle,
  Lock,
  Mail,
  Search,
  CheckCircle2,
  CheckCircle,
  XCircle,
  Eye,
  Upload,
  Phone,
  Compass,
  BookOpen,
  Download,
  Users,
  DollarSign,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { maskGovtId, maskGovtIdCard, isTrekCompleted, computeAgeFromDob, normalizeBatches, formatBookingDateTime, normalizeTrekSubsiteUrls, normalizeTrekSubsitePath, isTestOnlyTrek, buildSandboxTestBatches, derivePackagePricingFromBatches } from '../utils/trekHelpers';
import StorySubmitModal from './StorySubmitModal';
import {
  formatBlogDate,
  getBlogAuthorRole,
  getBlogCoverUrl,
  getBlogExcerpt,
  isBlogApproved,
} from '../utils/blogHelpers';

const BADGE_OPTIONS = [
  { label: 'FILLING FAST!', color: 'bg-autumn-rhodo/20 text-autumn-rhodo border-autumn-rhodo/40' },
  { label: 'PREMIUM TRAIL', color: 'bg-autumn-amber/20 text-autumn-amber border-autumn-amber/40' },
  { label: 'LIMITED SLOTS', color: 'bg-autumn-maple/20 text-autumn-maple border-autumn-maple/40' },
  { label: 'SOLD OUT', color: 'bg-stone-500/20 text-stone-400 border-stone-500/40' },
];

const INCLUSION_OPTIONS = [
  'Quechua Gear',
  'Forest Permits',
  'Certified Lead',
  'Meals Included',
  'Wilderness First Aid',
  'Tents & Sleeping Bags',
  'Wildlife Warden Permit'
];

export default function AdminConsole({ 
  user,
  treks, 
  setTreks, 
  blogs = [], 
  setBlogs, 
  isCareersEnabled, 
  leadApplications = [], 
  setLeadApplications, 
  onReturnToSite,
  onOpenSandboxPreview,
  expeditionViews = []
}) {
  const { featureFlags, userRole, currentUser, authLoading } = useAuth();
  
  const hasSessionAuth = typeof window !== 'undefined' && (
    sessionStorage.getItem('isAdmin') === 'true' || 
    sessionStorage.getItem('isDevOps') === 'true' || 
    sessionStorage.getItem('dev_bypass') === 'true' ||
    localStorage.getItem('bootpaths_admin_active') === 'true' ||
    localStorage.getItem('isAdmin') === 'true'
  );

  const isWhitelistedUser = 
    currentUser?.email?.toLowerCase() === 'vzentura2026@gmail.com' || 
    currentUser?.email?.toLowerCase() === 'admin@bootpaths.com' ||
    user?.email?.toLowerCase() === 'vzentura2026@gmail.com' ||
    user?.email?.toLowerCase() === 'admin@bootpaths.com';

  // Session State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => Boolean(hasSessionAuth || isWhitelistedUser));
  const [authReady, setAuthReady] = useState(() => Boolean(hasSessionAuth || isWhitelistedUser));
  const [isAuthorized, setIsAuthorized] = useState(() => Boolean(hasSessionAuth || isWhitelistedUser));
  const [authView, setAuthView] = useState('login'); // 'login' | 'forgot_password'
  
  // Auth Form State
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // CRUD State
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLaunchingSandbox, setIsLaunchingSandbox] = useState(false);
  // Sub-Website Dynamic Photo Gallery Management
  const [isDynamicGalleryEnabled, setIsDynamicGalleryEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('bootpaths_feature_flags');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.dynamicPhotoGallery !== undefined) return !!parsed.dynamicPhotoGallery;
        }
      } catch (e) {}
    }
    return true;
  });

  // Trek Banner Image Upload & Compression State
  const [isBannerDragOver, setIsBannerDragOver] = useState(false);
  const [isCompressingBanner, setIsCompressingBanner] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const bannerFileInputRef = useRef(null);

  const estimateDataUrlBytes = (dataUrl) => {
    if (!dataUrl || typeof dataUrl !== 'string') return 0;
    const commaIdx = dataUrl.indexOf(',');
    const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    return Math.ceil((b64.length * 3) / 4);
  };

  // Adaptive HTML5 canvas JPEG compressor enforcing strict byte budgets
  const compressFileToBudget = (file, { maxWidth = 900, initialQuality = 0.62, maxBytes = 120 * 1024 }) =>
    new Promise((resolve, reject) => {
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

          for (let attempt = 0; attempt < 8; attempt++) {
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(240, width);
            canvas.height = Math.max(160, height);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            result = canvas.toDataURL('image/jpeg', quality);
            if (estimateDataUrlBytes(result) <= maxBytes) {
              break;
            }
            if (quality > 0.30) {
              quality = Math.max(0.26, Number((quality - 0.1).toFixed(2)));
            } else {
              width = Math.round(width * 0.78);
              height = Math.round(height * 0.78);
            }
          }

          resolve({ dataUrl: result, bytes: estimateDataUrlBytes(result) });
        };
        img.onerror = () => reject(new Error('Could not decode image file.'));
        img.src = ev.target.result;
      };
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });

  // Auto-compress banner image (max 900px, 0.62 quality, hard cap <= 120 KB)
  const compressBannerImage = async (file) => {
    if (!file || !file.type || !file.type.startsWith('image/')) return;
    setIsCompressingBanner(true);
    try {
      const { dataUrl, bytes } = await compressFileToBudget(file, {
        maxWidth: 900,
        initialQuality: 0.62,
        maxBytes: 120 * 1024,
      });
      if (bytes > 120 * 1024) {
        alert(`Banner image compressed to ${Math.round(bytes / 1024)} KB (above 120 KB cap). Consider using a static /treks/... image path for best performance.`);
      }
      setFormData(prev => ({
        ...prev,
        image: dataUrl,
        imageUrl: dataUrl,
        bannerImage: dataUrl,
        cardImage: dataUrl,
      }));
    } catch (err) {
      alert(err.message || 'Could not process image file.');
    } finally {
      setIsCompressingBanner(false);
    }
  };

  // Clipboard Paste listener while modal is open (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!isModalOpen) return;
    const handleGlobalPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            compressBannerImage(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [isModalOpen]);

  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');
  const [newGalleryCategory, setNewGalleryCategory] = useState('');
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [localGalleryCount, setLocalGalleryCount] = useState(8);
  const [localGalleryFolder, setLocalGalleryFolder] = useState('/treks/silent-valley/Assets/gallery/');
  const [localGalleryExt, setLocalGalleryExt] = useState('.jpg');
  const galleryFileInputRef = useRef(null);

  useEffect(() => {
    const flagsDocRef = doc(db, 'app_settings', 'feature_flags');
    const unsub = onSnapshot(flagsDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const enabled = data.dynamicPhotoGallery !== undefined ? !!data.dynamicPhotoGallery : true;
        setIsDynamicGalleryEnabled(enabled);
      }
    }, (err) => console.warn('Admin flags listener notice:', err));
    return () => unsub();
  }, []);

  const [editingTrek, setEditingTrek] = useState(null);
  const [deleteConfirmTrek, setDeleteConfirmTrek] = useState(null);
  const [activeTab, setActiveTab] = useState('inventory');
  const [viewingBlog, setViewingBlog] = useState(null);
  const [blogModFilter, setBlogModFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [editingStoryModal, setEditingStoryModal] = useState({
    isOpen: false,
    editingBlog: null,
    forceOfficial: false,
  });
  const [adminStoryToast, setAdminStoryToast] = useState('');

  // Blog Manager State
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCategory, setBlogCategory] = useState('Western Ghats');
  const [blogCoverUrl, setBlogCoverUrl] = useState('');
  const [blogImageOption, setBlogImageOption] = useState('url'); // 'url' | 'upload'
  const [blogAuthor, setBlogAuthor] = useState('');
  const [blogAuthorRole, setBlogAuthorRole] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogFormError, setBlogFormError] = useState('');
  const [blogIsSubmitting, setBlogIsSubmitting] = useState(false);
  const [blogIsDragOver, setBlogIsDragOver] = useState(false);
  const blogFileInputRef = useRef(null);

  const resetBlogForm = () => {
    setBlogTitle('');
    setBlogCategory('Western Ghats');
    setBlogCoverUrl('');
    setBlogImageOption('url');
    setBlogAuthor('');
    setBlogAuthorRole('');
    setBlogContent('');
    setBlogFormError('');
    setBlogIsSubmitting(false);
  };

  // Social Feeds State & Effects
  const [socialFeeds, setSocialFeeds] = useState([]);
  const [socialType, setSocialType] = useState('instagram'); // 'instagram' | 'youtube'
  const [socialTitle, setSocialTitle] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [socialThumbnailUrl, setSocialThumbnailUrl] = useState('');
  const [socialDragOver, setSocialDragOver] = useState(false);
  const [isSavingFeed, setIsSavingFeed] = useState(false);
  const [feedError, setFeedError] = useState('');

  useEffect(() => {
    if (!isAdminLoggedIn) return;
    const unsub = onSnapshot(collection(db, 'socialFeeds'), (snapshot) => {
      const docs = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      docs.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
      setSocialFeeds(docs);
    }, (err) => {
      if (!import.meta.env.PROD) {
        console.warn('socialFeeds snapshot error:', err);
      }
    });
    return () => unsub();
  }, [isAdminLoggedIn]);

  // Bookings & Cancellations Management State
  const GOOGLE_SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";
  const [adminBookings, setAdminBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [showDemoBookings, setShowDemoBookings] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All'); // 'All' | 'Confirmed' | 'Pending' | 'Cancelled'
  const [bookingTrekFilter, setBookingTrekFilter] = useState('All');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  useEffect(() => {
    if (!isAdminLoggedIn && !isAuthorized) return;
    let isMounted = true;

    const getBookingTimeMs = (item) => {
      const val = item?.bookedAt || item?.createdAt || item?.updatedAt || item?.date || item?.batchDate;
      if (!val) return 0;
      if (typeof val?.toMillis === 'function') return val.toMillis();
      if (typeof val?.seconds === 'number') return val.seconds * 1000;
      const ms = new Date(val).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    };

    const fetchBookingsOnce = async () => {
      setBookingsLoading(true);
      setBookingsError('');
      try {
        const snapshot = await getDocs(collection(db, 'bookings'));
        if (!isMounted) return;
        const docs = [];
        snapshot.forEach((docSnap) => {
          docs.push({ id: docSnap.id, ...docSnap.data() });
        });
        docs.sort((a, b) => getBookingTimeMs(b) - getBookingTimeMs(a));
        setAdminBookings(docs);
      } catch (err) {
        console.error('Firestore bookings getDocs error:', err);
        if (isMounted) {
          setBookingsError(err?.message || 'Unable to fetch bookings from Firestore.');
        }
      } finally {
        if (isMounted) {
          setBookingsLoading(false);
        }
      }
    };

    fetchBookingsOnce();

    let unsub = () => {};
    try {
      unsub = onSnapshot(
        collection(db, 'bookings'),
        (snapshot) => {
          if (!isMounted) return;
          const docs = [];
          snapshot.forEach((docSnap) => {
            docs.push({ id: docSnap.id, ...docSnap.data() });
          });
          docs.sort((a, b) => getBookingTimeMs(b) - getBookingTimeMs(a));
          setAdminBookings(docs);
          setBookingsError('');
          setBookingsLoading(false);
        },
        (err) => {
          console.error('Firestore bookings onSnapshot error:', err);
          if (isMounted) {
            setBookingsError(err?.message || 'Real-time bookings listener failed.');
            setBookingsLoading(false);
          }
        }
      );
    } catch (err) {
      console.error('Failed to initialize bookings listener:', err);
      if (isMounted) {
        setBookingsError(err?.message || 'Failed to subscribe to bookings.');
        setBookingsLoading(false);
      }
    }

    return () => {
      isMounted = false;
      unsub();
    };
  }, [isAdminLoggedIn, isAuthorized]);

  const [isPurgingDemo, setIsPurgingDemo] = useState(false);

  const DEMO_EMAILS = [
    'anand.varma@gmail.com',
    'meera.nair@outlook.com',
    'rohan.sharma@techcorp.in',
    'deepa.krishnan@yahoo.com',
    'deepa.k@yahoo.com'
  ];

  const isDemoBooking = (booking) => {
    if (!booking) return false;
    if (booking.isMock === true) return true;
    const pId = (booking.paymentId || '').toLowerCase();
    if (
      pId.includes('pay_demo') ||
      pId === 'test' ||
      pId.startsWith('test_') ||
      pId.startsWith('pay_p849') ||
      pId.startsWith('pay_m392') ||
      pId.startsWith('pay_r774') ||
      pId.startsWith('pay_d519')
    ) {
      return true;
    }
    const email = (booking.userEmail || booking.email || '').toLowerCase().trim();
    if (DEMO_EMAILS.some(demoEmail => email === demoEmail || email.includes(demoEmail))) {
      return true;
    }
    return false;
  };

  // Display genuine bookings (including live and rzp_test_ Razorpay checkouts) unless showDemoBookings is toggled
  const displayBookings = showDemoBookings
    ? adminBookings
    : adminBookings.filter(b => !isDemoBooking(b));

  const handlePurgeDemoBookings = async () => {
    if (!window.confirm('Purge all demo and mock bookings from Firestore? This will permanently delete test reservation records.')) return;
    
    setIsPurgingDemo(true);
    let purgedCount = 0;
    try {
      const demoList = adminBookings.filter(isDemoBooking);
      for (const item of demoList) {
        if (item.id) {
          try {
            await deleteDoc(doc(db, 'bookings', item.id));
            purgedCount++;
          } catch (err) {
            console.warn('Failed deleting demo booking document:', item.id, err);
          }
        }
      }
      setAdminBookings(prev => prev.filter(b => !isDemoBooking(b)));
      alert(`Purged ${purgedCount} demo booking records from the database.`);
    } catch (err) {
      console.error('Purge demo bookings error:', err);
      alert(`Notice: ${err.message}`);
    } finally {
      setIsPurgingDemo(false);
    }
  };

  // KPI Calculations
  const confirmedBookingsCount = displayBookings.filter(b => (b.status || '').toLowerCase() === 'confirmed').length;
  const totalTrekkersCount = displayBookings
    .filter(b => (b.status || '').toLowerCase() !== 'cancelled')
    .reduce((sum, b) => sum + Number(b.trekkers || b.trekkersCount || b.headcount || 1), 0);
  const cancelledBookingsCount = displayBookings.filter(b => (b.status || '').toLowerCase() === 'cancelled').length;
  const totalRevenueAmount = displayBookings
    .filter(b => (b.status || '').toLowerCase() === 'confirmed')
    .reduce((sum, b) => sum + Number(b.price || b.totalPrice || 0), 0);

  // Filtered Bookings List
  const filteredBookings = displayBookings.filter(b => {
    const status = (b.status || 'Confirmed').toLowerCase();
    if (bookingStatusFilter !== 'All') {
      if (bookingStatusFilter.toLowerCase() !== status) return false;
    }

    if (bookingTrekFilter !== 'All') {
      const title = (b.title || b.trekTitle || b.trekName || '').toLowerCase();
      if (!title.includes(bookingTrekFilter.toLowerCase())) return false;
    }

    if (bookingSearchQuery.trim()) {
      const q = bookingSearchQuery.trim().toLowerCase();
      const name = (b.userName || b.name || b.leadTrekker || '').toLowerCase();
      const email = (b.userEmail || b.email || '').toLowerCase();
      const phone = (b.userPhone || b.phone || b.whatsapp || '').toLowerCase();
      const id = (b.id || b.bookingId || b.displayId || '').toLowerCase();
      const trek = (b.title || b.trekTitle || b.trekName || '').toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || id.includes(q) || trek.includes(q);
    }

    return true;
  });

  // Action Handlers
  const handleCancelBooking = async (booking) => {
    const targetBatchDate = booking.batchDate || booking.date || booking.selectedDate || '';
    if (isTrekCompleted(targetBatchDate)) {
      alert("This expedition date has already passed and can no longer be cancelled.");
      return;
    }

    if (!window.confirm(`Are you sure you want to CANCEL booking ${booking.id} for ${booking.userName || booking.name || 'this trekker'}?`)) return;

    try {
      const isPreviouslyConfirmed = (booking.status || booking.bookingStatus || '').toLowerCase() === 'confirmed';
      const returnedSlots = Number(booking.trekkerCount || booking.trekkersCount || booking.headcount || booking.trekkers || 1) || 1;
      const cancelledAt = new Date().toISOString();

      await setDoc(doc(db, 'bookings', booking.id), {
        status: 'CANCELLED',
        bookingStatus: 'CANCELLED',
        cancelledBy: 'admin',
        cancelledAt
      }, { merge: true });

      setAdminBookings(prev => prev.map(b => b.id === booking.id ? {
        ...b,
        status: 'CANCELLED',
        bookingStatus: 'CANCELLED',
        cancelledBy: 'admin',
        cancelledAt
      } : b));

      // Atomically restore trekkerCount back to that exact batch's slots inside batchDates via runTransaction
      const trekDest = booking.trekDestination || booking.trekTitle || booking.title || booking.trekName || '';
      if (isPreviouslyConfirmed) {
        const matchedTrek = (treks || []).find(
          (t) =>
            (booking.trekId && t.id === booking.trekId) ||
            (trekDest && ((t.title && t.title.toLowerCase() === trekDest.toLowerCase()) || (t.name && t.name.toLowerCase() === trekDest.toLowerCase())))
        );
        const targetPkgId = booking.trekId || matchedTrek?.id;
        if (targetPkgId) {
          try {
            const pkgRef = doc(db, 'packages', targetPkgId);
            const updatedPkgState = await runTransaction(db, async (transaction) => {
              const pkgSnap = await transaction.get(pkgRef);
              if (!pkgSnap.exists()) return null;
              const pkgData = pkgSnap.data() || {};
              const currentBatches = normalizeBatches(pkgData);
              let matchedBatchFound = false;
              const updatedBatches = currentBatches.map((b) => {
                if (targetBatchDate && b.date === targetBatchDate) {
                  matchedBatchFound = true;
                  return { ...b, slots: (Number(b.slots) || 0) + returnedSlots };
                }
                return b;
              });

              const currentTopSlots = Number(pkgData.availableSlots ?? pkgData.slotsLeft ?? 0) || 0;
              const matchedAfter = updatedBatches.find((b) => b.date === targetBatchDate);
              const nextTopSlots = currentTopSlots + returnedSlots;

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
                  t.id === targetPkgId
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

      // Send cancellation update payload to Google Apps Script Web App Webhook (preserves Booked At, writes Cancelled At to Col S)
      try {
        const webhookUrl = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";
        fetch(webhookUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "UPDATE_STATUS",
            bookingId: booking.bookingId || booking.displayId || booking.id,
            trekDestination: trekDest || "Unassigned_Treks",
            trekTitle: trekDest || "Unassigned_Treks",
            batchDate: targetBatchDate,
            bookedAt: booking.bookedAt || (typeof booking.createdAt === 'string' ? booking.createdAt : ''),
            newStatus: "CANCELLED",
            status: "CANCELLED",
            cancelledAt,
            cancelledBy: "admin"
          })
        }).catch((err) => console.error("Sheet Cancellation Sync Error:", err));
      } catch (sheetErr) {
        console.warn("Sheet Cancellation Trigger Error:", sheetErr);
      }
    } catch (err) {
      console.error('Cancel booking error:', err);
      alert(`Failed to cancel booking: ${err.message}`);
    }
  };

  const handleConfirmBooking = async (booking) => {
    try {
      await setDoc(doc(db, 'bookings', booking.id), { status: 'Confirmed' }, { merge: true });
      setAdminBookings(prev => prev.map(b => b.id === booking.id ? { ...b, status: 'Confirmed' } : b));
    } catch (err) {
      console.error('Confirm booking error:', err);
      alert(`Failed to confirm booking: ${err.message}`);
    }
  };

  const handleDeleteBookingRecord = async (booking) => {
    if (!window.confirm(`PERMANENT DELETION: Delete booking record ${booking.id} permanently from database?`)) return;

    try {
      await deleteDoc(doc(db, 'bookings', booking.id));
      setAdminBookings(prev => prev.filter(b => b.id !== booking.id));
    } catch (err) {
      console.error('Delete booking error:', err);
      alert(`Failed to delete record: ${err.message}`);
    }
  };

  const handleExportCSV = () => {
    if (filteredBookings.length === 0) {
      alert('No booking records to export.');
      return;
    }

    const headers = ['Booking ID', 'Lead Trekker', 'Age', 'Email', 'Phone / WhatsApp', 'Destination & Batch', 'Batch Date', 'Headcount', 'Govt ID (Masked)', 'Amount Paid (INR)', 'Status', 'Payment ID', 'Booked At', 'Cancelled At'];
    
    const rows = filteredBookings.map(b => {
      const roster = Array.isArray(b.trekkersList) ? b.trekkersList : (Array.isArray(b.trekkers) ? b.trekkers : []);
      const computedAge = computeAgeFromDob(b.dob || roster[0]?.dob, b.age ?? roster[0]?.age ?? 'N/A');
      const maskedIdStr = maskGovtIdCard(b.govtId || b.idCardNumber || roster[0]?.govtId || roster[0]?.idCardNumber || 'N/A');
      const bookedFormatted = formatBookingDateTime(b.bookedAt || b.createdAt || b.timestamp);
      const cancelledFormatted = formatBookingDateTime(b.cancelledAt);
      return [
        `"${b.id || ''}"`,
        `"${b.userName || b.name || 'Anonymous'}"`,
        `"${computedAge !== '' ? computedAge : 'N/A'}"`,
        `"${b.userEmail || b.email || ''}"`,
        `"${b.userPhone || b.phone || ''}"`,
        `"${(b.title || b.trekTitle || '').replace(/"/g, '""')}"`,
        `"${b.date || b.batchDate || ''}"`,
        b.trekkersCount || (typeof b.trekkers === 'number' ? b.trekkers : roster.length || 1),
        `"${maskedIdStr}"`,
        b.price || b.totalPrice || 0,
        `"${b.status || 'Confirmed'}"`,
        `"${b.paymentId || ''}"`,
        `"${bookedFormatted}"`,
        `"${cancelledFormatted}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `BOOTpaths_Batch_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Force Sync All Past & Current Bookings to Google Sheets (Joined with Hiker Profile Data)
  const handleSyncAllBookingsToSheets = async () => {
    const GOOGLE_SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbznKeKp7ZVY6cKEOoAdmQTedaBA5TcLJo4Yi_oMjAGsUtf8k3ejsVXra95mYT0MBhM/exec";

    if (!window.confirm("This will push all confirmed bookings into Google Sheets and organize them into individual trek tabs. Continue?")) {
      return;
    }

    setIsSyncingSheets(true);
    try {
      // 1. Fetch all bookings
      const bookingsSnap = await getDocs(collection(db, "bookings"));
      const allBookings = bookingsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // 2. Fetch all user profiles for instant lookup
      const usersSnap = await getDocs(collection(db, "users"));
      const usersMap = {};
      usersSnap.docs.forEach(doc => {
        const data = doc.data() || {};
        const profileData = { ...data, ...(data.profile || {}) };
        usersMap[doc.id] = profileData;
        if (data.email) {
          usersMap[data.email] = profileData;
          usersMap[data.email.toLowerCase()] = profileData;
        }
        if (profileData.email) {
          usersMap[profileData.email] = profileData;
          usersMap[profileData.email.toLowerCase()] = profileData;
        }
      });

      let syncedCount = 0;

      for (const booking of allBookings) {
        const userEmailKey = (booking.userEmail || booking.email || booking.payerEmail || "").toLowerCase();
        const profile = usersMap[booking.userId] || usersMap[booking.userEmail] || usersMap[booking.email] || usersMap[userEmailKey] || {};

        const resolvedHealth =
          profile.healthAssessment === "Other:" && profile.healthOtherDetails
            ? `Other: ${profile.healthOtherDetails.trim()}`
            : (profile.healthAssessment || profile.fitnessLevel || booking.healthAssessment || booking.fitnessLevel || "Fit and prepared for high-altitude trek");

        const rawIdCard =
          profile.idCardNumber ||
          profile.govtId ||
          (profile.idType && (profile.idNumber || profile.govtId) ? `${profile.idType}: ${profile.idNumber || profile.govtId}` : (profile.idNumber || booking.govtId || booking.idCardNumber || "N/A"));
        const resolvedIdCard = maskGovtIdCard(rawIdCard);
        const leadComputedAge = computeAgeFromDob(profile.dob || booking.dob, profile.age !== undefined && profile.age !== "" ? profile.age : booking.age);

        const rawTrekkersList = Array.isArray(booking.trekkersList) && booking.trekkersList.length > 0
          ? booking.trekkersList
          : (Array.isArray(booking.trekkers) ? booking.trekkers : []);
        const sanitizedTrekkers = rawTrekkersList.map(t => {
          const rawTId = t.idType && (t.idNumber || t.govtId) ? `${t.idType}: ${t.idNumber || t.govtId}` : (t.govtId || t.idNumber || t.idCardNumber || "N/A");
          const maskedTId = maskGovtId(t.idType, t.govtId || t.idNumber || rawTId);
          const tAge = computeAgeFromDob(t.dob, t.age);
          return {
            ...t,
            age: tAge !== '' ? tAge : (t.age || "N/A"),
            govtId: maskedTId,
            idNumber: maskedTId,
            idCard: maskGovtIdCard(rawTId),
            idCardNumber: maskGovtIdCard(rawTId)
          };
        });

        const trekDest = booking.trekDestination || booking.trekTitle || booking.title || booking.trekName || booking.destination || "Unassigned_Treks";
        const payload = {
          bookedAt: booking.bookedAt || (typeof booking.createdAt === 'string' ? booking.createdAt : '') || booking.timestamp || '',
          timestamp: formatBookingDateTime(booking.bookedAt || booking.createdAt || booking.timestamp) || new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          bookingId: booking.bookingId || booking.displayId || booking.id,
          fullName: profile.fullName || booking.userName || booking.payerName || booking.name || "Trekker",
          email: profile.email || booking.userEmail || booking.payerEmail || booking.email || "N/A",
          dob: profile.dob || booking.dob || "",
          age: leadComputedAge !== "" ? leadComputedAge : "N/A",
          gender: profile.gender || booking.gender || "N/A",
          whatsapp: profile.whatsapp || profile.contactMobile || booking.userPhone || booking.payerPhone || booking.phone || "N/A",
          hometown: profile.hometown || booking.hometown || "N/A",
          dietary: profile.dietary || booking.dietary || "Standard Veg",
          fitnessLevel: resolvedHealth,
          healthAssessment: resolvedHealth,
          govtId: maskGovtId(profile.idType, profile.govtId || profile.idNumber || booking.govtId || resolvedIdCard),
          idCardNumber: resolvedIdCard,
          emergencyName: profile.emergencyName || profile.emergencyContact || booking.emergencyName || "N/A",
          emergencyPhone: profile.emergencyPhone || booking.emergencyPhone || "N/A",
          trekDestination: trekDest,
          trekTitle: trekDest,
          batchDate: booking.batchDate || booking.selectedDate || booking.date || "",
          trekkersCount: Number(booking.trekkersCount || booking.trekkers || booking.trekkerCount || 1),
          amountPaid: Number(booking.amountPaid || booking.payableAmount || booking.price || booking.totalPrice || 0),
          status: (booking.status || booking.bookingStatus || "CONFIRMED").toUpperCase(),
          cancelledAt: booking.cancelledAt || "",
          skipEmail: true, // Prevents firing duplicate emails during batch sync
          trekkers: sanitizedTrekkers.length > 0 ? sanitizedTrekkers : undefined
        };

        await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        syncedCount++;
      }

      alert(`Successfully synchronized ${syncedCount} bookings to Google Sheets with dedicated trek tabs!`);
    } catch (err) {
      console.error("Sync error:", err);
      alert("Failed to sync bookings: " + err.message);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleSyncAllToSheets = handleSyncAllBookingsToSheets;

  const handleThumbnailFileChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setSocialThumbnailUrl(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const getYouTubeId = (url) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  };

  const handleSaveSocialFeed = async (e) => {
    e.preventDefault();
    setFeedError('');
    setIsSavingFeed(true);

    const trimmedUrl = socialUrl.trim();
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setFeedError('The media URL must start with http:// or https://.');
      setIsSavingFeed(false);
      return;
    }

    try {
      const docId = `feed-${Date.now()}`;
      let finalImg = socialThumbnailUrl;
      
      if (socialType === 'youtube' && !finalImg) {
        const ytId = getYouTubeId(trimmedUrl);
        if (ytId) {
          finalImg = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
        }
      }

      const payload = {
        type: socialType,
        title: socialTitle.trim(),
        url: trimmedUrl,
        thumbnailUrl: finalImg || '',
        submittedAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'socialFeeds', docId), payload);

      setSocialTitle('');
      setSocialUrl('');
      setSocialThumbnailUrl('');
    } catch (err) {
      setFeedError(`Save failed: ${err.message}`);
    } finally {
      setIsSavingFeed(false);
    }
  };

  const handleDeleteSocialFeed = async (id) => {
    if (!window.confirm('Are you sure you want to delete this social feed item?')) return;
    try {
      await deleteDoc(doc(db, 'socialFeeds', id));
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  // Trek image local upload selectors
  const [isAdminDragOver, setIsAdminDragOver] = useState(false);

  // Expedition Views State
  const [viewTitle, setViewTitle] = useState('');
  const [displayOrder, setDisplayOrder] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [viewType, setViewType] = useState('image'); // 'image' | 'video'
  const [viewInputMode, setViewInputMode] = useState('url'); // 'url' | 'upload'
  const [viewUrl, setViewUrl] = useState('');
  const trekFileInputRef = useRef(null);

  const handleImageUpload = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800; // Optimal for cards and hero previews
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * (scaleSize < 1 ? scaleSize : 1);

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Compress to JPEG with 0.65 quality (well under 150KB)
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.65);
        
        setFormData((prev) => ({
          ...prev,
          image: compressedBase64,
          imageUrl: compressedBase64,
          bannerImage: compressedBase64,
          cardImage: compressedBase64
        }));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleTrekFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleImageUpload(file);
  };

  const handleAdminDragOver = (e) => {
    e.preventDefault();
    setIsAdminDragOver(true);
  };

  const handleAdminDragLeave = () => {
    setIsAdminDragOver(false);
  };

  const handleAdminDrop = (e) => {
    e.preventDefault();
    setIsAdminDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageUpload(file);
  };



  // Check persistent login and listen to auth state changes
  useEffect(() => {
    // 1. Check synchronous session flag first
    const sessionAdmin = (typeof window !== 'undefined') && (
      sessionStorage.getItem('isAdmin') === 'true' || 
      localStorage.getItem('isAdmin') === 'true' ||
      localStorage.getItem('bootpaths_admin_active') === 'true'
    );
    const sessionDev = (typeof window !== 'undefined') && (
      sessionStorage.getItem('isDevOps') === 'true' || 
      sessionStorage.getItem('dev_bypass') === 'true' ||
      localStorage.getItem('bootpaths_developer_mode') === 'true'
    );

    if (sessionAdmin || sessionDev) {
      setIsAuthorized(true);
      setIsAdminLoggedIn(true);
      setAuthReady(true);
    }

    // 2. Listen to Firebase auth state
    const unsubscribe = auth.onAuthStateChanged((firebaseUser) => {
      const userEmail = (firebaseUser?.email || currentUser?.email || user?.email || '').trim().toLowerCase();
      const isStaffEmail = userEmail === 'admin@bootpaths.com' || userEmail === 'vzentura2026@gmail.com';

      if (isStaffEmail || sessionAdmin || sessionDev) {
        setIsAuthorized(true);
        setIsAdminLoggedIn(true);
      } else {
        // Only kick out if DEFINITIVELY neither Firebase nor session has authorized flags
        const currentSessionAdmin = typeof window !== 'undefined' && (
          sessionStorage.getItem('isAdmin') === 'true' || 
          sessionStorage.getItem('dev_bypass') === 'true' ||
          localStorage.getItem('isAdmin') === 'true'
        );
        if (!currentSessionAdmin) {
          setIsAuthorized(false);
          setIsAdminLoggedIn(false);
          if (onReturnToSite) onReturnToSite();
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [currentUser, user, onReturnToSite]);

  const activeUser = currentUser || user || {
    email: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'vzentura2026@gmail.com' : 'admin@bootpaths.com',
    displayName: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'DevOps Lead Engineer' : 'Administrator',
    role: (typeof window !== 'undefined' && sessionStorage.getItem('isDevOps') === 'true') ? 'superadmin' : 'admin'
  };

  // Handle Login Submission
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);

    setTimeout(() => {
      const cleanEmail = emailInput.trim().toLowerCase();
      if (cleanEmail === 'admin@bootpaths.com' && passwordInput === 'BooTpaths@Admin') {
        localStorage.setItem('isAdmin', 'true');
        localStorage.setItem('bootpaths_admin_active', 'true');
        localStorage.setItem('userRole', 'admin');
        sessionStorage.setItem('isAdmin', 'true');
        sessionStorage.setItem('dev_bypass', 'true');
        setIsAdminLoggedIn(true);
        setIsCheckingAuth(false);
        setIsSubmittingAuth(false);
      } else {
        setAuthError('Invalid administrator credentials provided.');
        setIsSubmittingAuth(false);
      }
    }, 400);
  };

  // Handle Password Recovery Request
  const handlePasswordResetSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);

    setTimeout(() => {
      if (emailInput.trim().toLowerCase() === 'admin@bootpaths.com') {
        setResetSuccess(true);
      } else {
        setAuthError('Admin account not found for this email address.');
      }
      setIsSubmittingAuth(false);
    }, 600);
  };

  // Logout Handler
  const handleLogout = () => {
    localStorage.removeItem('bootpaths_admin_active');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('isDevOps');
    localStorage.removeItem('userRole');
    sessionStorage.removeItem('dev_bypass');
    sessionStorage.removeItem('isAdmin');
    sessionStorage.removeItem('isDevOps');
    setIsAdminLoggedIn(false);
    setIsCheckingAuth(false);
    setEmailInput('');
    setPasswordInput('');
    setAuthView('login');
  };

  const [newBatchDateInput, setNewBatchDateInput] = useState('');
  const [newBatchSlotsInput, setNewBatchSlotsInput] = useState(10);
  const [newBatchPriceInput, setNewBatchPriceInput] = useState('');
  const [newBatchOriginalPriceInput, setNewBatchOriginalPriceInput] = useState('');
  const [newInclusion, setNewInclusion] = useState('');

  const handleAddInclusion = () => {
    if (!newInclusion.trim()) return;
    const inclusionText = newInclusion.trim();
    if (!formData.inclusion.includes(inclusionText)) {
      setFormData(prev => ({
        ...prev,
        inclusion: [...prev.inclusion, inclusionText]
      }));
    }
    setNewInclusion('');
  };

  const [formData, setFormData] = useState({
    title: '',
    location: '',
    altitude: '',
    duration: '2 Days / 1 Night',
    difficulty: 'Moderate',
    price: '',
    originalPrice: '',
    slotsLeft: '10',
    tag: 'FILLING FAST!',
    description: '',
    image: '',
    inclusion: ['Quechua Gear', 'Forest Permits', 'Certified Lead'],
    batchDates: [{ date: 'Jul 11, 2026', slots: 10 }, { date: 'Jul 18, 2026', slots: 10 }, { date: 'Jul 25, 2026', slots: 10 }],
    itineraryDocUrl: '',
    detailsUrl: ''
  });

  const [isSeeding, setIsSeeding] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  const SEED_TREKS_DATA = canonicalTreksSeedList || CURATED_TREKS;
  const CANONICAL_TREK_IDS = new Set(SEED_TREKS_DATA.map(t => t.id));

  const handleSeedAllPackages = async () => {
    try {
      setIsSeeding(true);

      // 1. Fetch all existing trek documents currently in Firestore
      const packagesRef = collection(db, 'packages');
      const existingSnap = await getDocs(packagesRef);

      // Track all existing treks by detailsLink, detailsUrl, slug, title, and id
      const existingKeys = new Set();
      const existingDocsById = new Map();
      existingSnap.forEach((docSnap) => {
        const data = docSnap.data();
        existingDocsById.set(docSnap.id, data);
        if (data.subWebsiteUrl) existingKeys.add(data.subWebsiteUrl.trim().toLowerCase());
        if (data.detailsLink) existingKeys.add(data.detailsLink.trim().toLowerCase());
        if (data.detailsUrl) existingKeys.add(data.detailsUrl.trim().toLowerCase());
        if (data.slug) existingKeys.add(data.slug.trim().toLowerCase());
        if (data.title) existingKeys.add(data.title.trim().toLowerCase());
        if (data.name) existingKeys.add(data.name.trim().toLowerCase());
        if (data.id) existingKeys.add(data.id.trim().toLowerCase());
        if (docSnap.id) existingKeys.add(docSnap.id.trim().toLowerCase());
      });

      let addedCount = 0;
      let skippedCount = 0;
      let repairedCount = 0;

      // 2. Iterate through canonical codebase treks list with STRICT GUARD
      for (const trek of SEED_TREKS_DATA) {
        const linkKey = (trek.detailsLink || trek.detailsUrl || '').trim().toLowerCase();
        const slugKey = (trek.slug || '').trim().toLowerCase();
        const titleKey = (trek.title || '').trim().toLowerCase();
        const idKey = (trek.id || '').trim().toLowerCase();

        // STRICT GUARD: If this trek already exists in Firestore, preserve customized batches/slots/prices,
        // only repairing legacy duplicate subWebsiteUrl/detailsUrl/image paths if still pointing to old folders.
        if (
          (linkKey && existingKeys.has(linkKey)) ||
          (slugKey && existingKeys.has(slugKey)) ||
          (titleKey && existingKeys.has(titleKey)) ||
          (idKey && existingKeys.has(idKey))
        ) {
          const existingDoc = existingDocsById.get(trek.id);
          if (existingDoc) {
            const norm = normalizeTrekSubsiteUrls(existingDoc);
            const targetSubUrl = trek.subWebsiteUrl || trek.detailsUrl || norm.subWebsiteUrl;
            const repairFields = {};
            if (targetSubUrl && (!existingDoc.subWebsiteUrl || existingDoc.detailsUrl !== targetSubUrl || existingDoc.detailsLink !== targetSubUrl)) {
              repairFields.subWebsiteUrl = targetSubUrl;
              repairFields.detailsUrl = targetSubUrl;
              repairFields.detailsLink = targetSubUrl;
            }
            if (trek.slug && existingDoc.slug !== trek.slug) {
              repairFields.slug = trek.slug;
            }
            if (existingDoc.image && norm.image && existingDoc.image !== norm.image) {
              repairFields.image = norm.image;
              repairFields.imageUrl = norm.image;
              repairFields.bannerImage = norm.image;
              repairFields.cardImage = norm.image;
            }
            if (Object.keys(repairFields).length > 0) {
              repairFields.updatedAt = new Date().toISOString();
              await updateDoc(doc(db, 'packages', trek.id), repairFields);
              repairedCount++;
            }
          }
          skippedCount++;
          continue; // Preserves customized dates, slots, images, and prices
        }

        // Only create documents for brand-new treks missing from Firestore
        const isSandboxPkg = isTestOnlyTrek(trek);
        await setDoc(doc(db, 'packages', trek.id), {
          ...trek,
          isVisible: isSandboxPkg ? false : true,
          published: isSandboxPkg ? false : (trek.published !== false),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isSeeded: true
        });
        addedCount++;
      }

      alert(
        `Sync Complete!\n• Newly Added: ${addedCount} trek(s)\n• Sub-Website URLs Normalized: ${repairedCount} trek(s)\n• Safely Preserved (Untouched): ${skippedCount} existing trek(s)`
      );
    } catch (error) {
      console.error("Error syncing new treks:", error);
      alert("Failed to sync new treks. Check console for details.");
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSeedAllTreks = handleSeedAllPackages;

  const handlePurgeObsoletePackages = async () => {
    if (!window.confirm('Purge and delete all extra/legacy trek packages in Firestore that do not match the 21 codebase trek pages in public/treks/?')) return;

    setIsPurging(true);
    try {
      const snap = await getDocs(collection(db, 'packages'));
      let deleted = 0;
      for (const d of snap.docs) {
        const dData = d.data() || {};
        const isTemplatePkg = Boolean(dData.subWebsiteTemplate) || String(dData.subWebsiteUrl || dData.detailsUrl || '').includes('/treks/template');
        if (!CANONICAL_TREK_IDS.has(d.id) && !isTemplatePkg) {
          await deleteDoc(doc(db, 'packages', d.id));
          deleted++;
        }
      }
      setTreks?.(prev => (prev || []).filter(t => CANONICAL_TREK_IDS.has(t.id) || Boolean(t.subWebsiteTemplate) || String(t.subWebsiteUrl || t.detailsUrl || '').includes('/treks/template')));
      alert(`Clean-up complete: Removed ${deleted} extra/obsolete packages. Total inventory synchronized to ${CANONICAL_TREK_IDS.size} canonical routes.`);
    } catch (err) {
      console.error("Purge packages error:", err);
      alert(`Purge error: ${err.message}`);
    } finally {
      setIsPurging(false);
    }
  };

  // Toggle Trek Visibility
  const toggleTrekVisibility = async (trekId, nextState) => {
    setTreks(prev => prev.map(t => t.id === trekId ? { ...t, isVisible: nextState } : t));
    try {
      await updateDoc(doc(db, "packages", trekId), {
        isVisible: nextState,
        updatedAt: new Date()
      });
    } catch (err) {
      console.error("Failed to update visibility:", err);
    }
  };

  // Seed (if missing) & launch admin-only Test Sandbox Simulator sub-website preview
  const handleOpenTestSandbox = async () => {
    setIsLaunchingSandbox(true);
    try {
      const canonicalSandbox = SEED_TREKS_DATA.find((t) => t.id === 'test-sandbox-trek') || {
        id: 'test-sandbox-trek',
        slug: 'test-sandbox-trek',
        aliases: ['test-sandbox', 'testsandbox'],
        title: '[TEST] Sandbox Booking Simulator',
        category: 'Himalayas',
        location: 'Internal QA Sandbox (Himalayan Default)',
        duration: 'Multi-Batch Test',
        altitude: 'Sandbox Simulation',
        difficulty: 'Internal QA',
        price: 10,
        offerPrice: 10,
        originalPrice: 100,
        slotsLeft: 5,
        availableSlots: 5,
        tag: 'SANDBOX QA',
        subWebsiteUrl: '/treks/test-sandbox/index.html',
        detailsUrl: '/treks/test-sandbox/index.html',
        detailsLink: '/treks/test-sandbox/index.html',
        description: 'Internal test trail for verifying Smart EMI schedules, per-batch pricing, Razorpay checkout, 0-slot sold-out locking, cancellations, and BOOTpaths Wallet credits.',
        image: '/treks/test-sandbox/images/sandbox_hero.jpg',
        published: false,
        isTestOnly: true,
        isVisible: false,
        batchDates: buildSandboxTestBatches(new Date()),
      };

      const pkgRef = doc(db, 'packages', 'test-sandbox-trek');
      const snap = await getDoc(pkgRef);
      let resolvedSandbox = canonicalSandbox;

      if (!snap.exists()) {
        const seedPayload = {
          ...canonicalSandbox,
          published: false,
          isTestOnly: true,
          isVisible: false,
          batchDates: buildSandboxTestBatches(new Date()),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isSeeded: true,
        };
        await setDoc(pkgRef, seedPayload);
        resolvedSandbox = seedPayload;
      } else {
        resolvedSandbox = normalizeTrekSubsiteUrls({ ...canonicalSandbox, ...snap.data(), id: snap.id });
      }

      setTreks?.((prev) => {
        const list = prev || [];
        if (list.some((t) => t.id === 'test-sandbox-trek')) {
          return list.map((t) => (t.id === 'test-sandbox-trek' ? resolvedSandbox : t));
        }
        return [...list, resolvedSandbox];
      });

      if (onOpenSandboxPreview) {
        onOpenSandboxPreview(resolvedSandbox);
      } else {
        window.open('/treks/test-sandbox/index.html?isAdminPreview=true&v=2', '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      console.error('Failed to launch Test Sandbox:', err);
      alert('Failed to initialize Test Sandbox: ' + err.message);
    } finally {
      setIsLaunchingSandbox(false);
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingTrek(null);
    setFormData({
      title: '',
      location: '',
      altitude: '',
      duration: '2 Days / 1 Night',
      difficulty: 'Moderate',
      price: '',
      originalPrice: '',
      slotsLeft: '10',
      tag: 'FILLING FAST!',
      description: '',
      image: '',
      imageUrl: '',
      bannerImage: '',
      cardImage: '',
      isVisible: true,
      inclusion: ['Quechua Gear', 'Forest Permits', 'Certified Lead'],
      batchDates: [
        { date: 'Jul 11, 2026', slots: 10, price: 3499, originalPrice: 3999 },
        { date: 'Jul 18, 2026', slots: 10, price: 3499, originalPrice: 3999 },
        { date: 'Jul 25, 2026', slots: 10, price: 3499, originalPrice: 3999 }
      ],
      itineraryDocUrl: '',
      detailsUrl: '',
      galleryImages: []
    });
    setLocalGalleryCount(8);
    setLocalGalleryFolder('/treks/trek/Assets/gallery/');
    setLocalGalleryExt('.jpg');
    setNewBatchDateInput('');
    setNewBatchSlotsInput(10);
    setNewBatchPriceInput('');
    setNewBatchOriginalPriceInput('');
    setNewInclusion('');
    setShowUrlInput(false);
    setIsModalOpen(true);
  };

  const resolveDefaultGalleryFolder = (trekObj, detailsPath) => {
    const rawDetails = String(detailsPath || trekObj?.subWebsiteUrl || trekObj?.detailsUrl || trekObj?.detailsLink || '').trim();
    const match = rawDetails.match(/\/treks\/([^/]+)/i);
    const slugSegment = (match && match[1]) || trekObj?.slug || trekObj?.id || 'trek';
    return `/treks/${slugSegment}/Assets/gallery/`;
  };

  // Open Edit Modal
  const handleOpenEditModal = (trek) => {
    const normalizedTrek = normalizeTrekSubsiteUrls(trek);
    setEditingTrek(normalizedTrek);
    const normalizedExistingBatches = normalizeBatches(normalizedTrek);
    const trekImg = normalizedTrek.image || normalizedTrek.imageUrl || normalizedTrek.bannerImage || normalizedTrek.cardImage || '';
    const existingGallery = Array.isArray(normalizedTrek.galleryPhotos) && normalizedTrek.galleryPhotos.length > 0
      ? normalizedTrek.galleryPhotos
      : (Array.isArray(normalizedTrek.galleryImages) ? normalizedTrek.galleryImages : []);
    const resolvedDetails = normalizedTrek.subWebsiteUrl || normalizedTrek.detailsUrl || normalizedTrek.details_url || '';

    // Detect existing folder & extension if numbered local paths already configured
    let detectedFolder = resolveDefaultGalleryFolder(normalizedTrek, resolvedDetails);
    let detectedExt = '.jpg';
    const firstUrl = existingGallery[0]?.url || '';
    const numberedMatch = String(firstUrl).match(/^(.*\/)\d+(\.[a-zA-Z0-9]+)$/);
    if (numberedMatch) {
      detectedFolder = numberedMatch[1];
      detectedExt = numberedMatch[2];
    }

    const fallbackLegacyPrice = Number(normalizedTrek.offerPrice ?? normalizedTrek.price ?? 0) || '';
    const fallbackLegacyOrigPrice = Number(normalizedTrek.originalPrice ?? 0) || fallbackLegacyPrice || '';
    const hydratedBatches = (normalizedExistingBatches.length > 0 ? normalizedExistingBatches : [{ date: 'Jul 11, 2026', slots: 10 }]).map((b) => ({
      ...b,
      price: Number(b.price) > 0 ? Number(b.price) : (fallbackLegacyPrice || ''),
      originalPrice: Number(b.originalPrice) > 0
        ? Number(b.originalPrice)
        : (Number(b.price) > 0 ? Number(b.price) : (fallbackLegacyOrigPrice || '')),
    }));

    setFormData({
      title: normalizedTrek.title || normalizedTrek.name || '',
      location: normalizedTrek.location || '',
      altitude: normalizedTrek.altitude || '',
      duration: normalizedTrek.duration || '',
      difficulty: normalizedTrek.difficulty || 'Moderate',
      price: normalizedTrek.offerPrice ?? normalizedTrek.price ?? '',
      originalPrice: normalizedTrek.originalPrice || '',
      slotsLeft: normalizedTrek.slotsLeft !== undefined ? String(normalizedTrek.slotsLeft) : (hydratedBatches[0]?.slots !== undefined ? String(hydratedBatches[0].slots) : '10'),
      tag: normalizedTrek.tag || 'FILLING FAST!',
      description: normalizedTrek.description || '',
      image: trekImg,
      imageUrl: trekImg,
      bannerImage: trekImg,
      cardImage: trekImg,
      isVisible: normalizedTrek.isVisible !== false && !normalizedTrek.isHidden,
      inclusion: normalizedTrek.inclusion || [],
      batchDates: hydratedBatches,
      itineraryDocUrl: normalizedTrek.itineraryDocUrl || '',
      detailsUrl: resolvedDetails,
      galleryImages: existingGallery.map((p) => ({ ...p, enabled: p?.enabled !== false })),
    });
    setLocalGalleryCount(Number(normalizedTrek.galleryCount) > 0 ? Math.min(20, Number(normalizedTrek.galleryCount)) : (existingGallery.length || 8));
    setLocalGalleryFolder(detectedFolder);
    setLocalGalleryExt(detectedExt);
    setNewBatchDateInput('');
    setNewBatchSlotsInput(10);
    setNewBatchPriceInput('');
    setNewBatchOriginalPriceInput('');
    setNewInclusion('');
    setShowUrlInput(false);
    setIsModalOpen(true);
  };

  // Add Batch Date (object: { date, slots, price, originalPrice })
  const handleAddBatchDate = async () => {
    if (!newBatchDateInput) {
      alert('Please select a batch date before adding.');
      return;
    }
    const parsedBatchPrice = Number(newBatchPriceInput);
    if (!newBatchPriceInput || !(parsedBatchPrice > 0)) {
      alert('Please enter a valid Offer Price (₹) for this batch.');
      return;
    }
    const parsedDate = new Date(newBatchDateInput + 'T00:00:00');
    const formattedDate = parsedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const batchSlots = Number(newBatchSlotsInput) >= 0 ? Number(newBatchSlotsInput) : 10;
    const parsedBatchOrigPrice = Number(newBatchOriginalPriceInput);
    const newBatchObj = {
      date: formattedDate,
      slots: batchSlots,
      price: parsedBatchPrice,
      originalPrice: (newBatchOriginalPriceInput !== '' && parsedBatchOrigPrice > 0)
        ? parsedBatchOrigPrice
        : parsedBatchPrice
    };
    
    const existingList = (formData.batchDates || []).map(b => typeof b === 'string' ? { date: b, slots: 10 } : b);
    const exists = existingList.some(b => b.date === formattedDate);

    if (!exists) {
      const updatedBatches = [...existingList, newBatchObj];
      const derivedPricing = derivePackagePricingFromBatches(updatedBatches, formData.price, formData.originalPrice);
      setFormData(prev => ({
        ...prev,
        batchDates: updatedBatches,
        price: derivedPricing.offerPrice,
        originalPrice: derivedPricing.originalPrice
      }));

      if (editingTrek && editingTrek.id) {
        try {
          const firstOpen = updatedBatches.find(b => b.slots > 0) || updatedBatches[0];
          await updateDoc(doc(db, 'packages', editingTrek.id), {
            batchDates: updatedBatches,
            dates: updatedBatches.map(b => b.date),
            date: firstOpen ? firstOpen.date : formattedDate,
            availableSlots: firstOpen ? firstOpen.slots : batchSlots,
            slotsLeft: firstOpen ? firstOpen.slots : batchSlots,
            slots: firstOpen ? firstOpen.slots : batchSlots,
            price: derivedPricing.offerPrice,
            offerPrice: derivedPricing.offerPrice,
            originalPrice: derivedPricing.originalPrice
          });
        } catch (err) {
          console.warn('Live Firestore update notice:', err.message);
        }
      }
    }
    setNewBatchDateInput('');
    setNewBatchSlotsInput(10);
    setNewBatchPriceInput('');
    setNewBatchOriginalPriceInput('');
  };

  // Update Slots for a specific Batch
  const handleBatchSlotsChange = (index, newSlots) => {
    const val = Math.max(0, parseInt(newSlots, 10) || 0);
    setFormData(prev => {
      const updated = (prev.batchDates || []).map((b, idx) => {
        const item = typeof b === 'string' ? { date: b, slots: 10 } : { ...b };
        if (idx === index) {
          item.slots = val;
        }
        return item;
      });
      return { ...prev, batchDates: updated };
    });
  };

  // Update required Offer Price for a specific Batch
  const handleBatchPriceChange = (index, newPriceVal) => {
    setFormData(prev => {
      const updated = (prev.batchDates || []).map((b, idx) => {
        const item = typeof b === 'string' ? { date: b, slots: 10 } : { ...b };
        if (idx === index) {
          const parsed = Number(newPriceVal);
          item.price = (newPriceVal === '' || !(parsed > 0)) ? '' : parsed;
        }
        return item;
      });
      return { ...prev, batchDates: updated };
    });
  };

  // Update Optional Actual / Original Price for a specific Batch (blank defaults to Offer Price)
  const handleBatchOriginalPriceChange = (index, newOrigVal) => {
    setFormData(prev => {
      const updated = (prev.batchDates || []).map((b, idx) => {
        const item = typeof b === 'string' ? { date: b, slots: 10 } : { ...b };
        if (idx === index) {
          const parsed = Number(newOrigVal);
          if (newOrigVal === '' || !(parsed > 0)) {
            delete item.originalPrice;
          } else {
            item.originalPrice = parsed;
          }
        }
        return item;
      });
      return { ...prev, batchDates: updated };
    });
  };

  // Remove Batch Date
  const handleRemoveBatchDate = async (indexToRemove) => {
    const existingList = (formData.batchDates || []).map(b => typeof b === 'string' ? { date: b, slots: 10 } : b);
    const updatedBatches = existingList.filter((_, idx) => idx !== indexToRemove);
    const derivedAfterRemove = derivePackagePricingFromBatches(updatedBatches, formData.price, formData.originalPrice);
    setFormData(prev => ({
      ...prev,
      batchDates: updatedBatches,
      ...(updatedBatches.length > 0 ? { price: derivedAfterRemove.offerPrice, originalPrice: derivedAfterRemove.originalPrice } : {})
    }));

    if (editingTrek && editingTrek.id) {
      try {
        const firstOpen = updatedBatches.find(b => b.slots > 0) || updatedBatches[0];
        await updateDoc(doc(db, 'packages', editingTrek.id), {
          batchDates: updatedBatches,
          dates: updatedBatches.map(b => b.date),
          date: firstOpen ? firstOpen.date : '',
          availableSlots: firstOpen ? firstOpen.slots : 0,
          slotsLeft: firstOpen ? firstOpen.slots : 0,
          slots: firstOpen ? firstOpen.slots : 0,
          ...(updatedBatches.length > 0 ? {
            price: derivedAfterRemove.offerPrice,
            offerPrice: derivedAfterRemove.offerPrice,
            originalPrice: derivedAfterRemove.originalPrice
          } : {})
        });
      } catch (err) {
        if (!import.meta.env.PROD) {
          console.warn('Live Firestore update notice:', err.message);
        }
      }
    }
  };

  // Save (Create or Update) Trek Package
    // Gallery Helper Handlers
  const handleAddGalleryPhoto = () => {
    if (!newGalleryUrl || !newGalleryUrl.trim()) {
      alert('Please provide an image URL, path, or upload a photo.');
      return;
    }
    const newPhoto = {
      url: newGalleryUrl.trim(),
      caption: (newGalleryCaption || '').trim(),
      category: (newGalleryCategory || '').trim() || 'General',
      enabled: true,
    };
    setFormData(prev => ({
      ...prev,
      galleryImages: [...(prev.galleryImages || []), newPhoto]
    }));
    setNewGalleryUrl('');
    setNewGalleryCaption('');
    setNewGalleryCategory('');
  };

  const handleGenerateLocalGalleryPaths = () => {
    const count = Math.max(1, Math.min(20, parseInt(localGalleryCount, 10) || 8));
    let folder = (localGalleryFolder || '').trim() || resolveDefaultGalleryFolder(editingTrek, formData.detailsUrl);
    if (!folder.startsWith('/')) folder = '/' + folder;
    if (!folder.endsWith('/')) folder = folder + '/';
    const ext = (localGalleryExt || '.jpg').startsWith('.') ? localGalleryExt : `.${localGalleryExt}`;

    setFormData(prev => {
      const existing = prev.galleryImages || [];
      const generated = [];
      for (let i = 1; i <= count; i++) {
        const url = `${folder}${i}${ext}`;
        const prevMatch =
          existing.find(item => item?.slotNumber === i || item?.url === url) ||
          existing[i - 1];
        generated.push({
          url,
          caption: (prevMatch && !String(prevMatch.url || '').startsWith('data:')) ? (prevMatch.caption || '') : '',
          category: (prevMatch && !String(prevMatch.url || '').startsWith('data:')) ? (prevMatch.category || '') : '',
          enabled: prevMatch ? prevMatch.enabled !== false : true,
          slotNumber: i,
        });
      }
      return {
        ...prev,
        galleryImages: generated,
      };
    });
    setLocalGalleryFolder(folder);
    setLocalGalleryCount(count);
  };

  const handleToggleGallerySlot = (index) => {
    setFormData(prev => {
      const list = [...(prev.galleryImages || [])];
      if (!list[index]) return prev;
      list[index] = { ...list[index], enabled: list[index].enabled === false };
      return { ...prev, galleryImages: list };
    });
  };

  const handleRemoveGalleryPhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      galleryImages: (prev.galleryImages || []).filter((_, i) => i !== index)
    }));
  };

  const handleMoveGalleryPhoto = (index, direction) => {
    setFormData(prev => {
      const list = [...(prev.galleryImages || [])];
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      const [moved] = list.splice(index, 1);
      list.splice(targetIdx, 0, moved);
      return { ...prev, galleryImages: list };
    });
  };

  const handleGalleryFieldChange = (index, field, value) => {
    setFormData(prev => {
      const list = [...(prev.galleryImages || [])];
      if (!list[index]) return prev;
      list[index] = { ...list[index], [field]: value };
      return { ...prev, galleryImages: list };
    });
  };

  const handleCompressAndUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPhoto(true);

    try {
      const { dataUrl, bytes } = await compressFileToBudget(file, {
        maxWidth: 720,
        initialQuality: 0.55,
        maxBytes: 60 * 1024,
      });

      if (bytes > 60 * 1024) {
        alert(
          `Notice: Photo compressed to ${Math.round(bytes / 1024)} KB (above 60 KB cap). ` +
          `For multiple gallery photos, we strongly recommend using Local Gallery by Count (/treks/.../1.jpg) or external URLs.`
        );
      }

      const currentDocsJson = JSON.stringify(formData.galleryImages || []);
      const estSizeKB = Math.round((currentDocsJson.length + dataUrl.length) / 1024);
      if (estSizeKB > 800) {
        alert(
          `Warning: Total gallery data size (~${estSizeKB} KB) is approaching Firestore's 1 MB document limit. ` +
          `Please switch to Local Gallery by Count or relative /treks/... paths instead of uploading more Base64 files.`
        );
      }

      setNewGalleryUrl(dataUrl);
    } catch (err) {
      console.error('Compression error:', err);
      alert('Failed to process image: ' + err.message);
    } finally {
      setIsCompressingPhoto(false);
      if (galleryFileInputRef.current) galleryFileInputRef.current.value = '';
    }
  };

  const handleSaveTrek = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const targetImage = formData.image || formData.imageUrl || formData.bannerImage || formData.cardImage || '';
    if (!targetImage) {
      alert('Please provide a banner image URL or upload a photo for the trek package.');
      return;
    }

    // Link URL Sanitization: Enforce strict HTTP/HTTPS validation
    if (formData.itineraryDocUrl && formData.itineraryDocUrl.trim() !== '') {
      const trimmedUrl = formData.itineraryDocUrl.trim();
      const lowerUrl = trimmedUrl.toLowerCase();
      
      if (!lowerUrl.startsWith('http://') && !lowerUrl.startsWith('https://')) {
        alert('Invalid Document Link. The URL must start strictly with http:// or https://.');
        return;
      }
      
      if (lowerUrl.includes('javascript:') || lowerUrl.includes('data:') || lowerUrl.includes('<script')) {
        alert('Security Warning: Disallowed protocol or script detected in Document URL.');
        return;
      }
    }

    const tagMatch = BADGE_OPTIONS.find(b => b.label === formData.tag);
    const tagColor = tagMatch ? tagMatch.color : 'bg-autumn-maple/20 text-autumn-maple border-autumn-maple/40';

    // Normalize batchDates into clean objects [{ date, slots, price, originalPrice }]
    const normalizedBatches = (formData.batchDates || []).map(b => {
      if (typeof b === 'string') {
        const legacyOffer = Number(formData.price) || 0;
        const legacyOrig = Number(formData.originalPrice) || legacyOffer;
        return { date: b.trim(), slots: 10, price: legacyOffer, originalPrice: legacyOrig };
      }
      const offerVal = b.price === '' ? 0 : (Number(b.price) > 0 ? Number(b.price) : (Number(formData.price) || 0));
      const origVal = Number(b.originalPrice) > 0 ? Number(b.originalPrice) : offerVal;
      return {
        date: String(b.date || '').trim(),
        slots: Number(b.slots ?? 10),
        price: offerVal,
        originalPrice: origVal
      };
    }).filter(b => b.date);

    if (normalizedBatches.length === 0) {
      alert('Please add at least one batch date with slots and Offer Price (₹) before saving.');
      return;
    }

    const missingPriceBatch = normalizedBatches.find(b => !(Number(b.price) > 0));
    if (missingPriceBatch) {
      alert(`Please enter a valid Offer Price (₹) for batch "${missingPriceBatch.date}".`);
      return;
    }

    const safeBatches = normalizedBatches;
    const firstActiveBatch = safeBatches.find(b => b.slots > 0) || safeBatches[0];
    const topLevelSlots = firstActiveBatch ? firstActiveBatch.slots : 0;
    const topLevelDate = firstActiveBatch ? firstActiveBatch.date : '';
    const derivedPricing = derivePackagePricingFromBatches(safeBatches, formData.price, formData.originalPrice);

    const canonicalDetailsUrl = normalizeTrekSubsitePath(formData.detailsUrl || '');
    const normalizedTargetImg = normalizeTrekSubsitePath(targetImage);
    const isBannerDataUrl = normalizedTargetImg.startsWith('data:');

    // Keep only enabled, lightweight gallery entries cleanly formatted
    const activeGalleryEntries = (Array.isArray(formData.galleryImages) ? formData.galleryImages : [])
      .filter(p => p && p.url && p.enabled !== false)
      .map(p => ({
        url: String(p.url).trim(),
        caption: String(p.caption || '').trim(),
        category: String(p.category || '').trim(),
      }));

    // Check if gallery entries are lightweight paths/URLs (safe to store cleanly without bloating doc)
    const hasHeavyGalleryData = activeGalleryEntries.some(p => p.url.startsWith('data:'));

    const payload = {
      ...formData,
      detailsUrl: canonicalDetailsUrl,
      detailsLink: canonicalDetailsUrl,
      subWebsiteUrl: canonicalDetailsUrl,
      // Store Base64 banner ONLY once on `image` to avoid 4x Firestore document bloat
      image: normalizedTargetImg,
      imageUrl: isBannerDataUrl ? '' : normalizedTargetImg,
      bannerImage: isBannerDataUrl ? '' : normalizedTargetImg,
      cardImage: isBannerDataUrl ? '' : normalizedTargetImg,
      price: derivedPricing.offerPrice,
      offerPrice: derivedPricing.offerPrice,
      originalPrice: derivedPricing.originalPrice,
      slotsLeft: topLevelSlots,
      availableSlots: topLevelSlots,
      slots: topLevelSlots,
      date: topLevelDate,
      isVisible: formData.isVisible !== false,
      tagColor,
      batchDates: safeBatches,
      dates: safeBatches.map(b => b.date),
      galleryCount: activeGalleryEntries.length,
      galleryPhotos: activeGalleryEntries,
      galleryImages: hasHeavyGalleryData ? [] : activeGalleryEntries,
      updatedAt: new Date().toISOString()
    };

    // Pre-save Firestore 1 MB document size guard (900 KB safety threshold)
    const serializedPayload = JSON.stringify(payload);
    const payloadBytes = typeof Blob !== 'undefined'
      ? new Blob([serializedPayload]).size
      : serializedPayload.length;
    if (payloadBytes > 900_000) {
      const sizeKB = Math.round(payloadBytes / 1024);
      alert(
        `Cannot save: Total package size is ${sizeKB.toLocaleString()} KB, exceeding our 900 KB safe limit (Firestore max is 1,048 KB).\n\n` +
        `Please remove or replace large Base64 images with Local Gallery by Count (/treks/.../1.jpg) or external URLs before saving.`
      );
      return;
    }

    try {
      if (editingTrek && editingTrek.id) {
        // UPDATE
        setTreks(prev => prev.map(t => t.id === editingTrek.id ? { ...t, ...payload } : t));
        await updateDoc(doc(db, 'packages', editingTrek.id), payload);
        alert('Trek package and card image updated successfully!');
      } else {
        // CREATE
        const newId = `trek-${Date.now()}`;
        const newTrek = { id: newId, ...payload };
        setTreks(prev => [newTrek, ...prev]);
        await setDoc(doc(db, 'packages', newId), payload);
        alert('New trek package created successfully!');
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to save trek changes:', err);
      if (editingTrek && editingTrek.id) {
        try {
          await setDoc(doc(db, 'packages', editingTrek.id), payload, { merge: true });
          alert('Trek package and card image updated successfully!');
          setIsModalOpen(false);
        } catch (setErr) {
          alert('Error updating trek: ' + setErr.message);
        }
      } else {
        alert('Error saving trek: ' + err.message);
      }
    }
  };

  const handleSaveChanges = handleSaveTrek;

  // Delete Trek
  const handleConfirmDelete = () => {
    if (deleteConfirmTrek) {
      setTreks(prev => prev.filter(t => t.id !== deleteConfirmTrek.id));
      setDeleteConfirmTrek(null);
    }
  };

  // Blog Moderation
  const handleApproveBlog = async (id) => {
    const nowIso = new Date().toISOString();
    setBlogs(prev => prev.map(b => b.id === id ? { ...b, status: 'approved', publishedAt: nowIso } : b));
    try {
      await updateDoc(doc(db, 'blogs', id), {
        status: 'approved',
        publishedAt: serverTimestamp(),
      });
      setAdminStoryToast('Story approved and published to BOOTpaths Blogs!');
      setTimeout(() => setAdminStoryToast(''), 4000);
    } catch (err) {
      console.warn('Firestore Blog Approve Notice:', err.message);
      alert('Failed to approve story in Firestore: ' + err.message);
    }
  };

  const handleSetRejectedBlog = async (id) => {
    setBlogs(prev => prev.map(b => b.id === id ? { ...b, status: 'rejected' } : b));
    try {
      await updateDoc(doc(db, 'blogs', id), { status: 'rejected' });
      setAdminStoryToast('Story marked as rejected.');
      setTimeout(() => setAdminStoryToast(''), 4000);
    } catch (err) {
      console.warn('Firestore Blog Reject Notice:', err.message);
      alert('Failed to reject story: ' + err.message);
    }
  };

  const handleRejectBlog = async (id) => {
    if (!window.confirm('Permanently delete this story from Firestore?')) return;
    setBlogs(prev => prev.filter(b => b.id !== id));
    try {
      await deleteDoc(doc(db, 'blogs', id));
      setAdminStoryToast('Story deleted permanently.');
      setTimeout(() => setAdminStoryToast(''), 4000);
    } catch (err) {
      console.warn('Firestore Blog Delete Notice:', err.message);
      alert('Failed to delete story: ' + err.message);
    }
  };

  const handleCreateBlogSubmit = async (e) => {
    e.preventDefault();
    setBlogFormError('');

    if (!blogTitle.trim()) return setBlogFormError('Blog title is required.');
    if (!blogAuthor.trim()) return setBlogFormError('Author name is required.');
    if (!blogAuthorRole.trim()) return setBlogFormError('Author role is required.');
    if (!blogCoverUrl.trim()) return setBlogFormError('Cover image is required.');
    if (!blogContent.trim()) return setBlogFormError('Blog content is required.');

    setBlogIsSubmitting(true);

    const newBlog = {
      title: blogTitle,
      category: blogCategory,
      coverUrl: blogCoverUrl,
      author: blogAuthor,
      authorBadge: blogAuthorRole,
      date: new Date().toISOString().split('T')[0],
      status: 'published',
      content: blogContent,
      createdAt: new Date().toISOString()
    };

    try {
      const docRef = await addDoc(collection(db, 'blogs'), newBlog);
      newBlog.id = docRef.id;
      setBlogs(prev => [newBlog, ...prev]);
      setIsBlogModalOpen(false);
      resetBlogForm();
    } catch (err) {
      console.error('Error saving blog to Firestore:', err);
      setBlogFormError(`Failed to save article: ${err.message}`);
    } finally {
      setBlogIsSubmitting(false);
    }
  };

  // Lead Applications Moderation
  const handleMarkContacted = async (id) => {
    setLeadApplications(prev => prev.map(l => l.id === id ? { ...l, status: 'Contacted' } : l));
    try {
      await updateDoc(doc(db, 'leadApplications', id), { status: 'Contacted' });
    } catch (err) {
      console.warn('Firestore Lead Status Notice:', err.message);
    }
  };

  const handleApproveLead = async (id) => {
    setLeadApplications(prev => prev.map(l => l.id === id ? { ...l, status: 'Approved' } : l));
    try {
      await updateDoc(doc(db, 'leadApplications', id), { status: 'Approved' });
    } catch (err) {
      console.warn('Firestore Lead Status Notice:', err.message);
    }
  };

  const handleDeleteApplication = async (id) => {
    setLeadApplications(prev => prev.filter(l => l.id !== id));
    try {
      await deleteDoc(doc(db, 'leadApplications', id));
    } catch (err) {
      console.warn('Firestore Lead Delete Notice:', err.message);
    }
  };

  const handleToggleCareersEnabled = async () => {
    const nextVal = !isCareersEnabled;
    setIsCareersEnabled(nextVal);
    try {
      await setDoc(doc(db, 'appSettings', 'global'), { careersEnabled: nextVal }, { merge: true });
    } catch (err) {
      console.warn('Firestore Careers Toggle Notice:', err.message);
    }
  };

  const handleImageCompression = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 1600;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.75));
        };
        img.onerror = () => resolve(e.target.result);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleUploadView = async (e) => {
    e.preventDefault();
    setUploadError('');

    if (!viewTitle.trim()) {
      setUploadError('Please enter a view title.');
      return;
    }
    if (!displayOrder.trim() || isNaN(Number(displayOrder))) {
      setUploadError('Please enter a valid numeric display order.');
      return;
    }

    let finalMediaUrl = '';
    if (viewInputMode === 'url') {
      if (!viewUrl.trim()) {
        setUploadError('Please enter a valid direct media URL.');
        return;
      }
      finalMediaUrl = viewUrl.trim();
    } else {
      if (!selectedFile) {
        setUploadError('Please select a local image file.');
        return;
      }
      setIsUploading(true);
      try {
        finalMediaUrl = await handleImageCompression(selectedFile);
      } catch (err) {
        setUploadError(`Compression error: ${err.message}`);
        setIsUploading(false);
        return;
      }
    }

    setIsUploading(true);
    try {
      const docId = viewTitle.trim().toLowerCase().replace(/[^a-z0-9]/g, '-') || `view-${Date.now()}`;
      const finalType = viewType || (finalMediaUrl.endsWith('.mp4') ? 'video' : 'image');

      const docData = {
        id: docId,
        title: viewTitle.trim().toUpperCase(),
        order: Number(displayOrder) || 1,
        type: finalType,
        mediaType: finalType,
        url: finalMediaUrl,
        mediaUrl: finalMediaUrl,
        src: finalMediaUrl,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'expeditionViews', docId), docData, { merge: true });

      // Reset fields
      setViewTitle('');
      setDisplayOrder('');
      setViewUrl('');
      setSelectedFile(null);
      setUploadProgress(0);
      setIsUploading(false);
    } catch (dbErr) {
      console.error('Firestore save view error:', dbErr);
      setUploadError(`Failed to save view: ${dbErr.message}`);
      setIsUploading(false);
    }
  };

  const handleDeleteView = async (record) => {
    if (!window.confirm(`Are you sure you want to delete "${record.title}"?`)) return;

    try {
      await deleteDoc(doc(db, 'expeditionViews', record.id));
    } catch (err) {
      console.error('Delete view error:', err);
      alert(`Delete failed: ${err.message}`);
    }
  };

  // Toggle inclusion item in form
  const toggleInclusion = (item) => {
    setFormData(prev => {
      const exists = prev.inclusion.includes(item);
      return {
        ...prev,
        inclusion: exists 
          ? prev.inclusion.filter(i => i !== item)
          : [...prev.inclusion, item]
      };
    });
  };

  // Filtered Treks - strictly scoped to canonical codebase routes & DevOps dynamic template pages
  const validTreks = (treks || []).filter(
    t => CANONICAL_TREK_IDS.has(t.id) || Boolean(t.subWebsiteTemplate) || String(t.subWebsiteUrl || t.detailsUrl || '').includes('/treks/template')
  );
  const filteredTreks = validTreks.filter(t => 
    (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.location || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // PREVENT FLASH OF LOGIN MODAL WHILE CHECKING:
  if (!authReady) {
    return (
      <div className="min-h-screen bg-stone-900 flex items-center justify-center text-stone-300 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium tracking-wide">Authenticating Admin Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized && !isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-4 text-autumn-bark relative overflow-hidden font-sans">
        {/* Background glow graphics */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-autumn-maple/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-autumn-rhodo/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm animate-in zoom-in-95 duration-200">
          
          {/* Header */}
          <div className="bg-[#F8F8F6] p-6 border-b border-[#E7E7E4] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  if (onReturnToSite) onReturnToSite();
                  else window.history.replaceState(null, '', '/');
                }}
                className="flex items-center gap-2.5 select-none hover:opacity-95 transition-opacity"
              >
                <div className="w-10 h-10 rounded-full bg-white border border-[#3E2723]/30 shadow-sm flex items-center justify-center overflow-hidden p-1">
                  <img src="/logo.png" alt="BOOTpaths" className="w-full h-full object-contain" />
                </div>
                <span className="text-2xl font-black tracking-tight select-none">
                  <span className="text-[#FF6B00]">BOOT</span>
                  <span className="text-[#8B2626]">paths</span>
                </span>
              </a>
              <div className="h-px w-4 bg-autumn-bark/20 rotate-90"></div>
              <div>
                <span className="text-[10px] text-autumn-bark/60 block font-mono uppercase font-bold tracking-wider">Console Login</span>
              </div>
            </div>
            {onReturnToSite && (
              <button 
                onClick={onReturnToSite}
                className="text-xs text-autumn-bark/60 hover:text-autumn-bark flex items-center gap-1 transition-colors"
                title="Return to Main Site"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Site</span>
              </button>
            )}
          </div>

          <div className="p-6 md:p-8">
            {authView === 'login' ? (
              /* LOGIN VIEW */
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div>
                  <h3 className="font-outfit text-xl font-bold text-autumn-bark">Administrator Sign In</h3>
                  <p className="text-xs text-autumn-bark/70 mt-1">
                    Enter authorized operations credentials to manage active trek inventory.
                  </p>
                </div>

                {authError && (
                  <div className="rounded-xl border border-autumn-rhodo/40 bg-autumn-rhodo/10 p-3.5 text-xs text-autumn-rhodo flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <input 
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="admin@bootpaths.com"
                      className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:ring-1 focus:ring-[#C1571F] focus:border-[#C1571F] transition-all"
                    />
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-autumn-bark/40 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70">
                      Password
                    </label>
                    <button 
                      type="button"
                      onClick={() => { setAuthView('forgot_password'); setAuthError(''); }}
                      className="text-[10px] font-bold uppercase tracking-wider text-autumn-amber hover:text-[#C1571F] transition-colors"
                    >
                      FORGOT PASSWORD?
                    </button>
                  </div>
                  <div className="relative">
                    <input 
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:ring-1 focus:ring-[#C1571F] focus:border-[#C1571F] transition-all"
                    />
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-autumn-bark/40 pointer-events-none" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full h-11 rounded-xl bg-[#C1571F] font-outfit text-xs font-bold uppercase tracking-widest text-white hover:bg-[#A84310] transition-all focus:outline-none focus:ring-2 focus:ring-[#C1571F] flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingAuth ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-stone-950 border-t-transparent"></div>
                      Authenticating...
                    </>
                  ) : (
                    <>Authorize & Access Console</>
                  )}
                </button>
              </form>
            ) : (
              /* FORGOT PASSWORD VIEW */
              <form onSubmit={handlePasswordResetSubmit} className="space-y-5">
                <div>
                  <h3 className="font-outfit text-xl font-bold text-autumn-bark">Password Reset Pipeline</h3>
                  <p className="text-xs text-autumn-bark/70 mt-1">
                    Request an administrator account recovery link.
                  </p>
                </div>

                {resetSuccess ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-400 flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Recovery Link Sent!</span>
                        <span className="text-autumn-bark/80 block mt-1">
                          A password recovery link has been dispatched to <strong>{emailInput}</strong>. Please check your admin mailbox.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setAuthView('login'); setResetSuccess(false); setAuthError(''); }}
                      className="w-full h-10 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] font-outfit text-xs font-bold uppercase tracking-wider text-autumn-bark hover:bg-[#E7E7E4]/50 transition-all flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Return to Login
                    </button>
                  </div>
                ) : (
                  <>
                    {authError && (
                      <div className="rounded-xl border border-autumn-rhodo/40 bg-autumn-rhodo/10 p-3.5 text-xs text-autumn-rhodo flex items-center gap-2.5">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                        Registered Admin Email
                      </label>
                      <div className="relative">
                        <input 
                          type="email"
                          required
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          placeholder="admin@bootpaths.com"
                          className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:ring-1 focus:ring-[#C1571F] focus:border-[#C1571F] transition-all"
                        />
                        <Mail className="absolute left-3.5 top-3 h-4 w-4 text-autumn-bark/40 pointer-events-none" />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingAuth}
                      className="w-full h-11 rounded-xl bg-[#C1571F] font-outfit text-xs font-bold uppercase tracking-widest text-white hover:bg-[#A84310] transition-all focus:outline-none focus:ring-2 focus:ring-[#C1571F] flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSubmittingAuth ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-stone-950 border-t-transparent"></div>
                          Sending Link...
                        </>
                      ) : (
                        <>Send Recovery Link</>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => { setAuthView('login'); setAuthError(''); }}
                      className="w-full text-center text-xs text-autumn-bark/60 hover:text-autumn-bark transition-colors pt-2 block"
                    >
                      ← Return to Login
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED: FULL ADMIN PORTAL
  return (
    <div className="min-h-screen bg-[#F8F8F6] text-autumn-bark font-sans">
      
      {/* 1. PERSISTENT ADMIN STATUS NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#E7E7E4] bg-[#F8F8F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-8">
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  if (onReturnToSite) onReturnToSite();
                  else window.history.replaceState(null, '', '/');
                }}
                className="flex items-center gap-2.5 select-none hover:opacity-95 transition-opacity"
              >
                <div className="w-10 h-10 rounded-full bg-white border border-[#3E2723]/30 shadow-sm flex items-center justify-center overflow-hidden p-1">
                  <img src="/logo.png" alt="BOOTpaths" className="w-full h-full object-contain" />
                </div>
                <span className="text-2xl font-black tracking-tight select-none">
                  <span className="text-[#FF6B00]">BOOT</span>
                  <span className="text-[#8B2626]">paths</span>
                </span>
              </a>
              <span className="text-[10px] text-autumn-bark/60 font-mono uppercase font-bold tracking-wider hidden sm:inline">Console</span>
            </div>
            
            <div className="hidden md:flex items-center gap-2 pl-4 border-l border-autumn-bark/10 text-xs text-autumn-bark/70">
              <KeyRound className="h-3.5 w-3.5 text-autumn-amber" />
              <span>Admin: <strong className="text-autumn-bark font-mono">{activeUser?.email || 'admin@bootpaths.com'}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onReturnToSite && (
              <button 
                onClick={onReturnToSite}
                className="h-9 px-3 rounded-lg border border-autumn-bark/20 bg-autumn-mist/5 text-xs font-bold uppercase tracking-wider text-autumn-bark hover:bg-autumn-mist/10 transition-colors flex items-center gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Main Site</span>
              </button>
            )}

            <button
              onClick={handleLogout}
              className="h-9 px-3 sm:px-4 rounded-lg bg-autumn-rhodo/20 border border-autumn-rhodo/40 text-xs font-bold uppercase tracking-wider text-rose-300 hover:bg-autumn-rhodo/40 transition-colors flex items-center gap-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout Console</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="mx-auto max-w-7xl p-4 sm:p-8 space-y-6">

        {/* Tab Switcher */}
        <div className="flex gap-4 border-b border-autumn-bark/10 pb-1 overflow-x-auto scrollbar-none whitespace-nowrap">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${
              activeTab === 'inventory' 
                ? 'border-autumn-maple text-autumn-maple' 
                : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
            }`}
          >
            Trek Inventory
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'bookings' 
                ? 'border-[#C1571F] text-[#C1571F]' 
                : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
            }`}
          >
            <span>BOOKINGS &amp; RESERVATIONS</span>
            <span className="px-2 py-0.5 rounded-full bg-[#C1571F]/15 text-[#C1571F] text-[10px] font-extrabold">
              {displayBookings.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('blogs')}
            className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'blogs' 
                ? 'border-autumn-maple text-autumn-maple' 
                : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
            }`}
          >
            <span>BLOG &amp; STORY MODERATION</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              blogs.filter(b => b.status === 'pending').length > 0
                ? 'bg-amber-500 text-white'
                : 'bg-[#C1571F]/15 text-[#C1571F]'
            }`}>
              {blogs.filter(b => b.status === 'pending').length} Pending
            </span>
          </button>
          {featureFlags.enableLeadApplications && (
            <button
              onClick={() => setActiveTab('leads')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 ${
                activeTab === 'leads' 
                  ? 'border-autumn-maple text-autumn-maple' 
                  : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
              }`}
            >
              Lead Applications ({leadApplications.filter(l => l.status === 'Pending').length} Pending)
            </button>
          )}
          {featureFlags.enableExpeditionViews && (
            <button
              onClick={() => setActiveTab('views')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 ${
                activeTab === 'views' 
                  ? 'border-autumn-maple text-autumn-maple' 
                  : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
              }`}
            >
              Expedition Views ({(expeditionViews || []).length})
            </button>
          )}
          {featureFlags.enableSocialFeeds && (
            <button
              onClick={() => setActiveTab('social')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 ${
                activeTab === 'social' 
                  ? 'border-autumn-maple text-autumn-maple' 
                  : 'border-transparent text-autumn-bark/60 hover:text-autumn-bark'
              }`}
            >
              Social Feeds
            </button>
          )}
        </div>

        {activeTab === 'inventory' && (
          <>
            {/* HEADER & ACTION BAR */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm">
          <div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-black text-autumn-bark">
              Trek Inventory Management
            </h1>
            <p className="text-xs text-autumn-bark/70 mt-1">
              Create, modify pricing, manage live available slots, or archive active packages.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inventory..."
                className="w-full sm:w-64 h-11 pl-10 pr-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:border-autumn-maple"
              />
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-autumn-bark/40 pointer-events-none" />
            </div>

            {/* Seed All Treks Button */}
            <button
              onClick={handleSeedAllTreks}
              disabled={isSeeding}
              className="h-11 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 font-outfit text-xs font-bold uppercase tracking-wider text-white transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              title="Adds newly uploaded treks without modifying existing images, prices, dates, or slots"
            >
              <span>⚡ {isSeeding ? 'Syncing...' : 'SYNC NEW TREKS ONLY'}</span>
            </button>

            {/* Purge Obsolete Treks Button */}
            <button
              onClick={handlePurgeObsoletePackages}
              disabled={isPurging}
              className="h-11 px-4 rounded-xl bg-red-600/90 hover:bg-red-700 font-outfit text-xs font-bold uppercase tracking-wider text-white transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              title="Delete extra packages not existing in public/treks/"
            >
              <Trash2 className="h-4 w-4" />
              <span>{isPurging ? 'Purging...' : 'Purge Extra Packages'}</span>
            </button>

            {/* Test Sandbox Button */}
            <button
              onClick={handleOpenTestSandbox}
              disabled={isLaunchingSandbox}
              className="h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 border border-amber-500/60 font-outfit text-xs font-extrabold uppercase tracking-wider text-amber-950 transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
              title="Open admin-only Dummy Sandbox Trek sub-website for testing Razorpay, Smart EMI, Sold-out locking, Cancellations &amp; Wallet"
            >
              <span>🧪</span>
              <span>{isLaunchingSandbox ? 'Opening...' : 'TEST SANDBOX'}</span>
            </button>

            {/* Add Trek Button */}
            <button
              onClick={handleOpenCreateModal}
              className="h-11 px-5 rounded-xl bg-[#C1571F] font-outfit text-xs font-bold uppercase tracking-wider text-white hover:bg-[#A84310] transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add New Trek
            </button>
          </div>
        </div>

        {/* INVENTORY STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm">
            <span className="text-xxs uppercase tracking-wider text-autumn-bark/60 font-bold block">Total Packages</span>
            <span className="font-outfit text-2xl font-black text-autumn-bark mt-1 block">{validTreks.length}</span>
          </div>

          <div className="p-5 rounded-xl border border-autumn-amber/20 bg-autumn-amber/5 backdrop-blur-sm">
            <span className="text-xxs uppercase tracking-wider text-autumn-amber font-bold block">Active Slots Available</span>
            <span className="font-outfit text-2xl font-black text-autumn-amber mt-1 block">
              {validTreks.reduce((acc, t) => {
                const bList = normalizeBatches(t);
                if (bList.length > 0) {
                  return acc + bList.reduce((sum, b) => sum + (b.slots || 0), 0);
                }
                return acc + (t.slotsLeft || t.availableSlots || 0);
              }, 0)} Slots
            </span>
          </div>

          <div className="p-5 rounded-xl border border-autumn-maple/20 bg-autumn-maple/5 backdrop-blur-sm">
            <span className="text-xxs uppercase tracking-wider text-autumn-maple font-bold block">Featured High Season Treks</span>
            <span className="font-outfit text-2xl font-black text-autumn-maple mt-1 block">
              {validTreks.filter(t => t.tag === 'FILLING FAST!').length} Packages
            </span>
          </div>
        </div>

        {/* DATA TABLE */}
        <div className="overflow-hidden rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-autumn-bark">
              <thead className="bg-[#F8F8F6] text-[10px] font-bold uppercase tracking-wider text-autumn-bark/60 border-b border-[#E7E7E4]">
                <tr>
                  <th className="py-4 px-6">Trek Package</th>
                  <th className="py-4 px-4">Location & Alt</th>
                  <th className="py-4 px-4">Difficulty</th>
                  <th className="py-4 px-4">Live Slots</th>
                  <th className="py-4 px-4">Price (₹)</th>
                  <th className="py-4 px-4">Badge Tag</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-autumn-mist/10">
                {filteredTreks.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-autumn-bark/50 font-outfit text-sm">
                      No trek packages match your query.
                    </td>
                  </tr>
                ) : (
                  (filteredTreks || []).map((trek) => {
                    const isHidden = trek.isVisible === false || trek.isHidden === true;
                    return (
                    <tr key={trek.id} className={`transition-colors ${isHidden ? 'opacity-60 bg-slate-50/50' : 'hover:bg-[#F8F8F6]'}`}>
                      {/* Title & Image */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img 
                            src={trek.imageUrl || trek.image || trek.bannerImage || trek.cardImage || "/placeholder-trek.jpg"} 
                            alt={trek.title || trek.name || "Trek"}
                            className="h-10 w-10 rounded-lg object-cover border border-[#E7E7E4] shrink-0" 
                          />
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-outfit text-sm font-bold text-autumn-bark block">{trek.title || trek.name}</span>
                              {isTestOnlyTrek(trek) && (
                                <span className="inline-block text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-yellow-300 text-amber-950 border border-amber-500">
                                  🧪 TEST SANDBOX
                                </span>
                              )}
                              {isHidden && !isTestOnlyTrek(trek) && (
                                <span className="inline-block text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                                  HIDDEN
                                </span>
                              )}
                            </div>
                            <span className="text-xxs text-autumn-bark/60 block">{trek.duration}</span>
                          </div>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="py-4 px-4">
                        <div className="space-y-0.5">
                          <span className="flex items-center gap-1 text-autumn-bark/80">
                            <MapPin className="h-3 w-3 text-autumn-amber" />
                            {trek.location}
                          </span>
                          <span className="text-xxs text-autumn-bark/50 block font-mono">
                            {trek.altitude}
                          </span>
                        </div>
                      </td>

                      {/* Difficulty */}
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xxs font-bold uppercase tracking-wider bg-[#F8F8F6] border border-[#E7E7E4]">
                          {trek.difficulty}
                        </span>
                      </td>

                      {/* Slots */}
                      <td className="py-4 px-4">
                        {(() => {
                          const bList = normalizeBatches(trek);
                          const activeB = bList.find(b => b.slots > 0) || bList[0];
                          const sCount = activeB ? activeB.slots : (trek.slotsLeft ?? 0);
                          return (
                            <span className={`font-outfit text-sm font-bold ${sCount <= 4 ? 'text-autumn-rhodo' : 'text-autumn-amber'}`}>
                              {sCount} Left
                            </span>
                          );
                        })()}
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4">
                        {(() => {
                          const bList = normalizeBatches(trek);
                          const derived = derivePackagePricingFromBatches(bList, trek.offerPrice ?? trek.price, trek.originalPrice);
                          return (
                            <div>
                              <span className="font-outfit text-sm font-black text-autumn-maple block">₹{derived.offerPrice?.toLocaleString('en-IN')}</span>
                              {derived.originalPrice > derived.offerPrice && (
                                <span className="text-xxs text-autumn-bark/40 line-through block">₹{derived.originalPrice?.toLocaleString('en-IN')}</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Badge Tag */}
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border ${trek.tagColor || 'bg-autumn-maple/20 text-autumn-maple border-autumn-maple/40'}`}>
                          {trek.tag}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Visibility Toggle Button */}
                          {isHidden ? (
                            <button
                              onClick={() => toggleTrekVisibility(trek.id, true)}
                              className="h-8 w-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 transition-all flex items-center justify-center cursor-pointer text-sm"
                              title="Hidden (Draft/Archived) - Click to Publish"
                            >
                              🙈
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleTrekVisibility(trek.id, false)}
                              className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition-all flex items-center justify-center cursor-pointer text-sm"
                              title="Published (Visible on site) - Click to Hide"
                            >
                              👁️
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEditModal(trek)}
                            className="h-8 w-8 rounded-lg bg-[#F8F8F6] hover:bg-[#C1571F] hover:text-white text-autumn-bark transition-all flex items-center justify-center border border-[#E7E7E4]"
                            title="Edit Package"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => setDeleteConfirmTrek(trek)}
                            className="h-8 w-8 rounded-lg bg-autumn-rhodo/20 border border-autumn-rhodo/40 text-rose-300 hover:bg-autumn-rhodo hover:text-white transition-all flex items-center justify-center"
                            title="Delete Package"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    )}

    {activeTab === 'bookings' && (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* 1. Header Banner */}
        <div className="bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#C1571F] block">
              OPERATIONS &amp; RESERVATIONS CONTROL
            </span>
            <h1 className="font-outfit text-2xl sm:text-3xl font-black text-[#1A1A18] mt-1">
              Bookings &amp; Cancellations Management
            </h1>
            <p className="text-xs text-[#52524E] mt-1 max-w-2xl">
              Real-time tracking of trek participant reservations, payment confirmation, cancellation slot releases, and checkpost roster exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handlePurgeDemoBookings}
              disabled={isPurgingDemo}
              className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all flex items-center gap-2 cursor-pointer font-outfit disabled:opacity-50"
              title="Permanently remove mock / demo bookings from database"
            >
              <Trash2 className="h-4 w-4 text-rose-600" />
              <span>{isPurgingDemo ? 'Purging...' : '🗑️ Purge Demo Bookings'}</span>
            </button>
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Strict PII Masking Active</span>
            </div>
            <a
              href="https://docs.google.com/spreadsheets/d/1K4Vg-FmMCkTrC-PUBZiT0eYFHZ4IOCa_aoYGEK_LQ-o/edit?gid=0#gid=0"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#10B981] hover:bg-[#059669] text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all flex items-center gap-2 cursor-pointer font-outfit"
              title="Open Master_All_Bookings Google Spreadsheet"
            >
              <span>📊 Open Google Spreadsheet</span>
            </a>
            <button
              onClick={handleSyncAllBookingsToSheets}
              disabled={isSyncingSheets}
              className="bg-white border border-[#E7E7E4] hover:bg-[#FAF8F5] text-[#1A1A18] px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-sm transition-all flex items-center gap-2 cursor-pointer font-outfit disabled:opacity-50"
              title="Export all past and current Firestore bookings to Google Sheets"
            >
              <RefreshCw className={`h-4 w-4 text-[#C1571F] ${isSyncingSheets ? 'animate-spin' : ''}`} />
              <span>{isSyncingSheets ? 'Syncing...' : '🔄 Sync Existing Bookings'}</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="h-11 px-5 rounded-xl bg-[#1A1A18] font-outfit text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3E2723] transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              title="Export CSV Roster for Forest Checkpost"
            >
              <Download className="h-4 w-4 text-[#FF6B00]" />
              <span>Download Batch CSV / Attendance Roster</span>
            </button>
          </div>
        </div>

        {/* 2. Top Metric KPI Strip (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Confirmed Bookings */}
          <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-800 block">Confirmed Bookings</span>
              <span className="font-outfit text-3xl font-black text-emerald-950 mt-1 block">{confirmedBookingsCount}</span>
              <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">Active Reservations</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          {/* Total Trekkers */}
          <div className="p-5 rounded-2xl border border-blue-200 bg-blue-50/50 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-800 block">Total Trekkers</span>
              <span className="font-outfit text-3xl font-black text-blue-950 mt-1 block">{totalTrekkersCount}</span>
              <span className="text-[11px] text-blue-700 font-medium mt-0.5 block">Participants Headcount</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-blue-700 flex items-center justify-center shrink-0">
              <Users className="h-6 w-6" />
            </div>
          </div>

          {/* Cancelled Bookings */}
          <div className="p-5 rounded-2xl border border-rose-200 bg-rose-50/50 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-rose-800 block">Cancelled Bookings</span>
              <span className="font-outfit text-3xl font-black text-rose-950 mt-1 block">{cancelledBookingsCount}</span>
              <span className="text-[11px] text-rose-700 font-medium mt-0.5 block">Returned / Released Slots</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-700 flex items-center justify-center shrink-0">
              <XCircle className="h-6 w-6" />
            </div>
          </div>

          {/* Total Revenue */}
          <div className="p-5 rounded-2xl border border-[#FFD8C2] bg-[#FFF2EA]/80 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C1571F] block">Total Revenue</span>
              <span className="font-outfit text-3xl font-black text-[#1A1A18] mt-1 block">₹{totalRevenueAmount.toLocaleString('en-IN')}</span>
              <span className="text-[11px] text-[#C1571F] font-medium mt-0.5 block">Confirmed Payments</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#C1571F]/15 text-[#C1571F] flex items-center justify-center shrink-0">
              <DollarSign className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 3. Filter & Search Strip */}
        <div className="bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Quick Status Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-none pb-1 md:pb-0 whitespace-nowrap">
            {['All', 'Confirmed', 'Pending', 'Cancelled'].map((status) => {
              const isActive = bookingStatusFilter === status;
              return (
                <button
                  key={status}
                  onClick={() => setBookingStatusFilter(status)}
                  className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold font-outfit uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-[#C1571F] text-white shadow-sm'
                      : 'bg-[#F8F8F6] text-[#52524E] hover:bg-[#EFE8D6] hover:text-[#1A1A18]'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          {/* Trek Selector Dropdown & Search Input */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Trek Filter */}
            <select
              value={bookingTrekFilter}
              onChange={(e) => setBookingTrekFilter(e.target.value)}
              className="w-full sm:w-48 h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs font-bold text-[#1A1A18] focus:outline-none focus:border-[#C1571F] cursor-pointer"
            >
              <option value="All">All Expeditions</option>
              {Array.from(new Set([...(treks || []).map(t => t.title), 'Silent Valley Forest Trek & Camping'])).map((title, idx) => (
                <option key={idx} value={title}>{title}</option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                value={bookingSearchQuery}
                onChange={(e) => setBookingSearchQuery(e.target.value)}
                placeholder="Search name, phone, email, ID..."
                className="w-full h-10 pl-9 pr-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-[#1A1A18] placeholder-[#8C8C88] focus:outline-none focus:border-[#C1571F]"
              />
              <Search className="absolute left-3 top-3 h-4 w-4 text-[#8C8C88] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* 4. Bookings Data Table */}
        {bookingsError && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-5 py-3.5 text-xs text-rose-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              <span><strong>Firestore Bookings Notice:</strong> {bookingsError}</span>
            </div>
          </div>
        )}
        <div className="rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#1A1A18]">
              <thead className="bg-[#F8F8F6] text-[10px] uppercase tracking-wider text-[#718096] font-bold border-b border-[#E7E7E4]">
                <tr>
                  <th className="py-4 px-5">Lead Trekker</th>
                  <th className="py-4 px-5">Destination &amp; Batch</th>
                  <th className="py-4 px-5">Headcount</th>
                  <th className="py-4 px-5">Amount Paid</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F5F3]">
                {bookingsLoading && adminBookings.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-[#718096] font-medium">
                      Loading bookings from Firestore...
                    </td>
                  </tr>
                ) : filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-[#718096] font-medium">
                      <div>No booking records match the selected filters.</div>
                      {(bookingStatusFilter !== 'All' || bookingTrekFilter !== 'All' || bookingSearchQuery.trim() || (!showDemoBookings && adminBookings.length > displayBookings.length)) && (
                        <div className="mt-3 flex items-center justify-center gap-2">
                          {(bookingStatusFilter !== 'All' || bookingTrekFilter !== 'All' || bookingSearchQuery.trim()) && (
                            <button
                              type="button"
                              onClick={() => {
                                setBookingStatusFilter('All');
                                setBookingTrekFilter('All');
                                setBookingSearchQuery('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#F8F8F6] border border-[#E7E7E4] text-xs font-bold text-[#1A1A18] hover:bg-[#EFE8D6] cursor-pointer"
                            >
                              Reset Filters
                            </button>
                          )}
                          {!showDemoBookings && adminBookings.length > displayBookings.length && (
                            <button
                              type="button"
                              onClick={() => setShowDemoBookings(true)}
                              className="px-3 py-1.5 rounded-lg bg-[#FFF2EA] border border-[#FFD8C2] text-xs font-bold text-[#C1571F] hover:bg-[#FFE4D4] cursor-pointer"
                            >
                              Show {adminBookings.length - displayBookings.length} Hidden Demo/Test Records
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => {
                    const statusNormalized = (b.status || 'Confirmed').toLowerCase();
                    const isCompleted = (statusNormalized === 'confirmed' || statusNormalized === 'completed') && isTrekCompleted(b.date || b.batchDate || b.selectedDate);
                    const cleanPhone = (b.userPhone || b.phone || b.whatsapp || '').replace(/[^0-9]/g, '');

                    return (
                      <tr key={b.id} className="hover:bg-[#F8F8F6] transition-colors">
                        {/* Lead Trekker */}
                        <td className="py-4 px-5">
                          <div className="font-outfit font-bold text-sm text-[#1A1A18]">
                            {b.userName || b.name || b.leadTrekker || 'Trek Participant'}
                          </div>
                          <div className="text-xs text-[#718096]">
                            {b.userEmail || b.email || 'No email provided'}
                          </div>
                          {cleanPhone ? (
                            <a
                              href={`https://wa.me/${cleanPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold text-xs mt-1 transition-colors"
                              title="Open WhatsApp Chat"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{b.userPhone || b.phone || cleanPhone}</span>
                            </a>
                          ) : (
                            <div className="text-xs text-[#A0AEC0] mt-0.5">No phone provided</div>
                          )}
                          <div className="text-[10px] text-[#A0AEC0] font-mono mt-0.5">
                            ID: {b.id}
                          </div>
                        </td>

                        {/* Destination & Batch */}
                        <td className="py-4 px-5">
                          <span className="font-outfit font-bold text-sm text-[#1A1A18] block">
                            {b.title || b.trekTitle || 'Expedition'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-[#718096] mt-0.5">
                            <Calendar className="h-3 w-3 text-[#C1571F]" />
                            {b.date || b.batchDate || 'Scheduled Batch'}
                          </span>
                          {(() => {
                            const bookedDisplay = formatBookingDateTime(b.bookedAt || b.createdAt || b.timestamp);
                            const cancelledDisplay = formatBookingDateTime(b.cancelledAt);
                            return (
                              <div className="mt-1.5 space-y-0.5 text-[11px] text-[#718096]">
                                {bookedDisplay && (
                                  <div className="block">
                                    <span className="font-semibold text-[#52524E]">Booked On:</span> {bookedDisplay}
                                  </div>
                                )}
                                {statusNormalized === 'cancelled' && cancelledDisplay && (
                                  <div className="block text-rose-700">
                                    <span className="font-semibold">Cancelled On:</span> {cancelledDisplay}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        {/* Headcount */}
                        <td className="py-4 px-5">
                          {(() => {
                            const rosterList = Array.isArray(b.trekkersList) && b.trekkersList.length > 0
                              ? b.trekkersList
                              : (Array.isArray(b.trekkers) ? b.trekkers : []);
                            const countNum = Number(b.trekkersCount || (typeof b.trekkers === 'number' ? b.trekkers : rosterList.length) || 1);
                            const leadMaskedId = b.govtId || b.idCardNumber;
                            return (
                              <>
                                <span className="font-bold font-outfit text-sm text-[#1A1A18] block">
                                  {countNum} {countNum === 1 ? 'Person' : 'Persons'}
                                </span>
                                {rosterList.length > 0 ? (
                                  <div className="mt-1.5 space-y-1">
                                    {rosterList.map((t, idx) => {
                                      const idStr = t.idCardNumber || (t.idType && (t.govtId || t.idNumber) ? `${t.idType}: ${t.govtId || t.idNumber}` : (t.govtId || t.idNumber || ''));
                                      const tAge = computeAgeFromDob(t.dob, t.age);
                                      return (
                                        <div key={idx} className="text-[10px] bg-[#F8F8F6] border border-[#E7E7E4] px-2 py-0.5 rounded font-mono text-[#52524E] flex items-center justify-between gap-2 max-w-[260px]">
                                          <span className="truncate">
                                            {t.fullName || t.name || `Trekker #${idx + 1}`}{tAge ? ` (${tAge}y)` : ''}
                                          </span>
                                          <span className="font-semibold text-emerald-700 shrink-0">
                                            {idStr ? maskGovtIdCard(idStr) : 'Permit OK'}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : leadMaskedId ? (
                                  <span className="inline-block mt-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                    {maskGovtIdCard(leadMaskedId)}
                                  </span>
                                ) : null}
                              </>
                            );
                          })()}
                        </td>

                        {/* Amount Paid */}
                        <td className="py-4 px-5">
                          <div className="font-outfit font-black text-sm text-[#C1571F]">
                            ₹{Number(b.price || b.totalPrice || 0).toLocaleString('en-IN')}
                          </div>
                          {b.paymentId && (
                            <span className="text-[10px] text-[#A0AEC0] font-mono block">
                              PayID: {b.paymentId}
                            </span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-4 px-5">
                          {statusNormalized === 'confirmed' ? (
                            isCompleted ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
                                <CheckCircle2 className="h-3 w-3" />
                                Completed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
                                <CheckCircle2 className="h-3 w-3" />
                                Confirmed
                              </span>
                            )
                          ) : statusNormalized === 'completed' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
                              <CheckCircle2 className="h-3 w-3" />
                              Completed
                            </span>
                          ) : statusNormalized === 'pending' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 text-[10px] font-extrabold uppercase tracking-wider">
                              <AlertTriangle className="h-3 w-3" />
                              Pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-700 text-[10px] font-extrabold uppercase tracking-wider">
                              <XCircle className="h-3 w-3" />
                              Cancelled
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {statusNormalized === 'pending' && (
                              <button
                                onClick={() => handleConfirmBooking(b)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                title="Approve & confirm booking"
                              >
                                Confirm Booking
                              </button>
                            )}
                            {statusNormalized === 'confirmed' && (
                              isCompleted ? (
                                <span
                                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase tracking-wider cursor-not-allowed select-none inline-flex items-center gap-1"
                                  title="Expedition completed"
                                >
                                  Completed
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleCancelBooking(b)}
                                  className="px-3.5 py-2 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 border border-rose-500/30 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                  title="Cancel booking & release slot"
                                >
                                  Cancel Booking
                                </button>
                              )
                            )}
                            {statusNormalized === 'completed' && (
                              <span
                                className="px-3.5 py-2 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase tracking-wider cursor-not-allowed select-none gap-1"
                                title="Expedition completed"
                              >
                                Completed
                              </span>
                            )}
                            {statusNormalized === 'cancelled' && (
                              <span
                                className="px-3.5 py-2 min-h-[44px] inline-flex items-center justify-center rounded-lg bg-stone-100 text-stone-400 border border-stone-200 text-xs font-bold uppercase tracking-wider cursor-not-allowed select-none gap-1"
                                title="Booking cancelled and locked from accidental re-activation"
                              >
                                LOCKED / CANCELLED
                              </span>
                            )}
                            <button
                              onClick={() => handleDeleteBookingRecord(b)}
                              className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete booking record"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )}

    {activeTab === 'blogs' && (() => {
          const pendingPosts = (blogs || []).filter(b => (b.status || '').toLowerCase() === 'pending');
          const approvedPosts = (blogs || []).filter(isBlogApproved);
          const rejectedPosts = (blogs || []).filter(b => (b.status || '').toLowerCase() === 'rejected');
          const moderatedList =
            blogModFilter === 'pending'
              ? pendingPosts
              : blogModFilter === 'approved'
              ? approvedPosts
              : blogModFilter === 'rejected'
              ? rejectedPosts
              : blogs || [];

          return (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header & Stats Banner */}
            <div className="bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="font-outfit text-xl sm:text-2xl font-black text-autumn-bark">
                  Blog &amp; Story Moderation
                </h1>
                <p className="text-xs text-autumn-bark/70 mt-1">
                  Review community trekker story submissions, approve or reject pending posts, edit content, and publish official trail guides.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="px-3.5 py-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-bold font-outfit">
                  {pendingPosts.length} Pending Review
                </div>
                <div className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold font-outfit">
                  {approvedPosts.length} Approved
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingStoryModal({ isOpen: true, editingBlog: null, forceOfficial: true })
                  }
                  className="h-10 inline-flex items-center gap-2 rounded-xl bg-[#C85A17] hover:bg-[#a94910] text-[#FFFFFF] font-bold px-4 font-outfit text-xs uppercase tracking-wider transition-all duration-300 shadow-sm cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Write Official Blog
                </button>
              </div>
            </div>

            {adminStoryToast && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                {adminStoryToast}
              </div>
            )}

            {/* Moderation Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'pending', label: `Pending Review (${pendingPosts.length})` },
                { key: 'approved', label: `Approved & Live (${approvedPosts.length})` },
                { key: 'rejected', label: `Rejected (${rejectedPosts.length})` },
                { key: 'all', label: `All Stories (${(blogs || []).length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setBlogModFilter(tab.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                    blogModFilter === tab.key
                      ? 'bg-[#C85A17] text-white border-[#C85A17] shadow-sm'
                      : 'bg-white text-autumn-bark/70 border-[#E7E7E4] hover:border-[#C85A17]/40 hover:text-[#C85A17]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Blogs List Table */}
            <div className="rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-autumn-bark">
                  <thead className="bg-[#F8F8F6] text-xxs uppercase tracking-wider text-autumn-bark/60 font-bold border-b border-[#E7E7E4]">
                    <tr>
                      <th className="py-4 px-5">Cover &amp; Story</th>
                      <th className="py-4 px-5">Author &amp; Role</th>
                      <th className="py-4 px-5">Linked Trek &amp; Region</th>
                      <th className="py-4 px-5">Date</th>
                      <th className="py-4 px-5">Status</th>
                      <th className="py-4 px-5 text-right">Moderation Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-autumn-bark/10">
                    {moderatedList.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-12 text-center text-autumn-bark/50 font-medium">
                          {blogModFilter === 'pending'
                            ? 'No stories waiting for moderation review right now.'
                            : 'No stories match this status filter.'}
                        </td>
                      </tr>
                    ) : (
                      moderatedList.map((post) => {
                        const role = getBlogAuthorRole(post);
                        const statusVal = (post.status || 'pending').toLowerCase();
                        const coverSrc = getBlogCoverUrl(post);
                        const excerptText = getBlogExcerpt(post, 120);
                        return (
                        <tr key={post.id} className="hover:bg-[#F8F8F6] transition-colors">
                          <td className="py-4 px-5 font-medium">
                            <div className="flex items-center gap-3">
                              <img 
                                src={coverSrc} 
                                alt={post.title} 
                                className="h-12 w-16 object-cover rounded-lg border border-[#E7E7E4] bg-stone-200 shrink-0" 
                              />
                              <div className="max-w-xs sm:max-w-sm">
                                <span className="font-outfit text-sm font-bold text-autumn-bark block line-clamp-1">
                                  {post.title}
                                </span>
                                <span className="text-[11px] text-autumn-bark/65 block line-clamp-2 mt-0.5 font-normal">
                                  {excerptText}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <div>
                              <span className="font-semibold block text-autumn-bark">
                                {post.authorName || post.author || 'BOOTpaths Explorer'}
                              </span>
                              <span className={`inline-block text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full mt-1 border ${
                                role === 'admin'
                                  ? 'bg-[#C85A17]/10 text-[#C85A17] border-[#C85A17]/25'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                                {role === 'admin' ? 'Official Guide' : 'Trekker Story'}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <div className="space-y-1">
                              <span className="inline-block rounded-full bg-[#C85A17]/10 border border-[#C85A17]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C85A17]">
                                {post.trekName || post.category || 'General Trail Story'}
                              </span>
                              {post.region && (
                                <span className="block text-[9px] font-bold uppercase tracking-wider text-autumn-bark/50">
                                  {post.region}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-5 text-autumn-bark/70 font-semibold whitespace-nowrap">
                            {formatBlogDate(post) || post.date || '—'}
                          </td>
                          <td className="py-4 px-5">
                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                              isBlogApproved(post)
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                                : statusVal === 'rejected'
                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-700'
                                : 'border-amber-500/30 bg-amber-500/10 text-amber-700'
                            }`}>
                              {statusVal}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                type="button"
                                onClick={() => setViewingBlog(post)}
                                className="h-8 w-8 rounded-full border border-[#E7E7E4] bg-[#F8F8F6] flex items-center justify-center hover:bg-[#E7E7E4]/50 text-autumn-bark transition-all cursor-pointer"
                                title="Preview Full Story"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {!isBlogApproved(post) && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveBlog(post.id)}
                                  className="h-8 px-2.5 rounded-full border border-emerald-600/30 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-all cursor-pointer"
                                  title="Approve & Publish"
                                >
                                  <Check className="h-3 w-3" />
                                  Approve
                                </button>
                              )}

                              {statusVal === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => handleSetRejectedBlog(post.id)}
                                  className="h-8 w-8 rounded-full border border-amber-500/30 bg-amber-50 flex items-center justify-center hover:bg-amber-100 text-amber-700 transition-all cursor-pointer"
                                  title="Reject Submission"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStoryModal({ isOpen: true, editingBlog: post, forceOfficial: false })
                                }
                                className="h-8 w-8 rounded-full border border-[#E7E7E4] bg-[#F8F8F6] flex items-center justify-center hover:bg-[#C85A17]/10 hover:text-[#C85A17] text-autumn-bark transition-all cursor-pointer"
                                title="Edit Story"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>

                              <button 
                                type="button"
                                onClick={() => handleRejectBlog(post.id)}
                                className="h-8 w-8 rounded-full border border-rose-600/30 bg-rose-600/10 flex items-center justify-center hover:bg-rose-600/20 text-rose-700 transition-all cursor-pointer"
                                title="Delete Permanently"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          );
        })()}

        {/* 3. LEAD CAREERS APPLICATIONS MANAGEMENT */}
        {activeTab === 'leads' && (!featureFlags.enableLeadApplications ? renderLockedModule() : (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header & Global Settings Toggle Switch */}
            <div className="bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="font-outfit text-xl sm:text-2xl font-black text-autumn-bark">
                  Lead Careers Management
                </h1>
                <p className="text-xs text-autumn-bark/70 mt-1">
                  Manage candidate applications, view certifications and resumes, or toggle careers section visibility.
                </p>
              </div>
              
              <div className="flex items-center gap-4 bg-[#F8F8F6] border border-[#E7E7E4] rounded-xl px-4 py-2 shrink-0">
                <span className="text-[10px] font-bold text-autumn-bark uppercase tracking-wider">
                  Enable Careers Section
                </span>
                <button
                  type="button"
                  onClick={handleToggleCareersEnabled}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                    isCareersEnabled ? 'bg-[#C1571F]' : 'bg-stone-500'
                  }`}
                  aria-label="Toggle Careers Section Visibility"
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isCareersEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Metrics counter card */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm">
                <span className="text-xxs uppercase tracking-wider text-autumn-bark/60 font-bold block">Total Applications Received</span>
                <span className="font-outfit text-2xl font-black text-autumn-bark mt-1 block">
                  {leadApplications.length} Lead Applications
                </span>
              </div>
              <div className="p-5 rounded-xl border border-autumn-amber/20 bg-autumn-amber/5 backdrop-blur-sm">
                <span className="text-xxs uppercase tracking-wider text-[#C1571F] font-bold block">Pending Review</span>
                <span className="font-outfit text-2xl font-black text-[#C1571F] mt-1 block">
                  {leadApplications.filter(l => l.status === 'Pending').length} Candidates
                </span>
              </div>
              <div className="p-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-sm">
                <span className="text-xxs uppercase tracking-wider text-emerald-400 font-bold block">Approved Leads</span>
                <span className="font-outfit text-2xl font-black text-emerald-400 mt-1 block">
                  {leadApplications.filter(l => l.status === 'Approved').length} Guides
                </span>
              </div>
            </div>

            {/* Applications Table */}
            <div className="rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-autumn-bark">
                  <thead className="bg-[#F8F8F6] text-xxs uppercase tracking-wider text-autumn-bark/60 font-bold border-b border-[#E7E7E4]">
                    <tr>
                      <th className="py-4 px-5">Candidate Name</th>
                      <th className="py-4 px-5">Contact (WhatsApp)</th>
                      <th className="py-4 px-5">Experience & Credentials</th>
                      <th className="py-4 px-5">Regions</th>
                      <th className="py-4 px-5">Date</th>
                      <th className="py-4 px-5">Status</th>
                      <th className="py-4 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-autumn-bark/10">
                    {(leadApplications || []).length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-12 text-center text-autumn-bark/50">
                          No expedition lead applications received yet.
                        </td>
                      </tr>
                    ) : (
                      (leadApplications || []).map((app) => (
                        <tr key={app.id} className="hover:bg-[#F8F8F6] transition-colors">
                          {/* Full Name & Resume */}
                          <td className="py-4 px-5 font-semibold">
                            <div>
                              <span className="font-outfit text-sm font-bold text-autumn-bark block">{app.fullName}</span>
                              <span className="text-[10px] text-autumn-bark/50 block mt-0.5">{app.resumeFilename}</span>
                            </div>
                          </td>

                          {/* Contact Info */}
                          <td className="py-4 px-5 font-medium font-mono text-autumn-bark/80">
                            {app.phone}
                          </td>

                          {/* Experience */}
                          <td className="py-4 px-5">
                            <p className="max-w-xs text-xxs text-autumn-bark/80 leading-relaxed line-clamp-2" title={app.experience}>
                              {app.experience}
                            </p>
                          </td>

                          {/* Regions */}
                          <td className="py-4 px-5">
                            <span className="text-[10px] font-bold text-[#C1571F] bg-autumn-maple/10 border border-autumn-maple/20 px-2 py-0.5 rounded uppercase">
                              {app.regions}
                            </span>
                          </td>

                          {/* Date */}
                          <td className="py-4 px-5 text-autumn-bark/60">
                            {app.date}
                          </td>

                          {/* Status */}
                          <td className="py-4 px-5">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase border ${
                              app.status === 'Approved'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-450'
                                : app.status === 'Contacted'
                                ? 'bg-autumn-amber/10 border-autumn-amber/30 text-autumn-amber'
                                : 'bg-autumn-rhodo/10 border-autumn-rhodo/30 text-autumn-rhodo'
                            }`}>
                              {app.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-5 text-right">
                            <div className="flex items-center justify-end gap-2 shrink-0">
                              {/* Resume Download */}
                              <a
                                href={app.resumeUrl}
                                download={app.resumeFilename}
                                className="h-8 px-2.5 rounded-lg border border-[#E7E7E4] bg-[#F8F8F6] flex items-center justify-center hover:bg-[#E7E7E4]/50 text-autumn-bark text-[10px] font-bold uppercase tracking-wider transition-all gap-1"
                                title="Download CV File"
                              >
                                <Upload className="h-3.5 w-3.5 rotate-180" />
                                <span>CV</span>
                              </a>

                              {/* Mark as Contacted */}
                              {app.status === 'Pending' && (
                                <button
                                  onClick={() => handleMarkContacted(app.id)}
                                  className="h-8 w-8 rounded-lg border border-autumn-amber/30 bg-autumn-amber/10 flex items-center justify-center hover:bg-autumn-amber/20 text-[#C1571F] transition-all"
                                  title="Mark as Contacted"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {/* Approve candidate */}
                              {app.status !== 'Approved' && (
                                <button
                                  onClick={() => handleApproveLead(app.id)}
                                  className="h-8 w-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center hover:bg-emerald-500/20 text-emerald-400 transition-all"
                                  title="Approve Expedition Lead"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {/* Delete Application */}
                              <button
                                onClick={() => handleDeleteApplication(app.id)}
                                className="h-8 w-8 rounded-lg border border-autumn-rhodo/30 bg-autumn-rhodo/10 flex items-center justify-center hover:bg-autumn-rhodo/20 text-autumn-rhodo transition-all"
                                title="Delete Candidate Application"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        ))}`

        {activeTab === 'views' && (!featureFlags.enableExpeditionViews ? renderLockedModule() : (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header Description */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm">
              <div>
                <h1 className="font-outfit text-2xl sm:text-3xl font-black text-autumn-bark">
                  Expedition Views Management
                </h1>
                <p className="text-xs text-autumn-bark/70 mt-1">
                  Upload custom showcase images and looping videos directly to Firebase Storage and update the homepage Hero background section in real-time.
                </p>
              </div>
            </div>

            {/* Split layout: Upload Form & Live Preview vs Gallery List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Side: Upload Panel */}
              <div className="lg:col-span-4 space-y-6">
                <div className="rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm p-6 space-y-5">
                  <h3 className="font-outfit text-lg font-bold text-autumn-bark border-b border-[#E7E7E4] pb-3 flex items-center gap-2">
                    <Upload className="h-5 w-5 text-[#C1571F]" />
                    Upload New View
                  </h3>

                  {uploadError && (
                    <div className="p-3 rounded-lg bg-autumn-rhodo/10 border border-autumn-rhodo/30 text-autumn-rhodo text-xxs font-semibold flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  <form onSubmit={handleUploadView} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-2">View Title</label>
                      <input 
                        type="text"
                        value={viewTitle}
                        onChange={(e) => setViewTitle(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F]/60 transition-all"
                        placeholder="e.g. SANDAKPHU"
                        disabled={isUploading}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-2">Display Order</label>
                      <input 
                        type="number"
                        min="1"
                        value={displayOrder}
                        onChange={(e) => setDisplayOrder(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F]/60 transition-all"
                        placeholder="e.g. 4"
                        disabled={isUploading}
                      />
                    </div>

                    {/* Format Selector: Image vs Video */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-2">Media Format</label>
                      <div className="flex gap-4 text-xs font-semibold">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name="viewType" 
                            value="image" 
                            checked={viewType === 'image'}
                            onChange={() => setViewType('image')}
                            className="accent-[#C1571F]"
                          />
                          <span>Image</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name="viewType" 
                            value="video" 
                            checked={viewType === 'video'}
                            onChange={() => setViewType('video')}
                            className="accent-[#C1571F]"
                          />
                          <span>Looping Video (.mp4)</span>
                        </label>
                      </div>
                    </div>

                    {/* Source Selector: Direct URL vs Upload */}
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-2">Media Source</label>
                      <div className="flex gap-4 text-xs font-semibold mb-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name="viewInputMode" 
                            value="url" 
                            checked={viewInputMode === 'url'}
                            onChange={() => setViewInputMode('url')}
                            className="accent-[#C1571F]"
                          />
                          <span>Direct Media URL</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name="viewInputMode" 
                            value="upload" 
                            checked={viewInputMode === 'upload'}
                            onChange={() => setViewInputMode('upload')}
                            className="accent-[#C1571F]"
                          />
                          <span>Upload Local Image</span>
                        </label>
                      </div>

                      {viewInputMode === 'url' ? (
                        <input 
                          type="url"
                          value={viewUrl}
                          onChange={(e) => setViewUrl(e.target.value)}
                          placeholder="Direct URL (https://... MP4 / WebP / JPG)"
                          className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-[#52524E]/50 focus:outline-none focus:border-[#C1571F]/60 transition-all"
                        />
                      ) : (
                        <label 
                          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOver(false);
                            const file = e.dataTransfer.files[0];
                            if (file) setSelectedFile(file);
                          }}
                          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer block transition-all ${
                            dragOver 
                              ? 'border-[#C1571F] bg-[#F8F8F6] scale-[0.99]' 
                              : selectedFile 
                                ? 'border-emerald-500/40 bg-emerald-500/5' 
                                : 'border-[#E7E7E4] bg-[#F8F8F6] hover:border-[#C1571F]'
                          }`}
                        >
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) setSelectedFile(file);
                            }}
                            className="hidden"
                            disabled={isUploading}
                          />
                          
                          {selectedFile ? (
                            <div className="space-y-2">
                              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
                              <div className="text-xs font-bold text-autumn-bark truncate max-w-[200px] mx-auto">
                                {selectedFile.name}
                              </div>
                              <div className="text-[10px] text-autumn-bark/50">
                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Auto-compressed &lt; 700KB
                              </div>
                              <div className="text-[10px] text-[#C1571F] font-semibold hover:underline">Click to change file</div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <Upload className="h-8 w-8 text-[#C1571F]/60 mx-auto" />
                              <div className="text-xs font-bold text-autumn-bark">Drag and drop local image</div>
                              <div className="text-[10px] text-autumn-bark/50">Auto-resizes &amp; compresses Base64</div>
                            </div>
                          )}
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isUploading || !viewTitle.trim() || !displayOrder.trim() || (viewInputMode === 'url' ? !viewUrl.trim() : !selectedFile)}
                      className="w-full h-12 bg-[#C1571F] hover:bg-[#A84310] disabled:bg-stone-300 text-white font-outfit text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 mt-4 cursor-pointer"
                    >
                      {isUploading ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                          Saving View...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          Publish View
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Side: Showcase Gallery Table */}
              <div className="lg:col-span-8">
                <div className="rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm p-6">
                  <h3 className="font-outfit text-lg font-bold text-autumn-bark border-b border-[#E7E7E4] pb-3 flex items-center gap-2 mb-6">
                    <Compass className="h-5 w-5 text-[#C1571F]" />
                    Live Slideshow Gallery
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E7E7E4] text-[10px] font-bold uppercase tracking-wider text-[#52524E]">
                          <th className="py-3 px-4">Preview</th>
                          <th className="py-3 px-4">Title</th>
                          <th className="py-3 px-4">Order</th>
                          <th className="py-3 px-4">Format</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E7E4] text-xs">
                        {(expeditionViews || []).length === 0 ? (
                          <tr>
                            <td colSpan="5" className="py-12 text-center text-autumn-bark/40 italic">
                              No custom showcase views uploaded yet. Using default landing assets.
                            </td>
                          </tr>
                        ) : (
                          (expeditionViews || []).map((record) => (
                            <tr key={record.id} className="hover:bg-[#F8F8F6] transition-colors">
                              <td className="py-3 px-4">
                                <div className="h-12 w-20 rounded-lg overflow-hidden border border-[#E7E7E4] bg-[#F8F8F6] flex items-center justify-center">
                                  {record.mediaType === 'video' ? (
                                    <video 
                                      src={record.mediaUrl}
                                      className="h-full w-full object-cover"
                                      muted
                                      playsInline
                                    />
                                  ) : (
                                    <img 
                                      src={record.mediaUrl}
                                      alt={record.title}
                                      className="h-full w-full object-cover"
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-bold uppercase text-[#1A1A18]">
                                {record.title}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-[#C1571F]">
                                #{record.order}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  record.mediaType === 'video' 
                                    ? 'bg-[#C1571F]/10 text-[#C1571F] border border-[#C1571F]/20'
                                    : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                }`}>
                                  {record.mediaType}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={() => handleDeleteView(record)}
                                  className="h-8 w-8 rounded-lg border border-autumn-rhodo/30 bg-autumn-rhodo/10 flex items-center justify-center hover:bg-autumn-rhodo/20 text-autumn-rhodo transition-all"
                                  title="Delete View"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          </div>
        ))}`

        {activeTab === 'social' && (!featureFlags.enableSocialFeeds ? renderLockedModule() : (
          <div className="space-y-6">
            <div className="bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm">
              <h1 className="font-outfit text-2xl sm:text-3xl font-black text-autumn-bark">
                SOCIAL MEDIA FEEDS MANAGER
              </h1>
              <p className="text-xs text-autumn-bark/70 mt-1">
                Add or delete Instagram posts and YouTube video links featured on the community vibe feed.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Form panel */}
              <div className="lg:col-span-1 bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm h-fit">
                <h3 className="font-outfit text-sm font-bold uppercase tracking-wider text-autumn-bark/80 mb-4">
                  Add New Feed Item
                </h3>

                {feedError && (
                  <div className="mb-4 rounded-xl border border-autumn-rhodo/40 bg-autumn-rhodo/10 p-3.5 text-xs text-autumn-rhodo flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{feedError}</span>
                  </div>
                )}

                <form onSubmit={handleSaveSocialFeed} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                      Media Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSocialType('instagram')}
                        className={`h-10 rounded-xl border font-outfit text-xs font-bold uppercase tracking-wider transition-colors ${
                          socialType === 'instagram'
                            ? 'bg-[#C1571F] text-white border-[#C1571F]'
                            : 'border-[#E7E7E4] bg-[#F8F8F6] text-[#52524E] hover:bg-[#E7E7E4]/50'
                        }`}
                      >
                        Instagram
                      </button>
                      <button
                        type="button"
                        onClick={() => setSocialType('youtube')}
                        className={`h-10 rounded-xl border font-outfit text-xs font-bold uppercase tracking-wider transition-colors ${
                          socialType === 'youtube'
                            ? 'bg-[#C1571F] text-white border-[#C1571F]'
                            : 'border-[#E7E7E4] bg-[#F8F8F6] text-[#52524E] hover:bg-[#E7E7E4]/50'
                        }`}
                      >
                        YouTube
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="feed-title" className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                      Label / Title (e.g. Malayali Trekking Guide)
                    </label>
                    <input
                      type="text"
                      id="feed-title"
                      required
                      placeholder="Enter a description label"
                      value={socialTitle}
                      onChange={(e) => setSocialTitle(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>

                  <div>
                    <label htmlFor="feed-url" className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                      Post / Video URL
                    </label>
                    <input
                      type="url"
                      id="feed-url"
                      required
                      placeholder={socialType === 'instagram' ? 'https://instagram.com/p/...' : 'https://youtube.com/watch?v=...'}
                      value={socialUrl}
                      onChange={(e) => setSocialUrl(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>

                   <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1.5">
                      UPLOAD THUMBNAIL IMAGE (FROM DEVICE)
                    </label>
                    
                    {!socialThumbnailUrl ? (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setSocialDragOver(true);
                        }}
                        onDragLeave={() => setSocialDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setSocialDragOver(false);
                          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                            const file = e.dataTransfer.files[0];
                            handleThumbnailFileChange(file);
                          }
                        }}
                        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                          socialDragOver
                            ? 'border-[#C1571F] bg-[#F8F8F6] scale-[0.99]'
                            : 'border-[#E7E7E4] bg-[#F8F8F6] hover:bg-[#E7E7E4]/50'
                        }`}
                      >
                        <input
                          type="file"
                          id="thumbnail-upload"
                          accept="image/png, image/jpeg, image/webp"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleThumbnailFileChange(e.target.files[0]);
                            }
                          }}
                        />
                        <label htmlFor="thumbnail-upload" className="cursor-pointer block">
                          <span className="block text-2xl mb-1.5">📁</span>
                          <span className="block text-[11px] font-medium text-autumn-bark/80">
                            Drag & drop an image, or <span className="text-autumn-maple underline font-bold">browse</span>
                          </span>
                          <span className="block text-[9px] text-autumn-bark/40 mt-1 uppercase tracking-wider">
                            PNG, JPEG, WEBP ONLY
                          </span>
                        </label>
                      </div>
                    ) : (
                      <div className="relative rounded-xl overflow-hidden border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm p-3 flex items-center gap-3">
                        <img
                          src={socialThumbnailUrl}
                          alt="Thumbnail Preview"
                          className="w-16 h-16 object-cover rounded-lg border border-[#E7E7E4]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-bold text-autumn-bark/70 truncate">Thumbnail Loaded</div>
                          <div className="text-[9px] text-autumn-bark/40 uppercase tracking-widest mt-0.5">Base64 Source Ready</div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSocialThumbnailUrl('')}
                            className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-rose-500 hover:bg-rose-50 rounded bg-rose-50/50 border border-rose-100 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingFeed}
                    className="w-full h-11 rounded-xl bg-[#C1571F] font-outfit text-xs font-bold uppercase tracking-widest text-white hover:bg-[#A84310] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSavingFeed ? 'Saving...' : 'Add to Feed'}
                  </button>
                </form>
              </div>

              {/* List panel */}
              <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#E7E7E4] rounded-2xl p-6 shadow-sm">
                <h3 className="font-outfit text-sm font-bold uppercase tracking-wider text-autumn-bark/80 mb-4">
                  Active Social Feed Items ({socialFeeds.length})
                </h3>

                {socialFeeds.length === 0 ? (
                  <div className="text-center py-12 text-xs text-autumn-bark/50">
                    No custom items added. Live site is showing default fallback posts.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {socialFeeds.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E7E7E4] bg-[#FFFFFF] p-4 flex flex-col justify-between shadow-sm"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              item.type === 'instagram'
                                ? 'bg-pink-100 text-pink-700 border border-pink-200'
                                : 'bg-red-100 text-red-700 border border-red-200'
                            }`}>
                              {item.type}
                            </span>
                            <span className="text-[10px] text-autumn-bark/40 font-mono">
                              {new Date(item.submittedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 mt-3">
                            {(item.thumbnailUrl || item.imageUrl) ? (
                              <img
                                src={item.thumbnailUrl || item.imageUrl}
                                alt="Feed preview"
                                className="w-12 h-12 object-cover rounded border border-[#E7E7E4] shrink-0 bg-[#F8F8F6]"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded border border-[#E7E7E4] shrink-0 bg-gradient-to-tr from-autumn-moss/40 to-autumn-maple/40 flex items-center justify-center text-[10px] font-bold text-autumn-bark/65">
                                Logo
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <h4 className="font-outfit text-xs font-extrabold text-autumn-bark leading-normal line-clamp-1">
                                {item.title}
                              </h4>
                              <p className="text-[9px] text-autumn-bark/60 break-all line-clamp-1 font-mono">
                                {item.url}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#E7E7E4] flex justify-end">
                          <button
                            onClick={() => handleDeleteSocialFeed(item.id)}
                            className="h-8 w-8 rounded bg-autumn-rhodo/10 hover:bg-autumn-rhodo/20 text-autumn-rhodo flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete Item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}`
      </main>

      {/* WRITE NEW ARTICLE MODAL */}
      {isBlogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] text-[#1A1A18] shadow-xl animate-in zoom-in-95 duration-300 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="bg-[#F8F8F6] p-5 flex justify-between items-center border-b border-[#E7E7E4] shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-autumn-maple/10 flex items-center justify-center text-autumn-maple border border-autumn-maple/20">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-outfit text-base font-bold uppercase tracking-wider text-[#1A1A18]">
                    Write New Blog Article
                  </h3>
                  <span className="text-[10px] uppercase tracking-widest text-[#C1571F] font-semibold block mt-0.5">
                    Publish Directly to BOOTpaths Blog
                  </span>
                </div>
              </div>
              <button 
                onClick={() => {
                  setIsBlogModalOpen(false);
                  resetBlogForm();
                }}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-[#E7E7E4] text-[#52524E] hover:text-[#1A1A18] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleCreateBlogSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {blogFormError && (
                <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/10 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{blogFormError}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Article Title</label>
                <input 
                  type="text" 
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  placeholder="e.g., Ultimate Gear Checklist for Brahmagiri Trek"
                  className="h-11 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C1571F]/60 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Category Tag</label>
                <select 
                  value={blogCategory}
                  onChange={(e) => setBlogCategory(e.target.value)}
                  className="h-11 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] px-4 text-sm text-[#1A1A18] outline-none focus:border-[#C1571F]/60 transition-colors cursor-pointer"
                >
                  <option value="Western Ghats">Western Ghats</option>
                  <option value="Himalayan Guides">Himalayan Guides</option>
                  <option value="Gear">Gear</option>
                  <option value="Safety">Safety</option>
                  <option value="Trail Guide">Trail Guide</option>
                  <option value="Eco-Initiatives">Eco-Initiatives</option>
                </select>
              </div>

              {/* Author Details (Name & Role) */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Author Name</label>
                  <input 
                    type="text" 
                    value={blogAuthor}
                    onChange={(e) => setBlogAuthor(e.target.value)}
                    placeholder="e.g., Sreelesh"
                    className="h-11 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C1571F]/60 transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Author Role/Badge</label>
                  <input 
                    type="text" 
                    value={blogAuthorRole}
                    onChange={(e) => setBlogAuthorRole(e.target.value)}
                    placeholder="e.g., Lead Mountaineer"
                    className="h-11 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C1571F]/60 transition-colors"
                  />
                </div>
              </div>

              {/* Cover Image URL / Drag Upload */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Cover Image Option</label>
                <div className="flex gap-4 text-xs font-semibold text-[#52524E] mb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="imageOption" 
                      checked={blogImageOption === 'url'} 
                      onChange={() => setBlogImageOption('url')}
                      className="accent-[#C1571F]"
                    />
                    <span>Image URL</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="imageOption" 
                      checked={blogImageOption === 'upload'} 
                      onChange={() => setBlogImageOption('upload')}
                      className="accent-[#C1571F]"
                    />
                    <span>Direct Upload</span>
                  </label>
                </div>

                {blogImageOption === 'url' ? (
                  <input 
                    type="text" 
                    value={blogCoverUrl}
                    onChange={(e) => setBlogCoverUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="h-11 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C1571F]/60 transition-colors"
                  />
                ) : (
                  <div>
                    {blogCoverUrl ? (
                      <div className="relative group rounded-xl overflow-hidden border border-[#E7E7E4] bg-[#F8F8F6] p-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <img 
                            src={blogCoverUrl} 
                            alt="Preview" 
                            className="h-14 w-20 object-cover rounded-lg border border-[#E7E7E4]"
                          />
                          <div>
                            <span className="text-xs font-semibold text-[#1A1A18]">Uploaded Image</span>
                            <span className="text-[10px] text-[#52524E]/50 block">Ready to publish</span>
                          </div>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setBlogCoverUrl('')}
                          className="h-8 w-8 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          title="Remove Image"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => { e.preventDefault(); setBlogIsDragOver(true); }}
                        onDragLeave={() => setBlogIsDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setBlogIsDragOver(false);
                          const file = e.dataTransfer.files[0];
                          if (file && file.type.startsWith('image/')) {
                            const reader = new FileReader();
                            reader.onload = (event) => setBlogCoverUrl(event.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                        onClick={() => blogFileInputRef.current?.click()}
                        className={`border-2 border-dashed transition-all rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center gap-2 ${
                          blogIsDragOver 
                            ? 'border-[#C1571F] bg-[#F8F8F6]/80 scale-[0.99]' 
                            : 'border-[#E7E7E4] bg-[#F8F8F6] hover:border-[#C1571F]/50'
                        }`}
                      >
                        <input 
                          type="file"
                          ref={blogFileInputRef}
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file && file.type.startsWith('image/')) {
                              const reader = new FileReader();
                              reader.onload = (event) => setBlogCoverUrl(event.target.result);
                              reader.readAsDataURL(file);
                            }
                          }}
                          accept="image/*"
                          className="hidden"
                        />
                        <Upload className="h-6 w-6 text-[#C1571F]" />
                        <div className="text-xs text-[#52524E] font-medium">Click or drag cover image</div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Rich Blog Content Textarea */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#52524E]">Blog Content (Markdown/Rich Paragraphs)</label>
                <textarea 
                  value={blogContent}
                  onChange={(e) => setBlogContent(e.target.value)}
                  placeholder="Write the full content of the article here. Use paragraph spacing to structure your story..."
                  rows="6"
                  className="rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] p-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C1571F]/60 transition-colors resize-none"
                />
              </div>

              <button type="submit" className="hidden" />
            </form>

            {/* Footer Actions */}
            <div className="bg-[#F8F8F6] p-5 border-t border-[#E7E7E4] flex gap-3 shrink-0">
              <button 
                type="button"
                onClick={() => {
                  setIsBlogModalOpen(false);
                  resetBlogForm();
                }}
                className="flex-1 h-11 inline-flex items-center justify-center rounded-xl border border-[#E7E7E4] hover:bg-[#E7E7E4]/40 text-[#52524E] font-outfit text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleCreateBlogSubmit}
                disabled={blogIsSubmitting}
                className="flex-1 h-11 inline-flex items-center justify-center rounded-xl bg-[#C1571F] hover:bg-[#A84310] text-white font-outfit text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer disabled:opacity-55"
              >
                {blogIsSubmitting ? 'Publishing...' : 'Publish Article'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BLOG PREVIEW MODAL */}
      {viewingBlog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-955/20 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-[#E7E7E4] bg-[#FFFFFF] text-autumn-bark shadow-sm animate-in zoom-in-95 duration-200 max-h-[80vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#F8F8F6] p-5 flex justify-between items-center border-b border-[#E7E7E4] shrink-0">
              <div>
                <h3 className="font-outfit text-base font-bold uppercase tracking-wider text-autumn-bark">
                  Preview Story
                </h3>
                <span className="text-[10px] uppercase tracking-widest text-[#C1571F] font-semibold">
                  {viewingBlog.trekName || viewingBlog.category || 'Trail Story'} {viewingBlog.region ? `• ${viewingBlog.region}` : ''} • Submitted by {viewingBlog.authorName || viewingBlog.author || 'Explorer'}
                </span>
              </div>
              <button 
                onClick={() => setViewingBlog(null)}
                className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-[#E7E7E4] text-[#52524E] hover:text-[#1A1A18] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm leading-relaxed">
              <img 
                src={getBlogCoverUrl(viewingBlog)} 
                alt={viewingBlog.title} 
                className="h-48 w-full object-cover rounded-xl border border-[#E7E7E4]" 
              />
              <h2 className="font-outfit text-xl font-bold">{viewingBlog.title}</h2>
              <div className="whitespace-pre-line text-xs text-autumn-bark/85">
                {viewingBlog.content}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-[#F8F8F6] p-5 border-t border-[#E7E7E4] flex flex-wrap gap-3 shrink-0">
              <button 
                onClick={() => setViewingBlog(null)}
                className="flex-1 h-11 inline-flex items-center justify-center rounded-lg border border-[#E7E7E4] hover:bg-[#F8F8F6] text-[#52524E] font-outfit text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingBlog;
                  setViewingBlog(null);
                  setEditingStoryModal({ isOpen: true, editingBlog: target, forceOfficial: false });
                }}
                className="h-11 px-4 inline-flex items-center justify-center rounded-lg border border-[#C85A17]/30 bg-[#C85A17]/10 hover:bg-[#C85A17]/20 text-[#C85A17] font-outfit text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Edit
              </button>
              {!isBlogApproved(viewingBlog) && (
                <button 
                  onClick={() => {
                    handleApproveBlog(viewingBlog.id);
                    setViewingBlog(null);
                  }}
                  className="flex-1 h-11 inline-flex items-center justify-center rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-outfit text-xs font-bold uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
                >
                  Approve &amp; Publish
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ADMIN WRITE OFFICIAL BLOG / EDIT STORY MODAL */}
      <StorySubmitModal
        isOpen={editingStoryModal.isOpen}
        onClose={() => setEditingStoryModal({ isOpen: false, editingBlog: null, forceOfficial: false })}
        user={user || { uid: 'admin', displayName: 'BOOTpaths Lead', name: 'BOOTpaths Lead', email: 'admin@bootpaths.com' }}
        isAdmin={true}
        treks={treks}
        editingBlog={editingStoryModal.editingBlog}
        forceOfficial={editingStoryModal.forceOfficial}
        onSuccessToast={(msg) => {
          setAdminStoryToast(msg);
          setTimeout(() => setAdminStoryToast(''), 4000);
        }}
      />

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-955/20 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E7E7E4] bg-[#FFFFFF] text-autumn-bark shadow-sm p-6 sm:p-8 space-y-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#E7E7E4] pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-autumn-maple/20 text-autumn-maple flex items-center justify-center border border-autumn-maple/30">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-outfit text-xl font-bold">
                    {editingTrek ? 'Update Trek Package' : 'Create New Trek Package'}
                  </h3>
                  <span className="text-xxs text-autumn-bark/60 block">Configure inventory pricing and parameters</span>
                </div>
              </div>

              <button 
                onClick={() => setIsModalOpen(false)}
                className="h-8 w-8 rounded-full bg-[#F8F8F6] border border-[#E7E7E4] flex items-center justify-center text-[#52524E] hover:text-[#1A1A18] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveTrek} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                    Trek Title
                  </label>
                  <input 
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Netravathi Peak Trek"
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                    Altitude (m / ft)
                  </label>
                  <input 
                    type="text"
                    required
                    value={formData.altitude}
                    onChange={(e) => setFormData({ ...formData, altitude: e.target.value })}
                    placeholder="e.g. 1,520 m / 4,986 ft"
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                    Badge Tag
                  </label>
                  <select
                    value={formData.tag}
                    onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                  >
                    {BADGE_OPTIONS.map(b => (
                      <option key={b.label} value={b.label} className="bg-white text-autumn-bark">
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70">
                    Trek Banner Image
                  </label>
                  <span className="text-[10px] font-mono text-stone-500">
                    Drag &amp; Drop &bull; Browse &bull; Paste (Ctrl+V)
                  </span>
                </div>

                <input
                  ref={bannerFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={(e) => {
                    if (e.target.files?.[0]) compressBannerImage(e.target.files[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* Live Banner Preview Card when image is present */}
                {(formData.image || formData.imageUrl || formData.bannerImage || formData.cardImage) ? (
                  <div className="space-y-2">
                    <div className="relative w-full h-44 sm:h-52 rounded-2xl overflow-hidden border border-[#E7E7E4] bg-stone-900 group shadow-sm">
                      <img
                        src={formData.imageUrl || formData.image || formData.bannerImage || formData.cardImage}
                        alt="Trek Banner Preview"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-102"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex items-end justify-between">
                        <div>
                          {(formData.imageUrl || formData.image || '').startsWith('data:') ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600/90 text-white font-mono font-bold text-[10px] uppercase tracking-wider backdrop-blur-sm shadow-sm border border-emerald-400/40">
                              <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                              LOCAL IMAGE READY
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/60 text-white font-mono font-bold text-[10px] uppercase tracking-wider backdrop-blur-sm border border-white/20">
                              CURRENT BANNER
                            </span>
                          )}
                          <p className="text-[11px] text-white/80 mt-1 line-clamp-1 max-w-xs font-medium">
                            {(formData.imageUrl || formData.image || '').startsWith('data:')
                              ? 'Compressed locally (<= 120 KB, Firestore Safe)'
                              : (formData.imageUrl || formData.image || '')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => bannerFileInputRef.current?.click()}
                            className="h-8 px-3 rounded-lg bg-black/60 hover:bg-black/80 text-white text-xs font-bold transition-all flex items-center gap-1.5 backdrop-blur-sm border border-white/30 cursor-pointer hover:border-orange-400"
                            title="Replace with new local photo"
                          >
                            <Upload className="h-3.5 w-3.5 text-orange-400" />
                            <span>Replace</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, image: '', imageUrl: '', bannerImage: '', cardImage: '' }))}
                            className="h-8 px-3 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
                            title="Remove Image"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowUrlInput(prev => !prev)}
                        className="text-[11px] text-[#C1571F] hover:underline font-semibold cursor-pointer"
                      >
                        {showUrlInput ? 'Hide URL input' : 'Or paste external image URL'}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Interactive Upload Dropzone when no image is loaded */
                  <div className="space-y-2">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsBannerDragOver(true); }}
                      onDragLeave={(e) => { e.preventDefault(); setIsBannerDragOver(false); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsBannerDragOver(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) compressBannerImage(file);
                      }}
                      onClick={() => bannerFileInputRef.current?.click()}
                      className={`relative rounded-2xl border-2 border-dashed p-6 text-center transition-all cursor-pointer ${
                        isBannerDragOver
                          ? 'border-[#C1571F] bg-[#C1571F]/10 scale-[1.01]'
                          : 'border-[#E7E7E4] hover:border-[#C1571F]/60 bg-[#F8F8F6] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      {isCompressingBanner ? (
                        <div className="py-4 flex flex-col items-center justify-center gap-2 text-xs font-bold text-[#C1571F]">
                          <RefreshCw className="h-6 w-6 animate-spin text-[#C1571F]" />
                          <span>Compressing local photo via canvas...</span>
                        </div>
                      ) : (
                        <div className="py-2">
                          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-white border border-[#E7E7E4] shadow-2xs flex items-center justify-center text-[#C1571F] group-hover:scale-105 transition-transform">
                            <Upload className="h-6 w-6" />
                          </div>
                          <p className="text-xs font-bold text-autumn-bark uppercase tracking-wide">
                            Drag &amp; drop your trek photo here, or <span className="text-[#C1571F] underline underline-offset-2">browse</span>
                          </p>
                          <p className="text-[11px] text-stone-500 mt-1">
                            Supports JPG, PNG, WebP &bull; Auto-compressed to &lt;= 120 KB (900px)
                          </p>
                          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-stone-200/70 border border-stone-300 text-[10px] font-mono text-stone-700">
                            <span className="font-bold text-autumn-bark">Ctrl+V / Cmd+V:</span> Paste copied image or screenshot directly
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowUrlInput(prev => !prev)}
                        className="text-[11px] text-[#C1571F] hover:underline font-semibold cursor-pointer"
                      >
                        {showUrlInput ? 'Hide URL input' : 'Or paste external image URL'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional Fallback URL text input */}
                {showUrlInput && (
                  <div className="pt-1">
                    <input
                      type="url"
                      placeholder="Paste direct image URL (https://... or /treks/...)"
                      value={formData.imageUrl && !formData.imageUrl.startsWith('data:') ? formData.imageUrl : ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        image: e.target.value,
                        imageUrl: e.target.value,
                        bannerImage: e.target.value,
                        cardImage: e.target.value
                      }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-white text-xs text-autumn-bark placeholder-autumn-bark/40 focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>
                )}
              </div>

              {/* Public Visibility Toggle Checkbox */}
              <div className="bg-[#F8F8F6] p-3 rounded-xl border border-[#E7E7E4]">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-[#1A1A18] select-none">
                  <input 
                    type="checkbox" 
                    checked={formData.isVisible !== false} 
                    onChange={(e) => setFormData({ ...formData, isVisible: e.target.checked })} 
                    className="w-4 h-4 text-[#EB5A0D] rounded border-gray-300 focus:ring-[#EB5A0D] cursor-pointer"
                  />
                  <span>Show this trek publicly on website (Published)</span>
                </label>
                <span className="text-[11px] text-autumn-bark/60 block ml-6.5 mt-0.5">
                  When unchecked, this package is saved as Draft/Archived and hidden from the public website.
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                  Package Summary Description
                </label>
                <textarea 
                  rows="3"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Provide a detailed trail summary..."
                  className="w-full p-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60 resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                  Expedition Document Link (PDF / Google Doc / Drive)
                </label>
                <input 
                  type="url" 
                  placeholder="https://drive.google.com/file/d/... or PDF URL"
                  value={formData.itineraryDocUrl}
                  onChange={(e) => setFormData({ ...formData, itineraryDocUrl: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-1">
                  Details Page URL / Static Path
                </label>
                <input 
                  type="text" 
                  placeholder="/treks/brahmagiri/index.html or #silent-valley"
                  value={formData.detailsUrl || ''}
                  onChange={(e) => setFormData({ ...formData, detailsUrl: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                />
              </div>

              {/* Inclusions checklist */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70 mb-2">
                  Package Inclusions
                </label>

                {/* Custom Inclusion Input */}
                <div className="flex items-stretch gap-2 mb-3">
                  <input 
                    type="text"
                    placeholder="Type custom inclusion (e.g. Quechua Gear)..."
                    value={newInclusion}
                    onChange={(e) => setNewInclusion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInclusion();
                      }
                    }}
                    className="flex-1 h-10 px-3 rounded-xl border border-[#E7E7E4] bg-[#F8F8F6] text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]/60"
                  />
                  <button
                    type="button"
                    onClick={handleAddInclusion}
                    className="px-4 py-2 bg-[#C1571F] hover:bg-[#A84310] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center shrink-0"
                  >
                    + Add Inclusion
                  </button>
                </div>

                {/* Standard Inclusion Options (Grid) */}
                <div className="text-[9px] uppercase tracking-wider text-autumn-bark/50 font-bold mb-1.5">Standard Options</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                  {INCLUSION_OPTIONS.map(item => {
                    const isChecked = formData.inclusion.includes(item);
                    return (
                      <button
                        type="button"
                        key={item}
                        onClick={() => toggleInclusion(item)}
                        className={`px-3 py-2 rounded-xl text-xxs font-bold text-left transition-all flex items-center justify-between border ${
                          isChecked 
                            ? 'bg-autumn-maple/20 text-autumn-maple border-autumn-maple/50' 
                            : 'bg-[#F8F8F6] text-autumn-bark/60 border border-[#E7E7E4] hover:bg-[#E7E7E4]/50'
                        }`}
                      >
                        <span className="truncate pr-1">{item}</span>
                        {isChecked && <Check className="h-3 w-3 shrink-0 text-autumn-maple" />}
                      </button>
                    );
                  })}
                </div>

                {/* Active Inclusions Chips */}
                <div className="text-[9px] uppercase tracking-wider text-autumn-bark/50 font-bold mb-1.5">Active Inclusions ({formData.inclusion.length})</div>
                <div className="flex flex-wrap gap-2 p-2 bg-[#F8F8F6] rounded-xl border border-[#E7E7E4] min-h-[40px]">
                  {formData.inclusion.length === 0 ? (
                    <span className="text-xxs text-autumn-bark/40 italic pl-1 self-center">No inclusions added yet.</span>
                  ) : (
                    formData.inclusion.map((item, idx) => (
                      <span 
                        key={idx}
                        className="inline-flex items-center gap-1 bg-white border border-[#E7E7E4] text-[#C1571F] px-2.5 py-1 rounded-full text-xxs font-bold uppercase tracking-wider shadow-sm"
                      >
                        {item}
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              inclusion: prev.inclusion.filter((_, i) => i !== idx)
                            }));
                          }}
                          className="hover:text-autumn-amber font-extrabold focus:outline-none ml-1 cursor-pointer"
                          title="Remove inclusion"
                        >
                          &times;
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>             

              {/* AVAILABLE BATCH DATES & PER-BATCH SLOTS MANAGER */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-autumn-bark/70">
                    Available Batch Dates &amp; Live Capacity
                  </label>
                  <span className="text-[10px] text-autumn-bark/50 font-medium">
                    {(formData.batchDates || []).length} active batches
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 bg-[#F8F8F6] p-3 rounded-xl border border-[#E7E7E4]">
                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-autumn-bark/50 mb-1">Batch Date</label>
                    <input 
                      type="date"
                      value={newBatchDateInput}
                      onChange={(e) => setNewBatchDateInput(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E7E7E4] text-autumn-bark rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>
                  <div className="w-full sm:w-20">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-autumn-bark/50 mb-1">Slots</label>
                    <input 
                      type="number"
                      min="0"
                      placeholder="Slots"
                      value={newBatchSlotsInput}
                      onChange={(e) => setNewBatchSlotsInput(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E7E7E4] text-autumn-bark rounded-lg px-2.5 py-2 text-xs font-bold text-center focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>
                  <div className="w-full sm:w-32">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-autumn-bark/50 mb-1">Offer Price (₹) *</label>
                    <input 
                      type="number"
                      min="1"
                      placeholder="e.g. 3499"
                      value={newBatchPriceInput}
                      onChange={(e) => setNewBatchPriceInput(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E7E7E4] text-[#C1571F] rounded-lg px-2.5 py-2 text-xs font-bold text-center focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>
                  <div className="w-full sm:w-36">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-autumn-bark/50 mb-1">Actual Price (₹)</label>
                    <input 
                      type="number"
                      min="0"
                      placeholder="Optional (= Offer)"
                      value={newBatchOriginalPriceInput}
                      onChange={(e) => setNewBatchOriginalPriceInput(e.target.value)}
                      className="w-full bg-[#FFFFFF] border border-[#E7E7E4] text-autumn-bark rounded-lg px-2.5 py-2 text-xs font-bold text-center focus:outline-none focus:border-[#C1571F]"
                    />
                  </div>
                  <div className="sm:self-end">
                    <button
                      type="button"
                      onClick={handleAddBatchDate}
                      className="w-full sm:w-auto bg-[#C1571F] hover:bg-[#A84310] text-white font-bold rounded-lg px-4 py-2 text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Batch
                    </button>
                  </div>
                </div>

                {/* Interactive Per-Batch List with Inline Editable Slots, Offer Price & Actual Price */}
                <div className="flex flex-col gap-2 mt-3 max-h-56 overflow-y-auto pr-1">
                  {(formData.batchDates || []).length === 0 ? (
                    <span className="text-xxs text-autumn-bark/40 italic p-2 bg-[#F8F8F6] rounded-lg text-center">
                      No batch dates added yet. Select a date and slot capacity above.
                    </span>
                  ) : (
                    (formData.batchDates || []).map((b, index) => {
                      const dateStr = typeof b === 'string' ? b : (b.date || '');
                      const slotsNum = typeof b === 'object' && b.slots !== undefined ? b.slots : 10;
                      const priceVal = typeof b === 'object' && Number(b.price) > 0 ? String(b.price) : '';
                      const origPriceVal = typeof b === 'object' && Number(b.originalPrice) > 0 ? String(b.originalPrice) : '';
                      return (
                        <div 
                          key={index} 
                          className="bg-[#FFFFFF] text-autumn-bark rounded-xl px-3 py-2 text-xs font-semibold flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 shadow-xs border border-[#E7E7E4] hover:border-autumn-maple/40 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Calendar className="h-3.5 w-3.5 text-[#C1571F] shrink-0" />
                            <span className="truncate font-medium">{dateStr}</span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <span className="text-[10px] uppercase font-bold text-autumn-bark/50">Slots:</span>
                            <input 
                              type="number"
                              min="0"
                              value={slotsNum}
                              onChange={(e) => handleBatchSlotsChange(index, e.target.value)}
                              className="w-14 h-7 rounded-md border border-[#E7E7E4] bg-[#F8F8F6] text-xs font-bold text-center text-autumn-bark focus:outline-none focus:border-[#C1571F]"
                              title="Edit capacity for this batch"
                            />
                            <span className="text-autumn-bark/25">|</span>
                            <span className="text-[10px] uppercase font-bold text-autumn-bark/50">Offer ₹:</span>
                            <input 
                              type="number"
                              min="1"
                              required
                              placeholder="Required ₹"
                              value={priceVal}
                              onChange={(e) => handleBatchPriceChange(index, e.target.value)}
                              className="w-20 h-7 rounded-md border border-[#E7E7E4] bg-[#F8F8F6] text-xs font-bold text-center text-[#C1571F] placeholder:text-autumn-bark/35 placeholder:font-normal focus:outline-none focus:border-[#C1571F]"
                              title="Offer price (INR) for this batch (required)"
                            />
                            <span className="text-autumn-bark/25">|</span>
                            <span className="text-[10px] uppercase font-bold text-autumn-bark/50">Actual ₹:</span>
                            <input 
                              type="number"
                              min="0"
                              placeholder="= Offer ₹"
                              value={origPriceVal}
                              onChange={(e) => handleBatchOriginalPriceChange(index, e.target.value)}
                              className="w-20 h-7 rounded-md border border-[#E7E7E4] bg-[#F8F8F6] text-xs font-bold text-center text-autumn-bark/80 placeholder:text-autumn-bark/35 placeholder:font-normal focus:outline-none focus:border-[#C1571F]"
                              title="Optional actual/strikethrough price (INR) for this batch — defaults to Offer Price if left blank"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveBatchDate(index)}
                              className="text-stone-400 hover:text-red-600 focus:outline-none p-1 transition-colors cursor-pointer"
                              title="Remove this batch"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* SUB-WEBSITE PHOTO GALLERY MANAGER */}
              {isDynamicGalleryEnabled && (
                <div className="border border-[#E7E7E4] rounded-2xl p-4 bg-[#FFFFFF] shadow-2xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-[#C1571F]" />
                      <label className="text-xs font-bold uppercase tracking-wider text-autumn-bark">
                        Sub-Website Photo Gallery
                      </label>
                    </div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Media Engine
                    </span>
                  </div>

                  <p className="text-xxs text-autumn-bark/70 leading-relaxed">
                    Leave empty to use the sub-website's built-in static gallery, or add photos here to override/update the live gallery immediately across all devices.
                  </p>

                  {/* Quick Local Gallery by Count (1..20) */}
                  <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                        Quick Local Gallery by Count
                      </span>
                      <span className="text-[10px] font-medium text-emerald-800">
                        Tip: Use Local Gallery by Count for zero Firestore size usage.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-emerald-900/70 mb-1">
                          Photo Count
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={localGalleryCount}
                          onChange={(e) => setLocalGalleryCount(Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)))}
                          className="w-full h-9 rounded-lg border border-emerald-300 bg-white px-2.5 text-xs font-bold text-center text-autumn-bark focus:outline-none focus:border-[#C1571F]"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-emerald-900/70 mb-1">
                          Folder Path
                        </label>
                        <input
                          type="text"
                          value={localGalleryFolder}
                          onChange={(e) => setLocalGalleryFolder(e.target.value)}
                          placeholder="/treks/silent-valley/Assets/gallery/"
                          className="w-full h-9 rounded-lg border border-emerald-300 bg-white px-3 text-xs text-autumn-bark focus:outline-none focus:border-[#C1571F]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-emerald-900/70 mb-1">
                          Ext
                        </label>
                        <select
                          value={localGalleryExt}
                          onChange={(e) => setLocalGalleryExt(e.target.value)}
                          className="w-full h-9 rounded-lg border border-emerald-300 bg-white px-2 text-xs font-semibold text-autumn-bark focus:outline-none focus:border-[#C1571F]"
                        >
                          <option value=".jpg">.jpg</option>
                          <option value=".jpeg">.jpeg</option>
                          <option value=".png">.png</option>
                          <option value=".webp">.webp</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <button
                          type="button"
                          onClick={handleGenerateLocalGalleryPaths}
                          className="w-full h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer flex items-center justify-center gap-1"
                        >
                          <span>⚡ Generate Paths (1..{localGalleryCount})</span>
                        </button>
                      </div>
                    </div>

                    {/* Numbered Slot Toggles */}
                    {Array.isArray(formData.galleryImages) && formData.galleryImages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900/70 mr-1">
                          Toggle Slots:
                        </span>
                        {formData.galleryImages.map((photo, idx) => {
                          const isEnabled = photo.enabled !== false;
                          const label = photo.slotNumber || idx + 1;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleToggleGallerySlot(idx)}
                              title={isEnabled ? `Disable slot #${label}` : `Enable slot #${label}`}
                              className={`h-6 min-w-[26px] px-1.5 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                isEnabled
                                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                                  : 'bg-white text-stone-400 border-stone-300 line-through'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Manual URL & Fallback Upload Controls */}
                  <div className="space-y-2.5 bg-[#F8F8F6] p-3 rounded-xl border border-[#E7E7E4]">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                      <div className="md:col-span-6">
                        <input
                          type="text"
                          value={newGalleryUrl}
                          onChange={(e) => setNewGalleryUrl(e.target.value)}
                          placeholder="/treks/silent-valley/Assets/gallery/1.jpg or https://..."
                          className="w-full h-9 rounded-lg border border-[#E7E7E4] bg-white px-3 text-xs text-autumn-bark placeholder:text-stone-400 focus:outline-none focus:border-[#C1571F]"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={newGalleryCaption}
                          onChange={(e) => setNewGalleryCaption(e.target.value)}
                          placeholder="Caption (e.g. Ancient Forest Canopy)"
                          className="w-full h-9 rounded-lg border border-[#E7E7E4] bg-white px-3 text-xs text-autumn-bark placeholder:text-stone-400 focus:outline-none focus:border-[#C1571F]"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <input
                          type="text"
                          value={newGalleryCategory}
                          onChange={(e) => setNewGalleryCategory(e.target.value)}
                          placeholder="Category (e.g. Trail)"
                          className="w-full h-9 rounded-lg border border-[#E7E7E4] bg-white px-3 text-xs text-autumn-bark placeholder:text-stone-400 focus:outline-none focus:border-[#C1571F]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          ref={galleryFileInputRef}
                          onChange={handleCompressAndUploadPhoto}
                          accept="image/*"
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => galleryFileInputRef.current?.click()}
                          disabled={isCompressingPhoto}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E7E7E4] bg-white text-xs font-semibold text-autumn-bark hover:bg-stone-50 transition-colors cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5 text-[#C1571F]" />
                          <span>{isCompressingPhoto ? 'Compressing...' : 'Upload & Compress'}</span>
                        </button>
                        <span className="text-[10px] text-stone-500 hidden sm:inline">
                          Max 720px / 0.55 JPEG (&le; 60 KB)
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddGalleryPhoto}
                        className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg bg-[#C1571F] text-xs font-bold text-white hover:bg-[#A84310] transition-colors shadow-2xs cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ ADD PHOTO</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Gallery Preview Grid */}
                  <div className="space-y-2">
                    {(!formData.galleryImages || formData.galleryImages.length === 0) ? (
                      <div className="text-center py-5 border border-dashed border-[#E7E7E4] rounded-xl text-xs text-autumn-bark/50">
                        No custom gallery photos configured yet. Sub-website will render its default static gallery.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
                        {formData.galleryImages.map((photo, pIdx) => {
                          const isSlotEnabled = photo.enabled !== false;
                          return (
                          <div
                            key={pIdx}
                            className={`bg-[#F8F8F6] border border-[#E7E7E4] rounded-xl p-2.5 flex flex-col justify-between gap-2 relative group ${isSlotEnabled ? '' : 'opacity-45'}`}
                          >
                            <div className="relative rounded-lg overflow-hidden h-28 bg-stone-200">
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Gallery photo'}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.src = '/logo.png'; }}
                              />
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white">
                                #{photo.slotNumber || pIdx + 1}{!isSlotEnabled ? ' OFF' : ''}
                              </span>
                              <div className="absolute top-1 right-1 flex items-center gap-1 bg-black/60 backdrop-blur-xs rounded-md p-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleGallerySlot(pIdx)}
                                  className="px-1 text-[9px] font-bold text-white/90 hover:text-emerald-300 cursor-pointer"
                                  title={isSlotEnabled ? 'Disable slot' : 'Enable slot'}
                                >
                                  {isSlotEnabled ? 'ON' : 'OFF'}
                                </button>
                                <button
                                  type="button"
                                  disabled={pIdx === 0}
                                  onClick={() => handleMoveGalleryPhoto(pIdx, -1)}
                                  className="p-1 text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  title="Move Left"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={pIdx === formData.galleryImages.length - 1}
                                  onClick={() => handleMoveGalleryPhoto(pIdx, 1)}
                                  className="p-1 text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  title="Move Right"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGalleryPhoto(pIdx)}
                                  className="p-1 text-rose-300 hover:text-rose-100 cursor-pointer"
                                  title="Remove Photo"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                              {photo.category && (
                                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-semibold text-white tracking-wider uppercase">
                                  {photo.category}
                                </span>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={photo.caption || ''}
                                onChange={(e) => handleGalleryFieldChange(pIdx, 'caption', e.target.value)}
                                placeholder="Caption..."
                                className="w-full h-7 rounded border border-[#E7E7E4] bg-white px-2 text-[11px] text-autumn-bark placeholder:text-stone-400 focus:outline-none focus:border-[#C1571F]"
                              />
                              <input
                                type="text"
                                value={photo.category || ''}
                                onChange={(e) => handleGalleryFieldChange(pIdx, 'category', e.target.value)}
                                placeholder="Category..."
                                className="w-full h-6 rounded border border-[#E7E7E4] bg-white px-2 text-[10px] text-autumn-bark/70 placeholder:text-stone-400 focus:outline-none focus:border-[#C1571F]"
                              />
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Form Buttons */}
              <div className="pt-4 border-t border-[#E7E7E4] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-[#E7E7E4] bg-transparent text-xs font-bold uppercase tracking-wider text-autumn-bark hover:bg-[#F8F8F6] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[#C1571F] font-outfit text-xs font-bold uppercase tracking-wider text-white hover:bg-[#A84310] transition-colors shadow-sm"
                >
                  {editingTrek ? 'Save Changes' : 'Publish Trek Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {deleteConfirmTrek && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-955/20 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#E7E7E4] bg-[#FFFFFF] shadow-sm p-6 text-autumn-bark space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-autumn-rhodo/20 border border-autumn-rhodo/40 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-outfit text-lg font-bold">Confirm Deletion</h3>
                <span className="text-xs text-autumn-bark/60 block">This action cannot be undone.</span>
              </div>
            </div>

            <p className="text-xs text-autumn-bark/80 bg-[#F8F8F6] p-3.5 rounded-xl border border-[#E7E7E4]">
              Are you sure you want to purge <strong>{deleteConfirmTrek.title}</strong> from active inventory?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmTrek(null)}
                className="h-10 px-4 rounded-xl border border-[#E7E7E4] bg-transparent text-xs font-bold uppercase tracking-wider text-autumn-bark hover:bg-[#F8F8F6] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="h-10 px-5 rounded-xl bg-rose-600 border border-rose-700/50 font-outfit text-xs font-bold uppercase tracking-wider text-white hover:bg-rose-700 transition-colors shadow-sm"
              >
                Purge Package
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
