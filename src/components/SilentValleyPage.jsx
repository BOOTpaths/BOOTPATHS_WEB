/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * This software and its source code are the confidential and proprietary property of BOOTpaths.
 * Unauthorized copying, modifying, cloning, distribution, or downloading of this file, via any medium,
 * is strictly prohibited without express written permission from BOOTpaths.
 */
import { useState, useEffect } from 'react';
import TrekStoriesSection from './TrekStoriesSection';
import './SilentValleyPage.css';

// Public asset URLs (served strictly from /treks/silent-valley/Assets/)
const logoImg = "/logo.png";
const kunthiRiver = "/treks/silent-valley/Assets/kunthi_river.jpg";
const lionTailedMacaque = "/treks/silent-valley/Assets/lion_tailed_macaque.jpg";
const mukkaliCamp = "/treks/silent-valley/Assets/mukkali_camp.jpg";
const poochiparaTrail = "/treks/silent-valley/Assets/poochipara_trail.jpg";
const rainforestCanopy = "/treks/silent-valley/Assets/rainforest_canopy.jpg";
const sairandhriTower = "/treks/silent-valley/Assets/sairandhri_tower.jpg";
const silentValleyHero = "/treks/silent-valley/Assets/silent_valley_hero.jpg";

// Gallery images array
const GALLERY_ITEMS = [
  { id: 0, cat: 'canopy', src: silentValleyHero, alt: "Silent Valley Virgin Canopy", caption: "Morning mist over Silent Valley's virgin rainforest" },
  { id: 1, cat: 'river', src: kunthiRiver, alt: "Kunthipuzha River Trail", caption: "Crystal-clear Kunthipuzha River cutting through evergreen forest" },
  { id: 2, cat: 'canopy', src: sairandhriTower, alt: "Sairandhri Core Watchtower", caption: "Watchtower in the core zone overlooking the Nilgiri valley" },
  { id: 3, cat: 'wildlife', src: lionTailedMacaque, alt: "Lion-tailed Macaque", caption: "Endangered Lion-tailed Macaque in its natural canopy home" },
  { id: 4, cat: 'trail', src: poochiparaTrail, alt: "Buffer Zone Rainforest Trail", caption: "12 km guided buffer-zone trek towards Parivakkulam / Randuveeshi" },
  { id: 5, cat: 'canopy', src: rainforestCanopy, alt: "Tropical Evergreen Rainforest", caption: "Forest Bathing (Shinrin-Yoku) beneath ancient rainforest canopy" },
  { id: 6, cat: 'trail', src: mukkaliCamp, alt: "Panthanthod Base Camp", caption: "Panthanthod base camp & 50 km off-road forest safari corridor" }
];

const GEAR_ITEMS = [
  { id: 'backpack', title: '20L Day Backpack', desc: 'Compact rucksack for trail essentials' },
  { id: 'fleece', title: 'Fleece Jacket (1)', desc: 'Warm layer for forest camp evenings' },
  { id: 'water', title: '1.5L Water Bottle', desc: 'No water refill point available on the trail' },
  { id: 'ors', title: 'ORS / Hydration Powder', desc: 'Electrolytes for tropical humidity' },
  { id: 'snacks', title: 'Snacks / Energy Bars', desc: 'Trail energy bars & quick bites of choice' },
  { id: 'boots', title: 'Trek Boots or Walking Shoes', desc: 'Sturdy grip for damp forest paths' },
  { id: 'socks', title: 'Trekking Socks', desc: 'Moisture-wicking pairs' },
  { id: 'pants', title: 'Trekking Pants (Avoid Jeans)', desc: 'Quick-dry comfortable trail trousers' },
  { id: 'shirt', title: 'T-shirt / Full Sleeve', desc: 'Breathable quick-dry layer' },
  { id: 'cap', title: 'Sun Cap', desc: 'Sun & canopy drip protection' },
  { id: 'sunscreen', title: 'Sunscreen', desc: 'For exposed buffer-zone stretches' },
  { id: 'pole', title: 'Trekking Pole (Optional)', desc: 'Added balance on uneven forest terrain' },
  { id: 'sanitiser', title: 'Sanitiser (For Leeches)', desc: 'Recommended protection along damp paths' },
  { id: 'poncho', title: 'Poncho / Rain Cover', desc: 'Rain cover for you and your daypack' },
  { id: 'hygiene', title: 'Personal Hygiene Kit & ID Card', desc: 'Mandatory govt. Photo ID for Mukkali checkpost' }
];

const FAQ_ITEMS = [
  {
    q: 'Is the Silent Valley Trek suitable for beginners?',
    a: 'The trek involves approximately 15 km of walking across two days (3 km Day 1 + 12 km Day 2), including rainforest trails and uneven natural terrain. Participants with reasonable physical fitness comfortable walking for extended periods can join comfortably (final difficulty subject to approved route).'
  },
  {
    q: 'What makes Silent Valley National Park special?',
    a: "Silent Valley is one of India's most significant tropical evergreen rainforest ecosystems inside the Western Ghats World Heritage region—renowned for its biodiversity, endemic flora, and endangered wildlife including the Lion-tailed Macaque."
  },
  {
    q: 'Will we get to see wildlife during the trek?',
    a: 'Silent Valley is home to Lion-tailed Macaques, Nilgiri Langurs, Malabar Giant Squirrels, exotic butterflies, and numerous bird species. However, wildlife sightings are never guaranteed; participants are encouraged to observe from a safe distance without disturbing the habitat.'
  },
  {
    q: 'What is forest bathing (Shinrin-Yoku)?',
    a: 'Forest bathing, also known as Shinrin-Yoku, is a Japanese practice of immersing yourself in the natural atmosphere through mindful observation and sensory awareness—listening to birds, noticing filtered sunlight, breathing earthy forest air, and reconnecting deeply with nature.'
  },
  {
    q: 'Is birdwatching included in the package?',
    a: 'Yes. An optional early-morning birdwatching session is scheduled at 6:30 AM on Day 2 for participants interested in experiencing dawn wildlife activity before breakfast.'
  },
  {
    q: 'Is camping included?',
    a: 'Yes. The package includes one night of overnight camping at the designated Panthanthod forest campsite, subject to facilities and Forest Department permissions.'
  },
  {
    q: 'Are forest permits included?',
    a: 'Yes. Forest permits, entry fees, and the 50 km off-road forest safari are included in the BOOTpaths package. All activities remain subject to Forest Department regulations. Special Permit treks are non-refundable once confirmed.'
  },
  {
    q: 'Can we swim or bathe in Kunthipuzha River?',
    a: 'The experience includes a 3 km guided trek down to Kunthipuzha River, but swimming or bathing in the river is strictly prohibited under Kerala Tourism and Forest Department regulations.'
  },
  {
    q: 'Will there be mobile network connectivity?',
    a: 'Connectivity is limited to unavailable inside the remote forest areas. Treat this expedition as an opportunity for a digital detox and inform family members prior to reporting at Mukkali.'
  }
];

