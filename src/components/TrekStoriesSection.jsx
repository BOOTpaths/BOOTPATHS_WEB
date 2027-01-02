/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths. 
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium, 
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { useState, useEffect, useMemo } from 'react';
import { PenLine, ArrowRight, Award, User as UserIcon, Compass, Clock } from 'lucide-react';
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

function estimateReadTimeMinutes(content = '') {
  const words = String(content || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/**
 * Reusable Community Field Notes section showing approved stories for a specific trek (`trekId`)
 * or a regional category (`region`: "WESTERN GHATS" | "HIMALAYAN TRAILS" | "INTERNATIONAL TREKS").
 */
export default function TrekStoriesSection({
  trekId = null,
  trekName = null,
  region = null,
  blogs: propBlogs = null,
  onSelectBlog,
  onShareStory,
  variant = 'trek', // 'trek' | 'region'
  className = '',
}) {
  const [queriedBlogs, setQueriedBlogs] = useState([]);

  useEffect(() => {
    if (!trekId && !region) return undefined;
    let active = true;
    let fallbackUnsub = null;

    const field = trekId ? 'trekId' : 'region';
    const value = trekId || region;

    const attachFallback = () => {
      try {
        const fq = query(
          collection(db, 'blogs'),
          where(field, '==', value),
          where('status', 'in', ['approved', 'published'])
        );
        fallbackUnsub = onSnapshot(
          fq,
          (snap) => {
            if (!active) return;
            const list = [];
            snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
            list.sort(
              (a, b) =>
                getBlogTimestampMs(b.publishedAt || b.createdAt) -
                getBlogTimestampMs(a.publishedAt || a.createdAt)
            );
            setQueriedBlogs(list);
          },
          () => {}
        );
      } catch {
        // Ignore; propBlogs hydrates if available
      }
    };

    try {
      const q = query(
        collection(db, 'blogs'),
        where(field, '==', value),
        where('status', '==', 'approved'),
        orderBy('publishedAt', 'desc')
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          if (!active) return;
          const list = [];
          snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
          setQueriedBlogs(list);
        },
        () => attachFallback()
      );
      return () => {
        active = false;
        unsub();
        if (fallbackUnsub) fallbackUnsub();
      };
    } catch {
      attachFallback();
      return () => {
        active = false;
        if (fallbackUnsub) fallbackUnsub();
      };
    }
  }, [trekId, region]);

  const stories = useMemo(() => {
    const map = new Map();
    queriedBlogs.filter(isBlogApproved).forEach((b) => map.set(b.id, b));
    (propBlogs || [])
      .filter((b) => {
        if (!isBlogApproved(b)) return false;
        if (trekId) {
          return (
            b.trekId === trekId ||
            (trekName && (b.trekName || '').toLowerCase() === trekName.toLowerCase())
          );
        }
        if (region) {
          return (b.region || '').toUpperCase() === region.toUpperCase();
        }
        return false;
      })
      .forEach((b) => {
        if (!map.has(b.id)) map.set(b.id, b);
      });

    return Array.from(map.values()).sort(
      (a, b) =>
        getBlogTimestampMs(b.publishedAt || b.createdAt) -
        getBlogTimestampMs(a.publishedAt || a.createdAt)
    );
  }, [queriedBlogs, propBlogs, trekId, trekName, region]);

  const handleRead = (story) => {
    if (onSelectBlog) {
      onSelectBlog(story);
      return;
    }
    window.location.hash = `#blog/${story.slug || story.id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerShareStory = () => {
    if (!onShareStory) return;
    onShareStory({
      trekId: trekId || null,
      trekName: trekName || 'General Trail Story',
      region: region || 'GENERAL',
    });
  };

  const titleText =
    variant === 'region'
      ? `Trekker Stories from ${region}`
      : 'Trekker Stories from This Trail';

  return (
    <div className={`w-full ${className}`}>
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="min-w-0">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#C85A17]">
            COMMUNITY FIELD NOTES
          </span>
          <h4 className="font-outfit text-2xl sm:text-3xl font-black text-[#1A1A18] tracking-tight mt-1">
            {titleText}
          </h4>
        </div>

        {onShareStory && (
          <button
            type="button"
            onClick={triggerShareStory}
            style={{ padding: '12px 22px', whiteSpace: 'normal', borderRadius: '9999px' }}
            className="inline-flex items-center justify-center gap-2 bg-[#C85A17] hover:bg-[#a94910] text-white text-xs sm:text-sm font-bold tracking-wide shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0 self-start md:self-auto border-none"
          >
            <PenLine className="h-4 w-4 shrink-0" />
            <span>Share Your Trail Story</span>
          </button>
        )}
      </div>

      {/* Empty State Card OR Responsive 2-3 Column Story Grid */}
      {stories.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            border: '1.5px dashed #cbd5e1',
            borderRadius: '16px',
            padding: '40px 24px',
            textAlign: 'center',
          }}
          className="shadow-xs"
        >
          <div className="w-14 h-14 mx-auto rounded-full bg-[#FFF4EC] border border-[#C85A17]/20 flex items-center justify-center text-[#C85A17] mb-4">
            <Compass className="h-6 w-6" />
          </div>
          <h5 className="font-outfit text-lg sm:text-xl font-extrabold text-[#1A1A18]">
            Be the first to share your story
          </h5>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto mt-2 leading-relaxed">
            Completed this trail recently? Share your route notes, sunrise photos, and gear tips with fellow trekkers.
          </p>
          {onShareStory && (
            <button
              type="button"
              onClick={triggerShareStory}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F5] hover:bg-[#FFF4EC] border border-[#C85A17]/35 px-5 py-2.5 text-xs font-bold text-[#C85A17] transition-all cursor-pointer"
            >
              <span>Write a Story</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.slice(0, 6).map((story) => {
            const isOfficial = getBlogAuthorRole(story) === 'admin';
            const readMins = estimateReadTimeMinutes(story.content);
            return (
              <article
                key={story.id}
                onClick={() => handleRead(story)}
                className="group flex flex-col rounded-2xl border border-[#E7E2DA] bg-white overflow-hidden shadow-sm hover:border-[#C85A17]/40 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="relative h-44 overflow-hidden bg-[#F1ECE4]">
                  <img
                    src={getBlogCoverUrl(story)}
                    alt={story.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                      isOfficial
                        ? 'bg-[#C85A17] text-white'
                        : 'bg-white/95 text-emerald-700'
                    }`}
                  >
                    {isOfficial ? <Award className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
                    {isOfficial ? 'Official Guide' : 'Trekker Story'}
                  </span>
                </div>
                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <h5 className="font-outfit text-base font-bold text-[#1A1A18] group-hover:text-[#C85A17] line-clamp-2 transition-colors">
                      {story.title}
                    </h5>
                    <p className="mt-2 text-xs text-[#52524E] line-clamp-2 leading-relaxed">
                      {getBlogExcerpt(story, 120)}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#EFEAE2] flex items-center justify-between gap-2 text-[11px] text-[#6B6760]">
                    <span className="font-semibold truncate">
                      {story.authorName || story.author || 'Explorer'} · {formatBlogDate(story)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#C85A17] shrink-0">
                      <Clock className="h-3 w-3" />
                      {readMins} min read
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
