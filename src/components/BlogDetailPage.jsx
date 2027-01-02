/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { ArrowLeft, Link2, PenLine, Award, User as UserIcon, MapPin, Calendar } from 'lucide-react';
import {
  formatBlogDate,
  getBlogAuthorRole,
  getBlogCoverUrl,
  getBlogExcerpt,
  isBlogApproved,
} from '../utils/blogHelpers';

const WhatsAppIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.705 1.459h.006c6.56 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const TwitterIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
  </svg>
);

const LinkedInIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M22.23 0H1.77C.8 0 0 .77 0 1.72v20.56C0 23.23.8 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.2 0 22.23 0zM7.12 20.45H3.56V9H7.12v11.45zM5.34 7.43c-1.14 0-2.06-.92-2.06-2.06 0-1.14.92-2.06 2.06-2.06 1.14 0 2.06.92 2.06 2.06 0 1.14-.92 2.06-2.06 2.06zm15.11 13.02h-3.56V14.9c0-1.32-.03-3.01-1.84-3.01-1.84 0-2.12 1.43-2.12 2.91v5.65h-3.56V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29z" />
  </svg>
);

function renderInlineFormatting(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-bold text-[#1A1A18]">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderStoryContent(content) {
  const blocks = String(content || '').split(/\n{2,}/).filter((b) => b.trim());
  if (blocks.length === 0) return null;

  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
      const headingText = trimmed.replace(/^#{2,3}\s+/, '');
      return (
        <h3 key={idx} className="font-outfit text-xl sm:text-2xl font-black text-[#1A1A18] pt-3">
          {renderInlineFormatting(headingText)}
        </h3>
      );
    }
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length > 0 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
      return (
        <ul key={idx} className="list-disc pl-6 space-y-2 text-base sm:text-lg text-[#334155]">
          {lines.map((line, i) => (
            <li key={i}>{renderInlineFormatting(line.replace(/^[-*]\s+/, ''))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="whitespace-pre-wrap text-base sm:text-lg leading-relaxed text-[#334155]">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });
}

export default function BlogDetailPage({
  blogId,
  blogs = [],
  treks = [],
  onBack,
  onSelectBlog,
  onShareStory,
  onSelectTrek,
}) {
  const decodedTarget = decodeURIComponent(String(blogId || '')).trim();
  const blog = blogs.find(
    (b) =>
      b.id === decodedTarget ||
      b.slug === decodedTarget ||
      (b.slug && b.slug.toLowerCase() === decodedTarget.toLowerCase())
  );

  if (!blog) {
    return (
      <div className="bg-[#FAF8F5] text-[#1A1A18] font-outfit min-h-screen flex flex-col items-center justify-center py-20 px-6">
        <div className="text-center space-y-4 max-w-md bg-white border border-[#E7E2DA] rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-black text-[#1A1A18]">Story Not Found</h2>
          <p className="text-xs text-[#52524E]">
            The requested trail story could not be located, or is still loading from Firestore.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C85A17] hover:bg-[#a94910] text-white font-bold px-5 py-2.5 font-outfit text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Stories
          </button>
        </div>
      </div>
    );
  }

  const shareUrl = window.location.href;
  const shareTitle = blog.title;
  const role = getBlogAuthorRole(blog);
  const isOfficial = role === 'admin';
  const authorLabel = blog.authorName || blog.author || 'BOOTpaths Lead';
  const trekLabel = blog.trekName || blog.category || 'Trail Insights';
  const formattedDate = formatBlogDate(blog);
  const coverSrc = getBlogCoverUrl(blog);

  const matchedTrek = (treks || []).find(
    (t) =>
      (blog.trekId && (t.id === blog.trekId || t.slug === blog.trekId)) ||
      (blog.trekName && (t.title === blog.trekName || t.name === blog.trekName))
  );

  const handleShare = (platform) => {
    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareTitle + ' - ' + shareUrl)}`, '_blank');
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
    } else if (platform === 'linkedin') {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shareUrl);
    alert('Story link copied to clipboard!');
  };

  const relatedBlogs = blogs.filter(
    (b) =>
      isBlogApproved(b) &&
      b.id !== blog.id &&
      ((blog.trekId && b.trekId === blog.trekId) ||
        (blog.region && b.region === blog.region) ||
        (blog.category && b.category === blog.category))
  ).slice(0, 4);

  const handleSelectRelated = (post) => {
    if (onSelectBlog) {
      onSelectBlog(post);
      return;
    }
    window.location.hash = `#blog/${post.slug || post.id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sidebarTreks = (treks || [])
    .filter((t) => !t.isHidden && t.status !== 'hidden')
    .slice(0, 2);

  return (
    <div className="bg-[#FAF8F5] text-[#1A1A18] font-outfit min-h-screen pt-[100px] sm:pt-[115px]">
      {/* 1. Panoramic Hero Banner */}
      <div className="w-full h-[280px] sm:h-[380px] md:h-[460px] overflow-hidden relative bg-[#221d1a]">
        <img
          src={coverSrc}
          className="w-full h-full object-cover"
          alt={blog.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* 2. Main Editorial Grid */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Sidebar Column */}
        <aside className="hidden lg:block lg:col-span-2 sticky top-36 space-y-6">
          <div>
            <span className="text-xs font-black uppercase text-[#1A1A18] border-b-2 border-[#C85A17] pb-1 block">
              {trekLabel}
            </span>
            {blog.region && (
              <span className="mt-2 inline-block text-[10px] font-bold uppercase tracking-wider text-[#C85A17]">
                {blog.region}
              </span>
            )}
          </div>

          <div className="pt-2">
            <span className="text-[10px] uppercase tracking-widest text-[#52524E]/70 font-bold block mb-3">
              Share this story
            </span>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleShare('whatsapp')}
                className="h-9 w-9 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#25D366] hover:border-[#25D366] transition-all shadow-sm cursor-pointer"
                title="Share on WhatsApp"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('facebook')}
                className="h-9 w-9 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#1877F2] hover:border-[#1877F2] transition-all shadow-sm cursor-pointer"
                title="Share on Facebook"
              >
                <FacebookIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('linkedin')}
                className="h-9 w-9 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#0A66C2] hover:border-[#0A66C2] transition-all shadow-sm cursor-pointer"
                title="Share on LinkedIn"
              >
                <LinkedInIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('twitter')}
                className="h-9 w-9 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#1DA1F2] hover:border-[#1DA1F2] transition-all shadow-sm cursor-pointer"
                title="Share on X"
              >
                <TwitterIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-9 w-9 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#C85A17] hover:border-[#C85A17] transition-all shadow-sm cursor-pointer"
                title="Copy Link"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Center Editorial Column */}
        <main className="lg:col-span-7 space-y-10">
          <div className="bg-white border border-[#E7E2DA] rounded-2xl p-6 sm:p-8 shadow-sm">
            {/* Breadcrumbs */}
            <nav className="text-xs text-[#64748B] mb-4 flex flex-wrap items-center gap-1.5 font-medium">
              <button
                type="button"
                onClick={onBack}
                className="hover:text-[#C85A17] transition-colors cursor-pointer"
              >
                BOOTpaths Stories
              </button>
              <span>»</span>
              {blog.region && (
                <>
                  <span>{blog.region}</span>
                  <span>»</span>
                </>
              )}
              <span className="text-[#C85A17] font-semibold">{trekLabel}</span>
            </nav>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                  isOfficial
                    ? 'bg-[#C85A17]/10 text-[#C85A17] border-[#C85A17]/25'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {isOfficial ? <Award className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
                {isOfficial ? 'Official Guide' : 'Trekker Story'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] border border-[#E7E2DA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#52524E]">
                <MapPin className="h-3 w-3 text-[#C85A17]" />
                {trekLabel}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#1A1A18] tracking-tight leading-tight mb-5 font-serif">
              {blog.title}
            </h1>

            {/* Author Byline & Share */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-y border-[#EFEAE2] mb-6 bg-[#FAF8F5] px-4 rounded-xl">
              <div className="text-xs text-[#52524E] font-semibold flex flex-wrap items-center gap-2">
                <span>
                  By <strong className="text-[#1A1A18] font-bold">{authorLabel}</strong>
                </span>
                {formattedDate && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[#C85A17]" />
                      {formattedDate}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShare('whatsapp')}
                  className="h-8 w-8 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#25D366] hover:border-[#25D366] transition-all shadow-sm cursor-pointer"
                  title="Share on WhatsApp"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleShare('facebook')}
                  className="h-8 w-8 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#1877F2] hover:border-[#1877F2] transition-all shadow-sm cursor-pointer"
                  title="Share on Facebook"
                >
                  <FacebookIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="h-8 w-8 rounded-full bg-white border border-[#E7E2DA] flex items-center justify-center text-[#52524E] hover:text-[#C85A17] hover:border-[#C85A17] transition-all shadow-sm cursor-pointer"
                  title="Copy Link"
                >
                  <Link2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-5 font-outfit border-b border-[#EFEAE2] pb-8">
              {renderStoryContent(blog.content)}
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C85A17] hover:text-[#a94910] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Back to all stories
              </button>

              {onShareStory && (
                <button
                  type="button"
                  onClick={() =>
                    onShareStory(
                      blog.trekId
                        ? { trekId: blog.trekId, trekName: trekLabel, region: blog.region || 'GENERAL' }
                        : null
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C85A17]/10 hover:bg-[#C85A17] text-[#C85A17] hover:text-white border border-[#C85A17]/25 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  Share Your Story
                </button>
              )}
            </div>
          </div>

          {/* Related Stories Stream */}
          {relatedBlogs.length > 0 && (
            <div className="space-y-6 pt-2">
              <h3 className="font-outfit text-lg sm:text-xl font-black uppercase text-[#1A1A18] tracking-wide border-b border-[#E7E2DA] pb-3">
                More Stories from This Trail &amp; Region
              </h3>

              <div className="grid sm:grid-cols-2 gap-6">
                {relatedBlogs.map((post) => (
                  <article
                    key={post.id}
                    onClick={() => handleSelectRelated(post)}
                    className="group bg-white border border-[#E7E2DA] rounded-2xl overflow-hidden shadow-sm hover:border-[#C85A17]/40 hover:shadow-md transition-all cursor-pointer flex flex-col"
                  >
                    <div className="h-40 overflow-hidden bg-[#F1ECE4]">
                      <img
                        src={getBlogCoverUrl(post)}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#C85A17]">
                          {post.trekName || post.category || 'Trail Story'}
                        </span>
                        <h4 className="mt-1 text-base font-bold text-[#1A1A18] group-hover:text-[#C85A17] transition-colors line-clamp-2">
                          {post.title}
                        </h4>
                        <p className="mt-1.5 text-xs text-[#52524E] line-clamp-2">
                          {getBlogExcerpt(post, 120)}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-[#EFEAE2] flex items-center justify-between text-[11px] text-[#6B6760]">
                        <span className="font-semibold">{post.authorName || post.author || 'Explorer'}</span>
                        <span className="font-bold text-[#C85A17]">Read →</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Right Sidebar Column */}
        <aside className="lg:col-span-3 space-y-6 sticky top-36">
          {/* Author Card */}
          <div className="bg-white border border-[#E7E2DA] rounded-2xl p-6 shadow-sm">
            <div className="w-16 h-16 rounded-full mx-auto border-2 border-[#C85A17]/20 shadow-sm bg-[#C85A17]/10 text-[#C85A17] flex items-center justify-center font-black text-xl uppercase">
              {authorLabel.substring(0, 1)}
            </div>
            <h5 className="text-center font-bold text-base text-[#1A1A18] mt-3">
              {authorLabel}
            </h5>
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#C85A17] text-center block mt-0.5">
              {isOfficial ? 'BOOTpaths Official Guide' : 'BOOTpaths Trekker Community'}
            </span>
            <div className="bg-[#FAF8F5] p-4 rounded-xl text-xs text-[#52524E] leading-relaxed border border-[#E7E2DA] mt-4">
              <p>
                {isOfficial
                  ? 'Certified wilderness guide and expedition contributor sharing curated trail intel, safety prep, and conservation stories.'
                  : 'Member of the BOOTpaths trekking community documenting real trail conditions, viewpoints, and camp memories.'}
              </p>
            </div>
          </div>

          {/* Linked Trek or Featured Upcoming Treks */}
          {matchedTrek && onSelectTrek && (
            <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-sm space-y-3">
              <h4 className="text-sm font-black uppercase tracking-wider text-[#1A1A18] border-b border-[#EFEAE2] pb-2">
                Featured Trail
              </h4>
              <img
                src={matchedTrek.image || matchedTrek.bannerImage || coverSrc}
                alt={matchedTrek.title || matchedTrek.name}
                className="h-28 w-full object-cover rounded-xl"
              />
              <h5 className="text-sm font-bold text-[#1A1A18]">
                {matchedTrek.title || matchedTrek.name}
              </h5>
              <button
                type="button"
                onClick={() => onSelectTrek(matchedTrek)}
                className="w-full py-2.5 rounded-xl bg-[#221d1a] hover:bg-[#C85A17] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                View Trek Details
              </button>
            </div>
          )}

          {sidebarTreks.length > 0 && (
            <div className="bg-white border border-[#E7E2DA] rounded-2xl p-5 shadow-sm space-y-4">
              <h4 className="text-sm font-black uppercase tracking-wider text-[#1A1A18] border-b-2 border-[#C85A17] pb-1 inline-block">
                Explore Upcoming Treks
              </h4>
              <div className="space-y-3">
                {sidebarTreks.map((t) => (
                  <div
                    key={t.id}
                    className="group rounded-xl border border-[#E7E2DA] overflow-hidden bg-[#FAF8F5] p-3 flex flex-col gap-2 hover:border-[#C85A17]/40 transition-colors"
                  >
                    <img
                      src={t.image || coverSrc}
                      alt={t.title}
                      className="h-24 w-full object-cover rounded-lg"
                    />
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold uppercase tracking-wider text-[#C85A17]">
                        {t.duration || 'Guided Trek'}
                      </span>
                      {t.price && <span className="font-bold text-[#1A1A18]">{t.price}</span>}
                    </div>
                    <h5 className="text-xs font-bold text-[#1A1A18] line-clamp-1">
                      {t.title}
                    </h5>
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectTrek) onSelectTrek(t);
                        else window.location.hash = '#upcoming-treks';
                      }}
                      className="h-8 w-full rounded-lg bg-[#C85A17] hover:bg-[#a94910] text-white flex items-center justify-center font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      View Trek Details
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