export default function SilentValleyPage({
  onBack,
  onOpenBookingModal,
  packageData,
  blogs = [],
  onSelectBlog,
  onShareStory,
}) {
  const isHidden = Boolean(
    packageData && (
      packageData.isVisible === false ||
      packageData.isHidden === true ||
      packageData.isArchived === true ||
      packageData.status === 'draft' ||
      packageData.status === 'hidden'
    )
  );
  const price = packageData?.price || 4000;
  const formattedPrice = Number(price).toLocaleString('en-IN');

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState('detailed');
  const [activeDay, setActiveDay] = useState(1);
  const [activeFaq, setActiveFaq] = useState(0);
  const [checkedItems, setCheckedItems] = useState(new Set());
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [failedGalleryIds, setFailedGalleryIds] = useState({});

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleToggleCheck = (id) => {
    setCheckedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const rawConfiguredPhotos = Array.isArray(packageData?.galleryPhotos) && packageData.galleryPhotos.length > 0
    ? packageData.galleryPhotos
    : (Array.isArray(packageData?.galleryImages) && packageData.galleryImages.length > 0 ? packageData.galleryImages : []);

  const dynamicGalleryItems = rawConfiguredPhotos.length > 0
    ? rawConfiguredPhotos.map((p, idx) => ({
        id: `dyn-${idx}`,
        cat: String(p.category || 'all').toLowerCase().trim() || 'all',
        src: p.url,
        alt: p.caption || `Silent Valley Photo ${idx + 1}`,
        caption: p.caption || ''
      }))
    : (Number(packageData?.galleryCount) > 0
        ? Array.from({ length: Math.min(20, Number(packageData.galleryCount)) }, (_, idx) => ({
            id: `cnt-${idx + 1}`,
            cat: 'all',
            src: `/treks/silent-valley/Assets/gallery/${idx + 1}.jpg`,
            alt: `Silent Valley Photo ${idx + 1}`,
            caption: ''
          }))
        : GALLERY_ITEMS);

  const visibleGalleryItems = dynamicGalleryItems.filter(item => !failedGalleryIds[item.id]);
  const filteredGallery = visibleGalleryItems.filter(item => activeCategory === 'all' || item.cat === activeCategory);

  const handleOpenLightbox = (index) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handlePrevLightbox = () => {
    setLightboxIndex(prev => (prev - 1 + filteredGallery.length) % filteredGallery.length);
  };

  const handleNextLightbox = () => {
    setLightboxIndex(prev => (prev + 1) % filteredGallery.length);
  };

  const handleNavClick = (sectionId) => {
    setIsMenuOpen(false);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="silent-valley-page-container bg-[#f8fafc] text-[#0f172a] font-outfit min-h-screen">

      {/* 1. NAVIGATION BAR */}
      <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`} id="navbar">
        <div className="nav-container">
          <a href="#" onClick={(e) => { e.preventDefault(); onBack(); }} className="nav-logo">
            <div className="logo-icon-container">
              <img src={logoImg} alt="BOOTpaths" className="logo-img" />
            </div>
            <span className="logo-text">
              <span className="text-orange">BOOT</span>
              <span className="text-brown">paths</span>
            </span>
          </a>

          <div className={`nav-menu ${isMenuOpen ? 'open' : ''}`} id="navMenu">
            <ul className="nav-links">
              <li><a href="#overview" onClick={(e) => { e.preventDefault(); handleNavClick('overview'); }}>Overview</a></li>
              <li><a href="#highlights" onClick={(e) => { e.preventDefault(); handleNavClick('highlights'); }}>Highlights</a></li>
              <li><a href="#itinerary" onClick={(e) => { e.preventDefault(); handleNavClick('itinerary'); }}>Itinerary</a></li>
              <li><a href="#gallery" onClick={(e) => { e.preventDefault(); handleNavClick('gallery'); }}>Gallery</a></li>
              <li><a href="#inclusions" onClick={(e) => { e.preventDefault(); handleNavClick('inclusions'); }}>Inclusions</a></li>
              <li><a href="#faq" onClick={(e) => { e.preventDefault(); handleNavClick('faq'); }}>FAQ</a></li>
            </ul>
            <div className="nav-mobile-actions">
              <a
                href="https://wa.me/919446102200?text=Hi%20Bootpaths%2C%20I%20would%20like%20to%20request%20a%20callback%20regarding%20Silent%20Valley%20Forest%20Trek%20%26%20Camping."
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-callback-btn"
              >
                Request Callback on WhatsApp
              </a>
              {!isHidden && (
                <button
                  onClick={() => { setIsMenuOpen(false); onOpenBookingModal(); }}
                  className="mobile-cta-btn border-none"
                >
                  Book Now
                </button>
              )}
            </div>
          </div>

          <div className="nav-actions flex items-center gap-3">
            <a
              href="https://wa.me/919446102200?text=Hi%20Bootpaths%2C%20I%20would%20like%20to%20request%20a%20callback%20regarding%20Silent%20Valley%20Forest%20Trek%20%26%20Camping."
              target="_blank"
              rel="noopener noreferrer"
              className="nav-callback-btn bg-[#10B981] hover:bg-[#059669] text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.7c.974.538 1.95.823 2.791.824h.001c3.182 0 5.769-2.587 5.769-5.768 0-3.181-2.586-5.767-5.771-5.767zm3.376 8.21c-.144.405-.837.774-1.17.824-.312.045-.718.067-2.316-.593-1.805-.747-2.955-2.58-3.044-2.7-.09-.12-1.748-2.327-1.748-4.439 0-2.112 1.107-3.15 1.498-3.57.391-.42.853-.526 1.138-.526.284 0 .568.002.818.014.266.012.622-.101.974.743.363.87 1.242 3.03 1.349 3.249.106.219.178.474.036.755-.143.282-.214.457-.427.707-.213.25-.45.559-.643.75-.213.21-.436.438-.187.865.249.427 1.104 1.82 2.368 2.946 1.626 1.448 2.997 1.897 3.424 2.11.427.213.676.178.925-.107.25-.284 1.066-1.242 1.35-1.668.284-.427.569-.356.96-.213.391.142 2.488 1.173 2.915 1.386.427.213.711.32.818.498.107.178.107 1.032-.037 1.437z"/></svg>
              REQUEST CALLBACK
            </a>
            {!isHidden && (
              <button
                onClick={onOpenBookingModal}
                className="nav-cta bg-[#EB5A0D] hover:bg-[#D44E08] text-white px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm border-none cursor-pointer"
              >
                BOOK NOW
              </button>
            )}

            <button
              onClick={onBack}
              className="nav-back-link text-xs font-semibold text-[#52524E] hover:text-[#1A1A18] flex items-center gap-1 ml-2 transition-colors border-none bg-transparent cursor-pointer"
            >
              &larr; Back to BOOTpaths
            </button>
          </div>

          <button
            className={`hamburger ${isMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
        <div className={`nav-backdrop ${isMenuOpen ? 'active' : ''}`} onClick={() => setIsMenuOpen(false)}></div>
      </nav>

      {/* 2. HERO */}
      <section className="hero relative flex flex-col items-center justify-center min-h-[92vh] text-center pt-28 pb-16 px-4" id="hero">
        <div className="hero-bg absolute inset-0 overflow-hidden z-0">
          <img src={silentValleyHero} alt="Silent Valley Forest Trek &amp; Camping" className="hero-bg-img w-full h-full object-cover" />
          <div className="hero-overlay absolute inset-0 bg-black/50"></div>
        </div>
        <div className="hero-content relative z-10 max-w-4xl mx-auto flex flex-col items-center">
          <div className="hero-badge bg-white/15 backdrop-blur-md text-white/95 border border-white/20 text-[11px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full mb-6 inline-block">
            <span className="bdot inline-block w-1.5 h-1.5 rounded-full bg-[#EB5A0D] mr-2"></span>Kerala &bull; Nilgiri Biosphere &bull; Special Permit
          </div>
          <h1 className="hero-title font-extrabold text-4xl md:text-6xl text-white tracking-tight leading-tight mb-4 font-['Open_Sans'] text-center">
            Silent Valley Forest Trek &amp; Camping
          </h1>
          <p className="hero-sub text-sm md:text-base text-white/90 max-w-2xl mx-auto leading-relaxed text-center font-normal mb-10 font-['Open_Sans']">
            Into the rainforest. Away from the noise. Closer to nature.
          </p>
          <div className="max-w-5xl mx-auto my-6 px-2 sm:px-4 w-full">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-0 bg-stone-900/65 backdrop-blur-md border border-white/15 rounded-2xl p-4 md:p-6 shadow-2xl divide-y md:divide-y-0 md:divide-x divide-white/10 text-left">

              {/* Stat 1: Distance & Safari */}
              <div className="flex items-center space-x-3 px-3 py-2 md:py-0">
                <div className="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-stone-300">Trek Distance</p>
                  <p className="text-sm md:text-base font-bold text-white tracking-tight">~15 km <span className="text-xs font-normal text-stone-300">(3 km + 12 km)</span></p>
                  <p className="text-[10px] text-orange-300 font-medium">+ 50 km Off-Road Safari</p>
                </div>
              </div>

              {/* Stat 2: Duration & Stay */}
              <div className="flex items-center space-x-3 px-3 py-2 md:py-0">
                <div className="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-stone-300">Duration &amp; Stay</p>
                  <p className="text-sm md:text-base font-bold text-white tracking-tight">2 Days / 1 Night</p>
                  <p className="text-[10px] text-stone-300">Panthanthod Forest Campsite</p>
                </div>
              </div>

              {/* Stat 3: Difficulty & Season */}
              <div className="flex items-center space-x-3 px-3 py-2 md:py-0">
                <div className="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-stone-300">Difficulty &amp; Season</p>
                  <p className="text-sm md:text-base font-bold text-white tracking-tight">Moderate</p>
                  <p className="text-[10px] text-orange-300 font-medium">June to January (permits)</p>
                </div>
              </div>

              {/* Stat 4: Reporting Point & Time */}
              <div className="flex items-center space-x-3 px-3 py-2 md:py-0">
                <div className="p-2.5 bg-orange-500/15 border border-orange-500/25 rounded-xl text-orange-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-stone-300">Reporting Point</p>
                  <p className="text-xs md:text-sm font-bold text-white tracking-tight">Silent Valley Entrance, Mukkali</p>
                  <p className="text-[10px] text-stone-300">7:45 AM on Day 1</p>
                </div>
              </div>

            </div>
          </div>
          <div className="hero-btns flex flex-wrap items-center justify-center gap-4 mt-2 mb-6">
            {!isHidden && (
              <button onClick={onOpenBookingModal} className="btn-p bg-[#EB5A0D] hover:bg-[#D44E08] text-white px-7 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md border-none cursor-pointer">Book This Trek</button>
            )}
            <a
              href="https://wa.me/919446102200?text=Hi%20Bootpaths%2C%20I%20would%20like%20to%20request%20a%20callback%20regarding%20Silent%20Valley%20Forest%20Trek%20%26%20Camping."
              target="_blank"
              rel="noopener noreferrer"
              className="btn-wa bg-white/10 hover:bg-white/20 backdrop-blur border border-white/25 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.7c.974.538 1.95.823 2.791.824h.001c3.182 0 5.769-2.587 5.769-5.768 0-3.181-2.586-5.767-5.771-5.767zm3.376 8.21c-.144.405-.837.774-1.17.824-.312.045-.718.067-2.316-.593-1.805-.747-2.955-2.58-3.044-2.7-.09-.12-1.748-2.327-1.748-4.439 0-2.112 1.107-3.15 1.498-3.57.391-.42.853-.526 1.138-.526.284 0 .568.002.818.014.266.012.622-.101.974.743.363.87 1.242 3.03 1.349 3.249.106.219.178.474.036.755-.143.282-.214.457-.427.707-.213.25-.45.559-.643.75-.213.21-.436.438-.187.865.249.427 1.104 1.82 2.368 2.946 1.626 1.448 2.997 1.897 3.424 2.11.427.213.676.178.925-.107.25-.284 1.066-1.242 1.35-1.668.284-.427.569-.356.96-.213.391.142 2.488 1.173 2.915 1.386.427.213.711.32.818.498.107.178.107 1.032-.037 1.437z"/></svg>
              Request a Callback
            </a>
            <a href="#itinerary" onClick={(e) => { e.preventDefault(); document.getElementById('itinerary')?.scrollIntoView({ behavior: 'smooth' }); }} className="btn-g bg-transparent hover:bg-white/10 border border-white/20 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all">View Itinerary</a>
          </div>
        </div>
      </section>

      {/* 3. QUICK INFO BAR */}
      <div className="qi-bar">
        <div className="container">
          <div className="qi-grid">
            <div className="qi"><span>📅</span><div><small>Best Season</small><strong>June to January</strong></div></div>
            <div className="qi"><span>⛺</span><div><small>Stay</small><strong>Panthanthod Forest Campsite</strong></div></div>
            <div className="qi"><span>🥾</span><div><small>Trek Distance</small><strong>~15 km (3 km + 12 km)</strong></div></div>
            <div className="qi"><span>📍</span><div><small>Reporting</small><strong>Mukkali &bull; 7:45 AM Day 1</strong></div></div>
            <div className="qi"><span>⚡</span><div><small>Difficulty</small><strong>Moderate</strong></div></div>
          </div>
        </div>
      </div>

      {/* 4. OVERVIEW */}
      <section className="overview section" id="overview">
        <div className="container">
          <div className="ov-layout">
            <div className="ov-text">
              <div className="stag">About the Trail</div>
              <h2 className="stitle">One of India's Last Virgin Tropical Evergreen Rainforests</h2>
              <p className="ov-lead font-outfit">Hidden within the Nilgiri Hills of the Western Ghats, Silent Valley National Park is one of India's most ecologically significant tropical evergreen rainforest landscapes—home to the endangered Lion-tailed Macaque, Nilgiri Langurs, and Malabar Giant Squirrels.</p>
              <p className="ov-body font-outfit">The expedition begins with an off-road forest safari through the buffer zone toward Panthanthod base camp, continuing to a core-zone watchtower followed by a 3 km guided trek to the pristine Kunthipuzha River. Day 2 takes you across 12 km of scenic buffer-zone trails toward Parivakkulam or Randuveeshi, woven with early-morning birdwatching, naturalist sessions, and Forest Bathing.</p>

              {/* FOREST BATHING (SHINRIN-YOKU) CALLOUT */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 sm:p-6 my-6 shadow-xs">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-xl shrink-0">
                    🌳
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800 block">Special Highlight Session</span>
                    <h4 className="text-base sm:text-lg font-black text-[#1A1A18] mt-0.5">Forest Bathing — Nature's Deepest Therapy (Shinrin-Yoku)</h4>
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed mt-2 font-outfit">
                      Inspired by the Japanese wellness practice of <strong>Shinrin-Yoku</strong>, our guided Forest Bathing session encourages you to slow down beneath Silent Valley's emerald canopy—listening to birdsong, noticing filtered forest sunlight, breathing in earthy moss and leaves, and reconnecting deeply with nature away from digital noise.
                    </p>
                  </div>
                </div>
              </div>

              <div className="ov-facts">
                <div className="fact"><b>~15 km</b><small>3 km + 12 km Trail</small></div>
                <div className="fact"><b>50 km</b><small>Off-Road Safari</small></div>
                <div className="fact"><b>2D / 1N</b><small>Panthanthod Camp</small></div>
              </div>
            </div>
            <div className="ov-vis">
              <div className="img-stack">
                <img src={rainforestCanopy} alt="Silent Valley Evergreen Canopy" className="si1"/>
                <img src={kunthiRiver} alt="Kunthipuzha River" className="si2"/>
                <div className="img-float"><span>50 km</span><small>Forest Safari</small></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HIGHLIGHTS */}
      <section className="highlights section" id="highlights">
        <div className="container">
          <div className="sh center">
            <div className="stag">Why This Experience</div>
            <h2 className="stitle">Rainforest Highlights</h2>
            <p className="ssub">50 km off-road forest safari, Kunthipuzha River trails, endemic wildlife, Shinrin-Yoku therapy, and Panthanthod forest camping</p>
          </div>
          <div className="hl-grid">
            <div className="hlc">
              <div className="hlc-img-w"><img src={sairandhriTower} alt="50 km Forest Safari &amp; Watchtower" loading="lazy"/><div className="hlc-ov"></div><span className="hln">01</span></div>
              <div className="hlc-body"><h3>50 km Off-Road Forest Safari</h3><p>Travel deep through the buffer zone to Panthanthod Base Camp and ascend toward the core-zone watchtower beyond typical visitor routes.</p></div>
            </div>
            <div className="hlc">
              <div className="hlc-img-w"><img src={kunthiRiver} alt="Kunthipuzha River 3 km Trek" loading="lazy"/><div className="hlc-ov"></div><span className="hln">02</span></div>
              <div className="hlc-body"><h3>3 km Kunthipuzha River Trail</h3><p>Follow the guided rainforest walk down to the crystal-clear Kunthipuzha River flowing silently through ancient canopy.</p></div>
            </div>
            <div className="hlc">
              <div className="hlc-img-w"><img src={lionTailedMacaque} alt="Lion-tailed Macaque &amp; Birdwatching" loading="lazy"/><div className="hlc-ov"></div><span className="hln">03</span></div>
              <div className="hlc-body"><h3>Lion-tailed Macaque &amp; Birdwatching</h3><p>Explore prime habitat of endangered Lion-tailed Macaques, Nilgiri Langurs, Malabar Giant Squirrels, exotic butterflies, and forest birds.</p></div>
            </div>
            <div className="hlc">
              <div className="hlc-img-w"><img src={poochiparaTrail} alt="Parivakkulam / Randuveeshi 12 km Trek" loading="lazy"/><div className="hlc-ov"></div><span className="hln">04</span></div>
              <div className="hlc-body"><h3>12 km Buffer-Zone Wilderness Trek</h3><p>Trek 12 km along scenic evergreen pathways toward Parivakkulam or Randuveeshi on Day 2 with experienced wildlife naturalists.</p></div>
            </div>
            <div className="hlc hlc-wide">
              <div className="hlc-wide-inner">
                <div className="hlc-w-icon">🌳</div>
                <h3>Camp Under the Canopy &amp; Forest Bathing (Shinrin-Yoku)</h3>
                <p>Spend an unforgettable night at the Panthanthod campsite with storytelling, nature interpretation classes, and guided Shinrin-Yoku sensory immersion—a restorative digital detox in the Western Ghats.</p>
                <div className="mtn-tags"><span>50 km Forest Safari</span><span>Kunthipuzha River (3 km)</span><span>Parivakkulam / Randuveeshi (12 km)</span><span>Shinrin-Yoku</span><span>Lion-tailed Macaque</span><span>Panthanthod Camp</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ITINERARY */}
      <section className="itinerary section" id="itinerary">
        <div className="container">
          <div className="sh center">
            <div className="stag">Trek Plan &amp; Route Guide</div>
            <h2 className="stitle">2-Day Expedition Itinerary</h2>
            <p className="ssub font-outfit">Reporting at Silent Valley Entrance, Mukkali at 7:45 AM on Day 1 through Day 2 farewell at 4:00 PM</p>
          </div>

          <div className="itinerary-accordions">
            {/* ACCORDION 1: QUICK ITINERARY */}
            <div className={`main-accordion-item ${activeAccordion === 'quick' ? 'open' : ''}`} id="acc-quick-itinerary">
              <div className="main-accordion-header" onClick={() => setActiveAccordion(prev => prev === 'quick' ? null : 'quick')}>
                <div className="mah-left">
                  <span className="mah-icon">📋</span>
                  <div className="mah-text">
                    <h3>Quick Itinerary</h3>
                    <p>2 Days / 1 Night overview with reporting times and key distances</p>
                  </div>
                </div>
                <div className="mah-toggle-arrow">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg>
                </div>
              </div>
              <div className="main-accordion-body">
                <div className="quick-it-grid">
                  <div className="qi-card">
                    <div className="qi-card-badge bg-[#EB5A0D]">Day 1</div>
                    <h4>Arrival &rarr; Forest Safari &rarr; Nature Walk &rarr; Night Camp</h4>
                    <p className="font-outfit">7:45 AM reporting at Mukkali entry point, 8:00 AM off-road forest safari to Panthanthod Base Camp, 10:00 AM core watchtower safari + 3 km trek to Kunthipuzha River, 4:00 PM Forest Bathing (Shinrin-Yoku), 6:00 PM nature class &amp; 8:00 PM dinner/overnight camping.</p>
                    <div className="qi-stats"><span>🥾 3 km Trek</span><span>🚙 Off-Road Safari</span><span>⛺ Panthanthod Camp</span></div>
                  </div>

                  <div className="qi-card">
                    <div className="qi-card-badge bg-[#EB5A0D]">Day 2</div>
                    <h4>Birdwatching &rarr; Buffer Zone Trek &rarr; Departure</h4>
                    <p className="font-outfit">6:30 AM optional early-morning birdwatching, 7:30 AM breakfast, 8:00 AM 12 km guided buffer-zone trek toward Parivakkulam or Randuveeshi, 2:00 PM lunch, and 4:00 PM closing reflection &amp; farewell.</p>
                    <div className="qi-stats"><span>🥾 12 km Trek</span><span>🦜 Birdwatching</span><span>🏁 4:00 PM Farewell</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* ACCORDION 2: DETAILED DAY-BY-DAY ITINERARY */}
            <div className={`main-accordion-item ${activeAccordion === 'detailed' ? 'open' : ''}`} id="acc-detailed-itinerary">
              <div className="main-accordion-header" onClick={() => setActiveAccordion(prev => prev === 'detailed' ? null : 'detailed')}>
                <div className="mah-left">
                  <span className="mah-icon">🗺️</span>
                  <div className="mah-text">
                    <h3>Detailed Schedule</h3>
                    <p>Full timestamped Day 1 &amp; Day 2 plan at Silent Valley</p>
                  </div>
                </div>
                <div className="mah-toggle-arrow">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg>
                </div>
              </div>
              <div className="main-accordion-body">
                <div className="it-days-list">

                  {/* DAY 1 */}
                  <div className={`it-day ${activeDay === 1 ? 'open' : ''}`}>
                    <div className="itd-h" onClick={() => setActiveDay(prev => prev === 1 ? null : 1)}>
                      <div className="itd-left">
                        <span className="itd-badge">Day 1</span>
                        <div>
                          <h4 className="itd-title">Arrival &rarr; Forest Safari &rarr; Nature Walk &rarr; Night Camp</h4>
                          <div className="itd-sub">Mukkali Entry (7:45 AM) &rarr; Panthanthod Base Camp &rarr; Watchtower &rarr; Kunthipuzha River</div>
                        </div>
                      </div>
                      <div className="itd-right">
                        <div className="itd-pills">
                          <span className="itd-pill">3 km trek</span>
                          <span className="itd-pill alt-up">Safari + Shinrin-Yoku</span>
                        </div>
                        <div className="itd-arrow"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg></div>
                      </div>
                    </div>
                    <div className="itd-body">
                      <div className="itd-content">
                        <div className="itd-text">
                          <ul className="space-y-2 text-sm text-stone-700 font-outfit">
                            <li><strong>7:45 AM:</strong> Reporting at Silent Valley National Park entry point (Mukkali).</li>
                            <li><strong>8:00 AM:</strong> Off-road forest safari towards Panthanthod Base Camp through the buffer zone.</li>
                            <li><strong>9:00 AM:</strong> Breakfast at base camp.</li>
                            <li><strong>10:00 AM:</strong> Safari towards watchtower in the core area, followed by a 3 km guided trek to Kunthipuzha River.</li>
                            <li><strong>2:00 PM:</strong> Lunch at the campsite by the river.</li>
                            <li><strong>4:00 PM:</strong> Forest bathing (<em>Shinrin-Yoku</em>) &amp; nature awareness session led by a Wildlife Forest Expert.</li>
                            <li><strong>6:00 PM:</strong> Nature class, storytelling &amp; group bonding under the forest canopy.</li>
                            <li><strong>8:00 PM:</strong> Dinner and overnight camping amidst Silent Valley.</li>
                          </ul>
                        </div>
                        <div className="itd-vis">
                          <img src={kunthiRiver} alt="Kunthipuzha River" loading="lazy"/>
                          <span className="itd-vis-cap">3 km guided trek to the pristine Kunthipuzha River</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* DAY 2 */}
                  <div className={`it-day ${activeDay === 2 ? 'open' : ''}`}>
                    <div className="itd-h" onClick={() => setActiveDay(prev => prev === 2 ? null : 2)}>
                      <div className="itd-left">
                        <span className="itd-badge">Day 2</span>
                        <div>
                          <h4 className="itd-title">Birdwatching &rarr; Buffer Zone Trek &rarr; Departure</h4>
                          <div className="itd-sub">Panthanthod Camp &rarr; Parivakkulam / Randuveeshi (12 km) &rarr; Departure (4:00 PM)</div>
                        </div>
                      </div>
                      <div className="itd-right">
                        <div className="itd-pills">
                          <span className="itd-pill">12 km trek</span>
                          <span className="itd-pill alt-down">Day 2 Exit</span>
                        </div>
                        <div className="itd-arrow"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg></div>
                      </div>
                    </div>
                    <div className="itd-body">
                      <div className="itd-content">
                        <div className="itd-text">
                          <ul className="space-y-2 text-sm text-stone-700 font-outfit">
                            <li><strong>6:30 AM:</strong> Optional early-morning birdwatching session to experience dawn forest activity.</li>
                            <li><strong>7:30 AM:</strong> Breakfast and preparation for the day's trek.</li>
                            <li><strong>8:00 AM:</strong> Begin the guided trek towards Parivakkulam or Randuveeshi through approximately 12 km of scenic forest trails in the buffer zone.</li>
                            <li><strong>2:00 PM:</strong> Lunch after completing the trekking experience.</li>
                            <li><strong>4:00 PM:</strong> Closing session, group reflection, and farewell to Silent Valley.</li>
                          </ul>
                        </div>
                        <div className="itd-vis">
                          <img src={poochiparaTrail} alt="Buffer Zone Trail" loading="lazy"/>
                          <span className="itd-vis-cap">12 km scenic buffer-zone forest trail on Day 2</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PHOTO GALLERY */}
      <section className="gallery section" id="gallery">
        <div className="container">
          <div className="sh center">
            <div className="stag">Visual Experience</div>
            <h2 className="stitle">Silent Valley Gallery</h2>
            <p className="ssub">Inside one of Earth's richest undisturbed rainforest sanctuaries</p>
          </div>

          <div className="gallery-tabs">
            <button className={`gt-btn ${activeCategory === 'all' ? 'active' : ''}`} onClick={() => setActiveCategory('all')}>All Photos</button>
            <button className={`gt-btn ${activeCategory === 'canopy' ? 'active' : ''}`} onClick={() => setActiveCategory('canopy')}>Canopy &amp; Watchtower</button>
            <button className={`gt-btn ${activeCategory === 'river' ? 'active' : ''}`} onClick={() => setActiveCategory('river')}>Kunthipuzha River</button>
            <button className={`gt-btn ${activeCategory === 'wildlife' ? 'active' : ''}`} onClick={() => setActiveCategory('wildlife')}>Wildlife</button>
            <button className={`gt-btn ${activeCategory === 'trail' ? 'active' : ''}`} onClick={() => setActiveCategory('trail')}>Trail &amp; Camp</button>
          </div>

          <div className="gallery-grid" id="galleryGrid">
            {filteredGallery.map((item, idx) => (
              <div key={item.id} className="gi gallery-item" onClick={() => handleOpenLightbox(idx)}>
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  onError={() => setFailedGalleryIds(prev => ({ ...prev, [item.id]: true }))}
                />
                <div className="gi-ov">
                  <div className="gi-cap font-outfit">{item.caption}</div>
                  <span className="gi-mag">🔍</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIGHTBOX MODAL */}
      {lightboxOpen && (
        <div className="gallery-lightbox active" onClick={() => setLightboxOpen(false)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close border-none" onClick={() => setLightboxOpen(false)}>&times;</button>
            <button className="lightbox-prev border-none" onClick={handlePrevLightbox}>&#10094;</button>
            <img src={filteredGallery[lightboxIndex]?.src} alt={filteredGallery[lightboxIndex]?.alt} id="lightboxImg" />
            <button className="lightbox-next border-none" onClick={handleNextLightbox}>&#10095;</button>
            <div className="lightbox-info">
              <div id="lightboxCaption">{filteredGallery[lightboxIndex]?.caption || filteredGallery[lightboxIndex]?.alt}</div>
              <div id="lightboxIndex">{lightboxIndex + 1} / {filteredGallery.length}</div>
            </div>
          </div>
        </div>
      )}

      {/* 8. INCLUSIONS, EXCLUSIONS, GEAR & HOW TO REACH */}
      <section className="ie-section section" id="inclusions">
        <div className="container">
          <div className="sh center">
            <div className="stag">Special Permit Package</div>
            <h2 className="stitle">Inclusions &amp; Exclusions</h2>
            <p className="ssub">50 km off-road forest safari, special permits, naturalist &amp; Panthanthod forest camping included</p>
          </div>
          <div className="ie-grid">
            <div className="iec inc-card">
              <div className="iec-h"><span>✅</span><h3>What is Included</h3></div>
              <ul className="space-y-3">
                <li><span className="chk">✓</span> Forest Permit and entry fees</li>
                <li><span className="chk">✓</span> Day 1 Breakfast to Day 2 Lunch</li>
                <li><span className="chk">✓</span> 50 km off-road forest safari</li>
                <li><span className="chk">✓</span> Experienced Naturalist explaining Silent Valley</li>
                <li><span className="chk">✓</span> Dedicated BOOTpaths trek leader</li>
                <li><span className="chk">✓</span> Guided rainforest trekking experience (~15 km)</li>
                <li><span className="chk">✓</span> Overnight camping at Panthanthod forest campsite</li>
                <li><span className="chk">✓</span> Forest bathing (Shinrin-Yoku) &amp; nature awareness session</li>
              </ul>
            </div>
            <div className="iec exc-card">
              <div className="iec-h"><span>❌</span><h3>What is Excluded</h3></div>
              <ul className="space-y-3">
                <li><span className="crs">&times;</span> Travel to and from Silent Valley National Park (Mukkali checkpost)</li>
                <li><span className="crs">&times;</span> Personal trekking equipment</li>
                <li><span className="crs">&times;</span> Any additional food or beverages</li>
                <li><span className="crs">&times;</span> Camera or additional equipment charges, if applicable</li>
                <li><span className="crs">&times;</span> Medical or personal travel insurance</li>
                <li><span className="crs">&times;</span> Expenses arising from unforeseen circumstances or travel changes</li>
              </ul>
            </div>
          </div>

          {/* 9. PACKING CHECKLIST & HOW TO REACH */}
          <div className="gear-section" style={{ marginTop: '60px' }}>
            <div className="sh center" style={{ marginBottom: '30px' }}>
              <div className="stag">Trail Readiness</div>
              <h3 style={{ fontSize: '1.8rem', fontFamily: "'Playfair Display', serif", color: '#0f172a' }}>Things to Carry (15-Item Checklist)</h3>
              <p className="ssub">Tap items to track your rainforest packing progress</p>
              <div className="cl-badge" id="clCountBadge" style={{ display: 'inline-block', marginTop: '10px', background: '#e0f2fe', color: '#0284c7', padding: '6px 16px', borderRadius: '9999px', fontWeight: '700', fontSize: '0.85rem' }}>
                {checkedItems.size} / {GEAR_ITEMS.length} Packed
              </div>
            </div>
            <div className="checklist-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
              {GEAR_ITEMS.map(item => {
                const isChecked = checkedItems.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`cl-item ${isChecked ? 'checked bg-[#f0f9ff] border-[#0284c7]' : ''}`}
                    onClick={() => handleToggleCheck(item.id)}
                    style={{ background: '#fff', border: '1px solid rgba(15,23,42,0.08)', padding: '14px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', transition: 'all 0.2s' }}
                  >
                    <div className="cl-box" style={{ width: '22px', height: '22px', border: '2px solid #cbd5e1', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', color: '#fff', backgroundColor: isChecked ? '#0284c7' : 'transparent', borderColor: isChecked ? '#0284c7' : '#cbd5e1' }}>
                      {isChecked && '✓'}
                    </div>
                    <div>
                      <strong className="font-outfit">{item.title}</strong>
                      <br/>
                      <small style={{ color: '#64748b' }}>{item.desc}</small>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 bg-white rounded-2xl border border-[#E7E7E4] p-6 sm:p-8 shadow-sm space-y-3 text-sm text-[#52524E] font-outfit">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#EB5A0D]">How to Reach</span>
              <h3 className="text-xl font-extrabold text-[#1A1A18]">Reaching Mukkali Junction / Silent Valley Checkpost</h3>
              <p><strong>Starting Point / Hub:</strong> Mukkali Junction / Silent Valley Forest Checkpost, Palakkad District (Attappady region). Private vehicles are allowed only up to Mukkali (parking available); entry inside requires Forest Department permits and official vehicles.</p>
              <p><strong>By Own Vehicle:</strong> Black-topped all-weather roads connect smoothly from Kerala (via Mannarkkad) and Tamil Nadu (via Coimbatore–Anaikatti) to Silent Valley Entrance, Mukkali.</p>
              <p><strong>By Bus &amp; Train:</strong> Arrive at Palakkad or Mannarkkad by 7:30 AM Day 1 (or the previous evening; optional dormitory available). Direct morning buses from Palakkad: <strong>3:45 AM</strong> (Pala–Anaikatti bus, reaches Mukkali ~5:30 AM) and <strong>5:30 AM</strong> (Palakkad–Mukkali bus), or frequent buses via Palakkad &rarr; Mannarkkad &rarr; Mukkali.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section className="w-full flex flex-col items-center justify-center py-20 px-4 bg-white" id="faq">
        <div className="w-full max-w-3xl flex flex-col items-center space-y-4">
          <span className="px-3.5 py-1 rounded-md bg-[#FFF2EA] text-[#EB5A0D] text-xs font-black tracking-widest uppercase mb-3">GOT QUESTIONS?</span>
          <h2 className="text-3xl md:text-5xl font-serif font-black text-[#1A1A18] text-center mb-3">Frequently Asked Questions</h2>
          <p className="text-sm text-[#718096] text-center max-w-xl mb-10">Everything you need to know about Silent Valley Forest Trek &amp; Camping</p>

          {FAQ_ITEMS.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={idx}
                className={`w-full rounded-2xl transition-all duration-300 overflow-hidden ${
                  isOpen
                    ? 'border border-[#FF9E66] bg-white shadow-sm'
                    : 'border border-[#FFE2D1] bg-white'
                }`}
              >
                <button
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-5 md:px-7 md:py-5 text-left focus:outline-none cursor-pointer"
                >
                  <span className={`pr-4 font-bold text-sm md:text-base transition-colors duration-300 ${
                    isOpen ? 'text-[#EB5A0D]' : 'text-[#1A1A18]'
                  }`}>
                    {faq.q}
                  </span>
                  <div className="shrink-0 transition-all duration-300">
                    {isOpen ? (
                      <div className="w-8 h-8 rounded-full bg-[#EB5A0D] text-white flex items-center justify-center text-xs font-black">
                        ✕
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#FFF0E6] text-[#EB5A0D] flex items-center justify-center text-sm font-bold">
                        +
                      </div>
                    )}
                  </div>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    isOpen ? 'max-h-[500px]' : 'max-h-0'
                  }`}
                >
                  <div className="px-5 md:px-7 pb-5 pt-0">
                    <div className="border-t border-[#FFE2D1] my-4" />
                    <p className="text-left text-xs md:text-sm text-[#4A5568] leading-relaxed pb-2 font-outfit">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 11. BOOKING SECTION */}
      <section className="booking section" id="booking">
        <div className="bk-bg"><img src={silentValleyHero} alt="Silent Valley Forest Trek &amp; Camping" className="bk-bgi"/><div className="bk-ov"></div></div>
        <div className="container">
          <div className="bk-layout">
            <div className="bk-info">
              <div className="stag light">Special Permit Expedition</div>
              <h2 className="stitle light">Into the Rainforest.<br/>Away from the Noise.</h2>
              <p className="bk-desc font-outfit">2 Days / 1 Night immersive Silent Valley expedition featuring a 50 km off-road forest safari, ~15 km guided trek (Kunthipuzha River &amp; Parivakkulam/Randuveeshi), Forest Bathing (Shinrin-Yoku), and Panthanthod overnight forest camping.</p>

              <div className="single-pkg-card">
                <div className="spc-badge">SPECIAL PERMIT ECO-EXPEDITION PACKAGE</div>
                <div className="spc-price-row">
                  <div className="spc-price">
                    <span className="spc-curr">₹</span><span className="spc-amt">{formattedPrice}</span>
                    <span className="spc-per">/ person</span>
                  </div>
                  <div className="spc-duration">2 Days / 1 Night &bull; Mukkali Entry (7:45 AM)</div>
                </div>

                <div className="spc-features-grid">
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Forest Permit &amp; Entry Fees</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> 50 km Off-Road Forest Safari</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Panthanthod Forest Campsite (1 Night)</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Experienced Naturalist &amp; BOOTpaths Leader</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Day 1 Breakfast to Day 2 Lunch</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> 3 km Kunthipuzha + 12 km Buffer Trek</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Forest Bathing (Shinrin-Yoku) Session</div>
                  <div className="spc-feat-item"><span className="spc-chk">✓</span> Optional Day 2 Birdwatching Walk</div>
                </div>

                <div className="spc-cta-row">
                  {isHidden ? (
                    <div
                      aria-disabled="true"
                      className="w-full py-3 px-4 rounded-xl bg-stone-100 border border-stone-300 text-stone-700 text-xs font-bold text-center cursor-not-allowed select-none"
                    >
                      Registrations Not Open Yet — Trail details available for preview only
                    </div>
                  ) : (
                    <button onClick={onOpenBookingModal} className="btn-p btn-spc border-none cursor-pointer">Book Now at ₹{formattedPrice}</button>
                  )}
                  <a
                    href="https://wa.me/919446102200?text=Hi%20Bootpaths%2C%20I%20would%20like%20to%20book%20the%20Silent%20Valley%20Forest%20Trek%20%26%20Camping."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-wa"
                  >
                    WhatsApp Us
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11B. TREKKER STORIES FROM THIS TRAIL */}
      <section style={{ backgroundColor: '#faf9f6', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', padding: '56px 20px' }}>
        <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
          <TrekStoriesSection
            variant="trek"
            trekId={packageData?.id || 'silent-valley'}
            trekName={packageData?.title || 'Silent Valley Forest Trek & Camping'}
            region="WESTERN GHATS"
            blogs={blogs}
            onSelectBlog={onSelectBlog}
            onShareStory={onShareStory}
          />
        </div>
      </section>

      {/* 12. FOOTER */}
      <footer className="footer">
        <div className="container">
          <div className="ft-grid">
            <div className="ft-brand">
              <div className="ft-logo"><img src={logoImg} alt="BOOTpaths"/><span>BOOTpaths</span></div>
              <p className="font-outfit">Walking the Western Ghats and the world's most breathtaking paths with ethical stewardship, indigenous tribal guides, and deep environmental respect.</p>
              <div className="flex flex-wrap items-center gap-[10px] pt-2">
                <a href="https://www.youtube.com/@BOOTpaths2025" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-red-950/80 hover:bg-red-700 text-white text-xs font-semibold border border-red-500/30 transition-all">
                  <span>YouTube</span>
                </a>
                <a href="https://www.instagram.com/bootpaths/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 text-white text-xs font-semibold transition-all">
                  <span>Instagram</span>
                </a>
                <a href="https://www.facebook.com/share/19rS7r9DJZ/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-blue-950/85 hover:bg-blue-700 text-white text-xs font-semibold border border-blue-500/30 transition-all">
                  <span>Facebook</span>
                </a>
                <a href="https://wa.me/919446102200?text=Hi%20BOOTpaths%2C%20I%20would%20like%20to%20know%20more%20about%20your%20treks." target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" style={{ background: '#16a34a', color: '#ffffff' }} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full hover:opacity-95 text-white text-xs font-semibold border border-emerald-400/30 transition-all">
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
            <div className="ft-col"><h4>Quick Links</h4><ul><li><a href="#overview" onClick={(e) => { e.preventDefault(); handleNavClick('overview'); }}>About the Trek</a></li><li><a href="#highlights" onClick={(e) => { e.preventDefault(); handleNavClick('highlights'); }}>Trek Highlights</a></li><li><a href="#itinerary" onClick={(e) => { e.preventDefault(); handleNavClick('itinerary'); }}>Itinerary</a></li><li><a href="#gallery" onClick={(e) => { e.preventDefault(); handleNavClick('gallery'); }}>Gallery</a></li><li><a href="#inclusions" onClick={(e) => { e.preventDefault(); handleNavClick('inclusions'); }}>Inclusions</a></li><li><a href="#faq" onClick={(e) => { e.preventDefault(); handleNavClick('faq'); }}>FAQs</a></li><li><a href="#booking" onClick={(e) => { e.preventDefault(); handleNavClick('booking'); }}>Book Now</a></li></ul></div>
            <div className="ft-col"><h4>Other Treks</h4><ul><li><a href="/?trek=Banasura">Banasura Hill Trek</a></li><li><a href="/?trek=meesapulimala">Meesapulimala Summit Trek</a></li><li><a href="/?trek=Brahmagiri">Brahmagiri Peak Trek</a></li><li><a href="/?trek=vellagavi">Vellagavi Village Trek</a></li></ul></div>
            <div className="ft-col"><h4>Contact BOOTpaths</h4><ul className="ct"><li><span>📧</span> <a href="mailto:bootpaths@gmail.com">bootpaths@gmail.com</a></li><li><span>📱</span> <a href="tel:+919446102200">Call: +91 9446102200</a></li><li><span>💬</span> <a href="https://wa.me/919446102200" target="_blank" rel="noopener noreferrer">WhatsApp: +91 9446102200</a></li><li><span>💬</span> <a href="https://wa.me/919895452187" target="_blank" rel="noopener noreferrer">WhatsApp: +91 9895452187</a></li><li><span>💬</span> <a href="https://wa.me/918848998470" target="_blank" rel="noopener noreferrer">WhatsApp: +91 8848998470</a></li><li><span>🕒</span> Mon–Sat: 8:00 AM – 8:00 PM IST</li></ul></div>
          </div>
          <div className="ft-bottom"><p>&copy; 2026 BOOTpaths Trekking Expeditions. All rights reserved.</p><p>Zero-Plastic Sanctuary &bull; Respect Wilderness</p></div>
        </div>
      </footer>
    </div>
  );
}
