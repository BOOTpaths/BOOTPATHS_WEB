import { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Upload,
  Search,
  ChevronDown,
  Image as ImageIcon,
  Send,
  Sparkles,
  LogIn,
  AlertCircle,
  CheckCircle2,
  Type,
  Bold,
  List,
  Pilcrow,
} from 'lucide-react';
import { db, storage } from '../config/firebase';
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  BLOG_REGIONS,
  slugifyTitle,
  generateExcerpt,
  normalizeTrekRegion,
  getSelectableTreksList,
  compressCoverImage,
} from '../utils/blogHelpers';

const MIN_STORY_LENGTH = 100;

export default function StorySubmitModal({
  isOpen,
  onClose,
  user,
  isAdmin = false,
  treks = [],
  initialTrek = null,
  editingBlog = null,
  forceOfficial = false,
  onOpenAuth,
  onSuccessToast,
  onSaved,
}) {
  const [title, setTitle] = useState('');
  const [selectedTrekId, setSelectedTrekId] = useState('');
  const [selectedTrekName, setSelectedTrekName] = useState('General Trail Story');
  const [selectedRegion, setSelectedRegion] = useState('GENERAL');
  const [trekDropdownOpen, setTrekDropdownOpen] = useState(false);
  const [trekSearch, setTrekSearch] = useState('');

  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');
  const [compressedBlob, setCompressedBlob] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [coverMode, setCoverMode] = useState('upload'); // 'upload' | 'url'

  const [content, setContent] = useState('');
  const [authorRoleOverride, setAuthorRoleOverride] = useState('admin');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const dropdownRef = useRef(null);

  const trekOptions = useMemo(() => getSelectableTreksList(treks), [treks]);

  const filteredTrekOptions = useMemo(() => {
    const q = trekSearch.trim().toLowerCase();
    if (!q) return trekOptions;
    return trekOptions.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.region.toLowerCase().includes(q)
    );
  }, [trekOptions, trekSearch]);

  // Populate form when opening for new story, preselected trek, or admin edit
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setTrekDropdownOpen(false);
    setTrekSearch('');
    setCompressedBlob(null);

    if (editingBlog) {
      setTitle(editingBlog.title || '');
      setSelectedTrekId(editingBlog.trekId || '');
      setSelectedTrekName(editingBlog.trekName || editingBlog.title || 'General Trail Story');
      setSelectedRegion(editingBlog.region || normalizeTrekRegion(editingBlog.category || 'GENERAL'));
      const existingCover = editingBlog.coverImageUrl || editingBlog.coverUrl || '';
      setCoverImageUrl(existingCover);
      setCoverPreviewUrl(existingCover);
      setCoverMode(existingCover ? 'url' : 'upload');
      setContent(editingBlog.content || '');
      setAuthorRoleOverride(editingBlog.authorRole || 'trekker');
      return;
    }

    setTitle('');
    setCoverImageUrl('');
    setCoverPreviewUrl('');
    setCoverMode('upload');
    setContent('');
    setAuthorRoleOverride(isAdmin || forceOfficial ? 'admin' : 'trekker');

    if (initialTrek && (initialTrek.trekId || initialTrek.id)) {
      const tId = initialTrek.trekId || initialTrek.id;
      const matched = trekOptions.find((t) => t.id === tId);
      setSelectedTrekId(tId);
      setSelectedTrekName(
        initialTrek.trekName || initialTrek.title || matched?.title || 'Trail Story'
      );
      setSelectedRegion(
        initialTrek.region || matched?.region || normalizeTrekRegion(initialTrek)
      );
    } else {
      setSelectedTrekId('');
      setSelectedTrekName('General Trail Story');
      setSelectedRegion('GENERAL');
    }
  }, [isOpen, editingBlog, initialTrek, isAdmin, forceOfficial, trekOptions]);

  // Close searchable trek dropdown on outside click
  useEffect(() => {
    if (!trekDropdownOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setTrekDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [trekDropdownOpen]);

  if (!isOpen) return null;

  const isGuest = !user || !user.uid || String(user.uid).startsWith('guest-');
  const trimmedStoryLen = content.trim().length;

  const handleSelectTrek = (option) => {
    if (!option) {
      setSelectedTrekId('');
      setSelectedTrekName('General Trail Story');
      setSelectedRegion('GENERAL');
    } else {
      setSelectedTrekId(option.id);
      setSelectedTrekName(option.title);
      setSelectedRegion(option.region || 'WESTERN GHATS');
    }
    setTrekDropdownOpen(false);
    setTrekSearch('');
  };

  const handleFileChange = async (file) => {
    if (!file) return;
    setErrorMsg('');
    setIsCompressing(true);
    try {
      const { blob, dataUrl } = await compressCoverImage(file, 1200, 300 * 1024);
      setCompressedBlob(blob);
      setCoverPreviewUrl(dataUrl);
      setCoverImageUrl('');
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to process cover image.');
    } finally {
      setIsCompressing(false);
    }
  };

  const insertFormatting = (snippet) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isGuest) {
      onOpenAuth?.('login');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Please enter a story title.');
      return;
    }
    if (trimmedStoryLen < MIN_STORY_LENGTH) {
      setErrorMsg(`Please write at least ${MIN_STORY_LENGTH} characters (${MIN_STORY_LENGTH - trimmedStoryLen} more needed).`);
      return;
    }

    setIsSubmitting(true);
    try {
      let finalCoverUrl = coverImageUrl.trim();

      if (compressedBlob) {
        try {
          const filePath = `blogs/covers/${user.uid}/${Date.now()}-${slugifyTitle(title).slice(0, 30)}.jpg`;
          const storageRef = ref(storage, filePath);
          await uploadBytes(storageRef, compressedBlob, { contentType: 'image/jpeg' });
          finalCoverUrl = await getDownloadURL(storageRef);
        } catch (storageErr) {
          console.warn('Firebase Storage cover upload fallback to compressed DataURL:', storageErr);
          finalCoverUrl = coverPreviewUrl || '';
        }
      } else if (!finalCoverUrl && coverPreviewUrl) {
        finalCoverUrl = coverPreviewUrl;
      }

      const trimmedContent = content.trim();
      const autoExcerpt = generateExcerpt(trimmedContent, 150);
      const baseSlug = slugifyTitle(title);

      if (editingBlog && editingBlog.id) {
        const updatePayload = {
          title: title.trim(),
          slug: editingBlog.slug || baseSlug,
          content: trimmedContent,
          excerpt: autoExcerpt,
          coverImageUrl: finalCoverUrl || '',
          coverUrl: finalCoverUrl || '',
          trekId: selectedTrekId || null,
          trekName: selectedTrekName || 'General Trail Story',
          region: selectedRegion || 'GENERAL',
          authorRole: authorRoleOverride || editingBlog.authorRole || 'trekker',
          updatedAt: serverTimestamp(),
        };

        await updateDoc(doc(db, 'blogs', editingBlog.id), updatePayload);
        onSaved?.({ ...editingBlog, ...updatePayload });
        onSuccessToast?.('Story updated successfully.');
        onClose();
        return;
      }

      const resolvedAuthorRole = isAdmin || forceOfficial ? 'admin' : 'trekker';
      const isAutoApproved = resolvedAuthorRole === 'admin';
      const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

      const docPayload = {
        title: title.trim(),
        slug: uniqueSlug,
        content: trimmedContent,
        excerpt: autoExcerpt,
        coverImageUrl: finalCoverUrl || '',
        authorId: user.uid,
        authorName: user.name || user.displayName || user.email?.split('@')[0] || 'BOOTpaths Trekker',
        authorRole: resolvedAuthorRole,
        trekId: selectedTrekId || null,
        trekName: selectedTrekName || 'General Trail Story',
        region: selectedRegion || 'GENERAL',
        status: isAutoApproved ? 'approved' : 'pending',
        createdAt: serverTimestamp(),
        publishedAt: isAutoApproved ? serverTimestamp() : null,
      };

      const docRef = await addDoc(collection(db, 'blogs'), docPayload);
      onSaved?.({
        id: docRef.id,
        ...docPayload,
        createdAt: new Date().toISOString(),
        publishedAt: isAutoApproved ? new Date().toISOString() : null,
      });

      onSuccessToast?.(
        isAutoApproved
          ? 'Official story published immediately!'
          : 'Your story has been submitted for review and will appear once approved!'
      );
      onClose();
    } catch (err) {
      console.error('Story submission error:', err);
      setErrorMsg(err?.message || 'Unable to submit story. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-[#E7E7E4] bg-[#FAF8F5] text-[#1A1A18] shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-submit-title"
      >
        {/* Header */}
        <div className="bg-[#FAF8F5] px-6 py-4 border-b border-[#E7E7E4] flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#C85A17] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {editingBlog
                ? 'Moderate / Edit Story'
                : isAdmin || forceOfficial
                ? 'Official Editorial Dispatch'
                : 'Community Trail Journal'}
            </span>
            <h2 id="story-submit-title" className="font-outfit text-xl font-black text-[#1A1A18] mt-0.5">
              {editingBlog
                ? 'Edit Story Details'
                : isAdmin || forceOfficial
                ? 'Write Official Blog'
                : 'Share Your Trek Story'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-full bg-white border border-[#E7E7E4] flex items-center justify-center text-[#52524E] hover:text-[#1A1A18] hover:bg-[#EFE8D6]/40 transition-colors cursor-pointer"
            aria-label="Close story modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Auth Gate for Guests */}
        {isGuest ? (
          <div className="p-8 text-center space-y-5 bg-white">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF2EA] border border-[#C85A17]/20 flex items-center justify-center text-[#C85A17]">
              <LogIn className="h-7 w-7" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="font-outfit text-lg font-black text-[#1A1A18]">Sign In to Share Your Trek Story</h3>
              <p className="text-xs text-[#52524E] leading-relaxed">
                Log in with your BOOTpaths account so your trail story is credited to your profile and linked with verified expeditions.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 min-h-[44px] rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] text-xs font-bold uppercase tracking-wider text-[#52524E] hover:bg-[#EFE8D6]/40 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth?.('login')}
                className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#C85A17] hover:bg-[#A9480F] text-white text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                Log In to Continue
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 bg-white space-y-5">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 1. Story Title */}
            <div className="space-y-1.5">
              <label htmlFor="story-title-input" className="block text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
                Story Title <span className="text-[#C85A17]">*</span>
              </label>
              <input
                id="story-title-input"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sunrise Above the Clouds on Brahmagiri Ridge"
                className="w-full h-11 rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C85A17] transition-colors"
              />
            </div>

            {/* 2. Searchable Trek Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5 relative" ref={dropdownRef}>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
                  Select Trek <span className="text-[#C85A17]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setTrekDropdownOpen((prev) => !prev)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] px-4 py-2 text-left text-sm text-[#1A1A18] flex items-center justify-between gap-2 hover:border-[#C85A17]/60 transition-colors cursor-pointer"
                >
                  <span className="truncate font-medium">
                    {selectedTrekId ? selectedTrekName : 'General / Other Trail'}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-[#52524E] shrink-0 transition-transform ${trekDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {trekDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[#E7E7E4] bg-white shadow-2xl overflow-hidden">
                    <div className="p-2.5 border-b border-[#E7E7E4] bg-[#FAF8F5] flex items-center gap-2">
                      <Search className="h-4 w-4 text-[#52524E]/60 shrink-0" />
                      <input
                        type="text"
                        value={trekSearch}
                        onChange={(e) => setTrekSearch(e.target.value)}
                        placeholder="Search trek by name or region..."
                        autoFocus
                        className="w-full bg-transparent text-xs text-[#1A1A18] outline-none placeholder-[#52524E]/50"
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-[#F5F5F3]">
                      <button
                        type="button"
                        onClick={() => handleSelectTrek(null)}
                        className={`w-full px-4 py-2.5 text-left text-xs font-semibold flex items-center justify-between hover:bg-[#FAF8F5] cursor-pointer ${
                          !selectedTrekId ? 'bg-[#FFF2EA] text-[#C85A17]' : 'text-[#1A1A18]'
                        }`}
                      >
                        <span>General / Other Trail</span>
                        <span className="text-[10px] uppercase tracking-wider text-[#52524E]">GENERAL</span>
                      </button>
                      {filteredTrekOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectTrek(opt)}
                          className={`w-full px-4 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 hover:bg-[#FAF8F5] cursor-pointer ${
                            selectedTrekId === opt.id ? 'bg-[#FFF2EA] text-[#C85A17]' : 'text-[#1A1A18]'
                          }`}
                        >
                          <span className="truncate">{opt.title}</span>
                          <span className="text-[10px] uppercase tracking-wider text-[#52524E] shrink-0">
                            {opt.region}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
                  Region
                </label>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] px-3 text-xs font-bold text-[#1A1A18] outline-none focus:border-[#C85A17] cursor-pointer"
                >
                  {BLOG_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Cover Photo Upload (<300KB Compressed) or Optional URL */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
                  Cover Photo <span className="text-[#52524E]/60 font-normal">(Optional • Compressed &lt; 300KB)</span>
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setCoverMode('upload')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                      coverMode === 'upload'
                        ? 'bg-[#C85A17] text-white'
                        : 'bg-[#FAF8F5] text-[#52524E] border border-[#E7E7E4]'
                    }`}
                  >
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverMode('url')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                      coverMode === 'url'
                        ? 'bg-[#C85A17] text-white'
                        : 'bg-[#FAF8F5] text-[#52524E] border border-[#E7E7E4]'
                    }`}
                  >
                    Image URL
                  </button>
                </div>
              </div>

              {coverMode === 'url' ? (
                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => {
                    setCoverImageUrl(e.target.value);
                    setCoverPreviewUrl(e.target.value);
                    setCompressedBlob(null);
                  }}
                  placeholder="https://images.unsplash.com/photo-... or /treks/..."
                  className="w-full h-11 rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] px-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C85A17]"
                />
              ) : coverPreviewUrl ? (
                <div className="rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] p-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={coverPreviewUrl}
                      alt="Cover preview"
                      className="h-14 w-24 object-cover rounded-lg border border-[#E7E7E4] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Cover Ready
                      </span>
                      <span className="text-[11px] text-[#52524E] block truncate">
                        {compressedBlob
                          ? `Compressed ${(compressedBlob.size / 1024).toFixed(0)} KB JPEG`
                          : 'External image ready'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCoverPreviewUrl('');
                      setCoverImageUrl('');
                      setCompressedBlob(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileChange(f);
                  }}
                  className="rounded-xl border-2 border-dashed border-[#E7E7E4] bg-[#FAF8F5] hover:border-[#C85A17]/60 p-5 text-center cursor-pointer transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                  {isCompressing ? (
                    <span className="text-xs font-bold text-[#C85A17]">Compressing image (&lt; 300KB)...</span>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-[#52524E]">
                      <div className="h-10 w-10 rounded-full bg-white border border-[#E7E7E4] flex items-center justify-center text-[#C85A17]">
                        {compressedBlob ? <ImageIcon className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                      </div>
                      <span className="text-xs font-bold text-[#1A1A18]">Click or drag a trail cover photo</span>
                      <span className="text-[11px] text-[#52524E]/75">Auto-resized to max 1200px width (&lt; 300KB)</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 4. Story Textarea with Basic Formatting Helpers */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="story-content-input" className="text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
                  Your Story <span className="text-[#C85A17]">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n\n## Section Heading\n')}
                    title="Insert heading"
                    className="px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E7E4] text-[#52524E] hover:text-[#C85A17] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Type className="h-3 w-3" /> H2
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('**bold highlight**')}
                    title="Insert bold emphasis"
                    className="px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E7E4] text-[#52524E] hover:text-[#C85A17] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Bold className="h-3 w-3" /> Bold
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n- Trail highlight\n')}
                    title="Insert bullet"
                    className="px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E7E4] text-[#52524E] hover:text-[#C85A17] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <List className="h-3 w-3" /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('\n\n')}
                    title="New paragraph"
                    className="px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E7E4] text-[#52524E] hover:text-[#C85A17] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Pilcrow className="h-3 w-3" /> Para
                  </button>
                </div>
              </div>

              <textarea
                ref={textareaRef}
                id="story-content-input"
                required
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tell fellow trekkers about the trail conditions, sunrise views, gear tips, and camp experience..."
                className="w-full rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] p-4 text-sm text-[#1A1A18] placeholder-[#52524E]/50 outline-none focus:border-[#C85A17] leading-relaxed"
              />

              <div className="flex items-center justify-between text-[11px]">
                <span className={trimmedStoryLen >= MIN_STORY_LENGTH ? 'text-emerald-700 font-semibold' : 'text-[#52524E]'}>
                  {trimmedStoryLen} / {MIN_STORY_LENGTH} min characters
                </span>
                {!isAdmin && !editingBlog && (
                  <span className="text-[#52524E]">Reviewed by BOOTpaths admins before publishing</span>
                )}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 border-t border-[#E7E7E4] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 min-h-[44px] rounded-xl border border-[#E7E7E4] bg-[#FAF8F5] text-xs font-bold uppercase tracking-wider text-[#52524E] hover:bg-[#EFE8D6]/40 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isCompressing}
                className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#C85A17] hover:bg-[#A9480F] text-white text-xs font-bold uppercase tracking-wider shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {isSubmitting
                  ? 'Saving...'
                  : editingBlog
                  ? 'Save Story Changes'
                  : isAdmin || forceOfficial
                  ? 'Publish Official Blog'
                  : 'Submit Story for Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
