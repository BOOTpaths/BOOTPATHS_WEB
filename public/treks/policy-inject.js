(function () {
  function applySubWebsiteClientProtection() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const host = (window.location.hostname || "").toLowerCase();
    const isLocalDev = host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0";
    if (isLocalDev) return;

    if (!window.__bpClientProtectionBound) {
      window.__bpClientProtectionBound = true;
      document.addEventListener("contextmenu", function (e) {
        e.preventDefault();
      });
      document.addEventListener("keydown", function (e) {
        const key = String(e.key || "").toUpperCase();
        const isF12 = e.key === "F12" || e.keyCode === 123;
        const isCtrlShiftCombo = e.ctrlKey && e.shiftKey && (key === "I" || key === "J" || key === "C");
        const isMacOptionCombo = e.metaKey && e.altKey && (key === "I" || key === "J" || key === "C" || key === "U");
        const isMacShiftCombo = e.metaKey && e.shiftKey && (key === "I" || key === "J" || key === "C");
        const isViewSource = (e.ctrlKey || e.metaKey) && !e.shiftKey && key === "U";

        if (isF12 || isCtrlShiftCombo || isMacOptionCombo || isMacShiftCombo || isViewSource) {
          e.preventDefault();
          e.stopPropagation();
          return false;
        }
      });
    }

    if (window.self === window.top && !window.__bpConsoleWarningPrinted) {
      window.__bpConsoleWarningPrinted = true;
      try {
        const con = window.console;
        if (con) {
          if (typeof con.clear === "function") con.clear();
          if (typeof con.log === "function") {
            con.log(
              "%cSTOP!",
              "color: #ea580c; font-size: 42px; font-weight: 900; -webkit-text-stroke: 1px #7c2d12;"
            );
            con.log(
              "%cThis browser feature is intended for developers. Unauthorized inspection, copying, or tampering with BOOTpaths code is prohibited.",
              "font-size: 14px; color: #374151;"
            );
          }
        }
      } catch (e) {}
    }
  }

  applySubWebsiteClientProtection();

  const POLICIES = {
    kerala: {
      title: "1-Day / 2-Day Kerala Treks Cancellation Policy",
      badge: "KERALA EXPEDITIONS",
      slabs: [
        { window: "30+ days before trek", refund: "95% of the Trek Fee" },
        { window: "15+ days before trek", refund: "80% of the Trek Fee" },
        { window: "7+ days before trek", refund: "50% Refund" },
        { window: "Within 7 days", refund: "No Refund" }
      ]
    },
    karnataka: {
      title: "Karnataka Treks Cancellation Policy",
      badge: "KARNATAKA EXPEDITIONS",
      slabs: [
        { window: "30+ days before trek", refund: "90% of the Trek Fee" },
        { window: "15+ days before trek", refund: "70% of the Trek Fee" },
        { window: "7+ days before trek", refund: "40% of the Trek Fee" },
        { window: "Within 7 days", refund: "No Refund" }
      ]
    },
    himalayan: {
      title: "Himalayan Treks Cancellation Policy",
      badge: "HIMALAYAN EXPEDITIONS",
      slabs: [
        { window: "45+ days before trek", refund: "90% of the Trek Fee" },
        { window: "30+ days before trek", refund: "70% of the Trek Fee" },
        { window: "15+ days before trek", refund: "50% of the Trek Fee" },
        { window: "Within 15 days / No show", refund: "No Refund" }
      ]
    },
    international: {
      title: "International Treks Cancellation Policy",
      badge: "INTERNATIONAL SUMMITS",
      slabs: [
        { window: "45+ days before trek", refund: "85% of the Trek Fee" },
        { window: "30+ days before trek", refund: "75% of the Trek Fee" },
        { window: "15+ days before trek", refund: "50% of the Trek Fee" },
        { window: "Within 15 days / No show", refund: "No Refund" }
      ]
    },
    special: {
      title: "Special Permit Treks Cancellation Policy",
      badge: "FOREST PERMIT RESTRICTED",
      note: "Special Permit expeditions require upfront government permit allocation and are strictly non-refundable (0% refund) upon confirmation.",
      slabs: [
        { window: "30+ days before trek", refund: "0% Refund (Non-refundable)" },
        { window: "15+ days before trek", refund: "0% Refund (Non-refundable)" },
        { window: "7+ days before trek", refund: "0% Refund (Non-refundable)" },
        { window: "Within 7 days", refund: "0% Refund (Non-refundable)" }
      ]
    }
  };

  function detectTrekPolicyCategory() {
    const mount = document.getElementById("bootpaths-cancellation-policy");
    const attrKey = (mount?.dataset.policy || document.body.dataset.policy || "").toLowerCase();
    if ((window.location.pathname || "").toLowerCase().includes("/treks/template") && POLICIES[attrKey]) {
      return attrKey;
    }
    const slug = (window.location.pathname || "").toLowerCase() + " " + (window.location.search || "").toLowerCase() + " " + (document.title || "").toLowerCase();
    if (slug.includes("agastya") || slug.includes("agasthyar") || slug.includes("silent-valley") || slug.includes("silentvalley")) {
      return "special";
    }
    if (slug.includes("ebc") || slug.includes("everest") || slug.includes("elbrus") || slug.includes("kilimanjaro")) {
      return "international";
    }
    if (slug.includes("brahmagiri") || slug.includes("kumaraparvatha") || slug.includes("kodachadri") || slug.includes("netravathi") || slug.includes("kudremukha")) {
      return "karnataka";
    }
    if (slug.includes("goachala") || slug.includes("goechala") || slug.includes("brahmatal") || slug.includes("pangarchulla") || slug.includes("roopkund") || slug.includes("kuari") || slug.includes("sandakphu") || slug.includes("sandhakphu") || slug.includes("annapurna") || slug.includes("mardi")) {
      return "himalayan";
    }
    return POLICIES[attrKey] ? attrKey : "kerala";
  }

  function renderPolicySection() {
    // Avoid double rendering if already mounted
    if (document.getElementById("cancellation-policy")) return;

    const mount = document.getElementById("bootpaths-cancellation-policy");
    const key = detectTrekPolicyCategory();
    const policy = POLICIES[key] || POLICIES.kerala;

    const container = mount || document.createElement("section");
    container.id = "cancellation-policy";
    container.className = "max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 my-14";

    container.innerHTML = `
      <div class="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden font-['Open_Sans',sans-serif]">
        <div class="px-6 py-5 bg-stone-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold tracking-wider uppercase text-orange-400">${policy.badge}</span>
            <h3 class="text-lg md:text-xl font-bold mt-0.5">${policy.title}</h3>
          </div>
          <span class="text-xs text-stone-300">Transparent Refund & Replacement Terms</span>
        </div>

        <div class="p-6 space-y-6">
          ${policy.note ? `<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">⚠️ ${policy.note}</div>` : ""}

          <!-- Refund Slabs Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${policy.slabs.map(s => `
              <div class="p-4 rounded-xl bg-stone-50 border border-stone-200/80">
                <div class="text-xs font-semibold text-stone-500 uppercase tracking-wide">${s.window}</div>
                <div class="text-sm font-bold text-stone-900 mt-1.5">${s.refund}</div>
              </div>
            `).join("")}
          </div>

          <!-- Wallet Money & Replacement Rules -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
            <div class="p-4 rounded-xl bg-orange-50/70 border border-orange-200/70">
              <h4 class="text-xs font-bold uppercase tracking-wider text-orange-700 mb-2">💳 BOOTpaths Wallet Money Policy</h4>
              <ul class="text-xs text-stone-700 space-y-1.5 list-disc pl-4">
                <li>Participants opting to carry forward their refund receive <strong>50% additional value</strong> as wallet credit.</li>
                <li><strong>Credit Validity:</strong> 12 months from the original cancelled trek date.</li>
                <li><strong>Usage &amp; Eligibility:</strong> Not redeemable for cash. Can be used for future treks for self and immediate family (Parents / Children / Spouse).</li>
              </ul>
            </div>

            <div class="p-4 rounded-xl bg-stone-50 border border-stone-200/80">
              <h4 class="text-xs font-bold uppercase tracking-wider text-stone-800 mb-2">🔄 Participant Replacement Policy</h4>
              <ul class="text-xs text-stone-700 space-y-1.5 list-disc pl-4">
                <li><strong>30+ days before trek:</strong> 100% replacement allowed (no extra fee).</li>
                <li><strong>15+ days before trek (1–2 Day Treks):</strong> 10% additional charges.</li>
                <li><strong>15+ days before trek (Himalayan Treks):</strong> 25% additional charges.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;

    if (!mount) {
      const faqSection = document.getElementById("faq") || document.querySelector("footer");
      if (faqSection && faqSection.parentNode) {
        faqSection.parentNode.insertBefore(container, faqSection);
      } else {
        document.body.appendChild(container);
      }
    }
  }

  function renderFloatingSharePill() {
    // Avoid double rendering if already mounted
    if (document.getElementById("bootpaths-floating-share")) return;

    const shareContainer = document.createElement("div");
    shareContainer.id = "bootpaths-floating-share";
    shareContainer.className = "fixed";
    shareContainer.style.cssText = "position: fixed; left: 14px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 45; pointer-events: auto;";

    const btn = document.createElement("button");
    btn.id = "bootpaths-share-btn";
    btn.type = "button";
    btn.title = "Share this trek link";
    btn.setAttribute("aria-label", "Share Trek");
    btn.className = "px-4 py-2.5 rounded-full bg-stone-900/95 hover:bg-orange-600 text-white text-xs font-semibold shadow-xl backdrop-blur-md border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 min-h-[44px]";
    btn.style.cssText = "display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; min-height: 44px; border-radius: 9999px; background-color: rgba(28, 25, 23, 0.95); color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; font-weight: 600; text-decoration: none; border: 1px solid rgba(255, 255, 255, 0.2); box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); cursor: pointer; touch-action: manipulation; transition: all 0.2s ease; outline: none;";

    btn.innerHTML = `
      <svg style="width: 16px; height: 16px; flex-shrink: 0; display: block;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path>
      </svg>
      <span id="bootpaths-share-text">Share</span>
    `;

    btn.addEventListener("mouseenter", function () {
      btn.style.backgroundColor = "#ea580c";
      btn.style.borderColor = "#ea580c";
      btn.style.transform = "scale(1.05)";
    });
    btn.addEventListener("mouseleave", function () {
      btn.style.backgroundColor = "rgba(28, 25, 23, 0.95)";
      btn.style.borderColor = "rgba(255, 255, 255, 0.2)";
      btn.style.transform = "scale(1)";
    });
    btn.addEventListener("mousedown", function () {
      btn.style.transform = "scale(0.95)";
    });
    btn.addEventListener("mouseup", function () {
      btn.style.transform = "scale(1.05)";
    });

    function showCopied() {
      const span = document.getElementById("bootpaths-share-text");
      if (span) {
        const orig = span.textContent;
        span.textContent = "Link Copied!";
        setTimeout(function () {
          span.textContent = orig;
        }, 2000);
      }
    }

    function copyToClipboard(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(showCopied).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
      function fallbackCopy() {
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          showCopied();
        } catch (e) {}
      }
    }

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();

      let shareUrl = window.location.href;
      try {
        if (window.top && window.top !== window.self && window.top.location.href) {
          shareUrl = window.top.location.href;
        }
      } catch (err) {}

      try {
        const urlObj = new URL(shareUrl);
        const m = urlObj.pathname.match(/\/treks\/([^\/]+)/);
        if (m && m[1]) {
          shareUrl = `${urlObj.origin}/?trek=${m[1]}`;
        }
      } catch (err) {}

      const pageTitle = document.title || "BOOTpaths Trek Expedition";
      if (navigator.share) {
        navigator.share({
          title: pageTitle,
          text: `Check out this trek on BOOTpaths:`,
          url: shareUrl
        }).catch(function (err) {
          if (!err || err.name !== "AbortError") {
            copyToClipboard(shareUrl);
          }
        });
      } else {
        copyToClipboard(shareUrl);
      }
    });

    shareContainer.appendChild(btn);
    document.body.appendChild(shareContainer);
  }

  // 3. Compact Minimal "Upcoming Batches" Bar & Live Firestore Sync
  const CANONICAL_FALLBACK_TREKS = {
    "agasthyarkoodam": {
      "id": "agasthyarkoodam",
      "title": "Agasthyarkoodam Wilderness Trek",
      "price": 4500,
      "originalPrice": 5500,
      "slots": 8,
      "badge": "PREMIUM TRAIL",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Agasthyarkoodam/index.html"
    },
    "arippa": {
      "id": "arippa",
      "title": "Arippa Forest Trek & Tribal Camp",
      "price": 3850,
      "originalPrice": 4500,
      "slots": 12,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11-12, 2026",
        "Jul 18-19, 2026",
        "Jul 25-26, 2026"
      ],
      "detailsUrl": "/treks/Arippa/index.html"
    },
    "athirapally": {
      "id": "athirapally",
      "title": "Athirapally Waterfall & Jungle Trail",
      "price": 1800,
      "originalPrice": 2400,
      "slots": 12,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Athirapally/index.html"
    },
    "banasura": {
      "id": "banasura",
      "title": "Banasura Hill Trek",
      "price": 2699,
      "originalPrice": 3200,
      "slots": 10,
      "badge": "LIMITED SLOTS",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Banasura/index.html"
    },
    "brahmagiri": {
      "id": "brahmagiri",
      "title": "Brahmagiri Peak Trek",
      "price": 3899,
      "originalPrice": 4500,
      "slots": 7,
      "badge": "PREMIUM TRAIL",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Brahmagiri/index.html"
    },
    "chimmini-amphi": {
      "id": "chimmini-amphi",
      "title": "Chimmini Amphitheater Jungle Camp",
      "price": 2800,
      "originalPrice": 3500,
      "slots": 14,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Chimmini-amphi/index.html"
    },
    "gavi": {
      "id": "gavi",
      "title": "Gavi Forest Expedition & Safari",
      "price": 4200,
      "originalPrice": 5000,
      "slots": 6,
      "badge": "LIMITED SLOTS",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Gavi/index.html"
    },
    "goechala": {
      "id": "goechala",
      "title": "Goechala Pass Expedition",
      "price": 18500,
      "originalPrice": 22000,
      "slots": 5,
      "badge": "PREMIUM TRAIL",
      "batchDates": [
        "Jul 15, 2026",
        "Aug 05, 2026",
        "Sep 10, 2026"
      ],
      "detailsUrl": "/treks/Goachala-pass/index.html"
    },
    "kathirmudi": {
      "id": "kathirmudi",
      "title": "Kathirmudi Mist Peak Trail",
      "price": 2500,
      "originalPrice": 3200,
      "slots": 10,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Kathirmudi/index.html"
    },
    "kilimanjaro": {
      "id": "kilimanjaro",
      "title": "Mount Kilimanjaro Summit Trek",
      "price": 145000,
      "originalPrice": 165000,
      "slots": 4,
      "badge": "LIMITED SLOTS",
      "batchDates": [
        "Aug 10, 2026",
        "Sep 15, 2026",
        "Oct 20, 2026"
      ],
      "detailsUrl": "/treks/Kilimanjaro/index.html"
    },
    "kolukkumala": {
      "id": "kolukkumala",
      "title": "Kolukkumalai & Bose Peak New Year Special",
      "price": 3500,
      "originalPrice": 4200,
      "slots": 9,
      "badge": "NEW YEAR SPECIAL",
      "batchDates": [
        "Dec 31, 2026 – Jan 01, 2027"
      ],
      "detailsUrl": "/treks/Kolukkumala/index.html"
    },
    "meeshapulimala": {
      "id": "meeshapulimala",
      "title": "Meesapulimala Summit Trek",
      "price": 4399,
      "originalPrice": 5200,
      "slots": 8,
      "badge": "SUMMIT CAMP",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/meesapulimala/index.html"
    },
    "meesapulimala": {
      "id": "meeshapulimala",
      "title": "Meesapulimala Summit Trek",
      "price": 4399,
      "originalPrice": 5200,
      "slots": 8,
      "badge": "SUMMIT CAMP",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/meesapulimala/index.html"
    },
    "silent-valley": {
      "id": "silent-valley",
      "title": "Silent Valley Forest Trek & Camping",
      "price": 4000,
      "originalPrice": 4500,
      "slots": 12,
      "badge": "SPECIAL PERMIT",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/silent-valley/index.html"
    },
    "mt-elbrus": {
      "id": "mt-elbrus",
      "title": "Mount Elbrus Summit Expedition",
      "price": 135000,
      "originalPrice": 150000,
      "slots": 3,
      "badge": "LIMITED SLOTS",
      "batchDates": [
        "Aug 01, 2026",
        "Aug 20, 2026"
      ],
      "detailsUrl": "/treks/Mt.Elbrus/index.html"
    },
    "parambikulam": {
      "id": "parambikulam",
      "title": "Parambikulam Tiger Reserve Trail",
      "price": 3400,
      "originalPrice": 4200,
      "slots": 11,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Parambikulam/index.html"
    },
    "periyar-boarder": {
      "id": "periyar-boarder",
      "title": "Periyar Border Hiking & Rafting",
      "price": 3600,
      "originalPrice": 4500,
      "slots": 8,
      "badge": "PREMIUM TRAIL",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Periyar-boarder/index.html"
    },
    "thommankuthu": {
      "id": "thommankuthu",
      "title": "Thommankuthu Riverbed Trek",
      "price": 2000,
      "originalPrice": 2500,
      "slots": 15,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Thommankuthu/index.html"
    },
    "yellapatty": {
      "id": "yellapatty",
      "title": "Yellapatty Cloud Camping Trek",
      "price": 3100,
      "originalPrice": 3800,
      "slots": 10,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/Yellapatty/index.html"
    },
    "chimmini-climate-walk": {
      "id": "chimmini-climate-walk",
      "title": "Chimmini Climate & Rain Walk",
      "price": 2100,
      "originalPrice": 2700,
      "slots": 12,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 12, 2026",
        "Jul 19, 2026",
        "Jul 26, 2026"
      ],
      "detailsUrl": "/treks/chimmini-climate-walk/index.html"
    },
    "chokkramudi": {
      "id": "chokkramudi",
      "title": "Chokramudi Peak Sunrise Trek",
      "price": 2900,
      "originalPrice": 3600,
      "slots": 10,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/chokkramudi/index.html"
    },
    "ebc-trek": {
      "id": "ebc-trek",
      "title": "Everest Base Camp Trek",
      "price": 90000,
      "originalPrice": 105000,
      "slots": 6,
      "badge": "PREMIUM EXPEDITION",
      "batchDates": [
        "Apr 10, 2027",
        "May 01, 2027",
        "Oct 10, 2027"
      ],
      "detailsUrl": "/treks/ebc-trek/index.html"
    },
    "peechimoodal": {
      "id": "peechimoodal",
      "title": "Peechi Moodal Forest Trail",
      "price": 1700,
      "originalPrice": 2200,
      "slots": 16,
      "badge": "FILLING FAST!",
      "batchDates": [
        "Jul 11, 2026",
        "Jul 18, 2026",
        "Jul 25, 2026"
      ],
      "detailsUrl": "/treks/peechimoodal/index.html"
    },
    "annapurna-base-camp": {
      "id": "annapurna-base-camp",
      "title": "Annapurna Base Camp Trek",
      "price": 35000,
      "originalPrice": 42000,
      "slots": 10,
      "badge": "POPULAR TRAIL",
      "batchDates": [
        "Apr 03, 2027",
        "Apr 17, 2027",
        "May 01, 2027"
      ],
      "detailsUrl": "/treks/annapurna-base-camp/index.html"
    },
    "mardi-himal-base-camp": {
      "id": "mardi-himal-base-camp",
      "title": "Mardi Himal Base Camp Trek",
      "price": 27500,
      "originalPrice": 34000,
      "slots": 12,
      "badge": "RIDGE EXPEDITION",
      "batchDates": [
        "Apr 05, 2027",
        "Apr 19, 2027",
        "May 03, 2027"
      ],
      "detailsUrl": "/treks/mardi-himal-base-camp/index.html"
    },
    "vellagavi": {
      "id": "vellagavi",
      "title": "Vellagavi Trek · Kumbakarai to Vattakanal",
      "price": 4200,
      "originalPrice": 5000,
      "slots": 12,
      "badge": "NEW TRAIL",
      "batchDates": [
        "Oct 17-18, 2026",
        "Nov 14-15, 2026",
        "Dec 12-13, 2026"
      ],
      "detailsUrl": "/treks/vellagavi/index.html"
    },
    "kumaraparvatha": {
      "id": "kumaraparvatha",
      "title": "Kumaraparvatha Trek | The King of the Western Ghats",
      "price": 4000,
      "originalPrice": 4800,
      "slots": 10,
      "badge": "KING OF GHATS",
      "batchDates": [
        "Jan 09-10, 2027"
      ],
      "detailsUrl": "/treks/kumaraparvatha/index.html"
    },
    "kuari-pass": {
      "id": "kuari-pass",
      "title": "Kuari Pass Winter Trek",
      "price": 12990,
      "originalPrice": 14990,
      "slots": 12,
      "badge": "CURZON TRAIL",
      "batchDates": [
        "Oct 10-15, 2026",
        "Nov 07-12, 2026",
        "Dec 19-24, 2026"
      ],
      "detailsUrl": "/treks/kuari-pass/index.html"
    },
    "sandhakphu-phalut": {
      "id": "sandhakphu-phalut",
      "title": "Sandakphu Phalut Trek",
      "price": 14500,
      "originalPrice": 17500,
      "slots": 10,
      "badge": "SLEEPING BUDDHA",
      "batchDates": [
        "Oct 18-24, 2026",
        "Nov 15-21, 2026",
        "Dec 06-12, 2026"
      ],
      "detailsUrl": "/treks/sandhakphu-phalut/index.html"
    },
    "pangarchulla": {
      "id": "pangarchulla",
      "title": "Pangarchulla Summit Trek",
      "price": 16500,
      "originalPrice": 19500,
      "slots": 10,
      "badge": "SUMMIT EXPEDITION",
      "batchDates": [
        { "date": "Mar 13, 2027", "slots": 10, "price": 16500, "originalPrice": 19500 },
        { "date": "Apr 03, 2027", "slots": 10, "price": 16500, "originalPrice": 19500 }
      ],
      "detailsUrl": "/treks/pangarchulla/index.html"
    },
    "brahmatal": {
      "id": "brahmatal",
      "title": "Brahmatal Trek",
      "price": 13990,
      "originalPrice": 15990,
      "slots": 12,
      "badge": "ALPINE LAKES",
      "batchDates": [
        { "date": "Jan 09, 2027", "slots": 12, "price": 13990, "originalPrice": 15990 },
        { "date": "Feb 13, 2027", "slots": 12, "price": 13990, "originalPrice": 15990 },
        { "date": "Mar 13, 2027", "slots": 12, "price": 13990, "originalPrice": 15990 }
      ],
      "detailsUrl": "/treks/brahmatal/index.html"
    },
    "roopkund": {
      "id": "roopkund",
      "title": "Roopkund Trek",
      "price": 18500,
      "originalPrice": 22000,
      "slots": 8,
      "badge": "SKELETON LAKE",
      "batchDates": [
        { "date": "May 15, 2027", "slots": 8, "price": 18500, "originalPrice": 22000 },
        { "date": "Jun 05, 2027", "slots": 8, "price": 18500, "originalPrice": 22000 }
      ],
      "detailsUrl": "/treks/roopkund/index.html"
    },
    "maruthamchodu": {
      "id": "maruthamchodu",
      "title": "Maruthamchodu Riverbed Trek",
      "price": 1499,
      "originalPrice": 1999,
      "slots": 14,
      "badge": "RIVERBED TRAIL",
      "batchDates": [
        { "date": "Jan 10, 2027", "slots": 14, "price": 1499, "originalPrice": 1999 },
        { "date": "Feb 07, 2027", "slots": 14, "price": 1499, "originalPrice": 1999 }
      ],
      "detailsUrl": "/treks/maruthamchodu/index.html"
    },
    "athirapally-nadukani": {
      "id": "athirapally-nadukani",
      "title": "Athirapally Nadukani Trek",
      "price": 1799,
      "originalPrice": 2299,
      "slots": 12,
      "badge": "HORNBILL TRAIL",
      "batchDates": [
        { "date": "Jan 17, 2027", "slots": 12, "price": 1799, "originalPrice": 2299 },
        { "date": "Feb 14, 2027", "slots": 12, "price": 1799, "originalPrice": 2299 }
      ],
      "detailsUrl": "/treks/athirapally-nadukani/index.html"
    },
    "test-sandbox-trek": (function () {
      var fmt = function (offset) {
        var d = new Date();
        d.setDate(d.getDate() + offset);
        return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      };
      return {
        "id": "test-sandbox-trek",
        "title": "[TEST] Sandbox Booking Simulator",
        "price": 10,
        "originalPrice": 100,
        "slots": 5,
        "badge": "SANDBOX QA",
        "batchDates": [
          { "date": fmt(10), "slots": 5, "price": 10, "originalPrice": 100 },
          { "date": fmt(20), "slots": 0, "price": 4200, "originalPrice": 4800 },
          { "date": fmt(40), "slots": 10, "price": 4500, "originalPrice": 5000 },
          { "date": fmt(150), "slots": 10, "price": 60000, "originalPrice": 65000 }
        ],
        "detailsUrl": "/treks/test-sandbox/index.html"
      };
    })(),
    "test-sandbox": (function () {
      var fmt = function (offset) {
        var d = new Date();
        d.setDate(d.getDate() + offset);
        return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      };
      return {
        "id": "test-sandbox-trek",
        "title": "[TEST] Sandbox Booking Simulator",
        "price": 10,
        "originalPrice": 100,
        "slots": 5,
        "badge": "SANDBOX QA",
        "batchDates": [
          { "date": fmt(10), "slots": 5, "price": 10, "originalPrice": 100 },
          { "date": fmt(20), "slots": 0, "price": 4200, "originalPrice": 4800 },
          { "date": fmt(40), "slots": 10, "price": 4500, "originalPrice": 5000 },
          { "date": fmt(150), "slots": 10, "price": 60000, "originalPrice": 65000 }
        ],
        "detailsUrl": "/treks/test-sandbox/index.html"
      };
    })()
  };

  function injectMinimalBatchStyles() {
    if (document.getElementById("bp-minimal-batch-styles")) return;
    const style = document.createElement("style");
    style.id = "bp-minimal-batch-styles";
    style.textContent = `
      .bp-batch-scroll::-webkit-scrollbar {
        height: 5px;
      }
      .bp-batch-scroll::-webkit-scrollbar-track {
        background: #f5f5f4;
        border-radius: 9999px;
      }
      .bp-batch-scroll::-webkit-scrollbar-thumb {
        background: #d6d3d1;
        border-radius: 9999px;
      }
      .bp-batch-scroll::-webkit-scrollbar-thumb:hover {
        background: #a8a29e;
      }
      .bp-batch-item:hover:not(.bp-disabled) {
        border-color: #ea580c !important;
        box-shadow: 0 4px 14px -2px rgba(234, 88, 12, 0.15) !important;
      }
      @media (min-width: 768px) {
        .bp-batch-grid-md {
          display: grid !important;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)) !important;
          overflow-x: visible !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function parseBatchDateTimestamp(str) {
    try {
      if (!str) return 0;
      const t = new Date(str).getTime();
      if (!isNaN(t)) return t;
      const parts = str.replace(/[–\-]/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
      if (parts.length >= 3) {
        const lastTwo = parts.slice(-2).join(' ');
        const t2 = new Date(parts[0] + ' ' + lastTwo).getTime();
        if (!isNaN(t2)) return t2;
      }
      return 0;
    } catch (e) {
      return 0;
    }
  }

  function extractMonthYear(str) {
    if (!str) return null;
    const m = str.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\S]*?(202\d)/i);
    if (m) {
      const mon = m[1].slice(0, 3);
      return mon.charAt(0).toUpperCase() + mon.slice(1).toLowerCase() + ' ' + m[2];
    }
    return null;
  }

  // Helper to decode raw Firestore REST API values
  function decodeFirestoreValue(val) {
    if (val === null || val === undefined) return null;
    if ('stringValue' in val) return val.stringValue;
    if ('integerValue' in val) return parseInt(val.integerValue, 10);
    if ('doubleValue' in val) return parseFloat(val.doubleValue);
    if ('booleanValue' in val) return val.booleanValue;
    if ('nullValue' in val) return null;
    if ('timestampValue' in val) return val.timestampValue;
    if ('arrayValue' in val) {
      const list = val.arrayValue && val.arrayValue.values ? val.arrayValue.values : [];
      return list.map(decodeFirestoreValue);
    }
    if ('mapValue' in val) {
      const obj = {};
      const fields = (val.mapValue && val.mapValue.fields) ? val.mapValue.fields : {};
      for (const k in fields) {
        obj[k] = decodeFirestoreValue(fields[k]);
      }
      return obj;
    }
    return val;
  }

  function decodeFirestoreDocument(doc) {
    if (!doc) return null;
    const obj = { id: (doc.name || '').split('/').pop() };
    const fields = doc.fields || {};
    for (const k in fields) {
      obj[k] = decodeFirestoreValue(fields[k]);
    }
    return obj;
  }

  
  // Injects dynamic photo gallery when configured in Admin Console and enabled in DevOps
  function injectDynamicGallery(galleryImages) {
    if (!Array.isArray(galleryImages) || galleryImages.length === 0) return;
    const gallerySection = document.getElementById('gallery');
    if (!gallerySection) return;

    // Extract unique categories
    const categories = ['All Photos'];
    galleryImages.forEach(img => {
      const cat = (img.category || '').trim();
      if (cat && !categories.includes(cat)) {
        categories.push(cat);
      }
    });

    // Check if gallery has an inner container
    const container = gallerySection.querySelector('.container') || gallerySection;

    // Preserve the header (.sh or h2)
    const headerEl = container.querySelector('.sh') || container.querySelector('h2')?.parentElement;
    const headerHtml = headerEl ? headerEl.outerHTML : '<div class="text-center mb-8"><h2 class="text-3xl font-extrabold text-[#1A1A18] tracking-tight">Photo Gallery</h2><p class="text-sm text-stone-500 mt-2">Expedition moments and trail memories</p></div>';

    // Build Category Filter Pills
    let tabsHtml = '';
    if (categories.length > 1) {
      tabsHtml = '<div class="bp-dynamic-gallery-tabs flex flex-wrap items-center justify-center gap-2 mb-8">';
      categories.forEach((cat, idx) => {
        const isActive = idx === 0;
        const activeClass = isActive 
          ? 'bg-[#EB5A0D] text-white border-[#EB5A0D] shadow-sm font-bold'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200 font-semibold';
        tabsHtml += `<button type="button" class="bp-cat-btn ${activeClass} text-xs uppercase tracking-wider px-4 py-2 rounded-xl border transition-all cursor-pointer" data-category="${cat.toLowerCase()}">${cat}</button>`;
      });
      tabsHtml += '</div>';
    }

    // Build Photos Grid
    let gridHtml = '<div class="bp-dynamic-gallery-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" id="bpDynamicGalleryGrid">';
    galleryImages.forEach((img, idx) => {
      const cat = (img.category || 'general').toLowerCase().trim();
      gridHtml += `
        <div class="bp-gallery-card gallery-item group relative rounded-2xl overflow-hidden shadow-md bg-stone-900 border border-stone-200/40 cursor-pointer transform hover:-translate-y-1 transition-all duration-300" data-category="${cat}" data-idx="${idx}">
          <div class="w-full h-64 overflow-hidden relative">
            <img src="${img.url}" alt="${img.caption || 'Trek Photo'}" loading="lazy" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" onerror="const card = this.closest('.gallery-item'); if (card) card.remove();" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"></div>
            <div class="absolute bottom-0 inset-x-0 p-3.5 flex flex-col justify-end">
              ${img.category ? `<span class="text-[10px] uppercase font-bold tracking-widest text-[#EB5A0D] mb-1">${img.category}</span>` : ''}
              <p class="text-xs sm:text-sm font-semibold text-white leading-snug drop-shadow-sm line-clamp-2">${img.caption || ''}</p>
            </div>
            <div class="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 backdrop-blur-xs p-1.5 rounded-lg text-white">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"/></svg>
            </div>
          </div>
        </div>
      `;
    });
    gridHtml += '</div>';

    // Replace container content cleanly
    container.innerHTML = headerHtml + tabsHtml + gridHtml;

    // Filter functionality
    const catBtns = container.querySelectorAll('.bp-cat-btn');
    const cards = container.querySelectorAll('.bp-gallery-card');

    catBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        catBtns.forEach(b => {
          b.className = 'bp-cat-btn bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200 font-semibold text-xs uppercase tracking-wider px-4 py-2 rounded-xl border transition-all cursor-pointer';
        });
        btn.className = 'bp-cat-btn bg-[#EB5A0D] text-white border-[#EB5A0D] shadow-sm font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-xl border transition-all cursor-pointer';

        const selectedCat = btn.getAttribute('data-category');
        cards.forEach(card => {
          const cardCat = card.getAttribute('data-category');
          if (selectedCat === 'all photos' || selectedCat === cardCat) {
            card.style.display = 'block';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });

    // Lightbox modal setup
    let currentLightboxIdx = 0;
    let lightboxEl = document.getElementById('bp-dynamic-lightbox');
    if (!lightboxEl) {
      lightboxEl = document.createElement('div');
      lightboxEl.id = 'bp-dynamic-lightbox';
      lightboxEl.className = 'fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md hidden items-center justify-center p-4 select-none';
      lightboxEl.innerHTML = `
        <button type="button" id="bp-lb-close" class="absolute top-4 right-4 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
        <button type="button" id="bp-lb-prev" class="absolute left-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <button type="button" id="bp-lb-next" class="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
        </button>
        <div class="max-w-4xl w-full flex flex-col items-center">
          <img id="bp-lb-img" src="" alt="" class="max-h-[75vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl" />
          <div class="mt-4 text-center text-white px-4">
            <span id="bp-lb-cat" class="text-[10px] uppercase font-bold tracking-widest text-[#EB5A0D] block mb-1"></span>
            <p id="bp-lb-caption" class="text-sm font-medium"></p>
            <span id="bp-lb-counter" class="text-xs text-stone-400 mt-1 block font-mono"></span>
          </div>
        </div>
      `;
      document.body.appendChild(lightboxEl);

      const closeBtn = lightboxEl.querySelector('#bp-lb-close');
      const prevBtn = lightboxEl.querySelector('#bp-lb-prev');
      const nextBtn = lightboxEl.querySelector('#bp-lb-next');

      const updateLb = (idx) => {
        if (!galleryImages[idx]) return;
        currentLightboxIdx = idx;
        const item = galleryImages[idx];
        const lbImg = lightboxEl.querySelector('#bp-lb-img');
        const lbCat = lightboxEl.querySelector('#bp-lb-cat');
        const lbCap = lightboxEl.querySelector('#bp-lb-caption');
        const lbCount = lightboxEl.querySelector('#bp-lb-counter');

        lbImg.src = item.url;
        lbCat.textContent = item.category || '';
        lbCap.textContent = item.caption || '';
        lbCount.textContent = (idx + 1) + ' / ' + galleryImages.length;
      };

      closeBtn.addEventListener('click', () => { lightboxEl.style.display = 'none'; });
      lightboxEl.addEventListener('click', (e) => {
        if (e.target === lightboxEl) lightboxEl.style.display = 'none';
      });

      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextIdx = (currentLightboxIdx - 1 + galleryImages.length) % galleryImages.length;
        updateLb(nextIdx);
      });

      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextIdx = (currentLightboxIdx + 1) % galleryImages.length;
        updateLb(nextIdx);
      });

      document.addEventListener('keydown', (e) => {
        if (lightboxEl.style.display === 'flex') {
          if (e.key === 'Escape') lightboxEl.style.display = 'none';
          if (e.key === 'ArrowLeft') prevBtn.click();
          if (e.key === 'ArrowRight') nextBtn.click();
        }
      });
    }

    cards.forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.getAttribute('data-idx'), 10);
        const lb = document.getElementById('bp-dynamic-lightbox');
        if (lb && galleryImages[idx]) {
          const item = galleryImages[idx];
          lb.querySelector('#bp-lb-img').src = item.url;
          lb.querySelector('#bp-lb-cat').textContent = item.category || '';
          lb.querySelector('#bp-lb-caption').textContent = item.caption || '';
          lb.querySelector('#bp-lb-counter').textContent = (idx + 1) + ' / ' + galleryImages.length;
          lb.style.display = 'flex';
        }
      });
    });
  }

  async function injectTrekkerStories(matchedDoc, rawSlug) {
    try {
      const existingStoriesEl = document.getElementById('bp-trekker-stories-section');
      if (existingStoriesEl) {
        if (existingStoriesEl.getAttribute('data-bp-fallback') === '1') {
          existingStoriesEl.remove();
        } else {
          return;
        }
      }
      const trekId = (matchedDoc && matchedDoc.id) ? matchedDoc.id : rawSlug;
      const trekTitle = (matchedDoc && (matchedDoc.title || matchedDoc.name))
        ? (matchedDoc.title || matchedDoc.name)
        : (document.title ? document.title.split('|')[0].trim() : rawSlug.replace(/-/g, ' '));
      const normSlug = String(rawSlug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const normTrekId = String(trekId || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      let approvedStories = [];
      try {
        const blogsEndpoint = 'https://firestore.googleapis.com/v1/projects/bootpaths-4b877/databases/(default)/documents/blogs?pageSize=100&key=AIzaSyDjzFMBlwAoN3y6KOUPWHbAD7w4xZEJGq8';
        const resp = await fetch(blogsEndpoint);
        if (resp.ok) {
          const data = await resp.json();
          const allBlogs = (data.documents || []).map(decodeFirestoreDocument);
          approvedStories = allBlogs.filter(function (b) {
            if (!b) return false;
            const st = String(b.status || '').toLowerCase();
            if (st !== 'approved' && st !== 'published') return false;
            const bTrekId = String(b.trekId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const bTrekName = String(b.trekName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const normTitle = String(trekTitle || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            return (
              (bTrekId && (bTrekId === normTrekId || bTrekId === normSlug)) ||
              (bTrekName && normTitle && (bTrekName === normTitle || bTrekName.includes(normSlug)))
            );
          });
        }
      } catch (e) {
        // Fallback gracefully to empty list + CTA
      }

      const section = document.createElement('section');
      section.id = 'bp-trekker-stories-section';
      section.style.cssText = 'background:#faf9f6;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;font-family:inherit;box-sizing:border-box;';

      const cardsHtml = approvedStories.length > 0
        ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:22px;">' +
          approvedStories.slice(0, 6).map(function (story) {
            const role = story.authorRole === 'admin' ? 'Official Guide' : 'Trekker Story';
            const badgeBg = story.authorRole === 'admin' ? '#C85A17' : '#059669';
            const cover = story.coverImageUrl || story.coverUrl || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80';
            const rawText = story.excerpt || story.content || '';
            const excerpt = rawText.length > 135 ? rawText.slice(0, 132).trim() + '...' : rawText;
            const storySlug = story.slug || story.id;
            const wordCount = String(story.content || rawText).trim().split(/\s+/).filter(Boolean).length;
            const readMins = Math.max(1, Math.ceil(wordCount / 200));
            return (
              '<a href="/#blog/' + encodeURIComponent(storySlug) + '" data-bp-story-link="' + encodeURIComponent(storySlug) + '" style="display:flex;flex-direction:column;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;text-decoration:none;color:#1A1A18;box-shadow:0 4px 16px rgba(15,23,42,0.05);transition:transform 0.2s;">' +
                '<div style="position:relative;height:176px;overflow:hidden;background:#F1ECE4;">' +
                  '<img src="' + cover + '" alt="' + (story.title || 'Story').replace(/"/g, '&quot;') + '" loading="lazy" style="width:100%;height:100%;object-fit:cover;" />' +
                  '<span style="position:absolute;top:12px;left:12px;background:' + badgeBg + ';color:#ffffff;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;padding:4px 10px;border-radius:9999px;">' + role + '</span>' +
                '</div>' +
                '<div style="padding:18px;display:flex;flex-direction:column;flex:1;justify-content:space-between;">' +
                  '<div>' +
                    '<h3 style="margin:0;font-size:16.5px;font-weight:800;line-height:1.35;color:#1A1A18;">' + (story.title || '') + '</h3>' +
                    '<p style="margin:8px 0 0;font-size:13px;line-height:1.55;color:#52524E;">' + excerpt + '</p>' +
                  '</div>' +
                  '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#64748b;">' +
                    '<span style="font-weight:600;">By ' + (story.authorName || story.author || 'Explorer') + '</span>' +
                    '<span style="font-weight:700;color:#C85A17;">' + readMins + ' min read</span>' +
                  '</div>' +
                '</div>' +
              '</a>'
            );
          }).join('') +
          '</div>'
        : '<div style="background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:16px;padding:40px 24px;text-align:center;">' +
            '<div style="width:52px;height:52px;margin:0 auto 14px;border-radius:9999px;background:#FFF4EC;border:1px solid rgba(200,90,23,0.2);display:flex;align-items:center;justify-content:center;color:#C85A17;font-size:22px;">' +
              '🧭' +
            '</div>' +
            '<h3 style="margin:0;font-size:19px;font-weight:800;color:#1A1A18;">Be the first to share your story</h3>' +
            '<p style="margin:8px auto 0;max-width:460px;font-size:13.5px;line-height:1.6;color:#64748b;">Completed this trail recently? Share your route notes, sunrise photos, and gear tips with fellow trekkers.</p>' +
            '<button type="button" data-bp-share-story="1" style="margin-top:20px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 20px;min-height:44px;border-radius:9999px;background:#FAF8F5;border:1px solid rgba(200,90,23,0.35);color:#C85A17;font-size:13px;font-weight:700;cursor:pointer;">Write a Story →</button>' +
          '</div>';

      section.innerHTML =
        '<div style="max-width:1120px;margin:0 auto;padding:56px 20px;box-sizing:border-box;">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px;">' +
            '<div style="min-width:220px;">' +
              '<span style="display:block;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#C85A17;">Community Field Notes</span>' +
              '<h2 style="margin:4px 0 0;font-size:26px;font-weight:900;line-height:1.2;color:#1A1A18;">Trekker Stories from This Trail</h2>' +
            '</div>' +
            '<button type="button" id="bpShareStoryBtn" data-bp-share-story="1" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:12px 22px;white-space:normal;border-radius:9999px;border:none;background:#C85A17;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:0.02em;cursor:pointer;box-shadow:0 4px 12px rgba(200,90,23,0.22);flex-shrink:0;">' +
              '✎ Share Your Trail Story' +
            '</button>' +
          '</div>' +
          cardsHtml +
        '</div>';

      const anchorTarget = document.getElementById('bootpaths-official-policy') || document.querySelector('footer');
      if (anchorTarget && anchorTarget.parentNode) {
        anchorTarget.parentNode.insertBefore(section, anchorTarget);
      } else {
        document.body.appendChild(section);
      }

      section.querySelectorAll('[data-bp-share-story]').forEach(function (shareBtn) {
        shareBtn.addEventListener('click', function () {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({
              type: 'OPEN_STORY_SUBMIT',
              trekId: trekId,
              trekName: trekTitle,
            }, '*');
          } else {
            window.location.href = '/?shareStory=' + encodeURIComponent(trekId || rawSlug);
          }
        });
      });

      section.querySelectorAll('[data-bp-story-link]').forEach(function (linkEl) {
        linkEl.addEventListener('click', function (ev) {
          if (window.parent && window.parent !== window) {
            ev.preventDefault();
            const slug = linkEl.getAttribute('data-bp-story-link');
            window.top.location.href = '/#blog/' + slug;
          }
        });
      });
    } catch (err) {
      const host = (window.location.hostname || '').toLowerCase();
      if (host === 'localhost' || host === '127.0.0.1') {
        console.warn('Trekker stories sub-website notice:', err);
      }
    }
  }

  async function syncLiveBatches() {
    try {
      const path = window.location.pathname || '';
      const match = path.match(/\/treks\/([^\/]+)/i);
      if (!match) return;
      const urlSearchParams = new URLSearchParams(window.location.search || '');
      let rawSlug = match[1].toLowerCase().trim();
      if (rawSlug === 'template') {
        const querySlug = (urlSearchParams.get('slug') || urlSearchParams.get('trek') || '').toLowerCase().trim();
        if (!querySlug) return;
        rawSlug = querySlug;
      }
      const aliasMap = {
        meesapulimala: 'meeshapulimala',
        silentvalley: 'silent-valley',
        'test-sandbox': 'test-sandbox-trek',
        testsandbox: 'test-sandbox-trek'
      };
      const effectiveSlug = aliasMap[rawSlug] || rawSlug;
      const normSlug = effectiveSlug.replace(/[^a-z0-9]/g, '');
      if (!normSlug) return;

      let packageData = null;
      let matchingBatches = [];
      let matchedDoc = null;
      const isAdminPreviewMode =
        urlSearchParams.get('isAdminPreview') === 'true' ||
        urlSearchParams.get('adminPreview') === '1';
      let hasAdminStorage = false;
      try {
        hasAdminStorage = Boolean(
          sessionStorage.getItem('isAdmin') === 'true' ||
          sessionStorage.getItem('isDevOps') === 'true' ||
          sessionStorage.getItem('dev_bypass') === 'true' ||
          localStorage.getItem('bootpaths_admin_active') === 'true' ||
          localStorage.getItem('isAdmin') === 'true'
        );
      } catch (e) {}

      // Protect internal sandbox route from direct public visits
      if ((rawSlug === 'test-sandbox' || rawSlug === 'test-sandbox-trek' || normSlug === 'testsandboxtrek') && !isAdminPreviewMode && !hasAdminStorage) {
        window.location.replace('/');
        return;
      }

      let isPreviewOnlyMode = urlSearchParams.get('previewOnly') === '1' || urlSearchParams.get('hidden') === '1';

      // 1. Fetch live package documents from Firestore REST API with field mask
      try {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 6000) : null;
        const maskFields = [
          'title', 'batchDates', 'dates', 'date', 'price', 'originalPrice',
          'slotsLeft', 'availableSlots', 'slots', 'tag', 'badge', 'category', 'emiCategory',
          'subWebsiteUrl', 'detailsUrl', 'detailsLink', 'slug', 'isVisible', 'isHidden', 'isArchived', 'published', 'isTestOnly', 'status', 'available', 'isAvailable', 'galleryImages', 'galleryPhotos', 'galleryCount'
        ];
        const maskQuery = maskFields.map(f => 'mask.fieldPaths=' + encodeURIComponent(f)).join('&');
        const endpoint = 'https://firestore.googleapis.com/v1/projects/bootpaths-4b877/databases/(default)/documents/packages?pageSize=100&' + maskQuery + '&key=AIzaSyDjzFMBlwAoN3y6KOUPWHbAD7w4xZEJGq8';
        
        let docs = [];
        const resp = await fetch(endpoint, controller ? { signal: controller.signal } : {});
        if (timeoutId) clearTimeout(timeoutId);

        if (resp.ok) {
          const data = await resp.json();
          docs = (data.documents || []).map(decodeFirestoreDocument);
        }

        // Match current trek slug against Firestore documents (including hidden/draft for preview-only handling)
        matchedDoc = docs.find(doc => {
          if (!doc) return false;

          const docId = (doc.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const slug = (doc.slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const title = (doc.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const details = (doc.subWebsiteUrl || doc.detailsUrl || doc.detailsLink || '').toLowerCase().trim();

          return (
            docId === normSlug ||
            slug === normSlug ||
            (details && (details.includes('/' + rawSlug + '/') || details.endsWith('/' + rawSlug) || details.includes('slug=' + rawSlug) || details.includes(rawSlug))) ||
            (title && (title === normSlug || normSlug.includes(title) || title.includes(normSlug)))
          );
        });

        // Direct single document fallback if list didn't contain it
        if (!matchedDoc) {
          try {
            const directEndpoint = 'https://firestore.googleapis.com/v1/projects/bootpaths-4b877/databases/(default)/documents/packages/' + encodeURIComponent(rawSlug) + '?' + maskQuery + '&key=AIzaSyDjzFMBlwAoN3y6KOUPWHbAD7w4xZEJGq8';
            const directResp = await fetch(directEndpoint);
            if (directResp.ok) {
              const rawDirect = await directResp.json();
              if (rawDirect && rawDirect.fields) {
                matchedDoc = decodeFirestoreDocument(rawDirect);
              }
            }
          } catch (e) {}
        }

        
        // Check dynamicPhotoGallery feature flag
        let isGalleryFeatureEnabled = true;
        try {
          const flagsEndpoint = 'https://firestore.googleapis.com/v1/projects/bootpaths-4b877/databases/(default)/documents/app_settings/feature_flags?key=AIzaSyDjzFMBlwAoN3y6KOUPWHbAD7w4xZEJGq8';
          const flagsResp = await fetch(flagsEndpoint);
          if (flagsResp.ok) {
            const rawFlags = await flagsResp.json();
            const decodedFlags = decodeFirestoreDocument(rawFlags);
            if (decodedFlags && decodedFlags.dynamicPhotoGallery !== undefined) {
              isGalleryFeatureEnabled = !!decodedFlags.dynamicPhotoGallery;
            }
          }
        } catch (flagErr) {
          const host = (window.location.hostname || '').toLowerCase();
          if (host === 'localhost' || host === '127.0.0.1') {
            console.warn('Feature flag fetch notice:', flagErr);
          }
        }

        // If enabled and doc has galleryPhotos / galleryImages / galleryCount, inject dynamic gallery
        if (isGalleryFeatureEnabled && matchedDoc) {
          let resolvedGallery = [];
          if (Array.isArray(matchedDoc.galleryPhotos) && matchedDoc.galleryPhotos.length > 0) {
            resolvedGallery = matchedDoc.galleryPhotos.filter(p => p && p.url && p.enabled !== false);
          } else if (Array.isArray(matchedDoc.galleryImages) && matchedDoc.galleryImages.length > 0) {
            resolvedGallery = matchedDoc.galleryImages.filter(p => p && p.url && p.enabled !== false);
          } else if (Number(matchedDoc.galleryCount) > 0) {
            const safeCount = Math.min(20, Math.max(1, Number(matchedDoc.galleryCount)));
            for (let gIdx = 1; gIdx <= safeCount; gIdx++) {
              resolvedGallery.push({
                url: '/treks/' + encodeURIComponent(rawSlug) + '/Assets/gallery/' + gIdx + '.jpg',
                caption: '',
                category: ''
              });
            }
          }
          if (resolvedGallery.length > 0) {
            injectDynamicGallery(resolvedGallery);
          }
        }

        // Inject Trekker Stories from This Trail & Share CTA
        injectTrekkerStories(matchedDoc, rawSlug);

        if (matchedDoc && matchedDoc.isTestOnly && !isAdminPreviewMode && !hasAdminStorage) {
          window.location.replace('/');
          return;
        }

        const isSandboxAdminUnlock = Boolean(
          (isAdminPreviewMode || hasAdminStorage) &&
          (rawSlug === 'test-sandbox' || rawSlug === 'test-sandbox-trek' || normSlug === 'testsandboxtrek' || (matchedDoc && matchedDoc.isTestOnly))
        );

        const isHiddenTrek = isSandboxAdminUnlock ? false : Boolean(
          isPreviewOnlyMode ||
          (matchedDoc && (
            matchedDoc.isVisible === false ||
            matchedDoc.isHidden === true ||
            matchedDoc.isArchived === true ||
            matchedDoc.available === false ||
            matchedDoc.isAvailable === false ||
            String(matchedDoc.status || '').toLowerCase() === 'draft' ||
            String(matchedDoc.status || '').toLowerCase() === 'hidden'
          ))
        );
        isPreviewOnlyMode = isHiddenTrek;

        // 3.5 If hidden/draft, disable booking CTAs across the static detail page HTML
        if (isHiddenTrek) {
          const bookingTriggers = document.querySelectorAll(
            'a[href*="book="], a[href*="booking"], a[href*="#book"], .nav-cta, .hero-btns a.btn-p, .nav-mobile-actions a.btn-p'
          );
          bookingTriggers.forEach((el) => {
            if (el.closest('#bp-minimal-batch-bar')) return;
            el.setAttribute('aria-disabled', 'true');
            el.removeAttribute('onclick');
            el.addEventListener('click', function (ev) {
              ev.preventDefault();
              ev.stopImmediatePropagation();
            }, true);
            el.style.display = 'none';
          });

          const pkgCtaRows = document.querySelectorAll('.spc-cta-row, .booking .single-pkg-card .spc-cta-row');
          pkgCtaRows.forEach((row) => {
            const bookButtons = row.querySelectorAll('.btn-p, .btn-spc, a[href*="book="]');
            bookButtons.forEach((b) => { b.style.display = 'none'; });
            if (!row.querySelector('.bp-preview-only-status')) {
              const notice = document.createElement('div');
              notice.className = 'bp-preview-only-status';
              notice.setAttribute('aria-disabled', 'true');
              notice.style.cssText = 'width: 100%; padding: 12px 16px; border-radius: 12px; background-color: #f5f5f4; border: 1.5px dashed #d6d3d1; color: #44403c; font-size: 13px; font-weight: 700; text-align: center; cursor: not-allowed;';
              notice.textContent = 'Registrations Not Open Yet — Trail details available for preview only';
              row.insertBefore(notice, row.firstChild);
            }
          });
        }

        if (matchedDoc) {
          const docId = matchedDoc.id || rawSlug;
          const numPrice = Number(matchedDoc.price) || 0;
          const numOrigPrice = Number(matchedDoc.originalPrice) || 0;
          const slotsCount = matchedDoc.slotsLeft !== undefined
            ? Number(matchedDoc.slotsLeft)
            : (matchedDoc.availableSlots !== undefined
                ? Number(matchedDoc.availableSlots)
                : (matchedDoc.slots !== undefined ? Number(matchedDoc.slots) : 10));
          const tag = matchedDoc.tag || matchedDoc.badge || '';
          const title = matchedDoc.title || document.title.split('|')[0].trim();

          // Normalize batch dates to structured objects [{ date, slots }]
          let rawBatches = [];
          if (Array.isArray(matchedDoc.batchDates) && matchedDoc.batchDates.length > 0) {
            rawBatches = matchedDoc.batchDates;
          } else if (Array.isArray(matchedDoc.dates) && matchedDoc.dates.length > 0) {
            rawBatches = matchedDoc.dates;
          } else if (matchedDoc.batchDates && typeof matchedDoc.batchDates === 'string') {
            rawBatches = [matchedDoc.batchDates];
          } else if (matchedDoc.dates && typeof matchedDoc.dates === 'string') {
            rawBatches = [matchedDoc.dates];
          } else if (matchedDoc.date && typeof matchedDoc.date === 'string') {
            rawBatches = [matchedDoc.date];
          }

          const parsedBatches = rawBatches.map((item, idx) => {
            if (typeof item === 'string' && item.trim().length > 0) {
              return { date: item.trim(), slots: slotsCount };
            }
            if (item && typeof item === 'object') {
              const dStr = String(item.date || item.batchDate || '').trim();
              const sNum = item.slots !== undefined ? Number(item.slots) : slotsCount;
              const pNum = Number(item.price) > 0 ? Number(item.price) : undefined;
              const opNum = Number(item.originalPrice) > 0 ? Number(item.originalPrice) : undefined;
              if (dStr.length > 0) {
                return { date: dStr, slots: sNum, price: pNum, originalPrice: opNum };
              }
            }
            return null;
          }).filter(Boolean);

          if (parsedBatches.length > 0) {
            const firstActive = parsedBatches.find(b => b.slots > 0) || parsedBatches[0];
            const openBatches = parsedBatches.filter(b => b.slots > 0);
            const pricePool = openBatches.length > 0 ? openBatches : parsedBatches;
            let derivedPrice = numPrice;
            let derivedOrigPrice = numOrigPrice;
            let minBatchOffer = 0;
            pricePool.forEach(function (b) {
              const p = Number(b.price) > 0 ? Number(b.price) : numPrice;
              if (p > 0 && (minBatchOffer === 0 || p < minBatchOffer)) {
                minBatchOffer = p;
                derivedPrice = p;
                derivedOrigPrice = Number(b.originalPrice) > 0 ? Number(b.originalPrice) : (numOrigPrice > p ? numOrigPrice : p);
              }
            });
            packageData = {
              id: docId,
              title,
              price: derivedPrice,
              originalPrice: derivedOrigPrice,
              slots: firstActive ? firstActive.slots : slotsCount,
              availableSlots: firstActive ? firstActive.slots : slotsCount,
              badge: tag
            };

            parsedBatches.forEach((bObj, idx) => {
              const bSlots = bObj.slots !== undefined ? Number(bObj.slots) : slotsCount;
              const resolvedBatchPrice = bObj.price || derivedPrice;
              matchingBatches.push({
                id: docId + '-' + idx,
                date: bObj.date,
                slots: bSlots,
                availableSlots: bSlots,
                price: resolvedBatchPrice,
                originalPrice: bObj.originalPrice || resolvedBatchPrice || derivedOrigPrice,
                badge: tag
              });
            });
          }
        }
      } catch (e) {
        // Network or fetch error
      }

      // 2. Fallback to canonical trek data if not yet fetched from Firestore
      if (!packageData || matchingBatches.length === 0) {
        const fallback = CANONICAL_FALLBACK_TREKS[rawSlug] || CANONICAL_FALLBACK_TREKS[normSlug] || {
          id: rawSlug,
          title: document.title.split('|')[0].trim(),
          price: 4000,
          originalPrice: 4800,
          slots: 10,
          badge: 'Verified Trail',
          batchDates: ['Dates TBA']
        };

        packageData = {
          id: fallback.id || rawSlug,
          title: fallback.title || document.title.split('|')[0].trim(),
          price: fallback.price || 4000,
          originalPrice: fallback.originalPrice || (fallback.price ? fallback.price + 800 : 4800),
          slots: fallback.slots || 10,
          availableSlots: fallback.slots || 10,
          badge: fallback.badge || ''
        };

        const fallbackDates = Array.isArray(fallback.batchDates) && fallback.batchDates.length > 0
          ? fallback.batchDates
          : (fallback.date ? [fallback.date] : ['Dates TBA']);

        fallbackDates.forEach((item, idx) => {
          const dStr = typeof item === 'string' ? item : (item.date || 'Dates TBA');
          const bSlots = typeof item === 'object' && item.slots !== undefined ? Number(item.slots) : (fallback.slots || 10);
          const bPrice = typeof item === 'object' && Number(item.price) > 0 ? Number(item.price) : packageData.price;
          const bOrigPrice = typeof item === 'object' && Number(item.originalPrice) > 0 ? Number(item.originalPrice) : packageData.originalPrice;
          matchingBatches.push({
            id: packageData.id + '-' + idx,
            date: dStr,
            slots: bSlots,
            availableSlots: bSlots,
            price: bPrice,
            originalPrice: bOrigPrice,
            badge: fallback.badge || ''
          });
        });
      }

      // Sort batches chronologically
      if (matchingBatches.length > 1) {
        matchingBatches.sort((a, b) => {
          const ta = parseBatchDateTimestamp(a.date);
          const tb = parseBatchDateTimestamp(b.date);
          if (ta && tb) return ta - tb;
          return 0;
        });
      }

      const primaryBatch = matchingBatches[0];

      // 3. Auto-sync existing static text in sub-page HTML (skip batch/price override when preview-only)
      if (primaryBatch && !isPreviewOnlyMode) {
        const qiItems = document.querySelectorAll('.qi, .stat-item, .info-item, div');
        qiItems.forEach(item => {
          const small = item.querySelector('small, .label, span');
          if (small && /batch\s*date|dates|departure|season/i.test(small.textContent || '')) {
            const strong = item.querySelector('strong, span.value, p');
            if (strong && !item.closest('#bp-minimal-batch-bar') && !item.closest('#live-upcoming-batches')) {
              strong.textContent = primaryBatch.date;
            }
          }
        });

        // Update Duration batch subtext (e.g. "... Batch")
        const batchTexts = document.querySelectorAll('p, span, div');
        batchTexts.forEach(el => {
          if (el.children.length === 0 && /\bBatch\b/i.test(el.textContent || '') && !el.closest('#bp-minimal-batch-bar') && !el.closest('#live-upcoming-batches')) {
            el.textContent = primaryBatch.date + ' Batch';
          }
        });
      }

      // 4. Clean up any previous batch banner element
      const oldBanner = document.getElementById('live-upcoming-batches');
      if (oldBanner && oldBanner.parentNode) {
        oldBanner.parentNode.removeChild(oldBanner);
      }

      injectMinimalBatchStyles();

      // State for selection and month filtering
      const firstAvailable = matchingBatches.find(b => (b.availableSlots ?? b.slots ?? 0) > 0) || matchingBatches[0];
      let selectedBatchId = firstAvailable ? firstAvailable.id : matchingBatches[0].id;
      let activeMonth = 'All';

      // Extract unique months for tabs
      const uniqueMonths = [...new Set(matchingBatches.map(b => extractMonthYear(b.date)).filter(Boolean))];
      const hasMultiMonths = uniqueMonths.length > 1;

      // Create or re-use container
      let container = document.getElementById('bp-minimal-batch-bar');
      if (!container) {
        container = document.createElement('section');
        container.id = 'bp-minimal-batch-bar';
        container.className = 'w-full max-w-5xl mx-auto px-4 sm:px-6 my-6 font-[\'Open_Sans\',sans-serif]';
        container.style.cssText = 'width: 100%; max-width: 1024px; margin: 1.5rem auto; padding: 0 1rem; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; position: relative; z-index: 20;';

        const hero = document.getElementById('hero') || document.querySelector('section.hero') || document.querySelector('.hero') || document.querySelector('header');
        if (hero && hero.parentNode) {
          hero.insertAdjacentElement('afterend', container);
        } else {
          const main = document.querySelector('main') || document.body;
          main.insertBefore(container, main.firstChild);
        }
      }

      function renderSelectorUI() {
        if (isPreviewOnlyMode) {
          container.innerHTML = `
            <div style="
              background-color: #fafaf9;
              border: 1.5px dashed #d6d3d1;
              border-radius: 18px;
              padding: 20px 24px;
              box-shadow: 0 2px 10px -2px rgba(0, 0, 0, 0.04);
              box-sizing: border-box;
              display: flex;
              flex-wrap: wrap;
              align-items: center;
              justify-content: space-between;
              gap: 14px;
            ">
              <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
                <span style="
                  display: inline-flex;
                  align-items: center;
                  justify-content: center;
                  width: 38px;
                  height: 38px;
                  border-radius: 12px;
                  background-color: #f5f5f4;
                  border: 1px solid #e7e5e4;
                  color: #78716c;
                  font-size: 16px;
                  flex-shrink: 0;
                ">🔒</span>
                <div>
                  <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #b45309; margin-bottom: 2px;">
                    Draft / Preview Mode
                  </div>
                  <div id="bp-preview-only-notice" style="font-size: 14px; font-weight: 700; color: #292524; line-height: 1.35;">
                    Registrations Not Open Yet — Trail details available for preview only
                  </div>
                </div>
              </div>

              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <span aria-disabled="true" style="
                  display: inline-flex;
                  align-items: center;
                  padding: 9px 16px;
                  border-radius: 12px;
                  background-color: #e7e5e4;
                  color: #78716c;
                  font-size: 12px;
                  font-weight: 700;
                  text-transform: uppercase;
                  letter-spacing: 0.04em;
                  cursor: not-allowed;
                  user-select: none;
                ">Registrations Closed</span>
              </div>
            </div>
          `;
          return;
        }

        const filtered = activeMonth === 'All'
          ? matchingBatches
          : matchingBatches.filter(b => extractMonthYear(b.date) === activeMonth);

        const currentSelected = matchingBatches.find(b => b.id === selectedBatchId) || matchingBatches[0];
        const displayPrice = currentSelected.price || packageData.price;
        const displayOrigPrice = currentSelected.originalPrice || packageData.originalPrice;

        // Month filter tabs HTML
        let monthTabsHtml = '';
        if (hasMultiMonths) {
          const allTabs = ['All', ...uniqueMonths];
          monthTabsHtml = `
            <div style="display: flex; align-items: center; gap: 6px; overflow-x: auto; padding-bottom: 2px;">
              ${allTabs.map(m => {
                const isActive = activeMonth === m;
                return `
                  <button type="button" class="bp-month-tab" data-month="${m}" style="
                    background: transparent;
                    border: none;
                    border-bottom: 2px solid ${isActive ? '#ea580c' : 'transparent'};
                    color: ${isActive ? '#ea580c' : '#78716c'};
                    font-weight: ${isActive ? '700' : '600'};
                    font-size: 12px;
                    padding: 4px 8px;
                    cursor: pointer;
                    white-space: nowrap;
                    transition: all 0.15s ease;
                  ">${m}</button>
                `;
              }).join('')}
            </div>
          `;
        }

        // Batch pills HTML
        const pillsHtml = filtered.map(batch => {
          const slotsCount = Number(batch.availableSlots ?? batch.slots ?? 0);
          const isSoldOut = slotsCount <= 0;
          const isSelected = batch.id === selectedBatchId;

          // Live slots badge
          let slotsPillHtml = '';
          if (isSoldOut) {
            slotsPillHtml = '<span style="display: inline-flex; align-items: center; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background-color: #ffe4e6; color: #be123c;">Sold Out</span>';
          } else if (slotsCount <= 5) {
            slotsPillHtml = `<span style="display: inline-flex; align-items: center; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background-color: #fef3c7; color: #92400e;">${slotsCount} spots left</span>`;
          } else {
            slotsPillHtml = `<span style="display: inline-flex; align-items: center; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background-color: #ecfdf5; color: #047857;">${slotsCount} spots left</span>`;
          }

          // Optional badge pill
          const badgeHtml = batch.badge 
            ? `<div style="margin-bottom: 6px;"><span style="display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 2px 8px; border-radius: 9999px; background-color: #fef3c7; color: #92400e;">${batch.badge}</span></div>`
            : '';

          return `
            <div class="bp-batch-item bp-card-hover ${isSoldOut ? 'bp-disabled' : ''}" data-batch-id="${batch.id}" style="
              flex: 1 1 240px;
              min-width: 230px;
              max-width: 330px;
              border: 1.5px solid ${isSelected ? '#ea580c' : '#e7e5e4'};
              background-color: ${isSelected ? 'rgba(255, 247, 237, 0.7)' : '#fafaf9'};
              border-radius: 14px;
              padding: 12px 14px;
              position: relative;
              cursor: ${isSoldOut ? 'not-allowed' : 'pointer'};
              transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
              box-sizing: border-box;
              scroll-snap-align: start;
              opacity: ${isSoldOut ? '0.6' : '1'};
            ">
              ${badgeHtml}
              <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;">
                <div style="text-align: left; min-width: 0;">
                  <div style="font-size: 13.5px; font-weight: 700; color: #1c1917; line-height: 1.3;">
                    ${batch.date}
                  </div>
                  <div style="margin-top: 5px;">
                    ${slotsPillHtml}
                  </div>
                </div>

                <div style="text-align: right; flex-shrink: 0;">
                  <div style="display: flex; align-items: baseline; justify-content: flex-end; gap: 5px;">
                    ${(batch.originalPrice && batch.originalPrice > (batch.price || packageData.price)) ? `<span style="font-size: 11px; font-weight: 500; color: #a8a29e; text-decoration: line-through;">₹${batch.originalPrice.toLocaleString('en-IN')}</span>` : ''}
                    <span style="font-size: 13.5px; font-weight: 700; color: #1c1917;">₹${(batch.price || packageData.price).toLocaleString('en-IN')}</span>
                  </div>
                  <div style="font-size: 11px; font-weight: 700; margin-top: 4px; color: ${isSelected ? '#ea580c' : '#a8a29e'};">
                    ${isSelected ? '✓ Selected' : (isSoldOut ? 'Unavailable' : 'Select')}
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('');

        container.innerHTML = `
          <div style="
            background-color: #ffffff;
            border: 1px solid #e7e5e4;
            border-radius: 18px;
            padding: 18px 20px;
            box-shadow: 0 4px 16px -2px rgba(0, 0, 0, 0.05);
            box-sizing: border-box;
          ">
            <!-- Top Row: Compact Header + Month Tabs -->
            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #f5f5f4;">
              <div style="display: flex; align-items: baseline; gap: 8px;">
                <span style="font-size: 20px; font-weight: 800; color: #ea580c; line-height: 1;">₹${displayPrice.toLocaleString('en-IN')}</span>
                <span style="font-size: 12px; font-weight: 500; color: #78716c;">/ person</span>
                ${displayOrigPrice && displayOrigPrice > displayPrice ? `<span style="font-size: 12.5px; font-weight: 500; color: #a8a29e; text-decoration: line-through;">₹${displayOrigPrice.toLocaleString('en-IN')}</span>` : ''}
                <span style="margin-left: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #a8a29e;">&bull; Select a Batch</span>
              </div>

              ${monthTabsHtml}
            </div>

            <!-- Middle Row: Compact Grid / Scrollable Batch Pills -->
            <div class="bp-batch-scroll bp-batch-grid-md" style="
              display: flex;
              gap: 12px;
              overflow-x: auto;
              scroll-snap-type: x mandatory;
              padding: 4px 2px 10px 2px;
              -webkit-overflow-scrolling: touch;
            ">
              ${pillsHtml}
            </div>

            <!-- Bottom Row: Minimal CTA Strip -->
            <div style="
              display: flex;
              flex-wrap: wrap;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              margin-top: 10px;
              padding-top: 12px;
              border-top: 1px solid #f5f5f4;
            ">
              <div style="font-size: 12px; color: #57534e;">
                <span style="font-weight: 600;">Selected Batch:</span>
                <strong style="color: #1c1917; margin-left: 4px;">${currentSelected.date}</strong>
              </div>

              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <button type="button" id="bp-whatsapp-enquire-btn" style="
                  background-color: #059669;
                  color: #ffffff;
                  font-weight: 600;
                  font-size: 13px;
                  padding: 9px 16px;
                  border-radius: 12px;
                  border: none;
                  cursor: pointer;
                  display: inline-flex;
                  align-items: center;
                  gap: 6px;
                  text-decoration: none;
                  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                  transition: all 0.2s ease;
                ">
                  <svg style="width: 15px; height: 15px; fill: currentColor;" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                  </svg>
                  <span>Enquire via WhatsApp</span>
                </button>

                <button type="button" id="bp-book-now-bar-btn" ${(Number(currentSelected.slots) <= 0) ? 'disabled' : ''} style="
                  background-color: ${(Number(currentSelected.slots) <= 0) ? '#d6d3d1' : '#ea580c'};
                  color: ${(Number(currentSelected.slots) <= 0) ? '#57534e' : '#ffffff'};
                  font-weight: 700;
                  font-size: 13.5px;
                  padding: 9.5px 22px;
                  border-radius: 12px;
                  border: none;
                  cursor: ${(Number(currentSelected.slots) <= 0) ? 'not-allowed' : 'pointer'};
                  display: inline-flex;
                  align-items: center;
                  gap: 6px;
                  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
                  transition: all 0.2s ease;
                ">
                  <span>${(Number(currentSelected.slots) <= 0) ? 'Batch Sold Out' : 'Book Now'}</span>
                  ${(Number(currentSelected.slots) <= 0) ? '' : '<span style="font-size: 14px;">→</span>'}
                </button>
              </div>
            </div>
          </div>
        `;

        // Attach Month tab listeners
        const monthTabs = container.querySelectorAll('.bp-month-tab');
        monthTabs.forEach(tab => {
          tab.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            activeMonth = this.getAttribute('data-month');
            renderSelectorUI();
          });
        });

        // Attach Batch item listeners
        const batchItems = container.querySelectorAll('.bp-batch-item');
        batchItems.forEach(item => {
          item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (this.classList.contains('bp-disabled')) return;
            const bId = this.getAttribute('data-batch-id');
            selectedBatchId = bId;
            renderSelectorUI();
          });
        });

        // Primary Book Now button listener
        const bookBtn = container.querySelector('#bp-book-now-bar-btn');
        if (bookBtn) {
          bookBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const chosen = matchingBatches.find(b => b.id === selectedBatchId) || matchingBatches[0];
            if (!chosen || Number(chosen.slots) <= 0) return;
            if (window.self !== window.top) {
              window.parent.postMessage({
                type: 'OPEN_BOOKING',
                trekId: packageData.id || rawSlug,
                batchDate: chosen.date,
                trekSlug: rawSlug
              }, '*');
            } else {
              window.location.href = `/?trek=${encodeURIComponent(rawSlug)}&book=1&batch=${encodeURIComponent(chosen.id || chosen.date)}`;
            }
          });
        }

        // Secondary WhatsApp Enquire button listener
        const waBtn = container.querySelector('#bp-whatsapp-enquire-btn');
        if (waBtn) {
          waBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const chosen = matchingBatches.find(b => b.id === selectedBatchId) || matchingBatches[0];
            const trekTitle = packageData.title || document.title.split('|')[0].trim();
            const msg = encodeURIComponent(`Hi BOOTpaths! I would like to enquire about the ${trekTitle} trek for the batch ${chosen.date}.`);
            window.open(`https://wa.me/919446102200?text=${msg}`, '_blank', 'noopener,noreferrer');
          });
        }
      }

      renderSelectorUI();
    } catch (err) {
      // Graceful silent fallback
    }
  }

  function injectMobileUxStyles() {
    if (document.getElementById("bp-mobile-ux-styles")) return;
    const style = document.createElement("style");
    style.id = "bp-mobile-ux-styles";
    style.textContent = `
      html, body {
        max-width: 100%;
        overflow-x: clip !important;
        -webkit-text-size-adjust: 100%;
      }
      body {
        padding-bottom: 84px !important;
      }
      footer {
        padding-bottom: calc(84px + env(safe-area-inset-bottom, 0px)) !important;
      }
      section[id], div[id], h2[id], h3[id] {
        scroll-margin-top: 76px !important;
      }
      .hero-overlay {
        pointer-events: none !important;
      }

      /* Overview Collage Floating Pill Badge (prevents rigid circle overflow) */
      .img-stack .img-float {
        width: max-content !important;
        height: auto !important;
        min-width: 120px !important;
        max-width: min(250px, 88%) !important;
        border-radius: 16px !important;
        padding: 12px 20px !important;
        text-align: center !important;
        border: 4px solid #ffffff !important;
        box-shadow: 0 10px 25px -5px rgba(235, 90, 13, 0.42), 0 8px 10px -6px rgba(0, 0, 0, 0.16) !important;
        box-sizing: border-box !important;
        overflow: visible !important;
      }
      .img-stack .img-float span {
        display: block !important;
        font-size: clamp(1.15rem, 2.2vw, 1.45rem) !important;
        font-weight: 800 !important;
        line-height: 1.1 !important;
        white-space: nowrap !important;
      }
      .img-stack .img-float small {
        display: block !important;
        font-size: clamp(10px, 1.1vw, 12px) !important;
        font-weight: 600 !important;
        line-height: 1.25 !important;
        margin-top: 4px !important;
        text-align: center !important;
        white-space: normal !important;
      }

      /* Universal Touch Targets & Tap Safety */
      button, a, [role="button"],
      .nav-cta, .nav-callback-btn, .btn-p, .btn-wa, .btn-g,
      .faq-q, .faq-header, .faq-question, .fqq, [data-faq], .accordion-header, summary,
      .bp-filter-btn, .gl-f, .gl-pill, footer button, footer a {
        touch-action: manipulation !important;
        -webkit-tap-highlight-color: transparent !important;
      }
      .nav-cta, .nav-callback-btn, .btn-p, .btn-wa, .btn-g,
      .faq-q, .faq-header, .faq-question, .fqq, [data-faq], .accordion-header, summary,
      .bp-filter-btn, .gl-f, .gl-pill,
      #navbar .nav-actions a, #navbar .nav-actions button {
        min-height: 44px !important;
        pointer-events: auto !important;
        cursor: pointer;
      }

      /* Universal FAQ Accordion States (handles .faq-item/.faq-card/.fqi & .open/.active) */
      .faq-item, .faq-card, .fqi, [data-faq-item] {
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .faq-item:not(.open):not(.active) .faq-a,
      .faq-item:not(.open):not(.active) .faq-body,
      .faq-card:not(.open):not(.active) .faq-a,
      .faq-card:not(.open):not(.active) .faq-body,
      .fqi:not(.open):not(.active) .fqa {
        display: none;
        max-height: 0;
        overflow: hidden;
      }
      .faq-item.open .faq-a,
      .faq-item.active .faq-a,
      .faq-card.open .faq-a,
      .faq-card.active .faq-a,
      .faq-item.open .faq-body,
      .faq-item.active .faq-body,
      .faq-card.open .faq-body,
      .faq-card.active .faq-body,
      .fqi.open .fqa,
      .fqi.active .fqa {
        display: block !important;
        max-height: 2000px !important;
        padding: 0 22px 20px !important;
        opacity: 1 !important;
        visibility: visible !important;
      }
      .faq-item .faq-arrow, .faq-item .faq-arr, .faq-item .faq-icon,
      .faq-card .faq-arrow, .faq-card .faq-arr, .faq-card .faq-icon,
      .fqi .fqa-arr, .fqi .fqq-arr {
        transition: transform 0.25s ease, color 0.25s ease;
        flex-shrink: 0;
      }
      .faq-item.open .faq-arr, .faq-item.active .faq-arr,
      .faq-card.open .faq-arr, .faq-card.active .faq-arr,
      .faq-item.open .faq-icon, .faq-item.active .faq-icon,
      .faq-card.open .faq-icon, .faq-card.active .faq-icon,
      .faq-card.open .faq-arrow:not([data-faq-plus="1"]),
      .faq-card.active .faq-arrow:not([data-faq-plus="1"]) {
        transform: rotate(180deg);
        color: #ea580c;
      }
      .faq-item.open [data-faq-plus="1"],
      .faq-item.active [data-faq-plus="1"],
      .faq-card.open [data-faq-plus="1"],
      .faq-card.active [data-faq-plus="1"],
      .fqi.open [data-faq-plus="1"],
      .fqi.active [data-faq-plus="1"] {
        transform: rotate(45deg);
        color: #ea580c;
      }

      /* Floating Share & WhatsApp Safe-Area Placement + Stray Bottom-Left Cleanup */
      .float-wa, .float-wa-btn {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      #bootpaths-floating-share {
        bottom: calc(16px + env(safe-area-inset-bottom, 0px)) !important;
        left: 14px !important;
        right: auto !important;
        z-index: 45 !important;
        pointer-events: auto !important;
      }
      .floating-callback {
        position: fixed !important;
        bottom: calc(16px + env(safe-area-inset-bottom, 0px)) !important;
        right: 14px !important;
        left: auto !important;
        z-index: 45 !important;
        display: flex !important;
        align-items: center !important;
        pointer-events: auto !important;
        text-decoration: none !important;
      }
      .floating-callback .floating-inner {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #16a34a;
        color: #ffffff;
        padding: 10px 16px;
        border-radius: 9999px;
        font-size: 12px;
        font-weight: 700;
        box-shadow: 0 8px 24px rgba(22, 163, 74, 0.35);
      }

      @media (max-width: 768px) {
        /* Compact Sticky Navbar & Clearance */
        nav#navbar.navbar, nav.navbar, #navbar {
          padding: 10px 14px !important;
        }
        #navbar .nav-actions {
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
        }
        #navbar .nav-cta {
          padding: 8px 12px !important;
          font-size: 11px !important;
          white-space: nowrap !important;
        }

        /* Compact, Balanced Mobile Hero */
        section#hero.hero, section.hero, #hero {
          min-height: auto !important;
          height: auto !important;
          padding: 88px 16px 28px !important;
          background-size: cover !important;
          background-position: center center !important;
        }
        #hero .hero-bg-img, .hero .hero-bg-img {
          object-fit: cover !important;
          object-position: center center !important;
        }
        #hero .hero-badge, .hero .hero-badge {
          margin-bottom: 12px !important;
        }
        #hero h1, #hero .hero-title, .hero h1, .hero .hero-title {
          font-size: clamp(1.75rem, 6.5vw, 2.5rem) !important;
          line-height: 1.18 !important;
          margin-bottom: 10px !important;
        }
        #hero .hero-sub, .hero .hero-sub {
          font-size: 0.95rem !important;
          line-height: 1.5 !important;
          max-width: 95% !important;
          margin-bottom: 16px !important;
        }

        /* Hero 2x2 Stats Grid */
        #hero .max-w-5xl, .hero .max-w-5xl {
          margin-top: 10px !important;
          margin-bottom: 14px !important;
          padding-left: 0 !important;
          padding-right: 0 !important;
        }
        #hero .grid.grid-cols-2, .hero .grid.grid-cols-2 {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 10px !important;
          padding: 12px !important;
        }
        #hero .grid.grid-cols-2 > *, .hero .grid.grid-cols-2 > * {
          border-top-width: 0 !important;
          border-left-width: 0 !important;
          padding: 6px 4px !important;
          margin: 0 !important;
          gap: 8px !important;
          min-width: 0 !important;
          align-items: flex-start !important;
        }
        #hero .grid.grid-cols-2 > * > :not([hidden]) ~ :not([hidden]),
        .hero .grid.grid-cols-2 > * > :not([hidden]) ~ :not([hidden]) {
          margin-left: 0 !important;
        }
        #hero .grid.grid-cols-2 .shrink-0.rounded-xl,
        .hero .grid.grid-cols-2 .shrink-0.rounded-xl {
          width: 34px !important;
          height: 34px !important;
          padding: 6px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        #hero .grid.grid-cols-2 .shrink-0.rounded-xl svg,
        .hero .grid.grid-cols-2 .shrink-0.rounded-xl svg {
          width: 16px !important;
          height: 16px !important;
        }
        #hero .grid.grid-cols-2 > * > div:not(.shrink-0),
        .hero .grid.grid-cols-2 > * > div:not(.shrink-0) {
          min-width: 0 !important;
          flex: 1 1 auto !important;
        }
        #hero .grid.grid-cols-2 p:nth-child(2),
        #hero .grid.grid-cols-2 span.font-black,
        #hero .grid.grid-cols-2 span.font-bold,
        .hero .grid.grid-cols-2 p:nth-child(2) {
          font-size: 0.875rem !important;
          line-height: 1.25 !important;
          word-break: normal !important;
          overflow-wrap: break-word !important;
        }
        #hero .hero-btns, .hero .hero-btns {
          gap: 10px !important;
          margin-top: 6px !important;
          margin-bottom: 6px !important;
        }
        #hero .hero-btns a, .hero .hero-btns a {
          padding: 10px 16px !important;
        }

        /* Compact Floating Buttons on Mobile */
        #bootpaths-share-btn {
          padding: 8px 14px !important;
          font-size: 11.5px !important;
          min-height: 44px !important;
        }
        .floating-callback {
          padding: 0 !important;
          min-height: 44px !important;
        }
        .floating-callback .floating-inner {
          padding: 8px 14px !important;
          font-size: 11.5px !important;
          min-height: 44px !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function initGlobalFaqAccordion() {
    const TRIGGER_SELECTOR = ".faq-q, .faq-header, .faq-question, .fqq, [data-faq], .accordion-header, summary";
    const ITEM_SELECTOR = ".faq-item, .faq-card, .fqi, [data-faq-item], .accordion-item, details";
    const ANSWER_SELECTOR = ".faq-a, .faq-body, .fqa, .faq-content";
    const ARROW_SELECTOR = ".faq-arrow, .faq-arr, .faq-icon, .fqa-arr, .fqq-arr";

    function syncItemVisuals(item, isOpen) {
      if (!item) return;
      const trigger = item.querySelector(TRIGGER_SELECTOR);
      const answer = item.querySelector(ANSWER_SELECTOR);
      const arrow = item.querySelector(ARROW_SELECTOR);

      if (item.tagName === "DETAILS") {
        item.open = isOpen;
      } else {
        item.classList.toggle("open", isOpen);
        item.classList.toggle("active", isOpen);
      }

      if (trigger) {
        trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      }

      if (answer) {
        if (isOpen) {
          answer.style.display = "block";
          answer.style.maxHeight = "2000px";
        } else {
          answer.style.display = "none";
          answer.style.maxHeight = "0px";
        }
      }

      if (arrow) {
        const txt = (arrow.textContent || "").trim();
        if (txt === "+" || txt === "×" || arrow.getAttribute("data-faq-plus") === "1") {
          arrow.setAttribute("data-faq-plus", "1");
          arrow.textContent = "+";
        }
      }
    }

    function bpToggleFaqItem(triggerEl) {
      if (!triggerEl) return;
      const item = triggerEl.closest(ITEM_SELECTOR) || triggerEl.parentElement;
      if (!item) return;

      const isCurrentlyOpen =
        item.tagName === "DETAILS"
          ? Boolean(item.open)
          : item.classList.contains("open") || item.classList.contains("active");

      const container =
        item.closest(".faq-list, .faq-accordion, .faq-grid, .faq-container, .faq-wrap, #faq") ||
        document;

      const siblings = container.querySelectorAll(ITEM_SELECTOR);
      siblings.forEach(function (sib) {
        if (sib !== item) {
          syncItemVisuals(sib, false);
        }
      });

      syncItemVisuals(item, !isCurrentlyOpen);
    }

    // Normalize existing FAQ triggers and neutralize broken legacy inline handlers
    document.querySelectorAll(TRIGGER_SELECTOR).forEach(function (trigger) {
      trigger.style.cursor = "pointer";
      trigger.style.touchAction = "manipulation";
      if (!trigger.hasAttribute("role") && trigger.tagName !== "BUTTON" && trigger.tagName !== "SUMMARY") {
        trigger.setAttribute("role", "button");
      }
      if (!trigger.hasAttribute("tabindex") && trigger.tagName !== "BUTTON" && trigger.tagName !== "SUMMARY") {
        trigger.setAttribute("tabindex", "0");
      }
      if (trigger.hasAttribute("onclick")) {
        trigger.removeAttribute("onclick");
      }
      const parentItem = trigger.closest(ITEM_SELECTOR);
      if (parentItem) {
        const initOpen = parentItem.classList.contains("open") || parentItem.classList.contains("active") || Boolean(parentItem.open);
        syncItemVisuals(parentItem, initOpen);
      }
    });

    // Replace legacy toggle helpers in case any inline/external script calls them
    window.toggleFaq = bpToggleFaqItem;
    window.tf = bpToggleFaqItem;

    if (window.__bpFaqAccordionBound) return;
    window.__bpFaqAccordionBound = true;

    document.addEventListener("click", function (e) {
      const trigger = e.target && e.target.closest ? e.target.closest(TRIGGER_SELECTOR) : null;
      if (!trigger) return;
      // Only handle FAQ / accordion items cleanly
      const item = trigger.closest(ITEM_SELECTOR);
      if (!item) return;
      if (trigger.tagName === "SUMMARY") {
        e.preventDefault();
      }
      bpToggleFaqItem(trigger);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      const trigger = e.target && e.target.closest ? e.target.closest(TRIGGER_SELECTOR) : null;
      if (!trigger) return;
      const item = trigger.closest(ITEM_SELECTOR);
      if (!item) return;
      e.preventDefault();
      bpToggleFaqItem(trigger);
    });
  }

  function removeStrayFloatingWhatsApp() {
    document.querySelectorAll('.float-wa, .float-wa-btn, a[href*="wa.me"]').forEach(function (el) {
      if (el.closest('nav, header, footer, #hero, section, main, .mobile-bottom-bar, #bp-minimal-batches')) {
        return;
      }
      const isStrayClass = el.classList.contains('float-wa') || el.classList.contains('float-wa-btn');
      const isFloatingCallback = el.classList.contains('floating-callback');
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      const isBottomLeft = rect && rect.left < (window.innerWidth / 2);

      if (isStrayClass || !isFloatingCallback || isBottomLeft) {
        el.remove();
      }
    });
  }

  function ensureFooterWhatsAppPill() {
    const footer = document.querySelector("footer");
    if (!footer || footer.querySelector('a[aria-label="BOOTpaths on WhatsApp"]')) return;
    const fbLink = footer.querySelector('a[aria-label="BOOTpaths on Facebook"], a[href*="facebook.com"]');
    if (!fbLink || !fbLink.parentElement) return;

    const row = fbLink.parentElement;
    row.style.display = "flex";
    row.style.flexWrap = "wrap";
    row.style.gap = "10px";

    const wa = document.createElement("a");
    wa.href = "https://wa.me/919446102200?text=Hi%20BOOTpaths%2C%20I%20would%20like%20to%20know%20more%20about%20your%20treks.";
    wa.target = "_blank";
    wa.rel = "noopener noreferrer";
    wa.setAttribute("aria-label", "BOOTpaths on WhatsApp");
    wa.className = "inline-flex items-center gap-2 px-3.5 py-2 rounded-full hover:opacity-95 hover:-translate-y-0.5 text-white text-xs font-semibold border border-emerald-400/30 shadow-md transition-all";
    wa.style.cssText = "background: #16a34a; color: #ffffff;";
    wa.innerHTML = '<svg class="w-3.5 h-3.5 fill-current" style="width:14px;height:14px;fill:currentColor;" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.7c.974.538 1.95.823 2.791.824h.001c3.182 0 5.769-2.587 5.769-5.768 0-3.181-2.586-5.767-5.771-5.767zm3.376 8.21c-.144.405-.837.774-1.17.824-.312.045-.718.067-2.316-.593-1.805-.747-2.955-2.58-3.044-2.7-.09-.12-1.748-2.327-1.748-4.439 0-2.112 1.107-3.15 1.498-3.57.391-.42.853-.526 1.138-.526.284 0 .568.002.818.014.266.012.622-.101.974.743.363.87 1.242 3.03 1.349 3.249.106.219.178.474.036.755-.143.282-.214.457-.427.707-.213.25-.45.559-.643.75-.213.21-.436.438-.187.865.249.427 1.104 1.82 2.368 2.946 1.626 1.448 2.997 1.897 3.424 2.11.427.213.676.178.925-.107.25-.284 1.066-1.242 1.35-1.668.284-.427.569-.356.96-.213.391.142 2.488 1.173 2.915 1.386.427.213.711.32.818.498.107.178.107 1.032-.037 1.437z"/></svg><span>WhatsApp</span>';
    row.appendChild(wa);
  }

  function injectPolicyLinksAndModal() {
    const defaultCategory = detectTrekPolicyCategory();
    let activeTab = "refunds";
    let activeCat = defaultCategory;

    function buildModalHtml() {
      const catTabs = [
        { id: "kerala", label: "1–2 Day Kerala" },
        { id: "karnataka", label: "Karnataka" },
        { id: "himalayan", label: "Himalayan" },
        { id: "international", label: "International" },
        { id: "special", label: "Special Permit" }
      ];
      const pol = POLICIES[activeCat] || POLICIES.kerala;

      return `
        <div id="bp-policy-dialog" role="dialog" aria-modal="true" style="position:relative;width:100%;max-width:780px;max-height:90vh;background:#F8F8F6;border-radius:20px;border:1px solid #E7E7E4;box-shadow:0 24px 60px rgba(0,0,0,0.45);display:flex;flex-direction:column;overflow:hidden;font-family:'Open Sans',system-ui,-apple-system,sans-serif;color:#1A1A18;">
          <div style="padding:16px 20px;background:#F8F8F6;border-bottom:1px solid #E7E7E4;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#C1571F;">Official Wilderness Protocol</div>
              <div style="font-size:17px;font-weight:800;color:#1A1A18;margin-top:2px;">
                ${activeTab === "terms" ? "Participant Terms of Service" : activeTab === "privacy" ? "Privacy & PII Protection Policy" : "Cancellation & Refund Policy"}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" data-bp-policy-tab="terms" style="min-height:38px;padding:6px 12px;border-radius:10px;border:1px solid #E7E7E4;font-size:12px;font-weight:700;cursor:pointer;background:${activeTab === "terms" ? "#C1571F" : "#FFFFFF"};color:${activeTab === "terms" ? "#FFFFFF" : "#52524E"};">Terms</button>
              <button type="button" data-bp-policy-tab="privacy" style="min-height:38px;padding:6px 12px;border-radius:10px;border:1px solid #E7E7E4;font-size:12px;font-weight:700;cursor:pointer;background:${activeTab === "privacy" ? "#C1571F" : "#FFFFFF"};color:${activeTab === "privacy" ? "#FFFFFF" : "#52524E"};">Privacy</button>
              <button type="button" data-bp-policy-tab="refunds" style="min-height:38px;padding:6px 12px;border-radius:10px;border:1px solid #E7E7E4;font-size:12px;font-weight:700;cursor:pointer;background:${activeTab === "refunds" ? "#C1571F" : "#FFFFFF"};color:${activeTab === "refunds" ? "#FFFFFF" : "#52524E"};">Refunds</button>
              <button type="button" id="bp-policy-close-btn" aria-label="Close Policy Modal" style="min-height:38px;min-width:38px;padding:6px 10px;border-radius:10px;border:1px solid #E7E7E4;background:#FFFFFF;color:#1A1A18;font-size:16px;font-weight:700;cursor:pointer;">✕</button>
            </div>
          </div>

          <div style="flex:1;overflow-y:auto;padding:20px;background:#FFFFFF;font-size:13px;line-height:1.6;color:#52524E;">
            ${activeTab === "terms" ? `
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div style="padding:14px;border-radius:12px;background:#F8F8F6;border:1px solid #E7E7E4;">
                  <strong style="color:#C1571F;text-transform:uppercase;font-size:11px;display:block;margin-bottom:4px;">Inherent Wilderness Risks</strong>
                  Trekking, climbing, and camping organized by BOOTpaths take place in remote terrain with variable weather. Participants confirm physical fitness appropriate to the trek rating and agree to follow all expedition lead safety instructions.
                </div>
                <p><strong style="color:#1A1A18;">1. Medical Fitness & Vitals:</strong> Trekkers must accurately declare cardiac, respiratory, or chronic medical conditions and carry required emergency cover.</p>
                <p><strong style="color:#1A1A18;">2. Authority & Force Majeure:</strong> Mountain leads hold full authority to alter trails or descend for group safety. Weather or government permit closures convert to valid trek credit.</p>
                <p><strong style="color:#1A1A18;">3. Zero-Waste Protocol:</strong> Strict Leave No Trace policy applies across all BOOTpaths expeditions; narcotics and alcohol are strictly banned.</p>
              </div>
            ` : activeTab === "privacy" ? `
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div style="padding:14px;border-radius:12px;background:#F8F8F6;border:1px solid #E7E7E4;">
                  <strong style="color:#047857;text-transform:uppercase;font-size:11px;display:block;margin-bottom:4px;">Strict PII Masking Active</strong>
                  Government ID numbers (Aadhaar, Passport, Driving Licence) are masked (e.g. <code>XXXX-XXXX-1234</code>) in browser and dashboard views, while full official details are used strictly for Forest Department check-post permits.
                </div>
                <p><strong style="color:#1A1A18;">1. Information Collected:</strong> Participant name, DOB, emergency phone, dietary preferences, health assessment, and Govt ID for trail permits.</p>
                <p><strong style="color:#1A1A18;">2. Payment & Transport Security:</strong> Checkout operates over HTTPS and PCI-DSS certified Razorpay gateways. Contact <a href="mailto:support@bootpaths.com" style="color:#C1571F;font-weight:700;">support@bootpaths.com</a> for data requests.</p>
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:18px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#1A1A18;margin-bottom:8px;">Select Regional Category (5-Tier Framework):</div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    ${catTabs.map(c => `
                      <button type="button" data-bp-cat-tab="${c.id}" style="min-height:40px;padding:7px 14px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid ${activeCat === c.id ? "#1A1A18" : "#E7E7E4"};background:${activeCat === c.id ? "#1A1A18" : "#F8F8F6"};color:${activeCat === c.id ? "#FFFFFF" : "#52524E"};">${c.label}</button>
                    `).join("")}
                  </div>
                </div>

                <div style="border-radius:14px;border:1px solid #E7E7E4;overflow:hidden;">
                  <div style="padding:14px 18px;background:#1C1917;color:#FFFFFF;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#FB923C;">${pol.badge}</div>
                    <div style="font-size:15px;font-weight:800;margin-top:2px;">${pol.title}</div>
                  </div>
                  <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
                    ${pol.note ? `<div style="padding:10px 12px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;font-size:12px;font-weight:600;">⚠️ ${pol.note}</div>` : ""}
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;">
                      ${pol.slabs.map(s => `
                        <div style="padding:12px;border-radius:10px;background:#F8F8F6;border:1px solid #E7E7E4;">
                          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#78716C;">${s.window}</div>
                          <div style="font-size:12.5px;font-weight:800;color:#1C1917;margin-top:4px;">${s.refund}</div>
                        </div>
                      `).join("")}
                    </div>
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
                  <div style="padding:14px;border-radius:12px;background:#FFF7ED;border:1px solid #FED7AA;">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#C2410C;margin-bottom:6px;">💳 BOOTpaths Wallet Money Policy (+50% Value)</div>
                    <ul style="margin:0;padding-left:18px;font-size:12px;color:#44403C;">
                      <li>Refund carry-forwards receive <strong>50% additional value</strong> as wallet credit.</li>
                      <li><strong>Validity:</strong> 12 months from the cancelled trek date.</li>
                      <li><strong>Usable For:</strong> Not redeemable for cash; usable for future treks for self and immediate family (Parents / Children / Spouse).</li>
                    </ul>
                  </div>
                  <div style="padding:14px;border-radius:12px;background:#F8F8F6;border:1px solid #E7E7E4;">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#292524;margin-bottom:6px;">🔄 Participant Replacement Policy</div>
                    <ul style="margin:0;padding-left:18px;font-size:12px;color:#44403C;">
                      <li><strong>30+ days before trek:</strong> 100% free replacement.</li>
                      <li><strong>15+ days (1–2 Day Treks):</strong> 10% transfer charge.</li>
                      <li><strong>15+ days (Himalayan Treks):</strong> 25% transfer charge.</li>
                    </ul>
                  </div>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    }

    function ensurePolicyModal() {
      let overlay = document.getElementById("bp-policy-modal");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "bp-policy-modal";
        overlay.style.cssText = "position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.72);backdrop-filter:blur(4px);padding:16px;";
        overlay.addEventListener("click", function (e) {
          if (e.target === overlay || (e.target && e.target.id === "bp-policy-close-btn")) {
            closePolicyModal();
            return;
          }
          const pTab = e.target && e.target.closest ? e.target.closest("[data-bp-policy-tab]") : null;
          if (pTab) {
            activeTab = pTab.getAttribute("data-bp-policy-tab") || "refunds";
            overlay.innerHTML = buildModalHtml();
            return;
          }
          const cTab = e.target && e.target.closest ? e.target.closest("[data-bp-cat-tab]") : null;
          if (cTab) {
            activeCat = cTab.getAttribute("data-bp-cat-tab") || defaultCategory;
            overlay.innerHTML = buildModalHtml();
          }
        });
        document.body.appendChild(overlay);
      }
      return overlay;
    }

    function closePolicyModal() {
      const overlay = document.getElementById("bp-policy-modal");
      if (overlay) {
        overlay.style.display = "none";
      }
      document.body.style.overflow = "";
    }

    function openBootpathsPolicy(tab) {
      const normalized = tab === "terms" || tab === "privacy" ? tab : "refunds";
      activeTab = normalized;
      activeCat = detectTrekPolicyCategory();

      if (window.self !== window.top) {
        try {
          window.parent.postMessage({
            type: "OPEN_POLICY",
            tab: normalized,
            category: activeCat
          }, "*");
          return;
        } catch (err) {}
      }

      const overlay = ensurePolicyModal();
      overlay.innerHTML = buildModalHtml();
      overlay.style.display = "flex";
      document.body.style.overflow = "hidden";
    }

    if (!window.__bpPolicyEscBound) {
      window.__bpPolicyEscBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closePolicyModal();
      });
    }

    window.openBootpathsPolicy = openBootpathsPolicy;

    // Footer Legal Policy Bar (Terms of Service · Privacy Policy · Cancellation & Refund Policy)
    const footer = document.querySelector("footer");
    if (footer && !footer.querySelector("#bp-footer-policy-links")) {
      const bar = document.createElement("div");
      bar.id = "bp-footer-policy-links";
      bar.style.cssText = "max-width:80rem;margin:16px auto 0;padding-top:14px;border-top:1px solid rgba(255,255,255,0.08);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px;font-size:12px;";
      bar.innerHTML = `
        <button type="button" data-bp-open-policy="terms" style="background:transparent;border:none;color:#d6d3d1;cursor:pointer;font-size:12px;font-weight:600;text-decoration:underline;min-height:44px;padding:4px 6px;">Terms of Service</button>
        <span style="color:#57534e;">•</span>
        <button type="button" data-bp-open-policy="privacy" style="background:transparent;border:none;color:#d6d3d1;cursor:pointer;font-size:12px;font-weight:600;text-decoration:underline;min-height:44px;padding:4px 6px;">Privacy Policy</button>
        <span style="color:#57534e;">•</span>
        <button type="button" data-bp-open-policy="refunds" style="background:transparent;border:none;color:#fb923c;cursor:pointer;font-size:12px;font-weight:700;text-decoration:underline;min-height:44px;padding:4px 6px;">Cancellation &amp; Refund Policy</button>
      `;
      footer.appendChild(bar);
    }

    // Inline "View Cancellation & Refund Policy" link inside FAQ / Inclusions
    ["inclusions", "faq"].forEach(function (secId) {
      const sec = document.getElementById(secId);
      if (!sec || sec.querySelector("[data-bp-inline-policy-link]")) return;
      const host = sec.querySelector(".container") || sec;
      const wrap = document.createElement("div");
      wrap.setAttribute("data-bp-inline-policy-link", "1");
      wrap.style.cssText = "margin-top:20px;text-align:center;";
      wrap.innerHTML = `<button type="button" data-bp-open-policy="refunds" style="display:inline-flex;align-items:center;gap:6px;padding:10px 18px;min-height:44px;border-radius:9999px;background:#FFF7ED;border:1px solid #FDBA74;color:#C2410C;font-size:12.5px;font-weight:700;cursor:pointer;touch-action:manipulation;">View Cancellation &amp; Refund Policy →</button>`;
      host.appendChild(wrap);
    });

    if (!window.__bpPolicyClickBound) {
      window.__bpPolicyClickBound = true;
      document.addEventListener("click", function (e) {
        const trigger = e.target && e.target.closest ? e.target.closest("[data-bp-open-policy]") : null;
        if (!trigger) return;
        e.preventDefault();
        openBootpathsPolicy(trigger.getAttribute("data-bp-open-policy") || "refunds");
      });
    }
  }

  function ensureRootFavicon() {
    const head = document.head || document.getElementsByTagName("head")[0];
    if (!head) return;

    const existingIcons = Array.from(head.querySelectorAll('link[rel*="icon"]'));
    let hasValidRootIcon = false;
    let hasAppleTouchIcon = false;

    existingIcons.forEach(function (linkEl) {
      const href = (linkEl.getAttribute("href") || "").trim();
      const rel = (linkEl.getAttribute("rel") || "").toLowerCase();
      const isAbsoluteOrRoot = href.startsWith("/") || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("data:");
      if (!href || !isAbsoluteOrRoot) {
        linkEl.parentNode.removeChild(linkEl);
        return;
      }
      if (href === "/logo.png") {
        if (rel.includes("apple-touch-icon")) hasAppleTouchIcon = true;
        else if (rel.includes("icon")) hasValidRootIcon = true;
      }
    });

    if (!hasValidRootIcon) {
      [
        { rel: "icon", type: "image/png", sizes: "192x192", href: "/logo.png" },
        { rel: "icon", type: "image/png", sizes: "48x48", href: "/logo.png" },
        { rel: "shortcut icon", href: "/logo.png" }
      ].forEach(function (attrs) {
        const el = document.createElement("link");
        Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
        head.appendChild(el);
      });
    }

    if (!hasAppleTouchIcon) {
      const appleEl = document.createElement("link");
      appleEl.setAttribute("rel", "apple-touch-icon");
      appleEl.setAttribute("sizes", "180x180");
      appleEl.setAttribute("href", "/logo.png");
      head.appendChild(appleEl);
    }
  }

  ensureRootFavicon();

  function init() {
    ensureRootFavicon();
    injectMobileUxStyles();
    removeStrayFloatingWhatsApp();
    ensureFooterWhatsAppPill();
    initGlobalFaqAccordion();
    renderPolicySection();
    injectPolicyLinksAndModal();
    renderFloatingSharePill();
    syncLiveBatches();
  }

  window.bpRefreshTemplateModules = function (slug, title, policyAttr) {
    try {
      if (policyAttr) {
        document.body.setAttribute("data-policy", policyAttr);
      }
      const stalePolicy = document.getElementById("cancellation-policy");
      if (stalePolicy && stalePolicy.parentNode) stalePolicy.parentNode.removeChild(stalePolicy);
      const staleStories = document.getElementById("bp-trekker-stories-section");
      if (staleStories && staleStories.parentNode) staleStories.parentNode.removeChild(staleStories);
      initGlobalFaqAccordion();
      renderPolicySection();
      injectPolicyLinksAndModal();
      injectTrekkerStories({ id: slug, title: title }, slug);
    } catch (e) {
      // Safe fallback
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
