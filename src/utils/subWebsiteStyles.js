/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * Self-contained sub-website stylesheet matching public/treks/silent-valley/style.css
 * Inlined directly inside downloaded standalone HTML files so every section renders
 * identically even when opened locally from file:///.../Downloads/.
 */

export const STANDALONE_SUBWEBSITE_CSS = `
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}
html {
  scroll-behavior: smooth;
  font-size: 16px;
  max-width: 100%;
  overflow-x: hidden;
  -webkit-text-size-adjust: 100%;
}
body {
  font-family: 'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f8fafc;
  color: #0f172a;
  max-width: 100%;
  overflow-x: hidden;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
img { max-width: 100%; height: auto; display: block; }
a { text-decoration: none; color: inherit; }
ul { list-style: none; }
button, a, [role="button"] { font-family: inherit; touch-action: manipulation; }

:root {
  --orange: #EB5A0D;
  --orange-dark: #D44E08;
  --green-wa: #25d366;
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --bg-alt: #f1f5f9;
  --border: rgba(15, 23, 42, 0.08);
  --text-main: #0f172a;
  --text-muted: #475569;
  --text-dim: #94a3b8;
  --radius: 16px;
  --radius-lg: 24px;
  --radius-full: 9999px;
  --shadow-sm: 0 2px 8px rgba(15, 23, 42, 0.04);
  --shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
  --shadow-lg: 0 20px 50px rgba(15, 23, 42, 0.1);
}

.container {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 24px;
}
.section { padding: clamp(56px, 7.5vw, 96px) 0; }
.sh { margin-bottom: clamp(32px, 4.5vw, 52px); }
.sh.center { text-align: center; }

.stag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: clamp(0.7rem, 1.1vw, 0.78rem);
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--orange);
  background: rgba(235, 90, 13, 0.1);
  border: 1px solid rgba(235, 90, 13, 0.28);
  padding: 6px 14px;
  border-radius: var(--radius-full);
  margin-bottom: 14px;
}
.stitle {
  font-family: 'Open Sans', sans-serif;
  font-size: clamp(1.8rem, 3.8vw, 2.9rem);
  font-weight: 800;
  line-height: 1.16;
  color: var(--text-main);
  letter-spacing: -0.02em;
}
.ssub {
  font-size: clamp(0.95rem, 1.4vw, 1.08rem);
  color: var(--text-muted);
  margin-top: 10px;
  max-width: 680px;
}
.sh.center .ssub { margin-left: auto; margin-right: auto; }

/* STICKY / FIXED FROSTED GLASS NAVBAR */
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(229, 231, 235, 0.65);
  padding: 10px 24px;
}
.navbar, .nav-container, .nav-links, .nav-actions, .nav-links a { white-space: nowrap; }
.nav-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  gap: 18px;
}
.nav-logo {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
  text-decoration: none;
}
.nav-logo-badge {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3px;
  flex-shrink: 0;
  overflow: hidden;
}
.nav-logo-badge img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 50%;
}
.nav-logo .logo-text {
  font-size: 1.25rem;
  letter-spacing: -0.02em;
}
.nav-links {
  display: flex;
  align-items: center;
  gap: 22px;
}
.nav-links a {
  font-weight: 600;
  font-size: 0.875rem;
  color: #1f2937;
  transition: color 0.2s ease;
}
.nav-links a:hover { color: #ea580c; }
.nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.nav-callback-btn {
  background-color: #10b981;
  color: #ffffff;
  padding: 0.6rem 1.25rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.25);
  transition: all 0.2s ease;
}
.nav-callback-btn:hover { background-color: #059669; transform: translateY(-1px); }
.nav-cta {
  background-color: #f97316;
  color: #ffffff;
  padding: 0.6rem 1.35rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(234, 88, 12, 0.28);
  transition: all 0.2s ease;
}
.nav-cta:hover { background-color: #ea580c; transform: translateY(-1px); }
.nav-back-link {
  background: none;
  border: none;
  padding: 0;
  color: #374151;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
  transition: color 0.2s ease;
  white-space: nowrap;
}
.nav-back-link:hover { color: #ea580c; }
  text-transform: uppercase;
  letter-spacing: 0.05em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}
.nav-cta:hover { background-color: #D44E08; transform: translateY(-1px); }

/* HERO SECTION */
.hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 92vh;
  text-align: center;
  padding: 120px 24px 64px;
  overflow: hidden;
}
.hero-bg { position: absolute; inset: 0; overflow: hidden; z-index: 0; }
.hero-bg-img { width: 100%; height: 100%; object-fit: cover; }
.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(15, 23, 42, 0.78) 0%, rgba(15, 23, 42, 0.5) 55%, rgba(15, 23, 42, 0.35) 100%);
}
.hero-content {
  position: relative;
  z-index: 10;
  max-width: 960px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.hero-badge {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.95);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  padding: 6px 18px;
  border-radius: 9999px;
  margin-bottom: 20px;
  display: inline-flex;
  align-items: center;
}
.bdot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #EB5A0D;
  margin-right: 8px;
}
.hero-title {
  font-size: clamp(2.1rem, 5vw, 3.75rem);
  font-weight: 800;
  line-height: 1.15;
  color: #ffffff;
  margin-bottom: 14px;
  letter-spacing: -0.02em;
  text-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}
.hero-sub {
  font-size: clamp(0.95rem, 1.6vw, 1.125rem);
  color: rgba(255, 255, 255, 0.9);
  max-width: 680px;
  margin: 0 auto 24px;
  line-height: 1.65;
}
.hero-btns {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 8px;
}
.hero-btns .btn-p {
  background-color: #EB5A0D;
  color: #ffffff;
  padding: 13px 28px;
  border-radius: 12px;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  box-shadow: 0 6px 20px rgba(235, 90, 13, 0.4);
  transition: all 0.2s ease;
}
.hero-btns .btn-p:hover { background-color: #D44E08; transform: translateY(-2px); }
.hero-btns .btn-wa {
  background-color: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  padding: 13px 24px;
  border-radius: 12px;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}
.hero-btns .btn-wa:hover { background-color: rgba(255, 255, 255, 0.22); transform: translateY(-2px); }
.hero-btns .btn-g {
  background-color: transparent;
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  padding: 13px 24px;
  border-radius: 12px;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  transition: all 0.2s ease;
}
.hero-btns .btn-g:hover { background-color: rgba(255, 255, 255, 0.12); transform: translateY(-2px); }

/* 5-ITEM WHITE SUMMARY BAR */
.qi-bar {
  background: var(--bg-card);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.03);
}
.qi-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
}
.qi {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 20px;
  border-right: 1px solid var(--border);
  transition: background 0.2s ease;
}
.qi:last-child { border-right: none; }
.qi:hover { background: rgba(235, 90, 13, 0.04); }
.qi > span { font-size: 1.45rem; flex-shrink: 0; }
.qi div { display: flex; flex-direction: column; min-width: 0; }
.qi small {
  font-size: 0.72rem;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  font-weight: 600;
}
.qi strong {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.3;
}

/* OVERVIEW 2-COLUMN GRID + COLLAGE + FLOATING BADGE */
.overview { background: var(--bg-page); }
.ov-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(36px, 6vw, 76px);
  align-items: center;
}
.ov-lead {
  font-size: clamp(1.02rem, 1.5vw, 1.18rem);
  color: #1e293b;
  line-height: 1.8;
  margin-bottom: 18px;
  font-weight: 500;
}
.ov-body {
  color: var(--text-muted);
  line-height: 1.8;
  margin-bottom: 14px;
  font-size: clamp(0.92rem, 1.2vw, 1rem);
}
.ov-vis { display: flex; justify-content: center; width: 100%; }
.img-stack {
  position: relative;
  width: 100%;
  max-width: 480px;
  height: clamp(340px, 44vw, 500px);
}
.si1 {
  position: absolute;
  top: 0;
  left: 0;
  width: 80%;
  height: 68%;
  object-fit: cover;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  border: 4px solid #ffffff;
}
.si2 {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 70%;
  height: 55%;
  object-fit: cover;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  border: 4px solid #ffffff;
}
.img-float {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: linear-gradient(135deg, var(--orange), var(--orange-dark));
  color: #ffffff;
  border-radius: 16px;
  width: max-content;
  height: auto;
  min-width: 120px;
  max-width: min(250px, 88%);
  padding: 12px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 25px -5px rgba(235, 90, 13, 0.42), 0 8px 10px -6px rgba(0, 0, 0, 0.16);
  z-index: 10;
  border: 4px solid #ffffff;
}
.img-float span {
  display: block;
  font-size: clamp(1.15rem, 2.2vw, 1.45rem);
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
}
.img-float small {
  display: block;
  font-size: clamp(10px, 1.1vw, 12px);
  line-height: 1.25;
  margin-top: 4px;
  opacity: 0.95;
  font-weight: 600;
}

/* 3-COLUMN HIGHLIGHT CARDS */
.highlights { background: var(--bg-alt); }
.hl-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: clamp(16px, 2.5vw, 24px);
}
.hlc {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
  display: flex;
  flex-direction: column;
}
.hlc:hover {
  transform: translateY(-6px);
  border-color: rgba(235, 90, 13, 0.35);
  box-shadow: var(--shadow-lg);
}
.hlc-img-w { position: relative; height: clamp(180px, 21vw, 220px); overflow: hidden; }
.hlc-img-w img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.hlc:hover .hlc-img-w img { transform: scale(1.06); }
.hlc-ov {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(15, 23, 42, 0.6), transparent 60%);
}
.hln {
  position: absolute;
  top: 14px;
  left: 14px;
  font-size: 2.6rem;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.28);
  line-height: 1;
}
.hlc-body { padding: clamp(18px, 2.5vw, 24px); flex: 1; display: flex; flex-direction: column; }
.hlc-body h3 { font-size: clamp(1.05rem, 1.4vw, 1.18rem); font-weight: 700; color: var(--text-main); margin-bottom: 10px; }
.hlc-body p { font-size: 0.92rem; color: var(--text-muted); line-height: 1.7; }

/* ITINERARY SECTION */
.itinerary { background: var(--bg-page); }

/* GALLERY GRID + LIGHTBOX */
.gallery { background: var(--bg-alt); }
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: clamp(210px, 22vw, 280px);
  gap: clamp(12px, 1.6vw, 18px);
  margin-top: 24px;
}
.gallery-grid .gi {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius);
  cursor: pointer;
  border: 3px solid #ffffff;
  box-shadow: var(--shadow-sm);
  background: #cbd5e1;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.gallery-grid .gi:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 36px rgba(15, 23, 42, 0.14);
}
.gallery-grid .gi img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.gallery-grid .gi:hover img { transform: scale(1.06); }
.gi-ov {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.25) 45%, transparent 100%);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 16px;
  opacity: 0;
  transition: opacity 0.3s ease;
  color: #ffffff;
  pointer-events: none;
}
.gallery-grid .gi:hover .gi-ov, .gallery-grid .gi:active .gi-ov { opacity: 1; }
.gi-cap { font-size: 0.88rem; font-weight: 600; line-height: 1.4; }

.gallery-lightbox {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 2500;
  background: rgba(15, 23, 42, 0.94);
  backdrop-filter: blur(8px);
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.gallery-lightbox.active { display: flex; }
.lightbox-content {
  position: relative;
  max-width: 92vw;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.lightbox-content img {
  max-width: 100%;
  max-height: 78vh;
  border-radius: 14px;
  object-fit: contain;
}
.lightbox-close, .lightbox-prev, .lightbox-next {
  position: fixed;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: #ffffff;
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.lightbox-close { top: 20px; right: 20px; }
.lightbox-prev { left: 20px; top: 50%; transform: translateY(-50%); }
.lightbox-next { right: 20px; top: 50%; transform: translateY(-50%); }
.lightbox-info {
  margin-top: 12px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  display: flex;
  gap: 14px;
}

/* INCLUSIONS & EXCLUSIONS */
.ie-section { background: var(--bg-page); }
.ie-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(20px, 3vw, 32px);
}
.iec {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: clamp(24px, 4vw, 38px);
  box-shadow: var(--shadow-sm);
}
.inc-card { border-top: 4px solid #22c55e; }
.exc-card { border-top: 4px solid #ef4444; }
.iec-h {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
.iec-h > span { font-size: 1.65rem; flex-shrink: 0; }
.iec-h h3 { font-size: clamp(1.15rem, 1.8vw, 1.35rem); font-weight: 700; color: var(--text-main); }
.iec ul { display: flex; flex-direction: column; gap: 12px; }
.iec li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: clamp(0.88rem, 1.2vw, 0.95rem);
  color: var(--text-muted);
  line-height: 1.6;
}
.chk { color: #16a34a; font-weight: 700; flex-shrink: 0; margin-top: 2px; }
.crs { color: #dc2626; font-weight: 700; flex-shrink: 0; margin-top: 2px; }

/* FAQ ACCORDION */
.faq { background: var(--bg-alt); }
.faq-row-warm, .faq-item {
  background: #FAF7F2;
  border: 1px solid #EDE7DC;
  border-radius: 16px;
  margin-bottom: 12px;
  overflow: hidden;
  transition: border-color 0.2s ease;
}
.faq-item.open { border-color: rgba(235, 90, 13, 0.45); }
.faq-q {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 18px 22px;
  cursor: pointer;
}
.faq-q h4 { font-size: 15px; font-weight: 700; color: #1A1A18; margin: 0; }
.faq-arrow {
  font-size: 20px;
  font-weight: 800;
  color: #EB5A0D;
  flex-shrink: 0;
  line-height: 1;
  transition: transform 0.25s ease;
}
.faq-item.open .faq-arrow { transform: rotate(45deg); }
.faq-item:not(.open) .faq-a { display: none; }
.faq-a { padding: 0 22px 18px; font-size: 14px; color: #52524E; line-height: 1.65; }

/* RESPONSIVE BREAKPOINTS */
@media (max-width: 1024px) {
  .ov-layout { grid-template-columns: 1fr; gap: 40px; }
  .hl-grid { grid-template-columns: repeat(2, 1fr); }
  .qi-grid { grid-template-columns: repeat(3, 1fr); }
  .qi:nth-child(3) { border-right: none; }
  .qi:nth-child(4), .qi:nth-child(5) { border-top: 1px solid var(--border); }
  .qi:nth-child(5) { border-right: none; }
  .gallery-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 768px) {
  .nav-menu, .nav-callback-btn, .hamburger { display: none !important; }
  .nav-actions { display: flex !important; align-items: center !important; gap: 8px !important; }
  .navbar { padding: 10px 14px; }
  .hero { min-height: auto; padding: 88px 16px 32px; }
  .qi-grid { grid-template-columns: repeat(2, 1fr); }
  .qi { padding: 14px; }
  .qi:nth-child(2), .qi:nth-child(4) { border-right: none; }
  .qi:nth-child(3) { border-top: 1px solid var(--border); }
  .qi:nth-child(5) { grid-column: span 2; border-right: none; }
  .hl-grid, .ie-grid { grid-template-columns: 1fr; }
  .gallery-grid { grid-template-columns: repeat(2, 1fr); grid-auto-rows: 190px; }
  .img-stack { height: 290px; }
}

@media (max-width: 480px) {
  .container { padding: 0 16px; }
  .qi-grid { grid-template-columns: 1fr; }
  .qi { border-right: none; border-bottom: 1px solid var(--border); }
  .qi:nth-child(5) { grid-column: span 1; border-bottom: none; }
  .gallery-grid { grid-template-columns: 1fr; grid-auto-rows: 220px; }
  .gi-ov { opacity: 1; }
}
`;
