/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { useState, useEffect, useMemo } from 'react';
import { ArrowRight, PenLine, Compass, Award, User as UserIcon, Filter } from 'lucide-react';
import { db } from '../config/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import {
  formatBlogDate,
  getBlogAuthorRole,
  getBlogCoverUrl,
  getBlogExcerpt,
  getBlogTimestampMs,
  isBlogApproved,
} from '../utils/blogHelpers';

export default function BlogSection({
  blogs: propBlogs = [],
  treks = [],
  user,
  onShareStory,
  onSelectBlog,
  standalone = false,
}) {
  const [liveBlogs, setLiveBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'trekker'
  const [trekFilter, setTrekFilter] = useState('all');

  // Subscribe to approved blogs ordered by publishedAt desc, with graceful fallback if index is not yet created
  useEffect(() => {
    let active = true;
    let fallbackUnsub = null;

    const attachFallback = () => {
      try {
        const fallbackQuery = query(
          collection(db, 'blogs'),
          where('status', 'in', ['approved', 'published'])
        );
        fallbackUnsub = onSnapshot(
          fallbackQuery,
          (snapshot) => {
            if (!active) return;
            const fetched = [];
            snapshot.forEach((d) => fetched.push({ id: d.id, ...d.data() }));
            fetched.sort(
              (a, b) =>
                getBlogTimestampMs(b.publishedAt || b.createdAt) -
                getBlogTimestampMs(a.publishedAt || a.createdAt)
            );
            setLiveBlogs(fetched);
            setLoading(false);
          },
          (err) => {
            console.warn('Blogs fallback query notice:', err?.message || err);
            if (active) setLoading(false);
          }
        );
      } catch (err) {
        console.warn('Blogs fallback init notice:', err?.message || err);
        if (active) setLoading(false);
      }
    };

    try {
      const primaryQuery = query(
        collection(db, 'blogs'),
        where('status', '==', 'approved'),
        orderBy('publishedAt', 'desc')
      );
      const unsub = onSnapshot(
        primaryQuery,
        (snapshot) => {
          if (!active) return;
          const fetched = [];
          snapshot.forEach((d) => fetched.push({ id: d.id, ...d.data() }));
          // Also include any approved/published stories passed via propBlogs that haven't migrated status yet
          const propExtras = (propBlogs || []).filter(
            (b) => isBlogApproved(b) && !fetched.some((f) => f.id === b.id)
          );
          const merged = [...fetched, ...propExtras].sort(
            (a, b) =>
              getBlogTimestampMs(b.publishedAt || b.createdAt) -
              getBlogTimestampMs(a.publishedAt || a.createdAt)
          );
          setLiveBlogs(merged);
          setLoading(false);
        },
        (err) => {
          console.warn('Primary blogs index fallback:', err?.message || err);
          attachFallback();
        }
      );
      return () => {
        active = false;
        unsub();
        if (fallbackUnsub) fallbackUnsub();
      };
    } catch (err) {
      console.warn('Blogs listener setup error:', err?.message || err);
      attachFallback();
      return () => {
        active = false;
        if (fallbackUnsub) fallbackUnsub();
      };
    }
  }, [propBlogs]);

  const approvedBlogs = useMemo(() => {
    const source = liveBlogs.length > 0 ? liveBlogs : (propBlogs || []).filter(isBlogApproved);
    return [...source].sort(
      (a, b) =>
        getBlogTimestampMs(b.publishedAt || b.createdAt) -
        getBlogTimestampMs(a.publishedAt || a.createdAt)
    );
  }, [liveBlogs, propBlogs]);

  const trekOptions = useMemo(() => {
    const map = new Map();
    approvedBlogs.forEach((b) => {
      const name = b.trekName || (b.trekId ? b.trekId : null);
      if (name) {
        const key = b.trekId || name;
        if (!map.has(key)) map.set(key, { key, label: name });
      }
    });
    (treks || []).forEach((t) => {
      const key = t.id || t.slug || t.title;
      const label = t.title || t.name;
      if (key && label && !map.has(key)) {
        map.set(key, { key, label });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [approvedBlogs, treks]);

  const filteredBlogs = useMemo(() => {
    return approvedBlogs.filter((post) => {
      const role = getBlogAuthorRole(post);
      if (roleFilter === 'admin' && role !== 'admin') return false;
      if (roleFilter === 'trekker' && role !== 'trekker') return false;
      if (trekFilter !== 'all') {
        const matchesId = post.trekId && post.trekId === trekFilter;
        const matchesName =
          (post.trekName || '').toLowerCase() === trekFilter.toLowerCase();
        if (!matchesId && !matchesName) return false;
      }
      return true;
    });
  }, [approvedBlogs, roleFilter, trekFilter]);

  const counts = useMemo(() => {
    let official = 0;
    let trekker = 0;
    approvedBlogs.forEach((b) => {
      if (getBlogAuthorRole(b) === 'admin') official += 1;
      else trekker += 1;
    });
    return { all: approvedBlogs.length, official, trekker };
  }, [approvedBlogs]);

  const handleSelectBlog = (blog) => {
    if (onSelectBlog) {
      onSelectBlog(blog);
      return;
    }
    const slugOrId = blog.slug || blog.id;
    window.location.hash = `#blog/${slugOrId}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      id="blogs"
      className={`scroll-mt-36 relative bg-[#FAF8F5] ${standalone ? 'pt-32 pb-24 min-h-screen' : 'py-20 sm:py-24'} px-4 sm:px-6 md:px-12 text-[#1A1A18] overflow-hidden border-t border-[#C85A17]/15`}
    >
      {/* Subtle Earth-Tone Ambient Depth */}
      <div className="absolute top-1/3 right-0 h-[400px] w-[400px] rounded-full bg-[#C85A17]/6 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-0 h-[300px] w-[300px] rounded-full bg-[#E3A21E]/6 blur-[100px] pointer-events-none" />

      <div className="mx-auto max-w-7xl relative z-10">
        {/* Hero Header Block */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#C85A17]/20 pb-8 mb-8">
          <div>
            <span className="font-outfit text-xs font-bold tracking-widest uppercase text-[#C85A17]">
              EXPLORATION DIARIES &amp; OFFICIAL GUIDES
            </span>
            <h2 className="mt-2.5 font-outfit text-3xl font-black tracking-tight text-[#1A1A18] sm:text-4xl md:text-5xl">
              BOOTpaths Official Blog
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-[#52524E] leading-relaxed">
              Trail guides, expedition preparation, conservation insights, and firsthand stories shared by fellow hikers on BOOTpaths trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onShareStory?.()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C85A17] hover:bg-[#a94910] text-white px-5 py-3 font-outfit text-xs sm:text-sm font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <PenLine className="h-4 w-4" />
              Share Your Trek Story
            </button>
          </div>
        </div>

        {/* Filter Tabs & Trek Dropdown */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                roleFilter === 'all'
                  ? 'bg-[#C85A17] text-white border-[#C85A17] shadow-sm'
                  : 'bg-white text-[#52524E] border-[#E7E2DA] hover:border-[#C85A17]/40 hover:text-[#C85A17]'
              }`}
            >
              All Stories ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('admin')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                roleFilter === 'admin'
                  ? 'bg-[#C85A17] text-white border-[#C85A17] shadow-sm'
                  : 'bg-white text-[#52524E] border-[#E7E2DA] hover:border-[#C85A17]/40 hover:text-[#C85A17]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Official Guides ({counts.official})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('trekker')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                roleFilter === 'trekker'
                  ? 'bg-[#C85A17] text-white border-[#C85A17] shadow-sm'
                  : 'bg-white text-[#52524E] border-[#E7E2DA] hover:border-[#C85A17]/40 hover:text-[#C85A17]'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" />
              Trekker Diaries ({counts.trekker})
            </button>
          </div>

          {/* Filter by Trek Dropdown */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <Filter className="h-3.5 w-3.5 text-[#C85A17] shrink-0" />
            <label htmlFor="blog-trek-filter" className="text-[11px] font-bold uppercase tracking-wider text-[#52524E]">
              Trek:
            </label>
            <select
              id="blog-trek-filter"
              value={trekFilter}
              onChange={(e) => setTrekFilter(e.target.value)}
              className="rounded-xl border border-[#E7E2DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1A18] focus:border-[#C85A17] focus:outline-none shadow-sm cursor-pointer max-w-[230px]"
            >
              <option value="all">All Trails ({approvedBlogs.length})</option>
              {trekOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stories Grid */}
        {loading && filteredBlogs.length === 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl border border-[#E7E2DA] bg-white animate-pulse p-5 flex flex-col justify-between"
              >
                <div className="h-44 bg-[#F1ECE4] rounded-xl" />
                <div className="space-y-3">
                  <div className="h-4 bg-[#F1ECE4] rounded w-3/4" />
                  <div className="h-3 bg-[#F1ECE4] rounded w-full" />
                  <div className="h-3 bg-[#F1ECE4] rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="text-center py-16 px-6 bg-white border border-[#E7E2DA] rounded-2xl shadow-sm">
            <Compass className="h-10 w-10 text-[#C85A17]/60 mx-auto mb-3" />
            <p className="text-[#1A1A18] font-bold text-base">
              No stories match this filter yet.
            </p>
            <p className="text-xs text-[#52524E] mt-1 max-w-md mx-auto">
              Be the first explorer to document your journey on this trail!
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {(roleFilter !== 'all' || trekFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setRoleFilter('all');
                    setTrekFilter('all');
                  }}
                  className="px-4 py-2 rounded-xl border border-[#E7E2DA] text-xs font-bold uppercase tracking-wider text-[#52524E] hover:border-[#C85A17] hover:text-[#C85A17] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => onShareStory?.()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C85A17] hover:bg-[#a94910] text-white text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
              >
                <PenLine className="h-3.5 w-3.5" />
                {user ? 'Write a Trek Story' : 'Sign In & Share Story'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {filteredBlogs.map((post) => {
              const role = getBlogAuthorRole(post);
              const isOfficial = role === 'admin';
              const trekBadge = post.trekName || post.category || 'General Trail Story';
              const authorLabel = post.authorName || post.author || 'BOOTpaths Explorer';
              const excerpt = getBlogExcerpt(post, 150);
              const coverSrc = getBlogCoverUrl(post);

              return (
                <article
                  key={post.id}
                  onClick={() => handleSelectBlog(post)}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-sm transition-all duration-300 hover:border-[#C85A17]/40 hover:shadow-md cursor-pointer"
                >
                  {/* Cover Image */}
                  <div className="relative aspect-[16/10] overflow-hidden shrink-0 bg-[#F1ECE4]">
                    <img
                      src={coverSrc}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 pr-3">
                      <span className="inline-block rounded-full bg-[#C85A17] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                        {trekBadge}
                      </span>
                    </div>
                    {post.region && post.region !== 'GENERAL' && (
                      <div className="absolute bottom-3 left-3.5">
                        <span className="inline-block rounded-md bg-black/55 backdrop-blur-sm px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white/95">
                          {post.region}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex flex-col flex-1 justify-between">
                    <div>
                      {/* Author Role Badge & Date */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] border ${
                            isOfficial
                              ? 'bg-[#C85A17]/10 text-[#C85A17] border-[#C85A17]/25'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {isOfficial ? (
                            <Award className="h-3 w-3" />
                          ) : (
                            <UserIcon className="h-3 w-3" />
                          )}
                          {isOfficial ? 'Official Guide' : 'Trekker Story'}
                        </span>
                        <span className="text-[#6B6760] font-medium text-[11px]">
                          {formatBlogDate(post)}
                        </span>
                      </div>

                      <h3 className="mt-3 font-outfit text-lg font-bold leading-snug text-[#2D2118] group-hover:text-[#C85A17] transition-colors line-clamp-2">
                        {post.title}
                      </h3>

                      <p className="mt-2.5 text-xs text-[#52524E] line-clamp-3 leading-relaxed">
                        {excerpt}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#EFEAE2] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#52524E] font-semibold truncate">
                        By {authorLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 font-outfit text-[11px] font-bold uppercase tracking-wider text-[#C85A17] group-hover:translate-x-0.5 transition-transform shrink-0">
                        Read Story <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
