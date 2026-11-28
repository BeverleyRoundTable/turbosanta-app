/* ==========================================================================
   TurboSanta V2 — Ground-Up Public Sleigh Runtime
   Zero-Iframe-Soup Interactive GPX Radar, 0ms Street Search, Adaptive Impact
   ========================================================================== */
(function () {
  'use strict';

  const API_ORIGIN = 'https://turbosanta-api.beverley247.workers.dev';
  const DEFAULT_RICH_TABLE = 'stockton';

  function isGiftAidEnabled(tbl = state.payload?.table) {
    if (!tbl) return false;
    const val = tbl.enable_gift_aid;
    return val === true || val === 1 || val === '1' || val === 'true';
  }

  function isGrantNominationsEnabled(tbl = state.payload?.table) {
    if (!tbl) return true;
    const val = tbl.enable_grant_nominations;
    if (val === false || val === 0 || val === '0' || val === 'false') return false;
    return true;
  }

  function isVolunteerCrewEnabled(tbl = state.payload?.table) {
    if (!tbl) return true;
    const val = tbl.enable_volunteer_crew;
    if (val === false || val === 0 || val === '0' || val === 'false') return false;
    return true;
  }

  function isMemoryBookEnabled(tbl = state.payload?.table) {
    if (!tbl) return true;
    const val = tbl.enable_memory_book;
    if (val === false || val === 0 || val === '0' || val === 'false') return false;
    return true;
  }

  function hasDonationLink(tbl = state.payload?.table) {
    if (!tbl) return false;
    const url = tbl.donate_url || tbl.justgiving_url || '';
    return Boolean(url && String(url).trim() && String(url).trim() !== '#' && String(url).trim().toLowerCase() !== 'none');
  }

  function isManagedGiftAidPlatform(url) {
    if (!url || typeof url !== 'string') return false;
    return /justgiving\.com|paypal\.com|paypal\.me|enthuse\.com|charitycheckout\.co\.uk|crowdfunder\.co\.uk|wonderful\.org|gofundme\.com/i.test(url);
  }

  const PUBLIC_FEATURE_CATALOG = {
    bingo: {
      id: 'bingo',
      anchorId: 'bingo',
      navLabel: 'Bingo',
      badge: 'Interactive Family Game',
      title: 'CHRISTMAS',
      titleHighlight: 'BINGO',
      description: 'Play along with interactive digital Christmas Bingo while you wait for Santa to visit your street!',
      embedSrc: slug => `/bingo.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/bingo.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Play Bingo Full-Screen',
      height: 720,
      maxWidth: 900
    },
    colouring: {
      id: 'colouring',
      anchorId: 'colouring',
      navLabel: 'Colouring',
      badge: 'Printable Lapland Studio',
      title: 'FESTIVE',
      titleHighlight: 'COLOURING BOOK',
      description: "Personalise and print free Santa Sleigh colouring sheets at home on A4 paper! Add your child's name and share their artwork with our sleigh volunteers!",
      embedSrc: slug => `/colouring_page.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/colouring_page.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Colouring Studio Full-Screen',
      height: 800,
      maxWidth: 1000
    },
    countdown: {
      id: 'countdown',
      anchorId: 'countdown',
      navLabel: 'Countdown',
      badge: 'Lapland Departure Clock',
      title: 'CHRISTMAS EVE',
      titleHighlight: 'COUNTDOWN',
      description: "Watch the live countdown tick away to Santa's big departure from Lapland on Christmas Eve!",
      embedSrc: slug => `/countdown.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/countdown.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'View Countdown Full-Screen',
      height: 420,
      maxWidth: 840
    },
    door_hanger: {
      id: 'door_hanger',
      anchorId: 'door-hanger',
      navLabel: 'Door Hanger',
      badge: 'Printable Sleigh Alert',
      title: 'OFFICIAL',
      titleHighlight: 'DOOR HANGER',
      description: 'Customise and print festive Santa Sleigh door hangers for your front door with live tracking QR code so Santa knows to stop!',
      embedSrc: slug => `/door_hanger.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/door_hanger.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Door Hanger Full-Screen',
      height: 740,
      maxWidth: 840
    },
    elf_cam: {
      id: 'elf_cam',
      anchorId: 'elf-cam',
      navLabel: 'Elf Cam',
      badge: 'Live from Lapland Workshop',
      title: 'LAPLAND',
      titleHighlight: 'ELF CAM',
      description: "Tune in directly to Santa's Workshop in Lapland! See elf packing status, current Rovaniemi weather, and live sleigh camera telemetry.",
      embedSrc: slug => `/elf_cam.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/elf_cam.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Elf Cam Full-Screen',
      height: 680,
      maxWidth: 840
    },
    game: {
      id: 'game',
      anchorId: 'game',
      navLabel: '3D Game',
      badge: 'Interactive 3D Sleigh Arcade',
      title: 'TURBOSANTA:',
      titleHighlight: 'ROOFTOP RUSH 3D',
      description: 'Pilot Santa & Rudolph over 3D moonlit streets! Aim presents down glowing chimneys, dodge aerials, and unlock sleigh upgrades.',
      embedSrc: slug => `/game.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => (typeof window !== 'undefined' && window.location.hostname.includes('roundtablesantasleigh.co.uk')) ? `https://${encodeURIComponent(slug)}.roundtablesantasleigh.co.uk/game` : `/game.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Play 3D Game Full-Screen',
      height: 680,
      maxWidth: 1000
    },
    letter: {
      id: 'letter',
      anchorId: 'letter',
      navLabel: 'Letter to Santa',
      badge: 'Official Lapland Post',
      title: 'LETTER TO',
      titleHighlight: 'SANTA',
      description: 'Children can write their Christmas wish list on official Round Table festive stationery and print it out to send directly to Lapland!',
      embedSrc: slug => `/letter.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/letter.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Write Letter Full-Screen',
      height: 760,
      maxWidth: 900
    },
    magic_mailbox: {
      id: 'magic_mailbox',
      anchorId: 'magic-mailbox',
      navLabel: 'Magic Mailbox',
      badge: 'Direct Audio Line to Santa',
      title: 'MAGIC LAPLAND',
      titleHighlight: 'MAILBOX',
      description: "Record and post your digital voice messages and festive questions directly to Santa's elves in Lapland.",
      embedSrc: slug => `/magic_mailbox.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => (typeof window !== 'undefined' && window.location.hostname.includes('roundtablesantasleigh.co.uk')) ? `https://${encodeURIComponent(slug)}.roundtablesantasleigh.co.uk/magic_mailbox` : `/magic_mailbox.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Magic Mailbox Full-Screen',
      height: 700,
      maxWidth: 840,
      allowMicrophone: true
    },
    nice_list: {
      id: 'nice_list',
      anchorId: 'nice-list',
      navLabel: 'Nice List',
      badge: 'Lapland Certified',
      title: 'OFFICIAL',
      titleHighlight: 'NICE LIST CERTIFICATE',
      description: "Customise and print an official Lapland certificate certifying that your child has officially made Santa's Good List this Christmas.",
      embedSrc: slug => `/nice_list.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/nice_list.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Generate Certificate Full-Screen',
      height: 740,
      maxWidth: 900
    },
    adopt_reindeer: {
      id: 'adopt_reindeer',
      anchorId: 'adopt-reindeer',
      navLabel: 'Adopt Reindeer',
      badge: 'Official Sleigh Keeper',
      title: 'ADOPT A',
      titleHighlight: 'SLEIGH REINDEER',
      description: "Adopt one of Santa's flying reindeer, choose your keeper name, and print your official Round Table adoption certificate!",
      embedSrc: slug => `/adopt_reindeer.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/adopt_reindeer.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Adopt a Reindeer Full-Screen',
      height: 740,
      maxWidth: 900
    },
    santa_bot: {
      id: 'santa_bot',
      anchorId: 'santa-bot',
      navLabel: 'Talk to Santa',
      badge: 'Lapland Live AI Hotline',
      title: 'TALK TO',
      titleHighlight: 'SANTA',
      description: "Children and families can message Santa directly in Lapland! Ask when he is visiting your street, how Rudolph is doing, or hear a jolly festive story.",
      embedSrc: slug => `/santa_bot.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: null,
      fullscreenLabel: '',
      height: 480,
      maxWidth: 400,
      allowMicrophone: true
    },
    santa_chat: {
      id: 'santa_chat',
      anchorId: 'santa-chat',
      navLabel: 'Talk to Santa',
      badge: 'Live Audio Connection to Lapland',
      title: 'TALK TO',
      titleHighlight: 'SANTA LIVE',
      description: 'Children and families can speak directly with Santa in Lapland on the live festive telephone hotline!',
      embedSrc: slug => {
        const origin = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? location.origin : 'https://roundtablesantasleigh.co.uk';
        return `${origin}/santa_chat.html?table=${encodeURIComponent(slug)}`;
      },
      fullscreenSrc: null,
      fullscreenLabel: '',
      height: 480,
      maxWidth: 400,
      allowMicrophone: true
    },
    santa_frame: {
      id: 'santa_frame',
      anchorId: 'santa-frame',
      navLabel: 'Santa Visited',
      badge: 'Memory Photo Stamper',
      title: 'SANTA VISITED',
      titleHighlight: 'PHOTO FRAME',
      description: 'Upload a festive family photo to stamp it with our official Santa Visited commemorative frame and date stamp.',
      embedSrc: slug => `/santa_frame.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/santa_frame.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Photo Frame Full-Screen',
      height: 720,
      maxWidth: 840
    },
    santa_studio: {
      id: 'santa_studio',
      anchorId: 'santa-studio',
      navLabel: 'Santa Studio',
      badge: 'Workshop Voice Booth',
      title: 'SANTA',
      titleHighlight: 'AUDIO STUDIO',
      description: 'Festive voice recording and reply booth for volunteers and families to exchange holiday cheer.',
      embedSrc: slug => `/santa_studio.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/santa_studio.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Audio Studio Full-Screen',
      height: 740,
      maxWidth: 840,
      allowMicrophone: true
    },
    snowman: {
      id: 'snowman',
      anchorId: 'snowman-builder',
      navLabel: 'Snowman Maker',
      badge: 'Interactive Winter Builder',
      title: 'SNOWMAN',
      titleHighlight: 'CREATOR STUDIO',
      description: 'Customise and build your own snowman with hats, scarves, jumpers, and mittens to download and share with family!',
      embedSrc: slug => `/snowman.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/snowman.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Open Snowman Maker Full-Screen',
      height: 720,
      maxWidth: 900
    },
    spot_santa: {
      id: 'spot_santa',
      anchorId: 'spot-santa',
      navLabel: 'Spot Santa',
      badge: 'Community Sightings',
      title: 'SPOT',
      titleHighlight: 'SANTA SIGHTINGS',
      description: 'Snap a photo of Santa passing down your street and pin your sighting to our community map!',
      embedSrc: slug => `/spot_santa_form.html?table=${encodeURIComponent(slug)}`,
      fullscreenSrc: slug => `/spot_santa_form.html?table=${encodeURIComponent(slug)}`,
      fullscreenLabel: 'Submit Sighting Full-Screen',
      height: 700,
      maxWidth: 600
    }
  };
  PUBLIC_FEATURE_CATALOG.santa_studio = PUBLIC_FEATURE_CATALOG.santa_bot;

  // --- Application State ---
  const state = {
    slug: resolveInitialSlug(),
    simMode: 'auto', // 'auto' | 'live' | 'rain'
    payload: null,
    routes: [],
    streetsByRoute: new Map(), // routeId -> [streetName]
    allStreetRecords: [],      // [{ street, route, lat, lng }]
    selectedRouteId: null,
    activeMapTab: 'streets',
    userPickedMapTab: false,
    nextUpcomingRouteId: null,
    expandedRouteStreets: new Set(),
    arrivedStopKeys: new Set(),
    routeFilterTab: 'upcoming',
    routeFilterQuery: '',
    selectedTierAmount: 5,
    alertCoords: null,
    countdownTimer: null,
    cheerMessages: [],
    cheerIndex: 0,
    audioEl: null,
    isMusicPlaying: false
  };

  function resolveInitialSlug() {
    const rawSearch = window.location.search || '';
    const m = /[?&]table=([^&#]+)/i.exec(rawSearch);
    if (m && m[1]) {
      return decodeURIComponent(m[1]).trim().toLowerCase();
    }
    const host = (window.location.hostname || '').toLowerCase();
    if (host.endsWith('.roundtablesantasleigh.co.uk')) {
      const sub = host.replace('.roundtablesantasleigh.co.uk', '').split('.')[0];
      if (sub && !['www', 'admin', 'national', 'turbosanta', 'santa', 'demo'].includes(sub)) {
        return sub;
      }
    }
    if (window.__sleighTableSlug && window.__sleighTableSlug !== 'national') {
      return String(window.__sleighTableSlug).toLowerCase();
    }
    return DEFAULT_RICH_TABLE;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    if (!u) return '';
    const s = String(u).trim();
    if (s.startsWith('data:image/') || s.startsWith('blob:') || s.startsWith('/')) return s;
    try {
      const x = new URL(s, location.href);
      return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : '';
    } catch (e) { return ''; }
  }

  function parseHexRgb(v) {
    if (typeof v !== 'string') return null;
    const hex = /^#([0-9a-f]{3,8})$/i.exec(v.trim());
    if (!hex) return null;
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
    if (h.length < 6) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function readableTextOn(rgb) {
    if (!rgb) return '#090a0d';
    const lin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const L = 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
    return ((L + 0.05) / 0.05) >= (1.05 / (L + 0.05)) ? '#090a0d' : '#ffffff';
  }

  function applyBrandTheme(table) {
    const root = document.documentElement;
    const pRgb = parseHexRgb(table.primary_color) || [251, 175, 51];
    const aRgb = parseHexRgb(table.accent_color) || [211, 28, 28];
    const primaryHex = parseHexRgb(table.primary_color) ? table.primary_color.trim() : '#FBAF33';
    const accentHex = parseHexRgb(table.accent_color) ? table.accent_color.trim() : '#D31C1C';

    root.style.setProperty('--primary', primaryHex);
    root.style.setProperty('--primary-rgb', pRgb.join(', '));
    root.style.setProperty('--on-primary', readableTextOn(pRgb));
    root.style.setProperty('--accent', accentHex);
    root.style.setProperty('--accent-rgb', aRgb.join(', '));

    let customStyle = document.getElementById('v2-tenant-custom-css');
    if (table.custom_css && String(table.custom_css).trim()) {
      if (!customStyle) {
        customStyle = document.createElement('style');
        customStyle.id = 'v2-tenant-custom-css';
        document.head.appendChild(customStyle);
      }
      const sanitizedCss = String(table.custom_css)
        .replace(/<[^>]*>/g, '')
        .replace(/expression\s*\(|javascript:|@import\b/gi, '');
      customStyle.textContent = sanitizedCss;
    } else if (customStyle) {
      customStyle.remove();
    }
  }

  function extractTownName(table, slug) {
    if (table?.town_alias && typeof table.town_alias === 'string' && table.town_alias.trim() && !/^(?:https?:\/\/|www\.)/i.test(table.town_alias.trim())) {
      return table.town_alias.trim();
    }
    const raw = table?.sleigh_display_name || table?.name || slug || 'Community';
    let cleaned = raw
      .replace(/round\s*table/gi, '')
      .replace(/santa'?s?\s*sleigh/gi, '')
      .replace(/\b\d+\b/g, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (!cleaned) cleaned = String(slug || 'Community');

    const overrides = {
      'knowleanddorridge': 'Knowle and Dorridge',
      'knowle-and-dorridge': 'Knowle and Dorridge',
      'knowle-dorridge': 'Knowle and Dorridge',
      'isleofwight': 'Isle of Wight',
      'meltonmowbray': 'Melton Mowbray',
      'mold': 'Mold and Buckley',
      'moldandbuckley': 'Mold and Buckley',
      'northwirral': 'North Wirral',
      'north-wirral': 'North Wirral'
    };
    const lowerKey = cleaned.toLowerCase().replace(/[-_\s]+/g, '');
    if (overrides[lowerKey]) return overrides[lowerKey];

    // Generic 'and' detector: splits compound words containing 'and' e.g. knowleanddorridge -> Knowle and Dorridge
    cleaned = cleaned.replace(/([a-z]{2,})and([a-z]{2,})/gi, (match, p1, p2) => {
      const w1 = p1.charAt(0).toUpperCase() + p1.slice(1).toLowerCase();
      const w2 = p2.charAt(0).toUpperCase() + p2.slice(1).toLowerCase();
      return `${w1} and ${w2}`;
    });

    return cleaned
      .split(/[-_\s]+/)
      .filter(Boolean)
      .map((w, idx) => (idx > 0 && w.toLowerCase() === 'and') ? 'and' : (w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
      .join(' ') || 'Community';
  }

  function parseLocalRouteDate(dateStr) {
    if (!dateStr) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr).trim());
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  }

  function todayMidnight() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseClockMinutes(hm, fallbackMin = 18 * 60) {
    const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return fallbackMin;
    const hh = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (isNaN(hh) || isNaN(mm)) return fallbackMin;
    return Math.max(0, Math.min(23 * 60 + 59, hh * 60 + mm));
  }

  function getLiveRouteId() {
    const ls = state.payload?.live_sleigh;
    if (ls?.is_fresh) {
      return ls.route_id || ls.active_route_id || state.payload?.table?.active_route_id || null;
    }
    return ls?.active_route_id || state.payload?.table?.active_route_id || null;
  }

  function isRoutePostponed(route, idx) {
    if (state.simMode === 'rain' && idx === 0) return true;
    const st = String(route.status_override || route.status || '').toLowerCase();
    return st.includes('postponed') || st.includes('cancelled') || st.includes('canceled') || st.includes('rain');
  }

  function isRouteLive(route, idx) {
    if (state.simMode === 'live' && idx === 0) return true;
    if (state.simMode === 'rain' && idx === 0) return false;
    if (isRoutePostponed(route, idx)) return false;
    const st = String(route.status_override || route.status || '').trim().toLowerCase();
    if (st.includes('completed') || st.includes('finished') || st.includes('ended')) return false;
    if (st === 'in progress' || st === 'live' || st === 'active') return true;
    if (state.payload?.live_sleigh?.is_fresh) {
      const liveRouteId = getLiveRouteId();
      if (liveRouteId) {
        return String(route.id) === String(liveRouteId);
      }
      if (isRouteToday(route)) {
        const nowMs = Date.now();
        const openToday = state.routes
          .map((r, i) => ({ r, i, sMin: parseClockMinutes(r.start_time, 18 * 60) }))
          .filter(x => isRouteToday(x.r) && !isRoutePostponed(x.r, x.i) && !/completed|finished|ended/i.test(String(x.r.status_override || x.r.status || '')))
          .sort((a, b) => a.sMin - b.sMin || a.i - b.i);
        const bestToday = openToday.find((x, j) => {
          const cutoff = getRouteEndTimestamp(x.r, j < openToday.length - 1);
          return !cutoff || nowMs <= cutoff;
        }) || openToday[openToday.length - 1];
        return Boolean(bestToday && String(bestToday.r.id) === String(route.id));
      }
    }
    return false;
  }

  function isRouteToday(route) {
    const d = parseLocalRouteDate(route.date);
    if (!d) return false;
    const t = todayMidnight();
    return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
  }

  function getRouteEndTimestamp(route, hasLaterToday = false) {
    const d = parseLocalRouteDate(route.date);
    if (!d) return null;
    const endTimeStr = String(route.end_time || '').trim();
    let eh = 21, em = 0;
    if (endTimeStr.includes(':')) {
      const parts = endTimeStr.split(':').map(n => parseInt(n, 10));
      if (!isNaN(parts[0])) eh = parts[0];
      if (!isNaN(parts[1])) em = parts[1];
    }
    const endDt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em, 0);
    // When another route follows later on the same day, hand off right at scheduled end_time;
    // otherwise keep the 45-minute grace period after scheduled finish.
    return endDt.getTime() + (hasLaterToday ? 0 : (45 * 60 * 1000));
  }

  function isRouteCompleted(route, idx) {
    if (isRouteLive(route, idx) || isRoutePostponed(route, idx)) return false;
    const st = String(route.status_override || route.status || '').toLowerCase();
    if (st.includes('completed') || st.includes('finished') || st.includes('ended')) return true;
    const d = parseLocalRouteDate(route.date);
    if (!d) return false;

    // Past calendar day -> always completed
    if (d.getTime() < todayMidnight().getTime()) return true;

    // Today's route: check if a later open route today exists or if live telemetry moved onto a later route
    if (isRouteToday(route)) {
      const myStart = parseClockMinutes(route.start_time, 18 * 60);
      const liveId = getLiveRouteId();
      if (state.payload?.live_sleigh?.is_fresh && liveId && String(liveId) !== String(route.id)) {
        const liveR = state.routes.find(x => String(x.id) === String(liveId));
        if (liveR && isRouteToday(liveR) && parseClockMinutes(liveR.start_time, 18 * 60) >= myStart) {
          return true;
        }
      }
      const hasLaterToday = state.routes.some((other, oIdx) => {
        if (oIdx === idx || !other || !isRouteToday(other) || isRoutePostponed(other, oIdx)) return false;
        const oSt = String(other.status_override || other.status || '').toLowerCase();
        if (oSt.includes('completed') || oSt.includes('finished') || oSt.includes('ended')) return false;
        const oStart = parseClockMinutes(other.start_time, 18 * 60);
        return oStart > myStart || (oStart === myStart && oIdx > idx);
      });
      const graceEnd = getRouteEndTimestamp(route, hasLaterToday);
      if (graceEnd && Date.now() > graceEnd) {
        return true;
      }
    }

    return false;
  }

  function isCharityPartner(entity) {
    if (!entity) return false;
    if (entity.type === 'charity') return true;
    if (entity.is_charity === true || entity.isCharity === true) return true;
    const text = `${entity.name || entity.sponsor_name || ''} ${entity.role || entity.tagline || ''} ${entity.description || entity.desc || ''}`.toLowerCase();
    const charityRegex = /\b(charity|charities|charitable|foodbank|food\s*bank|larder|pantry|hospice|foundation|trust|good\s*cause|cause|beneficiary|appeal|rescue|air\s*ambulance|cic|cio|shelter|mind|autism|cancer|macmillan|mcmillan|marie\s*curie|rspca|rnli|barnardo|barnardos|nspcc|samaritans|age\s*uk|red\s*cross|salvation\s*army|scouts|guides|brownies|cadets|rotary|round\s*table\s*trust)\b/i;
    return charityRegex.test(text);
  }

  function getRouteSponsors(route) {
    if (!route) return [];
    const list = [];
    const sanitizeLogo = (l) => {
      if (!l || typeof l !== 'string') return '';
      const c = l.trim();
      return c.startsWith('blob:') ? '' : c;
    };
    const normType = (t, entity) => {
      const s = String(t || '').toLowerCase().trim();
      if (s === 'charity') return 'charity';
      if (s === 'sponsor') return 'sponsor';
      return isCharityPartner(entity) ? 'charity' : 'sponsor';
    };

    const sortCharitiesFirst = (arr) => {
      return arr.sort((a, b) => {
        const aIs = (a.type === 'charity' || isCharityPartner(a)) ? 1 : 0;
        const bIs = (b.type === 'charity' || isCharityPartner(b)) ? 1 : 0;
        return bIs - aIs;
      });
    };

    if (Array.isArray(route.sponsors) && route.sponsors.length > 0) {
      route.sponsors.forEach(s => {
        if (s && (s.name || s.sponsor_name || s.logo_url || s.sponsor_logo || s.sponsor_logo_url)) {
          const l = sanitizeLogo(s.logo_url) || sanitizeLogo(s.sponsor_logo_url) || sanitizeLogo(s.sponsor_logo) || '';
          const item = {
            name: (s.name || s.sponsor_name || 'Route Partner').trim(),
            logo: l,
            url: (s.link || s.sponsor_link || s.url || '').trim(),
            description: (s.description || s.sponsor_description || '').trim()
          };
          list.push({
            type: normType(s.type, { ...item, ...s }),
            ...item
          });
        }
      });
      if (list.length > 0) return sortCharitiesFirst(list);
    }
    if (route.sponsors_json) {
      try {
        const parsed = typeof route.sponsors_json === 'string' ? JSON.parse(route.sponsors_json) : route.sponsors_json;
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsed.forEach(s => {
            if (s && (s.name || s.sponsor_name || s.logo_url || s.sponsor_logo || s.sponsor_logo_url)) {
              const l = sanitizeLogo(s.logo_url) || sanitizeLogo(s.sponsor_logo_url) || sanitizeLogo(s.sponsor_logo) || '';
              const item = {
                name: (s.name || s.sponsor_name || 'Route Partner').trim(),
                logo: l,
                url: (s.link || s.sponsor_link || s.url || '').trim(),
                description: (s.description || s.sponsor_description || '').trim()
              };
              list.push({
                type: normType(s.type, { ...item, ...s }),
                ...item
              });
            }
          });
          if (list.length > 0) return sortCharitiesFirst(list);
        }
      } catch (e) {}
    }
    if (route.notes) {
      try {
        const match = route.notes.match(/<!--\s*SPONSORS_DATA:\s*(\[.*?\])\s*-->/s) ||
                      route.notes.match(/\[SPONSORS_JSON:\s*(\[.*?\])\s*\]/s);
        if (match && match[1]) {
          const parsed = JSON.parse(match[1]);
          if (Array.isArray(parsed) && parsed.length > 0) {
            parsed.forEach(s => {
              if (s && (s.name || s.sponsor_name || s.logo_url || s.sponsor_logo || s.sponsor_logo_url)) {
                const l = sanitizeLogo(s.logo_url) || sanitizeLogo(s.sponsor_logo_url) || sanitizeLogo(s.sponsor_logo) || '';
                const item = {
                  name: (s.name || s.sponsor_name || 'Route Partner').trim(),
                  logo: l,
                  url: (s.link || s.sponsor_link || s.url || '').trim(),
                  description: (s.description || s.sponsor_description || '').trim()
                };
                list.push({
                  type: normType(s.type, { ...item, ...s }),
                  ...item
                });
              }
            });
            if (list.length > 0) return sortCharitiesFirst(list);
          }
        }
      } catch (e) {}
    }
    if (route.sponsor_name || route.sponsor_logo_url || route.sponsor_logo) {
      const l = sanitizeLogo(route.sponsor_logo_url) || sanitizeLogo(route.sponsor_logo) || '';
      const legacyItem = {
        name: (route.sponsor_name || 'Official Route Sponsor').trim(),
        logo: l,
        url: (route.sponsor_link || '').trim(),
        description: (route.sponsor_description || '').trim()
      };
      list.push({
        type: isCharityPartner(legacyItem) ? 'charity' : 'sponsor',
        ...legacyItem
      });
    }
    return sortCharitiesFirst(list);
  }

  let radarSponsorRotateTimer = null;
  function renderRadarRouteSponsor(route) {
    const bar = document.getElementById('radar-route-sponsor');
    if (!bar) return;
    if (radarSponsorRotateTimer) {
      clearInterval(radarSponsorRotateTimer);
      radarSponsorRotateTimer = null;
    }

    const r = route || state.routes.find((rt, i) => isRouteLive(rt, i)) || (typeof findNextUpcomingRoute === 'function' ? findNextUpcomingRoute() : null) || state.routes[0];
    if (!r) {
      bar.style.display = 'none';
      return;
    }

    const sponsors = getRouteSponsors(r);
    const validSponsors = sponsors.filter(s => s && (s.name || s.logo));
    if (validSponsors.length === 0) {
      bar.style.display = 'none';
      return;
    }

    bar.style.display = 'flex';
    let idx = 0;

    const render = (i) => {
      const sp = validSponsors[i];
      if (!sp) return;
      const isCharity = sp.type === 'charity';
      bar.className = `radar-route-sponsor${isCharity ? ' is-charity' : ''}`;

      const kickerText = isCharity 
        ? '❤️ Supporting' 
        : (isRouteToday(r) ? "⭐ Tonight's Route Sponsor" : `⭐ ${escapeHtml(r.name || 'Route')} Sponsor`);
      const linkTag = sp.url ? 'a' : 'div';
      const linkAttrs = sp.url ? `href="${escapeHtml(sp.url)}" target="_blank" rel="noopener noreferrer sponsored"` : '';

      bar.innerHTML = `
        <div class="radar-sponsor-content">
          <span class="radar-sponsor-kicker${isCharity ? ' is-charity' : ''}">${kickerText}:</span>
          <${linkTag} class="radar-sponsor-entity" ${linkAttrs} title="${escapeHtml(sp.description || sp.name)}">
            ${sp.logo ? `<img src="${escapeHtml(sp.logo)}" alt="${escapeHtml(sp.name)} logo" loading="lazy">` : ''}
            <strong>${escapeHtml(sp.name)}</strong>
            ${sp.description ? `<span style="font-size:11px; color:var(--text-muted); margin-left:4px;" class="hide-mobile">— ${escapeHtml(sp.description)}</span>` : ''}
          </${linkTag}>
        </div>
        ${validSponsors.length > 1 ? `<span style="font-size:10px; color:var(--text-muted); font-weight:700;">1 of ${validSponsors.length}</span>` : ''}
      `;
    };

    render(0);
    if (validSponsors.length > 1) {
      radarSponsorRotateTimer = setInterval(() => {
        idx = (idx + 1) % validSponsors.length;
        render(idx);
      }, 5000);
    }
  }

  function getRoutePlannedStops(route) {
    if (!route) return [];
    let stops = [];
    if (Array.isArray(route.planned_stops)) {
      stops = route.planned_stops;
    } else if (typeof route.planned_stops === 'string' && route.planned_stops.trim()) {
      try {
        const parsed = JSON.parse(route.planned_stops);
        if (Array.isArray(parsed)) stops = parsed;
      } catch (_) {}
    } else if (Array.isArray(route.stops)) {
      stops = route.stops;
    } else if (typeof route.stops === 'string' && route.stops.trim()) {
      try {
        const parsed = JSON.parse(route.stops);
        if (Array.isArray(parsed)) stops = parsed;
      } catch (_) {}
    }
    return stops.map((st, i) => {
      const lat = Number(st.lat);
      const lng = Number(st.lng !== undefined ? st.lng : st.lon);
      return {
        id: st.id || `stop_${i + 1}`,
        lat: isNaN(lat) ? null : lat,
        lng: isNaN(lng) ? null : lng,
        name: st.name ? String(st.name).trim() : `Stop ${i + 1}`,
        allocated_mins: (st.allocated_mins !== undefined && st.allocated_mins !== null) ? Number(st.allocated_mins) : (Number(st.dwellMins) || 0)
      };
    }).filter(st => Boolean(st.name));
  }

  function buildSubdomainToolUrl(toolPath) {
    const host = (window.location.hostname || '').toLowerCase();
    const cleanPath = toolPath.startsWith('/') ? toolPath : `/${toolPath}`;
    if (host.endsWith('.roundtablesantasleigh.co.uk')) {
      return `https://${encodeURIComponent(state.slug)}.roundtablesantasleigh.co.uk${cleanPath}`;
    }
    const sep = cleanPath.includes('?') ? '&' : '?';
    return `${cleanPath}${sep}table=${encodeURIComponent(state.slug)}`;
  }

  // --- Embedded Live Widgets: Genuine Tracker Radar & Spatial Address Lookup ---
  function prettyTrackerUrl(slug) {
    const s = slug || state.slug;
    const host = (window.location.hostname || '').toLowerCase();
    const domain = 'roundtablesantasleigh.co.uk';
    if (host.endsWith('.' + domain)) {
      return `${window.location.protocol}//${s}.${domain}/tracker`;
    }
    return `/tracker.html?table=${encodeURIComponent(s)}`;
  }

  function prettyAddressesUrl(slug) {
    const s = slug || state.slug;
    const host = (window.location.hostname || '').toLowerCase();
    const domain = 'roundtablesantasleigh.co.uk';
    if (host.endsWith('.' + domain)) {
      return `${window.location.protocol}//${s}.${domain}/address`;
    }
    return `/address.html?table=${encodeURIComponent(s)}`;
  }

  function frameUrl(page, api, slug) {
    const s = slug || state.slug;
    const file = page.endsWith('.html') ? page : `${page}.html`;
    let url = `/${file}?table=${encodeURIComponent(s)}`;
    if (api) {
      url = `/${file}?api=${encodeURIComponent(api)}&proxy=${encodeURIComponent('https://turbosanta-api.beverley247.workers.dev/?target=' + encodeURIComponent(api))}`;
    }
    if (file === 'tracker.html') {
      url += '&embedded=1';
      if (state.simMode === 'live') {
        url += '&demo=1';
      }
      const shareBase = prettyTrackerUrl(s);
      if (shareBase) url += '&shareBase=' + encodeURIComponent(shareBase);
    } else if (file === 'address.html') {
      const shareBase = prettyAddressesUrl(s);
      if (shareBase) url += '&shareBase=' + encodeURIComponent(shareBase);
    }
    return url;
  }

  function pingIframeMapResize(tabName) {
    const targetId = tabName === 'tracker' ? 'tracker-iframe' : 'address-iframe';
    const postResize = () => {
      const iframe = document.getElementById(targetId);
      if (iframe && iframe.contentWindow) {
        try {
          iframe.contentWindow.postMessage({ type: 'turbosanta-resize-map' }, '*');
        } catch (_) {}
      }
    };
    requestAnimationFrame(postResize);
    setTimeout(postResize, 180);
  }

  function setMapStageTab(tabName, opts = {}) {
    const nextTab = tabName === 'tracker' ? 'tracker' : 'streets';
    state.activeMapTab = nextTab;
    if (opts.userAction) state.userPickedMapTab = true;

    const tabTrackerBtn = document.getElementById('tab-btn-tracker');
    const tabStreetsBtn = document.getElementById('tab-btn-streets');
    const panelTracker = document.getElementById('map-panel-tracker');
    const panelStreets = document.getElementById('map-panel-streets');

    if (tabTrackerBtn) {
      const isT = nextTab === 'tracker';
      tabTrackerBtn.classList.toggle('is-active', isT);
      tabTrackerBtn.setAttribute('aria-selected', isT ? 'true' : 'false');
    }
    if (tabStreetsBtn) {
      const isS = nextTab === 'streets';
      tabStreetsBtn.classList.toggle('is-active', isS);
      tabStreetsBtn.setAttribute('aria-selected', isS ? 'true' : 'false');
    }
    if (panelTracker) panelTracker.classList.toggle('is-active', nextTab === 'tracker');
    if (panelStreets) panelStreets.classList.toggle('is-active', nextTab === 'streets');

    const chromeLabel = document.getElementById('stage-chrome-label');
    const chromePulse = document.getElementById('stage-chrome-pulse');
    const fsLink = document.getElementById('tracker-fullscreen');
    const fsLabel = document.getElementById('stage-fs-label');

    if (chromeLabel) {
      chromeLabel.textContent = nextTab === 'tracker' ? 'Live Sleigh Radar Feed' : 'Street Finder & Route Map';
    }
    if (chromePulse) {
      chromePulse.style.display = nextTab === 'tracker' ? '' : 'none';
    }
    if (fsLink) {
      fsLink.href = nextTab === 'tracker' ? prettyTrackerUrl(state.slug) : prettyAddressesUrl(state.slug);
    }
    if (fsLabel) {
      fsLabel.textContent = nextTab === 'tracker' ? 'Fullscreen 3D' : 'Open Full Page';
    }

    document.querySelectorAll('.mobile-thumb-dock .dock-item[href]').forEach(el => {
      const href = el.getAttribute('href');
      el.classList.toggle('is-active', (nextTab === 'tracker' && href === '#tracker') || (nextTab === 'streets' && href === '#streets'));
    });

    pingIframeMapResize(nextTab);

    if (opts.scroll) {
      const stageEl = document.getElementById('tracker');
      if (stageEl) stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderFrames(slug) {
    const s = slug || state.slug;
    const trackerIframe = document.getElementById('tracker-iframe');
    const addressIframe = document.getElementById('address-iframe');
    const fsLink = document.getElementById('tracker-fullscreen');

    const trackerUrl = frameUrl('tracker.html', null, s);
    const addressUrl = frameUrl('address.html', null, s);

    if (trackerIframe && trackerIframe.getAttribute('src') !== trackerUrl) {
      trackerIframe.src = trackerUrl;
    }
    if (addressIframe && addressIframe.getAttribute('src') !== addressUrl) {
      addressIframe.src = addressUrl;
    }
    if (fsLink) {
      fsLink.href = state.activeMapTab === 'tracker' ? prettyTrackerUrl(s) : prettyAddressesUrl(s);
    }
  }

  let frameMessageBound = false;
  function bindFrameMessages() {
    if (frameMessageBound) return;
    frameMessageBound = true;

    const scrollGuard = document.getElementById('radar-scroll-guard');
    if (scrollGuard) {
      let guardTouchStart = null;
      let guardTouchMoved = false;
      let guardHintSent = false;
      let pinchActive = false;
      let pinchRaf = null;
      let pendingPinchPayload = null;

      const postToTracker = (payload) => {
        const trackerIframe = document.getElementById('tracker-iframe');
        if (trackerIframe && trackerIframe.contentWindow) {
          try {
            trackerIframe.contentWindow.postMessage(payload, '*');
          } catch (_) {}
        }
      };

      const flushPinchToTracker = () => {
        pinchRaf = null;
        if (!pendingPinchPayload) return;
        postToTracker(pendingPinchPayload);
        pendingPinchPayload = null;
      };

      const getRelPoint = (clientX, clientY) => {
        const trackerIframe = document.getElementById('tracker-iframe');
        const rect = (trackerIframe || scrollGuard).getBoundingClientRect();
        return { x: clientX - rect.left, y: clientY - rect.top };
      };

      scrollGuard.addEventListener('touchstart', (e) => {
        if (!e.touches) return;
        if (e.touches.length === 1) {
          scrollGuard.style.touchAction = 'pan-y';
          pinchActive = false;
          guardTouchMoved = false;
          guardHintSent = false;
          guardTouchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length >= 2) {
          scrollGuard.style.touchAction = 'none';
          if (e.cancelable) e.preventDefault();
          pinchActive = true;
          guardTouchMoved = true;
          const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const dist = Math.hypot(
            e.touches[1].clientX - e.touches[0].clientX,
            e.touches[1].clientY - e.touches[0].clientY
          );
          const pt = getRelPoint(midX, midY);
          postToTracker({ type: 'turbosanta-pinch-start', x: pt.x, y: pt.y, dist });
        }
      }, { passive: false });

      scrollGuard.addEventListener('touchmove', (e) => {
        if (!e.touches) return;
        if (e.touches.length >= 2) {
          scrollGuard.style.touchAction = 'none';
          if (e.cancelable) e.preventDefault();
          const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const dist = Math.hypot(
            e.touches[1].clientX - e.touches[0].clientX,
            e.touches[1].clientY - e.touches[0].clientY
          );
          const pt = getRelPoint(midX, midY);
          if (!pinchActive) {
            pinchActive = true;
            postToTracker({ type: 'turbosanta-pinch-start', x: pt.x, y: pt.y, dist });
          } else {
            pendingPinchPayload = { type: 'turbosanta-pinch-move', x: pt.x, y: pt.y, dist };
            if (!pinchRaf) pinchRaf = requestAnimationFrame(flushPinchToTracker);
          }
          return;
        }
        if (e.touches.length === 1 && guardTouchStart) {
          const dx = e.touches[0].clientX - guardTouchStart.x;
          const dy = e.touches[0].clientY - guardTouchStart.y;
          if (Math.hypot(dx, dy) > 10) {
            guardTouchMoved = true;
          }
          if (!guardHintSent && Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.6) {
            guardHintSent = true;
            postToTracker({ type: 'turbosanta-show-2finger-hint' });
          }
        }
      }, { passive: false });

      const endPinchIfNeeded = (e) => {
        if (pinchActive && (!e.touches || e.touches.length < 2)) {
          pinchActive = false;
          if (pinchRaf) {
            cancelAnimationFrame(pinchRaf);
            flushPinchToTracker();
          }
          postToTracker({ type: 'turbosanta-pinch-end' });
        }
        if (!e.touches || e.touches.length === 0) {
          scrollGuard.style.touchAction = 'pan-y';
        }
      };
      scrollGuard.addEventListener('touchend', endPinchIfNeeded, { passive: true });
      scrollGuard.addEventListener('touchcancel', endPinchIfNeeded, { passive: true });

      scrollGuard.addEventListener('click', (e) => {
        if (guardTouchMoved) {
          guardTouchMoved = false;
          return;
        }
        const pt = getRelPoint(e.clientX, e.clientY);
        const trackerIframe = document.getElementById('tracker-iframe');
        try {
          if (trackerIframe && trackerIframe.contentWindow && typeof trackerIframe.contentWindow.__tsHandleParentTap === 'function') {
            trackerIframe.contentWindow.__tsHandleParentTap(pt.x, pt.y);
            return;
          }
        } catch (_) {}
        postToTracker({ type: 'turbosanta-parent-tap', x: pt.x, y: pt.y });
      });
    }

    window.addEventListener('message', (e) => {
      if (!e.data || typeof e.data !== 'object') return;

      // 0. Toggle modal interaction inside embedded radar on touch devices
      if (e.data.type === 'turbosanta-modal-state') {
        const stage = document.getElementById('radar-embed-stage');
        if (stage) stage.classList.toggle('is-modal-open', Boolean(e.data.open));
        return;
      }

      // 0a. Sync Santa Stop arrival status from embedded tracker into route cards
      if (e.data.type === 'turbosanta-stop-states' && e.data.stopStates && typeof e.data.stopStates === 'object') {
        const nextSet = new Set();
        for (const [k, v] of Object.entries(e.data.stopStates)) {
          if (v && v.status === 'arrived') nextSet.add(String(k));
        }
        state.arrivedStopKeys = nextSet;
        document.querySelectorAll('[data-stop-key]').forEach(chip => {
          const k = chip.getAttribute('data-stop-key');
          const num = chip.getAttribute('data-stop-idx') || '';
          const arrived = nextSet.has(String(k));
          chip.classList.toggle('is-arrived', arrived);
          const badge = chip.querySelector('.stop-num-badge');
          if (badge) badge.textContent = arrived ? '✓' : num;
        });
        return;
      }

      // 0b. Dynamically mute top banner jingles when tracker proximity/arrival audio is active
      if (e.data.type === 'turbosanta-proximity-audio') {
        const isTrackerPlaying = Boolean(e.data.playing);
        const musicBtn = document.getElementById('music-toggle-btn');
        const lbl = document.getElementById('music-btn-label');
        const iconEl = musicBtn?.querySelector('i');
        if (isTrackerPlaying) {
          if (!state.proximityMuted) {
            state.wasPlayingBeforeProximity = Boolean(state.isMusicPlaying);
          }
          state.proximityMuted = true;
          if (state.audioEl) {
            state.audioEl.muted = true;
            state.audioEl.pause();
          }
          state.isMusicPlaying = false;
          if (musicBtn) {
            musicBtn.disabled = true;
            musicBtn.style.opacity = '0.55';
            musicBtn.title = 'Top banner jingles muted while live tracker arrival music plays';
          }
          if (iconEl) iconEl.className = 'fa-solid fa-volume-xmark';
          if (lbl) lbl.textContent = 'Muted';
        } else {
          state.proximityMuted = false;
          if (musicBtn) {
            musicBtn.disabled = false;
            musicBtn.style.opacity = '';
            const t = state.payload?.table || {};
            const mTitle = (t.music_mode === 'default') ? 'Round Table Christmas' : (t.music_title || 'Festive Jingles');
            musicBtn.title = `Play ${mTitle}`;
          }
          if (iconEl) iconEl.className = 'fa-solid fa-music';
          if (state.audioEl) {
            state.audioEl.muted = false;
            if (state.wasPlayingBeforeProximity) {
              state.audioEl.play().then(() => {
                state.isMusicPlaying = true;
                if (lbl) lbl.textContent = 'Playing';
              }).catch(() => {
                if (lbl) lbl.textContent = 'Jingles';
              });
            } else {
              if (lbl) lbl.textContent = 'Jingles';
            }
          } else if (lbl) {
            lbl.textContent = 'Jingles';
          }
          state.wasPlayingBeforeProximity = false;
        }
        return;
      }

      // 1. Forward confirmed house pin from address-iframe to tracker-iframe
      if (e.data.type === 'turbosanta-pin-saved' && e.data.pin) {
        const trackerIframe = document.getElementById('tracker-iframe');
        if (trackerIframe && trackerIframe.contentWindow) {
          try {
            trackerIframe.contentWindow.postMessage(e.data, '*');
          } catch (_) {}
        }
        return;
      }

      // 2. Smoothly scroll to routes/streets when requested by iframe button
      if (e.data.type === 'turbosanta-scroll-to-routes') {
        setMapStageTab('streets', { userAction: true, scroll: true });
        return;
      }

      // 2b. Forward scroll from embedded iframe to parent page (fixes mobile scroll trap)
      if (e.data.type === 'turbosanta-scroll-parent' && typeof e.data.deltaY === 'number') {
        window.scrollBy({ top: e.data.deltaY, behavior: 'auto' });
        return;
      }

      // 3. Dynamic auto-resizing of iframes based on their content height
      const rawH = e.data.height || e.data.frameHeight || e.data.routesHeight || e.data.letterHeight || e.data.niceListHeight || e.data.santasBeenHeight || e.data.snowmanFrameHeight || e.data.addressLookupHeight;
      if (typeof rawH === 'number' && rawH > 60) {
        const targetH = Math.min(Math.max(Math.round(rawH), 320), 2400);
        const iframes = document.querySelectorAll('iframe');
        for (let i = 0; i < iframes.length; i++) {
          if (iframes[i].contentWindow === e.source) {
            const currentH = parseInt(iframes[i].style.height, 10) || iframes[i].offsetHeight || 0;
            if (Math.abs(currentH - targetH) <= 20) break;
            iframes[i].style.height = targetH + 'px';
            iframes[i].setAttribute('height', targetH);
            break;
          }
        }
      }
    });
  }

  function selectRouteAndFocus(routeId, scrollMapIntoView = false, forceLive = false) {
    state.selectedRouteId = routeId ? String(routeId) : null;
    const cards = document.querySelectorAll('[data-route-card]');
    cards.forEach(c => {
      const match = routeId && c.getAttribute('data-route-card') === String(routeId);
      c.classList.toggle('is-selected', Boolean(match));
    });

    const routeObj = state.routes.find(r => String(r.id) === String(routeId));
    const realIdx = routeObj ? state.routes.indexOf(routeObj) : -1;
    const isLive = forceLive || (routeObj && isRouteLive(routeObj, realIdx >= 0 ? realIdx : 0));

    setMapStageTab(isLive ? 'tracker' : 'streets', {
      userAction: true,
      scroll: Boolean(scrollMapIntoView)
    });

    const routeName = routeObj ? (routeObj.name || routeObj.routeName || '') : '';

    // 1. Tell address-iframe (Route & Street Map with GPX) to zoom to this route
    const addressIframe = document.getElementById('address-iframe');
    if (addressIframe && addressIframe.contentWindow && routeId) {
      try {
        addressIframe.contentWindow.postMessage({
          type: 'turbosanta-focus-route',
          routeId: String(routeId),
          routeName: routeName
        }, '*');
      } catch (_) {}
    }

    // 2. Tell tracker-iframe (Live GPS Radar) to select this route
    const trackerIframe = document.getElementById('tracker-iframe');
    if (trackerIframe && trackerIframe.contentWindow && routeId) {
      try {
        trackerIframe.contentWindow.postMessage({
          type: 'turbosanta-select-route',
          routeId: String(routeId),
          routeName: routeName
        }, '*');
      } catch (_) {}
    }

    if (routeObj) {
      renderRadarRouteSponsor(routeObj);
    }
  }

  function rebuildStreetSearchIndex() {
    state.streetsByRoute.clear();
    state.allStreetRecords = [];

    const rawStreets = state.payload?.streets || [];
    const routeById = new Map(state.routes.map(r => [String(r.id), r]));

    rawStreets.forEach(s => {
      const rId = String(s.route_id || '');
      const name = String(s.street_name || s.name || '').trim();
      if (!name) return;
      if (!state.streetsByRoute.has(rId)) state.streetsByRoute.set(rId, []);
      const arr = state.streetsByRoute.get(rId);
      if (!arr.some(existing => existing.toLowerCase() === name.toLowerCase())) {
        arr.push(name);
        const route = routeById.get(rId);
        if (route) {
          state.allStreetRecords.push({ street: name, route, lat: s.lat || null, lng: s.lng || null });
        }
      }
    });
  }

  function isLikelyUkPostcode(q) {
    return /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(String(q || '').trim());
  }

  // --- Date & Calendar Formatting ---
  function formatFriendlyDate(dateStr) {
    const d = parseLocalRouteDate(dateStr);
    if (!d) return 'Date TBC';
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function findNextUpcomingRoute() {
    const upcoming = state.routes
      .map((r, idx) => ({ r, idx, d: parseLocalRouteDate(r.date) }))
      .filter(x => x.d && !isRouteCompleted(x.r, x.idx) && !isRoutePostponed(x.r, x.idx))
      .sort((a, b) => {
        const dDiff = a.d.getTime() - b.d.getTime();
        if (dDiff !== 0) return dDiff;
        return parseClockMinutes(a.r.start_time, 18 * 60) - parseClockMinutes(b.r.start_time, 18 * 60) || (a.idx - b.idx);
      });
    return upcoming[0]?.r || null;
  }

  function downloadRouteIcs(route) {
    const d = parseLocalRouteDate(route.date);
    if (!d) return;
    const [sh, sm] = String(route.start_time || '18:00').split(':').map(n => parseInt(n, 10) || 0);
    const [eh, em] = String(route.end_time || '20:30').split(':').map(n => parseInt(n, 10) || 0);

    const pad = n => String(n).padStart(2, '0');
    const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const dtStart = `${ymd}T${pad(sh)}${pad(sm)}00`;
    const dtEnd = `${ymd}T${pad(eh)}${pad(em)}00`;
    const sleighName = state.payload?.table?.sleigh_display_name || 'Round Table Santa Sleigh';
    const streets = (state.streetsByRoute.get(String(route.id)) || []).slice(0, 20).join(', ');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TurboSanta//Round Table Santa Sleigh//EN',
      'BEGIN:VEVENT',
      `UID:sleigh-${route.id}@roundtablesantasleigh.co.uk`,
      `DTSTAMP:${ymd}T120000Z`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:🎅 ${sleighName} — ${route.name}`,
      `DESCRIPTION:Santa visits ${route.name}! Track live at https://${state.slug}.roundtablesantasleigh.co.uk . Streets: ${streets}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Santa_Sleigh_${String(route.name || 'Route').replace(/[^a-z0-9]+/gi, '_')}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // --- UI Renderers ---
  function renderHeaderAndHero() {
    const table = state.payload?.table || {};
    const town = extractTownName(table, state.slug);
    let displayName = table.sleigh_display_name || table.name || `${town} Round Table Santa Sleigh`;
    displayName = displayName.replace(/([a-z]{2,})and([a-z]{2,})/gi, (match, p1, p2) => {
      const w1 = p1.charAt(0).toUpperCase() + p1.slice(1).toLowerCase();
      const w2 = p2.charAt(0).toUpperCase() + p2.slice(1).toLowerCase();
      return `${w1} and ${w2}`;
    });

    const customSeoTitle = (table.seo_title && String(table.seo_title).trim()) ? String(table.seo_title).trim() : '';
    const seasonYear = (() => {
      let yr = new Date().getFullYear();
      for (const r of (state.routes || [])) {
        const m = String(r?.date || '').match(/^(20\d{2})-/);
        if (m && parseInt(m[1], 10) >= yr) yr = parseInt(m[1], 10);
      }
      return yr;
    })();
    document.title = customSeoTitle || `${town} Santa Sleigh ${seasonYear} — Live Tracker, Routes & Street Times | ${town} Round Table`;
    const logoEl = document.getElementById('header-logo');
    if (logoEl) {
      logoEl.src = table.logo_url || '/icons/RTBI_Santa.png';
      logoEl.onerror = () => { logoEl.src = '/icons/RTBI_Santa.png'; };
    }
    const headerTitle = document.getElementById('header-title');
    if (headerTitle) headerTitle.textContent = displayName;
    const headerKicker = document.getElementById('header-kicker');
    if (headerKicker) headerKicker.textContent = table.table_number ? `Round Table #${table.table_number}` : 'Official Community Sleigh';

    const heroTown = document.getElementById('hero-town-hl');
    if (heroTown) heroTown.textContent = town;

    const hasDonate = hasDonationLink(table);

    const headerDonateBtn = document.getElementById('header-donate-btn');
    if (headerDonateBtn) {
      headerDonateBtn.style.display = hasDonate ? 'inline-flex' : 'none';
    }

    const heroDonateLbl = document.getElementById('hero-donate-label') || document.querySelector('#hero-donate-cta span');
    if (heroDonateLbl) {
      heroDonateLbl.innerHTML = isGiftAidEnabled(table) ? 'Donate <span class="hero-ga-tag">+25%</span>' : 'Donate Online';
    }

    const isCrewActive = isVolunteerCrewEnabled(table);
    const heroVolunteerLink = document.getElementById('hero-volunteer-cta');
    const heroDonateBtn = document.getElementById('hero-donate-cta');
    const mobileDockDonate = document.getElementById('mobile-dock-donate');

    if (heroVolunteerLink) {
      heroVolunteerLink.href = buildSubdomainToolUrl('/crew');
      heroVolunteerLink.style.display = isCrewActive ? 'inline-flex' : 'none';
      heroVolunteerLink.classList.toggle('span-full', !hasDonate);
    }
    if (heroDonateBtn) {
      heroDonateBtn.style.display = hasDonate ? 'inline-flex' : 'none';
      heroDonateBtn.classList.toggle('span-full', !isCrewActive);
    }
    if (mobileDockDonate) {
      mobileDockDonate.style.display = hasDonate ? 'flex' : 'none';
    }

    const heroSubcopy = document.getElementById('hero-subcopy');
    if (heroSubcopy) {
      if (!hasDonate) {
        heroSubcopy.textContent = 'Follow Santa live on his journey, check when he is visiting your street, and join our Round Table volunteers in bringing festive cheer to the local community this Christmas!';
      } else {
        heroSubcopy.textContent = 'Follow Santa live on his journey, check when he is visiting your street, and help our Round Table volunteers raise vital funds for the local community this Christmas!';
      }
    }

    // Announcement Banner
    const strip = document.getElementById('announcement-strip');
    if (strip) {
      if (state.simMode === 'rain') {
        const rName = state.routes[0]?.name || 'Tonight’s Route';
        strip.textContent = `🌧️ WEATHER UPDATE: ${rName} has been postponed due to high winds & heavy rain. New rain-check date will be announced shortly!`;
        strip.className = 'announcement-strip visible is-urgent';
      } else if (table.live_announcement && String(table.live_announcement).trim()) {
        const msg = String(table.live_announcement).trim();
        const urgent = /postponed|cancel|weather|warning|rain|ice/i.test(msg);
        strip.textContent = msg;
        strip.className = `announcement-strip visible${urgent ? ' is-urgent' : ''}`;
      } else {
        strip.className = 'announcement-strip';
      }
    }

    // Status, Adaptive Hero Mode & Map Tab Auto-Default
    const badge = document.getElementById('hero-status-badge');
    const badgeText = document.getElementById('hero-status-text');
    const cdChip = document.getElementById('hero-countdown-chip');
    const cdText = document.getElementById('hero-countdown-text');
    const heroCard = document.getElementById('hero-card');
    const tabTrackerDot = document.getElementById('tab-tracker-dot');
    const nextNightBar = document.getElementById('next-night-stage-bar');
    const nextNightNameEl = document.getElementById('next-night-route-name');
    const nextNightWhenEl = document.getElementById('next-night-route-when');

    clearInterval(state.countdownTimer);
    const liveNow = state.simMode === 'live' || Boolean(state.payload?.live_sleigh?.is_fresh) || state.routes.some((r, i) => isRouteLive(r, i));
    const activeR = liveNow ? (state.routes.find((r, i) => isRouteLive(r, i)) || state.routes[0]) : null;
    const nextR = !liveNow ? findNextUpcomingRoute() : null;
    state.nextUpcomingRouteId = nextR ? String(nextR.id) : null;

    if (heroCard) heroCard.classList.toggle('is-hero-live', Boolean(liveNow));
    if (tabTrackerDot) tabTrackerDot.classList.toggle('is-live', Boolean(liveNow));

    if (state.simMode === 'rain') {
      badge.className = 'live-status-badge is-postponed';
      badgeText.textContent = `Rain-Check: ${state.routes[0]?.name || 'Route'} Postponed`;
      if (cdChip) cdChip.style.display = 'none';
    } else if (liveNow) {
      badge.className = 'live-status-badge is-live';
      const rStreets = (activeR && state.streetsByRoute.get(String(activeR.id))) || [];
      const streetCount = rStreets.length;
      badgeText.textContent = `LIVE NOW: ${activeR ? activeR.name : 'Santa Is On The Streets!'}`;
      if (cdChip) {
        cdChip.style.display = 'inline-flex';
        cdText.textContent = streetCount > 0 ? `Visiting ${streetCount} Streets Tonight` : 'Live GPS Radar Active';
      }
    } else {
      badge.className = 'live-status-badge';
      if (nextR) {
        const todayMatch = isRouteToday(nextR);
        badgeText.textContent = todayMatch
          ? `Tonight: ${nextR.name} (${nextR.start_time || '18:00'})`
          : `Next Sleigh Night: ${formatFriendlyDate(nextR.date)} — ${nextR.name}`;
        startNextRouteCountdown(nextR, cdChip, cdText);
      } else {
        badgeText.textContent = `${town} Sleigh Tour Completed! 🎅`;
        if (cdChip) cdChip.style.display = 'none';
      }
    }

    if (nextNightBar) {
      if (!liveNow && nextR) {
        nextNightBar.style.display = 'flex';
        if (nextNightNameEl) nextNightNameEl.textContent = nextR.name || 'Upcoming Route';
        if (nextNightWhenEl) {
          const timeRange = nextR.start_time ? `${nextR.start_time}${nextR.end_time ? ` – ${nextR.end_time}` : ''}` : 'Evening';
          nextNightWhenEl.textContent = `${formatFriendlyDate(nextR.date)} · ${timeRange}`;
        }
      } else {
        nextNightBar.style.display = 'none';
      }
    }

    if (!state.userPickedMapTab) {
      const hash = (window.location.hash || '').toLowerCase();
      const autoTab = hash === '#tracker' ? 'tracker' : (hash === '#streets' ? 'streets' : (liveNow ? 'tracker' : 'streets'));
      setMapStageTab(autoTab, { userAction: false });
    } else {
      setMapStageTab(state.activeMapTab, { userAction: false });
    }

    // Crew & Gift Aid links
    const crewLink = document.getElementById('volunteer-crew-link');
    if (crewLink) crewLink.href = buildSubdomainToolUrl('/crew');
    const gaOnlyLink = document.getElementById('impact-giftaid-only-btn');
    if (gaOnlyLink) gaOnlyLink.href = buildSubdomainToolUrl('/giftaid');

    // Dedicated Tonight's Route Sponsor Bar above radar
    renderRadarRouteSponsor(activeR || nextR || state.routes[0]);

    // Footer & Socials
    const clubHeading = document.getElementById('footer-club-heading');
    if (clubHeading) clubHeading.textContent = `${town.toUpperCase()} ROUND TABLE`;
    const copyName = document.getElementById('copyright-name');
    if (copyName) copyName.textContent = displayName;
    const copyYear = document.getElementById('copyright-year');
    if (copyYear) copyYear.textContent = String(new Date().getFullYear());

    const socialsWrap = document.getElementById('footer-social-pills');
    if (socialsWrap) {
      let customLinks = [];
      if (table.custom_links_json) {
        try {
          const parsed = typeof table.custom_links_json === 'string' ? JSON.parse(table.custom_links_json) : table.custom_links_json;
          if (Array.isArray(parsed)) customLinks = parsed.filter(l => l && (l.label || l.name) && l.url);
        } catch (_) {}
      } else if (Array.isArray(table.custom_links)) {
        customLinks = table.custom_links;
      }

      const links = [
        table.facebook_url && { href: table.facebook_url, icon: 'fa-brands fa-facebook', label: 'Facebook' },
        table.instagram_url && { href: table.instagram_url, icon: 'fa-brands fa-instagram', label: 'Instagram' },
        table.tiktok_url && { href: table.tiktok_url, icon: 'fa-brands fa-tiktok', label: 'TikTok' },
        table.website_url && { href: table.website_url, icon: 'fa-solid fa-globe', label: 'Table Website' },
        table.ladies_circle_url && { href: table.ladies_circle_url, icon: 'fa-solid fa-venus', label: 'Ladies Circle', color: '#ec4899' },
        table.club_41_url && { href: table.club_41_url, icon: 'fa-solid fa-award', label: '41 Club', color: '#38bdf8' },
        table.tangent_url && { href: table.tangent_url, icon: 'fa-solid fa-gem', label: 'Tangent Club', color: '#a855f7' },
        ...customLinks.map(cl => ({
          href: cl.url,
          icon: cl.icon || 'fa-solid fa-arrow-up-right-from-square',
          label: cl.label || cl.name || 'Link'
        }))
      ].filter(Boolean);

      socialsWrap.innerHTML = links.map(l => `
        <a href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer" class="btn-glass btn-sm">
          <i class="${l.icon}" style="color:${l.color || 'var(--primary)'};"></i>
          <span>${escapeHtml(l.label)}</span>
        </a>
      `).join('');
    }
  }

  function startNextRouteCountdown(route, chipEl, textEl) {
    if (!chipEl || !textEl || !route?.date) return;
    const d = parseLocalRouteDate(route.date);
    if (!d) {
      chipEl.style.display = 'none';
      return;
    }
    const [sh, sm] = String(route.start_time || '18:00').split(':').map(n => parseInt(n, 10) || 0);
    const targetMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm, 0).getTime();

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        chipEl.style.display = 'none';
        return;
      }
      chipEl.style.display = 'inline-flex';
      const days = Math.floor(diff / 86400000);
      const hrs = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      textEl.textContent = days > 0
        ? `Departs in ${days}d ${hrs}h ${mins}m`
        : `Departs in ${hrs}h ${mins}m`;
    };
    tick();
    state.countdownTimer = setInterval(tick, 30000);
  }

  function renderHeroMetrics() {
    const routesEl = document.getElementById('metric-routes');
    const streetsEl = document.getElementById('metric-streets');
    if (routesEl) routesEl.textContent = String(state.routes.length || 0);
    if (streetsEl) streetsEl.textContent = String(state.allStreetRecords.length || (state.payload?.streets?.length || 0));
  }

  function renderRoutesGrid() {
    const grid = document.getElementById('routes-bento-grid');
    const countSpan = document.getElementById('all-routes-count');
    if (countSpan) countSpan.textContent = String(state.routes.length);
    if (!grid) return;

    if (state.routes.length === 0) {
      grid.innerHTML = `
        <div class="glass-bento-card" style="grid-column: 1 / -1; text-align:center; padding:42px 24px;">
          <div style="font-size:34px;">🛷</div>
          <h3 style="font-size:20px;">Routes Being Finalised By Our Elves</h3>
          <p style="font-size:14px; color:var(--text-secondary); max-width:480px; margin:0 auto;">
            Our volunteer route planners are putting the finishing touches on this year’s sleigh dates. Register for a free Doorstep Alert above to be notified first!
          </p>
        </div>
      `;
      return;
    }

    const q = state.routeFilterQuery.trim().toLowerCase();

    // Smart auto-fallback: if 'upcoming' has 0 routes (e.g. off-season dates), show all
    const hasAnyUpcoming = state.routes.some((r, idx) => !isRouteCompleted(r, idx));
    const effectiveTab = (state.routeFilterTab === 'upcoming' && !hasAnyUpcoming) ? 'all' : state.routeFilterTab;

    const visibleRoutes = state.routes.filter((route, idx) => {
      if (effectiveTab === 'upcoming' && isRouteCompleted(route, idx)) return false;
      if (!q) return true;
      const streets = state.streetsByRoute.get(String(route.id)) || [];
      const sponsors = getRouteSponsors(route);
      const plannedStops = getRoutePlannedStops(route);
      return (
        String(route.name || '').toLowerCase().includes(q) ||
        String(route.date || '').toLowerCase().includes(q) ||
        streets.some(s => s.toLowerCase().includes(q)) ||
        plannedStops.some(st => st.name.toLowerCase().includes(q)) ||
        sponsors.some(sp => sp.name.toLowerCase().includes(q))
      );
    });

    if (visibleRoutes.length === 0) {
      grid.innerHTML = `
        <div class="glass-bento-card" style="grid-column: 1 / -1; text-align:center; padding:34px 20px;">
          <p style="color:var(--text-secondary);">No routes matched "<strong>${escapeHtml(state.routeFilterQuery)}</strong>". Try clearing the filter or switching to All Routes.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = visibleRoutes.map((route) => {
      const origIdx = state.routes.indexOf(route);
      const d = parseLocalRouteDate(route.date);
      const monthStr = d ? d.toLocaleDateString('en-GB', { month: 'short' }) : 'DEC';
      const dayStr = d ? String(d.getDate()).padStart(2, '0') : '--';
      const dowStr = d ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : 'TBC';

      const live = isRouteLive(route, origIdx);
      const postponed = isRoutePostponed(route, origIdx);
      const today = isRouteToday(route);
      const completed = isRouteCompleted(route, origIdx);
      const isSelected = String(state.selectedRouteId) === String(route.id);

      const isStaticRoute = route.route_type === 'static' || route.is_static === 1 || route.is_static === '1' || route.is_static === true;
      let staticInfo = null;
      if (route.static_stop_name || route.static_stop_time) {
        staticInfo = { name: route.static_stop_name || '', time: route.static_stop_time || '' };
      } else if (route.notes) {
        const m = route.notes.match(/<!--\s*ROUTE_META:\s*({.*?})\s*-->/s);
        if (m && m[1]) {
          try {
            const p = JSON.parse(m[1]);
            if (p.static_stop_name || p.static_stop_time) {
              staticInfo = { name: p.static_stop_name || '', time: p.static_stop_time || '' };
            }
          } catch(e) {}
        }
      }

      let statusBadge = `<span class="r-badge">Scheduled</span>`;
      if (live) statusBadge = `<span class="r-badge live">● Live On Street</span>`;
      else if (postponed) statusBadge = `<span class="r-badge postponed">🌧️ Postponed</span>`;
      else if (today) statusBadge = `<span class="r-badge tonight">✨ Tonight</span>`;
      else if (completed) statusBadge = `<span class="r-badge completed">✓ Visited</span>`;
      else if (isStaticRoute) statusBadge = `<span class="r-badge static" style="background:rgba(168,85,247,0.18); color:#c084fc; border:1px solid rgba(168,85,247,0.4);">🎪 Static Appearance</span>`;

      const staticBannerHtml = staticInfo ? `
        <div style="font-size:12px; background:rgba(251,175,51,0.08); border:1px solid rgba(251,175,51,0.25); border-radius:8px; padding:6px 10px; color:#fde047; display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-store" style="color:var(--primary); font-size:11px;"></i>
          <span><strong>Pre-Route Static:</strong> ${escapeHtml(staticInfo.time ? staticInfo.time + ' · ' : '')}${escapeHtml(staticInfo.name)}</span>
        </div>
      ` : '';

      const sponsors = getRouteSponsors(route);
      const sponsorHtml = sponsors.length > 0 ? `
        <div class="route-sponsors-list">
          ${sponsors.map(sp => {
            const isCharity = sp.type === 'charity';
            const kickerText = isCharity ? '❤️ Beneficiary Charity' : 'Night Sponsored By';
            const stripClass = isCharity ? 'route-sponsor-strip is-charity' : 'route-sponsor-strip';
            const kickerClass = isCharity ? 'sponsor-strip-kicker is-charity' : 'sponsor-strip-kicker';
            return `
              <${sp.url ? `a href="${escapeHtml(sp.url)}" target="_blank" rel="noopener noreferrer"` : 'div'} class="${stripClass}">
                ${sp.logo ? `<div class="sponsor-logo-pedestal${isCharity ? ' is-charity' : ''}"><img src="${escapeHtml(sp.logo)}" alt="${escapeHtml(sp.name)}" loading="lazy"></div>` : ''}
                <div class="sponsor-strip-meta">
                  <div class="${kickerClass}">${kickerText}</div>
                  <div class="sponsor-strip-name">${escapeHtml(sp.name)}</div>
                </div>
                ${sp.url ? '<i class="fa-solid fa-arrow-up-right-from-square" style="font-size:11px; color:var(--text-muted); margin-left:auto;"></i>' : ''}
              </${sp.url ? 'a' : 'div'}>
            `;
          }).join('')}
        </div>
      ` : '';

      const allStreets = state.streetsByRoute.get(String(route.id)) || [];
      const plannedStops = getRoutePlannedStops(route);
      const isExpanded = state.expandedRouteStreets.has(String(route.id)) || Boolean(q);
      const previewStreets = isExpanded ? allStreets : allStreets.slice(0, 5);
      const hiddenCount = Math.max(0, allStreets.length - previewStreets.length);

      const stopsHtml = plannedStops.length > 0 ? `
        <div class="route-planned-stops-wrap">
          <div class="route-stops-header">
            <span class="route-stops-kicker">
              <i class="fa-solid fa-location-dot" style="color:#ef4444;"></i>
              Planned Stops & Photo Points (${plannedStops.length})
            </span>
            <span class="route-stops-hint">Tap stop to fly on map</span>
          </div>
          <div class="route-stops-chips">
            ${plannedStops.map((st, sIdx) => {
              const matched = q && st.name.toLowerCase().includes(q);
              const arrived = state.arrivedStopKeys && state.arrivedStopKeys.has(String(st.id));
              const dwellStr = st.allocated_mins > 0 ? `<span class="stop-dwell">(${st.allocated_mins}m)</span>` : '';
              const hasCoords = st.lat !== null && st.lng !== null;
              return `
                <button
                  type="button"
                  class="route-stop-chip${matched ? ' matched' : ''}${arrived ? ' is-arrived' : ''}"
                  data-fly-stop-route="${escapeHtml(route.id)}"
                  data-stop-key="${escapeHtml(st.id)}"
                  data-stop-lat="${hasCoords ? st.lat : ''}"
                  data-stop-lng="${hasCoords ? st.lng : ''}"
                  data-stop-name="${escapeHtml(st.name)}"
                  data-stop-idx="${sIdx + 1}"
                  title="Fly map to Stop #${sIdx + 1}: ${escapeHtml(st.name)}"
                >
                  <span class="stop-num-badge">${arrived ? '✓' : (sIdx + 1)}</span>
                  <span class="stop-name-text">${escapeHtml(st.name)}</span>
                  ${dwellStr}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : '';

      const streetsHtml = allStreets.length > 0 ? `
        <div class="route-streets-wrap">
          ${previewStreets.map(st => {
            const matched = q && st.toLowerCase().includes(q);
            return `<span class="street-chip${matched ? ' matched' : ''}">${escapeHtml(st)}</span>`;
          }).join('')}
          ${hiddenCount > 0 ? `<button type="button" class="street-more-btn" data-expand-route="${escapeHtml(route.id)}">+${hiddenCount} more streets</button>` : (allStreets.length > 5 && !q ? `<button type="button" class="street-more-btn" data-expand-route="${escapeHtml(route.id)}">Show fewer</button>` : '')}
        </div>
      ` : isStaticRoute ? `
        <div style="font-size:12px; color:var(--text-muted); display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-location-dot" style="color:var(--primary);"></i>
          <span>Stationary Santa appearance / grotto visit · Meet Santa in person!</span>
        </div>
      ` : `<div style="font-size:12px; color:var(--text-muted);">Tap "Show on Map" to view the full GPX road corridor.</div>`;

      const cardClasses = [
        'route-card-v2',
        isSelected ? 'is-selected' : '',
        (today || live) ? 'is-tonight' : '',
        postponed ? 'is-postponed' : ''
      ].filter(Boolean).join(' ');

      return `
        <article class="${cardClasses}" data-route-card="${escapeHtml(route.id)}">
          <div class="route-card-top">
            <div class="date-calendar-Leaf tabular">
              <div class="date-leaf-month">${escapeHtml(monthStr)}</div>
              <div class="date-leaf-day brand-font">${escapeHtml(dayStr)}</div>
              <div class="date-leaf-dow">${escapeHtml(dowStr)}</div>
            </div>
            <div class="route-head-info">
              <div class="route-status-row">
                ${statusBadge}
                ${allStreets.length > 0 ? `<span class="r-badge tabular">${allStreets.length} Streets</span>` : ''}
                ${plannedStops.length > 0 ? `<span class="r-badge tabular r-badge-stops"><i class="fa-solid fa-location-dot"></i> ${plannedStops.length} Planned Stop${plannedStops.length !== 1 ? 's' : ''}</span>` : ''}
              </div>
              <h3 class="route-name-title">${escapeHtml(route.name)}</h3>
              <div class="route-time-line tabular">
                <span><i class="fa-regular fa-clock" style="color:var(--primary);"></i> ${escapeHtml(route.start_time || '18:00')} – ${escapeHtml(route.end_time || '20:30')}</span>
              </div>
            </div>
          </div>

          ${postponed && route.postponed_note ? `<div style="font-size:12px; color:#fcd34d; background:rgba(245,158,11,0.12); padding:8px 10px; border-radius:9px;">${escapeHtml(route.postponed_note)}</div>` : ''}
          ${staticBannerHtml}
          ${sponsorHtml}
          ${stopsHtml}
          ${streetsHtml}

          <div class="route-card-actions">
            <button type="button" class="r-action-btn" data-map-route="${escapeHtml(route.id)}" data-is-live="${live ? '1' : '0'}">
              <i class="fa-solid ${live ? 'fa-satellite-dish' : 'fa-map-location-dot'}" style="color:${live ? '#ef4444' : 'var(--primary)'};"></i>
              <span>${live ? 'Track Live' : 'Show on Map'}</span>
            </button>
            <button type="button" class="r-action-btn" data-notify-route="${escapeHtml(route.id)}">
              <i class="fa-solid fa-bell"></i>
              <span>Alert Me</span>
            </button>
            <button type="button" class="r-action-btn icon-only" data-ics-route="${escapeHtml(route.id)}" title="Add route night to phone calendar" aria-label="Add to calendar">
              <i class="fa-regular fa-calendar-plus"></i>
            </button>
          </div>
        </article>
      `;
    }).join('');

    // Wire Route Card Interactions
    grid.querySelectorAll('[data-route-card]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('a')) return;
        const rId = card.getAttribute('data-route-card');
        if (rId) selectRouteAndFocus(rId, true);
      });
    });

    grid.querySelectorAll('[data-fly-stop-route]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rId = btn.getAttribute('data-fly-stop-route');
        const lat = parseFloat(btn.getAttribute('data-stop-lat'));
        const lng = parseFloat(btn.getAttribute('data-stop-lng'));
        const name = btn.getAttribute('data-stop-name') || '';
        const stopIdx = parseInt(btn.getAttribute('data-stop-idx'), 10) || 1;

        // 1. Focus route and smoothly scroll to map
        selectRouteAndFocus(rId, true);

        // 2. Instruct address-iframe map to fly to this stop pin and open popup
        const addressIframe = document.getElementById('address-iframe');
        if (addressIframe && addressIframe.contentWindow && !isNaN(lat) && !isNaN(lng)) {
          try {
            addressIframe.contentWindow.postMessage({
              type: 'turbosanta-focus-stop',
              routeId: String(rId),
              lat: lat,
              lng: lng,
              name: name,
              stopNum: stopIdx
            }, '*');
          } catch (_) {}
        }
      });
    });

    grid.querySelectorAll('[data-expand-route]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rId = btn.getAttribute('data-expand-route');
        if (state.expandedRouteStreets.has(rId)) state.expandedRouteStreets.delete(rId);
        else state.expandedRouteStreets.add(rId);
        renderRoutesGrid();
      });
    });

    grid.querySelectorAll('[data-map-route]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rId = btn.getAttribute('data-map-route');
        const isLive = btn.getAttribute('data-is-live') === '1';
        selectRouteAndFocus(rId, true, isLive);
      });
    });

    grid.querySelectorAll('[data-notify-route]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDoorstepAlertModal({ routeId: btn.getAttribute('data-notify-route') });
      });
    });

    grid.querySelectorAll('[data-ics-route]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = state.routes.find(x => String(x.id) === String(btn.getAttribute('data-ics-route')));
        if (r) downloadRouteIcs(r);
      });
    });
  }

  function renderFundraisingAndImpact() {
    const table = state.payload?.table || {};
    const hasDonate = hasDonationLink(table);
    const currency = table.currency || '£';
    const isGa = isGiftAidEnabled(table);
    const internalRaised = Number(table.total_raised || 0);
    const externalRaised = Number(table.external_raised_total || 0);
    const giftAidBonus = isGa ? Number(state.payload?.gift_aid?.giftAid || 0) : 0;
    // table.total_raised already includes synced donations (SumUp, JustGiving, Ticket Tailor);
    // external_raised_total is only a fallback if no donation rows are present.
    const baseRaised = internalRaised > 0 ? internalRaised : externalRaised;
    const totalRaised = baseRaised + giftAidBonus;
    const goal = Number(table.fundraising_goal || 5000);

    const impactSection = document.getElementById('impact');
    const navImpactLink = document.getElementById('nav-impact-link');
    const fundraiserCard = document.getElementById('fundraiser-card');
    const sideStack = document.getElementById('impact-side-stack');

    const isGrantsActive = isGrantNominationsEnabled(table);
    const isCrewActive = isVolunteerCrewEnabled(table);
    const hasAnyImpactContent = Boolean(
      hasDonate ||
      totalRaised > 0 ||
      isCrewActive ||
      isGrantsActive ||
      (state.payload?.approved_grants && state.payload.approved_grants.length > 0) ||
      (state.payload?.partners && state.payload.partners.length > 0)
    );

    if (impactSection) {
      impactSection.style.display = hasAnyImpactContent ? '' : 'none';
    }
    if (navImpactLink) {
      navImpactLink.style.display = hasAnyImpactContent ? '' : 'none';
    }

    const showFundraiserCard = hasDonate || totalRaised > 0;
    if (fundraiserCard) {
      fundraiserCard.style.display = showFundraiserCard ? '' : 'none';
    }
    if (sideStack) {
      sideStack.classList.toggle('span-full', !showFundraiserCard);
    }

    const impactEyebrow = document.querySelector('#impact .section-head .section-eyebrow');
    const impactTitle = document.querySelector('#impact .section-head .section-title');
    const impactSubtitle = document.querySelector('#impact .section-head .section-subtitle');
    const grantBeneficiariesTitle = document.querySelector('#grant-beneficiaries-card h3');
    const grantBeneficiariesDesc = document.querySelector('#grant-beneficiaries-card p');
    const volunteerCrewDesc = document.querySelector('#volunteer-crew-card p');

    if (!showFundraiserCard) {
      if (impactEyebrow) impactEyebrow.innerHTML = '<i class="fa-solid fa-heart-circle-check"></i> 100% Volunteer Community Sleigh';
      if (impactTitle) impactTitle.innerHTML = 'SUPPORTING OUR <span class="hl">COMMUNITY</span>';
      if (impactSubtitle) impactSubtitle.textContent = 'Our volunteers give their evenings for free to bring festive joy to local families, visit residential streets, and support community good causes and local food banks.';
      if (grantBeneficiariesTitle) grantBeneficiariesTitle.innerHTML = 'Supporting Our <span class="hl">Community</span>';
      if (grantBeneficiariesDesc) {
        grantBeneficiariesDesc.innerHTML = `Work carried out by <strong id="impact-charity-name" style="color:#fff;">our Round Table</strong> brings festive joy to families and supports local community projects, schools, and food banks across our area.`;
      }
      if (volunteerCrewDesc) {
        volunteerCrewDesc.textContent = 'Community groups, sports clubs, friends, and neighbours are welcome! Help us spread festive cheer and support our local community.';
      }
    } else {
      if (impactEyebrow) impactEyebrow.innerHTML = '<i class="fa-solid fa-heart-circle-check"></i> 100% Volunteer-Run Charity Appeal';
      if (impactTitle) impactTitle.innerHTML = 'EVERY PENNY STAYS <span class="hl">LOCAL</span>';
      if (impactSubtitle) impactSubtitle.textContent = 'Our elves give their evenings for free so every pound collected on the doorstep or donated online goes straight to local good causes, grassroots clubs, and families in need.';
      if (grantBeneficiariesTitle) grantBeneficiariesTitle.innerHTML = 'Where Your <span class="hl">Donations Go</span>';
      if (grantBeneficiariesDesc) {
        grantBeneficiariesDesc.innerHTML = `Funds raised by <strong id="impact-charity-name" style="color:#fff;">our Round Table</strong> directly support local charities, youth groups, schools, and community projects across our area.`;
      }
      if (volunteerCrewDesc) {
        volunteerCrewDesc.textContent = 'Community groups, sports clubs, friends, and neighbours are welcome! Help us walk the streets with buckets and spread festive cheer.';
      }
    }

    const kicker = document.getElementById('fundraiser-kicker');
    const bigAmt = document.getElementById('fundraiser-big-amount');
    const goalLbl = document.getElementById('fundraiser-goal-label');
    const bar = document.getElementById('fundraiser-bar');
    const subnote = document.getElementById('fundraiser-subnote');

    if (totalRaised > 0) {
      const pct = goal > 0 ? Math.min(100, Math.max(6, Math.round((totalRaised / goal) * 100))) : 100;
      if (kicker) kicker.innerHTML = `<i class="fa-solid fa-fire"></i> Live Community Total (${pct}% of Goal)`;
      if (bigAmt) bigAmt.textContent = `${currency}${totalRaised.toLocaleString('en-GB', { minimumFractionDigits: totalRaised % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
      if (goalLbl) goalLbl.textContent = `Target: ${currency}${goal.toLocaleString('en-GB')}`;
      if (bar) bar.style.width = `${pct}%`;
      if (subnote) {
        const count = Number(state.payload?.donation_count || 0);
        subnote.textContent = count > 0
          ? `Supported by ${count} generous doorstep & online donations${isGa && giftAidBonus > 0 ? ` (including ${currency}${giftAidBonus.toFixed(2)} HMRC Gift Aid)` : ''}!`
          : 'Every penny goes directly to local community charities and good causes.';
      }
    } else {
      // Pre-Season Launch Mode: Inspiring & purposeful instead of an empty £0 bar
      if (kicker) kicker.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> ${new Date().getFullYear()} Community Appeal Target`;
      if (bigAmt) bigAmt.textContent = `${currency}${goal.toLocaleString('en-GB')}`;
      if (goalLbl) goalLbl.textContent = '100% Volunteer-Run • Zero Admin Cut';
      if (bar) bar.style.width = '12%';
      if (subnote) {
        subnote.textContent = isGa
          ? 'Be among the first supporters of this year’s sleigh appeal — every £1 becomes £1.25 with free HMRC Gift Aid!'
          : 'Be among the first supporters of this year’s sleigh appeal — 100% of donations go directly to local community charities and good causes.';
      }
    }

    const charityEl = document.getElementById('impact-charity-name');
    if (charityEl) {
      const cName = table.charity_name || table.sleigh_display_name || 'our Round Table';
      const cNum = table.charity_number ? ` (Registered Charity #${table.charity_number})` : '';
      charityEl.textContent = `${cName}${cNum}`;
    }

    // Beneficiaries & Approved Public Grants + Charity Partners
    const chipsWrap = document.getElementById('beneficiary-chips');
    if (chipsWrap) {
      const names = new Set();
      (state.payload?.approved_grants || []).forEach(g => {
        const n = String(g.org_name || g.organisation_name || '').trim();
        if (n) names.add(n);
      });
      (state.payload?.partners || []).forEach(p => {
        if (/charity|rescue|mind|hospice|food|trust/i.test(String(p.role || '') + ' ' + String(p.name || ''))) {
          if (p.name) names.add(String(p.name).trim());
        }
      });

      if (names.size > 0) {
        chipsWrap.innerHTML = Array.from(names).map(n => `
          <span class="beneficiary-chip"><i class="fa-solid fa-heart" style="color:var(--primary);"></i> ${escapeHtml(n)}</span>
        `).join('');
      } else {
        chipsWrap.innerHTML = `
          <span class="beneficiary-chip"><i class="fa-solid fa-school" style="color:var(--primary);"></i> Local Schools &amp; Youth Clubs</span>
          <span class="beneficiary-chip"><i class="fa-solid fa-basket-shopping" style="color:var(--primary);"></i> Community Food Banks</span>
          <span class="beneficiary-chip"><i class="fa-solid fa-hand-holding-heart" style="color:var(--primary);"></i> Grassroots Charities</span>
        `;
      }
    }

    const grantWrap = document.getElementById('grant-action-wrap');
    const grantBtn = document.getElementById('open-grant-btn');
    if (grantWrap) {
      grantWrap.style.display = isGrantsActive ? 'block' : 'none';
    } else if (grantBtn) {
      grantBtn.style.display = isGrantsActive ? 'flex' : 'none';
    }

    // Toggle Volunteer Crew Card based on table setting
    const crewCard = document.getElementById('volunteer-crew-card');
    const heroVolunteerLink = document.getElementById('hero-volunteer-cta');
    const heroDonateBtn = document.getElementById('hero-donate-cta');
    if (crewCard) {
      crewCard.style.display = isCrewActive ? '' : 'none';
    }
    if (heroVolunteerLink) {
      heroVolunteerLink.style.display = isCrewActive ? 'inline-flex' : 'none';
      heroVolunteerLink.classList.toggle('span-full', !hasDonate);
    }
    if (heroDonateBtn) {
      heroDonateBtn.style.display = hasDonate ? 'inline-flex' : 'none';
      heroDonateBtn.classList.toggle('span-full', !isCrewActive);
    }

    // Toggle Gift Aid Calculator and Buttons based on table setting
    const calcBox = document.getElementById('giftaid-calc-box');
    if (calcBox) calcBox.style.display = (hasDonate && isGa) ? 'block' : 'none';

    const cashGaWrap = document.getElementById('impact-cash-ga-wrap');
    if (cashGaWrap) cashGaWrap.style.display = (hasDonate && isGa) ? 'block' : 'none';

    const directBtn = document.getElementById('impact-direct-btn');
    const directLbl = document.getElementById('impact-direct-btn-label');
    const donateUrl = table.donate_url || table.justgiving_url || '';
    if (directBtn) {
      directBtn.style.display = (hasDonate && isGa && donateUrl) ? 'inline-flex' : 'none';
      if (directLbl && donateUrl) {
        const platformName = /zeffy/i.test(donateUrl) ? 'Zeffy' : /justgiving/i.test(donateUrl) ? 'JustGiving' : 'Online Form';
        directLbl.textContent = `Donate Directly (${platformName})`;
      }
      directBtn.onclick = () => {
        openDonateFlow({ direct: true });
      };
    }

    const donateBtn = document.getElementById('impact-donate-btn');
    if (donateBtn) {
      donateBtn.style.display = hasDonate ? 'inline-flex' : 'none';
      donateBtn.innerHTML = isGa
        ? '<i class="fa-solid fa-wand-magic-sparkles"></i><span>Boost by +25% &amp; Donate</span>'
        : '<i class="fa-solid fa-heart"></i><span>Donate Online to Sleigh Appeal</span>';
    }

    if (isGa) {
      updateGiftAidCalculator(state.selectedTierAmount);
    }
  }

  function updateGiftAidCalculator(amt) {
    state.selectedTierAmount = Number(amt) || 5;
    document.querySelectorAll('.tier-pill').forEach(btn => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-amt')) === state.selectedTierAmount);
    });
    const bonus = state.selectedTierAmount * 0.25;
    const total = state.selectedTierAmount + bonus;
    const baseEl = document.getElementById('calc-base');
    const bonusEl = document.getElementById('calc-bonus');
    const totalEl = document.getElementById('calc-total');
    if (baseEl) baseEl.textContent = `£${state.selectedTierAmount.toFixed(2)}`;
    if (bonusEl) bonusEl.textContent = `£${bonus.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `£${total.toFixed(2)}`;

    const modalAmt = document.getElementById('v2-ga-amount');
    if (modalAmt) modalAmt.value = String(state.selectedTierAmount);
  }

  function renderModularSlots() {
    const container = document.getElementById('modular-feature-slots');
    if (!container) return;

    const table = state.payload?.table || {};
    const settings = state.payload?.settings || {};
    const slug = state.slug || 'beverley';

    const resolveSlot = (slotVal) => {
      if (!slotVal) return null;
      const s = String(slotVal).trim().toLowerCase();
      if (!s || s === 'none' || s === 'disabled' || s === 'false' || s === 'null') return null;
      return s;
    };

    const raw1 = resolveSlot(table.public_slot_1 || settings.public_slot_1);
    const raw2 = resolveSlot(table.public_slot_2 || settings.public_slot_2);

    const slot1 = (raw1 && PUBLIC_FEATURE_CATALOG[raw1]) ? PUBLIC_FEATURE_CATALOG[raw1] : null;
    const slot2 = (raw2 && raw2 !== raw1 && PUBLIC_FEATURE_CATALOG[raw2]) ? PUBLIC_FEATURE_CATALOG[raw2] : null;

    const activeSlots = [slot1, slot2].filter(Boolean);
    const slotSignature = activeSlots.map(s => s.id).join(',');

    // Synchronize Desktop Nav Links (Inserted right before Memory Wall)
    document.querySelectorAll('.nav-modular-slot').forEach(n => n.remove());
    const navLinks = document.querySelector('.desktop-nav');
    const navTarget = document.getElementById('nav-memory-wall') || document.querySelector('.desktop-nav a[href="#memories"]');
    if (navLinks && activeSlots.length) {
      activeSlots.forEach(slot => {
        const navA = document.createElement('a');
        navA.href = '#' + slot.anchorId;
        navA.textContent = slot.navLabel;
        navA.className = 'nav-modular-slot';
        if (navTarget) navLinks.insertBefore(navA, navTarget);
        else navLinks.appendChild(navA);
      });
    }

    // Prevent tearing down and reloading active iframes (such as live Santa calls) on background intervals
    if (container.dataset.renderedSlots === slotSignature) {
      return;
    }
    container.dataset.renderedSlots = slotSignature;
    container.innerHTML = '';

    if (!activeSlots.length) return;

    const primaryHex = table.primary_color || '#D31C1C';
    const accentHex = table.accent_color || '#FBAF33';

    activeSlots.forEach(slot => {
      const isSantaChat = slot.id === 'santa_chat';
      let targetSrc = slot.embedSrc(slug);
      if (!isSantaChat) {
        const joinChar = targetSrc.includes('?') ? '&' : '?';
        targetSrc += joinChar + 'embed=1&primary=' + encodeURIComponent(primaryHex) + '&accent=' + encodeURIComponent(accentHex);
      }

      const sec = document.createElement('section');
      sec.className = 'page-section modular-slot-section';
      sec.id = slot.anchorId;

      const fsSrc = slot.fullscreenSrc ? slot.fullscreenSrc(slug) : null;

      sec.innerHTML = `
        <div class="container" style="max-width:${slot.maxWidth || 1000}px;">
          <div class="section-head">
            <div>
              <div class="section-eyebrow"><i class="fa-solid fa-sparkles"></i> ${escapeHtml(slot.badge || 'Interactive Lapland Experience')}</div>
              <h2 class="section-title">${slot.title} <span class="hl">${slot.titleHighlight}</span></h2>
              <p class="section-subtitle">${escapeHtml(slot.description || '')}</p>
            </div>
          </div>
          <div class="iframe-container">
            <div class="iframe-chrome">
              <div class="iframe-chrome-left">
                <span class="chrome-pulse" aria-hidden="true"></span>
                <span>${escapeHtml(slot.badge || slot.navLabel)}</span>
              </div>
              <div class="iframe-chrome-actions">
                ${fsSrc ? `
                  <a class="tracker-fs" href="${escapeHtml(fsSrc)}" target="_blank" rel="noopener">
                    <span>${escapeHtml(slot.fullscreenLabel || 'Open Full-Screen')}</span>
                    <i class="fa-solid fa-up-right-from-square"></i>
                  </a>
                ` : ''}
              </div>
            </div>
            <iframe
              id="${slot.anchorId}-iframe"
              class="modular-slot-iframe"
              height="${slot.height || 720}"
              title="${escapeHtml(slot.title)} ${escapeHtml(slot.titleHighlight)}"
              allow="${isSantaChat ? 'microphone *; autoplay *; speaker-selection *; clipboard-write *' : 'camera; microphone; geolocation; autoplay'}"
              loading="${isSantaChat ? 'eager' : 'lazy'}"
              scrolling="no"
              src="${targetSrc}"
            ></iframe>
          </div>
        </div>
      `;

      container.appendChild(sec);
    });
  }

  async function loadAndRenderMemoryWall() {
    const memSection = document.getElementById('memories');
    const navLink = document.getElementById('nav-memory-wall');
    const grid = document.getElementById('memory-wall-grid');
    const memEnabled = isMemoryBookEnabled();

    if (memSection) memSection.style.display = memEnabled ? '' : 'none';
    if (navLink) navLink.style.display = memEnabled ? '' : 'none';
    if (!grid || !memEnabled) return;

    const activeSlug = state.payload?.table?.slug || state.slug;
    let items = [];
    try {
      const res = await fetch(`${API_ORIGIN}/api/memory-book?table=${encodeURIComponent(activeSlug)}`);
      const data = await res.json();
      if (data && data.enabled === false) {
        if (memSection) memSection.style.display = 'none';
        if (navLink) navLink.style.display = 'none';
        return;
      }
      if (Array.isArray(data?.items)) items = data.items;
    } catch (e) {}

    const uploadCardHtml = `
      <div class="memory-upload-tile" id="inline-memory-upload-tile" role="button" tabindex="0">
        <div style="font-size:34px;">📸</div>
        <h3 style="font-size:17px; color:#fff;">Add Your Sleigh Photo</h3>
        <p style="font-size:12.5px; color:var(--text-secondary); max-width:240px;">
          Spotted Santa tonight? Tap to upload your pavement photo to our community memory wall!
        </p>
        <span class="mini-action-pill">Upload Photo</span>
      </div>
    `;

    const photosHtml = items.slice(0, 7).map(item => {
      const dateStr = item.created_at ? new Date(item.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      return `
        <div class="polaroid-card" data-full-img="${escapeHtml(item.media_url)}" data-caption="${escapeHtml(item.caption || 'Spotted Santa!')}">
          <div class="polaroid-img-wrap">
            <img src="${escapeHtml(item.media_url)}" alt="${escapeHtml(item.caption || 'Santa Sleigh Memory')}" loading="lazy">
          </div>
          <div class="polaroid-caption">${escapeHtml(item.caption || 'Spotted Santa!')}</div>
          ${dateStr ? `<div class="polaroid-date">${escapeHtml(dateStr)}</div>` : ''}
        </div>
      `;
    }).join('');

    grid.innerHTML = photosHtml + uploadCardHtml;

    document.getElementById('inline-memory-upload-tile')?.addEventListener('click', () => openModal('photo-modal'));

    grid.querySelectorAll('.polaroid-card').forEach(card => {
      card.addEventListener('click', () => {
        const imgUrl = card.getAttribute('data-full-img');
        if (imgUrl) window.open(imgUrl, '_blank', 'noopener');
      });
    });
  }

  function renderCharityAppeals() {
    const section = document.getElementById('charity-appeals');
    const grid = document.getElementById('appeals-cards-grid');
    if (!section || !grid) return;

    let rawAppeals = state.payload?.supported_appeals;
    if (!rawAppeals && state.payload?.table?.supported_appeals) {
      rawAppeals = state.payload.table.supported_appeals;
    }
    if (!rawAppeals && state.payload?.table?.supported_appeals_json) {
      try {
        rawAppeals = typeof state.payload.table.supported_appeals_json === 'string'
          ? JSON.parse(state.payload.table.supported_appeals_json)
          : state.payload.table.supported_appeals_json;
      } catch (e) {}
    }

    const appeals = Array.isArray(rawAppeals)
      ? rawAppeals.filter(a => a && (a.name || a.charity_name))
      : [];

    if (appeals.length === 0) {
      section.style.display = 'none';
      return;
    }

    const subEl = section.querySelector('.section-subtitle');
    if (subEl) {
      if (!hasDonationLink(state.payload?.table)) {
        subEl.textContent = 'Our sleigh tour is collecting physical donations on the streets for our official charity partners. Please see guidelines and accepted items below:';
      } else {
        subEl.textContent = 'Along with raising funds, our sleigh tour is collecting physical donations on the streets for our official charity partners. Please see guidelines and conditions below:';
      }
    }

    section.style.display = 'block';
    grid.innerHTML = appeals.map(a => {
      const name = a.name || a.charity_name || 'Special Charity Appeal';
      const badge = a.badge || a.category || 'Supported Appeal';
      const desc = a.description || a.desc || '';
      const conditions = a.conditions || a.accepted_items || '';
      const handover = a.handover || a.how_to_donate || '';
      const url = a.url || a.link || '';
      const logo = a.logo || a.logo_url || '';

      const logoHtml = logo
        ? `<div class="appeal-logo-stage"><img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" loading="lazy"></div>`
        : '';
      const conditionsHtml = conditions
        ? `<div class="appeal-conditions-box">
            <div class="appeal-conditions-header">
              <i class="fa-solid fa-clipboard-check"></i>
              <span>Conditions &amp; What We Can Accept:</span>
            </div>
            <div class="appeal-conditions-content">${escapeHtml(conditions)}</div>
          </div>`
        : '';
      const handoverHtml = handover
        ? `<div class="appeal-handover-box">
            <i class="fa-solid fa-hand-holding-heart" style="font-size:16px; flex-shrink:0;"></i>
            <span><strong>How to Donate on Route:</strong> ${escapeHtml(handover)}</span>
          </div>`
        : '';
      const linkHtml = url
        ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="appeal-link-btn">
            <span>Learn More About ${escapeHtml(name)}</span>
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:11px;"></i>
          </a>`
        : '';

      return `
        <div class="appeal-card">
          <div class="appeal-header">
            <div>
              <span class="appeal-badge"><i class="fa-solid fa-heart"></i> ${escapeHtml(badge)}</span>
              <h3 class="appeal-title">${escapeHtml(name)}</h3>
            </div>
            ${logoHtml}
          </div>
          ${desc ? `<p class="appeal-desc">${escapeHtml(desc)}</p>` : ''}
          ${conditionsHtml}
          ${handoverHtml}
          ${linkHtml}
        </div>
      `;
    }).join('');
  }

  function renderPartnersPedestal() {
    const section = document.getElementById('partners');
    const grid = document.getElementById('partners-pedestal-grid');
    if (!section || !grid) return;

    const charities = [];
    const officialPartners = [];
    const routeSponsors = [];
    const seen = new Set();

    const addAttribution = (targetArr, name, logo, url, role, type) => {
      const cleanName = String(name || '').trim();
      if (!cleanName && !logo) return;
      const key = (cleanName || logo).toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      targetArr.push({
        name: cleanName || (type === 'charity' ? 'Charity Beneficiary' : 'Community Partner'),
        logo: logo || '',
        url: url || '',
        role: role || (type === 'charity' ? 'Charity Beneficiary' : 'Official Partner'),
        type: type || 'sponsor'
      });
    };

    // 1. Table-wide Beneficiary Charities (from partners settings) - TIER 1 TOP
    // Note: Physical street collection drives (supported_appeals) render exclusively in #charity-appeals to avoid duplication.
    (state.payload?.partners || []).forEach(p => {
      if (isCharityPartner(p)) {
        addAttribution(charities, p.name, p.logo || p.logo_url, p.url || p.link, p.role ? (p.role.startsWith('❤️') ? p.role : `❤️ ${p.role}`) : '❤️ Official Charity Beneficiary', 'charity');
      }
    });

    // 2. Beneficiary Charities across all routes - TIER 1 TOP
    state.routes.forEach(r => {
      getRouteSponsors(r).forEach(sp => {
        if (sp.type === 'charity' || isCharityPartner(sp)) {
          addAttribution(charities, sp.name, sp.logo, sp.url, `❤️ ${r.name || 'Route'} Beneficiary`, 'charity');
        }
      });
    });

    // 3. Official Table Headline Commercial Partners from settings - TIER 2
    (state.payload?.partners || []).forEach(p => {
      if (!isCharityPartner(p)) {
        addAttribution(officialPartners, p.name, p.logo || p.logo_url, p.url || p.link, p.role ? (p.role.startsWith('⭐') ? p.role : `⭐ ${p.role}`) : '⭐ Official Partner', 'official_partner');
      }
    });

    // 4. Route Corporate Business Sponsors across all routes - TIER 3
    state.routes.forEach(r => {
      getRouteSponsors(r).forEach(sp => {
        if (sp.type !== 'charity' && !isCharityPartner(sp)) {
          addAttribution(routeSponsors, sp.name, sp.logo, sp.url, `🏢 ${r.name || 'Route'} Sponsor`, 'sponsor');
        }
      });
    });

    const merged = [...charities, ...officialPartners, ...routeSponsors];

    if (merged.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';
    grid.innerHTML = merged.map(p => {
      const tag = p.url ? 'a' : 'div';
      const attrs = p.url ? `href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer"` : '';
      const isCharity = p.type === 'charity';
      const isOfficial = p.type === 'official_partner';
      const cardClass = isCharity ? 'partner-pedestal-card is-charity' : (isOfficial ? 'partner-pedestal-card is-official' : 'partner-pedestal-card');
      const roleClass = isCharity ? 'partner-role-pill is-charity' : (isOfficial ? 'partner-role-pill is-official' : 'partner-role-pill');
      return `
        <${tag} ${attrs} class="${cardClass}">
          ${p.logo ? `<div class="partner-logo-stage"><img src="${escapeHtml(p.logo)}" alt="${escapeHtml(p.name)}" loading="lazy"></div>` : ''}
          <span class="${roleClass}">${escapeHtml(p.role)}</span>
          <div class="partner-name">${escapeHtml(p.name)}</div>
        </${tag}>
      `;
    }).join('');
  }

  const DEFAULT_FAQS = [
    {
      q: "Will you definitely come down my exact street?",
      a: "Our published routes are a guide, not a guarantee. We are 100% volunteer-run and depend on safe road conditions, weather, and clear access around parked cars. Follow the live GPS radar above or set a 250m Doorstep Alert to see our exact progress!"
    },
    {
      q: "Why didn't the sleigh turn into my cul-de-sac?",
      a: "The towing vehicle and sleigh trailer are long and cannot safely reverse down tight cul-de-sacs blocked by evening parking. If you live in a tight close, pop out to the main junction corner when you get your approaching alert to wave to Santa!"
    },
    {
      q: "Can children climb onto the sleigh for photos?",
      a: "For safety and insurance reasons, nobody may climb onto the sleigh during street routes. You are very welcome to take photos with Santa waving from the sleigh while standing safely on the pavement!"
    },
    {
      q: "Do your elves take contactless cards as well as cash?",
      a: "Yes! Our street collectors carry traditional sealed buckets for coins and notes, QR codes on their lanyards, and contactless tap-to-donate options — or you can donate online right here."
    }
  ];

  function renderFaqs() {
    const section = document.getElementById('faq');
    const container = document.getElementById('faq-two-col');
    if (!section || !container) return;

    let faqs = state.payload?.table?.faqs || state.payload?.faqs;
    if (!faqs && (state.payload?.table?.faqs_json || state.payload?.faqs_json)) {
      try {
        const raw = state.payload?.table?.faqs_json || state.payload?.faqs_json;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed)) faqs = parsed;
      } catch (_) {}
    }

    if (faqs === undefined || faqs === null) {
      faqs = DEFAULT_FAQS;
    }

    if (!Array.isArray(faqs)) {
      faqs = DEFAULT_FAQS;
    }

    let validFaqs = faqs.map(f => ({
      q: String(f?.q || f?.question || '').trim(),
      a: String(f?.a || f?.answer || '').trim()
    })).filter(f => Boolean(f.q));

    if (!hasDonationLink(state.payload?.table)) {
      validFaqs = validFaqs.map(f => ({
        ...f,
        a: f.a.replace(/\s*[—–-]\s*or you can donate online right here\.?/i, '.')
      }));
    }

    if (validFaqs.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';
    container.innerHTML = validFaqs.map(f => `
      <details class="faq-card">
        <summary>
          <span>${escapeHtml(f.q)}</span>
          <i class="fa-solid fa-chevron-down" style="color:var(--primary);"></i>
        </summary>
        <div class="faq-answer">
          ${escapeHtml(f.a)}
        </div>
      </details>
    `).join('');
  }

  // --- Unified White Pods Engine (legacy no-op fallback) ---
  function adaptLogoContrast(img) {
    // Pre-calibrated assets are delivered directly for white pods
  }
  window.adaptLogoContrast = adaptLogoContrast;

  async function loadAndStartCheerTicker() {
    try {
      const res = await fetch(`${API_ORIGIN}/api/messages?table=${encodeURIComponent(state.slug)}`);
      const data = await res.json();
      state.cheerMessages = Array.isArray(data?.messages) ? data.messages : [];
    } catch (e) {
      state.cheerMessages = [];
    }

    const tickerEl = document.getElementById('cheer-ticker-text');
    if (!tickerEl) return;

    const fallbackCheers = [
      'Wave to Santa and our volunteer elves when the sleigh passes your street!',
      '100% of every coin and contactless tap goes back to local community causes!',
      'Tip: Tap "Pin Alert" on the radar to get an email when Santa is 250m away!'
    ];

    const pool = state.cheerMessages.length > 0
      ? state.cheerMessages.map(m => `"${m.message}" — ${m.author_name || 'Local Supporter'}`)
      : fallbackCheers;

    tickerEl.textContent = pool[0];
    if (pool.length > 1) {
      setInterval(() => {
        state.cheerIndex = (state.cheerIndex + 1) % pool.length;
        tickerEl.textContent = pool[state.cheerIndex];
      }, 6500);
    }
  }

  // --- Background Media & Sleigh Jingles ---
  function applyBackgroundAndMusic() {
    const table = state.payload?.table || {};
    const bgLayer = document.getElementById('sky-bg-layer');
    const bgOverlay = document.getElementById('sky-bg-overlay');
    const heroCard = document.getElementById('hero-card');
    const heroVideoWrap = document.getElementById('hero-video-wrap');
    const heroVideoEl = document.getElementById('hero-bg-video');

    const slug = state.slug || 'beverley';
    const storedBgMode = localStorage.getItem(`turbosanta_${slug}_bg_mode`);
    const storedVideoUrl = localStorage.getItem(`turbosanta_${slug}_bg_video_url`) || localStorage.getItem(`turbosanta_${slug}_bg_video`);

    const apiMode = String(table.background_mode || table.bg_mode || '').trim().toLowerCase();
    const localMode = String(storedBgMode || '').trim().toLowerCase();
    const customVideo = String(
      table.background_video_url ||
      table.bg_video_url ||
      table.bg_video ||
      table.video_url ||
      storedVideoUrl ||
      ''
    ).trim();

    // Mode determination matching Turnkey Admin portal:
    // 'image' (default) -> Static Image (custom uploaded image if set, else default /icons/site_background.png)
    // 'video' | 'default_video' -> Default Video loop
    // 'custom_video' | 'custom' -> Custom Video loop
    const bgMode = (apiMode !== '') ? apiMode : (localMode || 'image');
    try {
      if (apiMode !== '') localStorage.setItem(`turbosanta_${slug}_bg_mode`, bgMode);
    } catch (e) {}

    const isCustomVideo = (bgMode === 'custom_video' || bgMode === 'custom-video' || bgMode === 'custom') && !!customVideo;
    const isDefaultVideo = bgMode === 'video' || bgMode === 'default_video' || bgMode === 'default-video' || ((bgMode === 'custom_video' || bgMode === 'custom') && !customVideo);
    const isVideo = isCustomVideo || isDefaultVideo;

    if (isVideo) {
      // 1. VIDEO MODE (e.g. Beverley, Stockton, Abergavenny, Isle of Wight, Bishop's Stortford):
      // Play ambient video in hero card; if a custom background image is also configured, display it on the page sky layer
      const customBgImg = safeUrl(table.background_url);
      if (bgLayer) {
        if (customBgImg) {
          bgLayer.style.display = 'block';
          bgLayer.style.backgroundImage = `url("${customBgImg.replace(/"/g, '%22')}")`;
        } else {
          bgLayer.style.display = 'none';
          bgLayer.style.backgroundImage = 'none';
        }
      }
      if (bgOverlay) {
        bgOverlay.style.background = customBgImg
          ? 'linear-gradient(180deg, rgba(8, 12, 20, 0.45) 0%, rgba(8, 12, 20, 0.72) 50%, rgba(6, 9, 15, 0.94) 100%)'
          : 'radial-gradient(ellipse 80% 50% at 18% -10%, rgba(var(--primary-rgb), 0.16), transparent 65%), radial-gradient(ellipse 65% 45% at 85% 8%, rgba(var(--accent-rgb), 0.12), transparent 60%), radial-gradient(ellipse 90% 60% at 50% 100%, rgba(16, 24, 40, 0.9), transparent 70%), var(--bg-obsidian)';
      }

      if (heroCard) {
        heroCard.classList.add('has-video');
      }

      if (heroVideoWrap && heroVideoEl) {
        heroVideoWrap.style.display = 'block';

        const desiredSrc = isCustomVideo ? customVideo : '/media/santa.mp4';
        const currentSrc = heroVideoEl.getAttribute('src') || '';

        // Error fallback to Pages CDN if local origin cannot resolve media
        if (!heroVideoEl._errorFallbackBound) {
          heroVideoEl._errorFallbackBound = true;
          heroVideoEl.addEventListener('error', () => {
            const cdnFallback = 'https://turbosanta-app.pages.dev/media/santa.mp4';
            if (heroVideoEl.src && !heroVideoEl.src.includes('turbosanta-app.pages.dev') && heroVideoEl.src.endsWith('/media/santa.mp4')) {
              heroVideoEl.src = cdnFallback;
              heroVideoEl.load();
              heroVideoEl.play().catch(() => {});
            }
          }, true);
        }

        // Only reassign .src if it changed to avoid interrupting in-flight playback
        if (currentSrc !== desiredSrc && !(desiredSrc.endsWith('/media/santa.mp4') && currentSrc.endsWith('/media/santa.mp4'))) {
          heroVideoEl.setAttribute('src', desiredSrc);
          heroVideoEl.src = desiredSrc;
          heroVideoEl.load();
        }

        heroVideoEl.defaultMuted = true;
        heroVideoEl.muted = true;
        heroVideoEl.setAttribute('muted', '');
        heroVideoEl.setAttribute('playsinline', '');
        heroVideoEl.setAttribute('webkit-playsinline', '');

        const playPromise = heroVideoEl.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            const onTouch = () => {
              heroVideoEl.defaultMuted = true;
              heroVideoEl.muted = true;
              heroVideoEl.play().catch(() => {});
              window.removeEventListener('touchstart', onTouch);
              window.removeEventListener('click', onTouch);
            };
            window.addEventListener('touchstart', onTouch, { passive: true, once: true });
            window.addEventListener('click', onTouch, { passive: true, once: true });
          });
        }

        if (window.IntersectionObserver && !heroVideoEl._observerAttached) {
          heroVideoEl._observerAttached = true;
          const heroObserveEl = document.getElementById('hero') || heroCard;
          if (heroObserveEl) {
            const obs = new IntersectionObserver((entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  heroVideoEl.play().catch(() => {});
                } else {
                  heroVideoEl.pause();
                }
              });
            }, { threshold: 0.05 });
            obs.observe(heroObserveEl);
          }
        }
      }
    } else {
      // 2. STATIC IMAGE MODE (Default):
      // Respect custom uploaded image (e.g. Beverley custom image, Chepstow) or fall back to default /icons/site_background.png
      if (heroCard) {
        heroCard.classList.remove('has-video');
      }
      if (heroVideoWrap) {
        heroVideoWrap.style.display = 'none';
      }
      if (heroVideoEl) {
        heroVideoEl.pause();
      }

      const bgImg = safeUrl(table.background_url) || '/icons/site_background.png';
      if (bgLayer) {
        bgLayer.style.display = 'block';
        bgLayer.style.backgroundImage = `url("${bgImg.replace(/"/g, '%22')}")`;
      }
      if (bgOverlay) {
        bgOverlay.style.background = 'linear-gradient(180deg, rgba(8, 12, 20, 0.45) 0%, rgba(8, 12, 20, 0.72) 50%, rgba(6, 9, 15, 0.94) 100%)';
      }
    }

    const musicBtn = document.getElementById('music-toggle-btn');
    if (state.audioEl) {
      state.audioEl.pause();
      state.audioEl = null;
      state.isMusicPlaying = false;
    }

    const musicMode = table.music_mode || 'none';
    const DEFAULT_FESTIVE_MUSIC_URL = 'https://turbosanta-api.beverley247.workers.dev/cdn/round_table_christmas.mp3';
    const effectiveMusicUrl = (table.music_url && table.music_url.trim())
      ? table.music_url.trim()
      : (musicMode === 'default'
          ? DEFAULT_FESTIVE_MUSIC_URL
          : (table.music_custom_url || '').trim());

    const isMusicEnabled = (musicMode === 'default') || (musicMode === 'custom' && Boolean(table.music_custom_url));

    if (isMusicEnabled && effectiveMusicUrl) {
      if (musicBtn) musicBtn.style.display = 'inline-flex';
      const audio = new Audio(effectiveMusicUrl);
      audio.preload = 'auto';
      audio.loop = table.music_loop !== false;
      audio.volume = Math.min(1, Math.max(0.05, Number(table.music_volume ?? 0.5)));
      state.audioEl = audio;

      const musicTitle = musicMode === 'default' ? 'Round Table Christmas' : (table.music_title || 'Festive Jingles');
      const lbl = document.getElementById('music-btn-label');
      const iconEl = musicBtn?.querySelector('i');
      if (lbl) lbl.textContent = state.proximityMuted ? 'Muted' : 'Jingles';
      if (iconEl) iconEl.className = state.proximityMuted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-music';
      if (musicBtn) {
        musicBtn.disabled = Boolean(state.proximityMuted);
        musicBtn.style.opacity = state.proximityMuted ? '0.55' : '';
        musicBtn.title = state.proximityMuted ? 'Top banner jingles muted while live tracker arrival music plays' : `Play ${musicTitle}`;
      }

      audio.addEventListener('play', () => {
        if (state.proximityMuted) {
          audio.muted = true;
          audio.pause();
          return;
        }
        state.isMusicPlaying = true;
        if (lbl) lbl.textContent = 'Playing';
      });
      audio.addEventListener('pause', () => {
        state.isMusicPlaying = false;
        if (lbl) lbl.textContent = state.proximityMuted ? 'Muted' : 'Jingles';
      });
      audio.addEventListener('ended', () => {
        state.isMusicPlaying = false;
        if (lbl) lbl.textContent = state.proximityMuted ? 'Muted' : 'Jingles';
      });
      audio.addEventListener('error', (e) => {
        console.warn('Festive music audio load error:', e);
        state.isMusicPlaying = false;
        if (lbl) lbl.textContent = state.proximityMuted ? 'Muted' : 'Jingles';
      });

      // Autoplay if configured (on modern mobile, triggered on visitor's first gesture)
      if (table.music_autoplay !== false && !state.proximityMuted) {
        audio.play().then(() => {
          state.isMusicPlaying = true;
          if (lbl) lbl.textContent = 'Playing';
        }).catch(() => {
          const handleFirstGesture = () => {
            if (state.audioEl && !state.isMusicPlaying && !state.proximityMuted) {
              state.audioEl.play().then(() => {
                state.isMusicPlaying = true;
                if (lbl) lbl.textContent = 'Playing';
              }).catch(() => {});
            }
            window.removeEventListener('pointerdown', handleFirstGesture);
            window.removeEventListener('touchstart', handleFirstGesture);
            window.removeEventListener('click', handleFirstGesture);
          };
          window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
          window.addEventListener('touchstart', handleFirstGesture, { once: true, passive: true });
          window.addEventListener('click', handleFirstGesture, { once: true, passive: true });
        });
      }
    } else if (musicBtn) {
      musicBtn.style.display = 'none';
    }
  }

  // --- Modals & Form Submissions ---
  let isPoppingModalState = false;

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    try {
      window.history.pushState({ modalOpen: id }, '');
    } catch (_) {}
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open');
    if (id === 'theater-modal') {
      const ifr = document.getElementById('theater-iframe');
      if (ifr) ifr.src = 'about:blank';
    }
    if (!isPoppingModalState) {
      try {
        if (window.history.state && window.history.state.modalOpen === id) {
          window.history.back();
        }
      } catch (_) {}
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop-v2.open').forEach(m => {
      m.classList.remove('open');
      if (m.id === 'theater-modal') {
        const ifr = document.getElementById('theater-iframe');
        if (ifr) ifr.src = 'about:blank';
      }
    });
  }

  window.addEventListener('popstate', () => {
    isPoppingModalState = true;
    try {
      closeAllModals();
    } finally {
      setTimeout(() => { isPoppingModalState = false; }, 60);
    }
  });

  window.openModal = openModal;
  window.closeModal = closeModal;
  window.closeAllModals = closeAllModals;

  function openTheaterModal(item) {
    const titleEl = document.getElementById('theater-title');
    const iconEl = document.getElementById('theater-icon');
    const fsLink = document.getElementById('theater-fs-link');
    const ifr = document.getElementById('theater-iframe');

    const targetUrl = `${item.path}?table=${encodeURIComponent(state.slug)}`;
    if (titleEl) titleEl.textContent = item.title;
    if (iconEl) iconEl.textContent = item.icon;
    if (fsLink) fsLink.href = buildSubdomainToolUrl(item.path);
    if (ifr) ifr.src = targetUrl;
    openModal('theater-modal');
  }

  function openDonateFlow(opts = {}) {
    const table = state.payload?.table || {};
    if (!hasDonationLink(table)) return;
    const donateUrl = table.donate_url || table.justgiving_url || '';
    const isDirect = Boolean(opts && opts.direct);

    // If direct navigation CTA (header nav / hero / mobile dock), or Gift Aid is disabled,
    // OR if using a managed platform that claims Gift Aid itself (PayPal, JustGiving, Enthuse),
    // go direct to the campaign to prevent duplicate HMRC claims!
    if (isDirect || !isGiftAidEnabled(table) || isManagedGiftAidPlatform(donateUrl)) {
      if (donateUrl) {
        window.open(donateUrl, '_blank', 'noopener');
      } else {
        alert('Online donation details will be announced soon. Thank you for supporting our Santa Sleigh appeal!');
      }
      return;
    }

    // Otherwise, if Gift Aid is enabled and clicking from the +25% boost calculator, open the Gift Aid declaration modal
    openModal('giftaid-modal');
  }

  function openDoorstepAlertModal(opts = {}) {
    const routeSel = document.getElementById('v2-alert-route');
    const statusEl = document.getElementById('v2-alert-coords-status');
    const pcInput = document.getElementById('v2-alert-postcode');

    if (routeSel) {
      routeSel.innerHTML = `<option value="">Any Nearby Sleigh Route (250m Radius)</option>` +
        state.routes.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)} — ${escapeHtml(formatFriendlyDate(r.date))}</option>`).join('');
      if (opts.routeId) routeSel.value = String(opts.routeId);
    }

    if (opts.lat && opts.lng) {
      state.alertCoords = { lat: opts.lat, lng: opts.lng };
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.textContent = `✓ Exact doorstep coordinates locked (${opts.lat.toFixed(4)}, ${opts.lng.toFixed(4)})`;
      }
      if (pcInput && opts.label) pcInput.value = opts.label;
    } else {
      state.alertCoords = null;
      if (statusEl) statusEl.style.display = 'none';
      if (pcInput && opts.label) pcInput.value = opts.label;
    }

    openModal('alert-modal');
  }

  async function refreshLiveFundraisingTotals(targetSlug) {
    const slugToFetch = (targetSlug || state.slug || '').trim();
    if (!slugToFetch) return;
    try {
      const res = await fetch(`${API_ORIGIN}/api/payload?table=${encodeURIComponent(slugToFetch)}&_t=${Date.now()}`, {
        cache: 'no-store'
      });
      if (!res.ok) return;
      const fresh = await res.json();
      if (!fresh || !fresh.table || fresh.table.slug !== state.slug) return;
      state.payload = fresh;
      state.lastFundraisingSyncAt = Date.now();
      renderFundraisingAndImpact();
    } catch (e) {
      // Silent background refresh
    }
  }

  function scheduleFundraisingLiveRefresh() {
    if (state.fundraisingRefreshTimer) {
      clearInterval(state.fundraisingRefreshTimer);
    }
    state.lastFundraisingSyncAt = Date.now();
    state.fundraisingRefreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshLiveFundraisingTotals(state.slug);
      }
    }, 45000);
    if (!state.fundraisingVisibilityBound) {
      state.fundraisingVisibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && Date.now() - (state.lastFundraisingSyncAt || 0) > 15000) {
          refreshLiveFundraisingTotals(state.slug);
        }
      });
    }
  }

  // --- Master Table Loader ---
  async function loadTableExperience(targetSlug, usePrefetched = false) {
    state.slug = targetSlug || DEFAULT_RICH_TABLE;
    state.selectedRouteId = null;
    state.userPickedMapTab = false;
    state.expandedRouteStreets.clear();
    state.simTickIndex = 0;

    // Highlight active Test Lab button
    document.querySelectorAll('[data-table]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-table') === state.slug);
    });
    const allSelect = document.getElementById('lab-all-tables');
    if (allSelect) allSelect.value = state.slug;

    try {
      let data = null;
      const usedPrefetch = Boolean(usePrefetched && window.__sleighPrefetchedData && window.__sleighPrefetchedData?.table?.slug === state.slug);
      if (usedPrefetch) {
        data = window.__sleighPrefetchedData;
      } else {
        const res = await fetch(`${API_ORIGIN}/api/payload?table=${encodeURIComponent(state.slug)}`, {
          cache: 'no-store'
        });
        data = await res.json();
      }

      state.payload = data || {};
      state.routes = Array.isArray(data?.routes) ? data.routes : [];

      // CRITICAL: Synchronize state.slug with canonical table slug from database if normalized
      if (data?.table?.slug) {
        state.slug = data.table.slug;
      }

      applyBrandTheme(data?.table || {});
      applyBackgroundAndMusic();
      rebuildStreetSearchIndex();
      renderHeaderAndHero();
      renderHeroMetrics();
      renderRoutesGrid();
      renderFundraisingAndImpact();
      renderModularSlots();
      renderCharityAppeals();
      renderPartnersPedestal();
      renderFaqs();

      // Always fetch a fresh uncached payload after SSR prefetched paint so live running totals never stay stale
      if (usedPrefetch) {
        refreshLiveFundraisingTotals(state.slug);
      }
      scheduleFundraisingLiveRefresh();

      // Parallel non-blocking loads: GPX tracks, Memory Wall, Live Cheer, View counter
      renderFrames(state.slug);
      loadAndRenderMemoryWall();
      loadAndStartCheerTicker();
      fetch(`${API_ORIGIN}/api/track-view?table=${encodeURIComponent(state.slug)}`, { method: 'POST' }).catch(() => {});
    } catch (err) {
      console.error('Failed to load sleigh experience:', err);
    }
  }

  async function populateTestLabTablesDropdown() {
    const sel = document.getElementById('lab-all-tables');
    if (!sel) return;
    try {
      const res = await fetch(`${API_ORIGIN}/api/public/tables`);
      const data = await res.json();
      if (Array.isArray(data?.tables)) {
        sel.innerHTML = `<option value="">Switch Live Table (${data.tables.length})...</option>` +
          data.tables.map(t => `<option value="${escapeHtml(t.slug)}">${escapeHtml(t.town_name || t.slug)}</option>`).join('');
        sel.value = state.slug;
      }
    } catch (e) {}
  }

  // --- Subtle 60fps Winter Snowfall ---
  function initSnowCanvas() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    const flakes = Array.from({ length: 48 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.1 + 0.7,
      vy: Math.random() * 0.65 + 0.25,
      vx: (Math.random() - 0.5) * 0.35,
      o: Math.random() * 0.55 + 0.2
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);
      flakes.forEach(f => {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
        if (f.x > w) f.x = 0;
        if (f.x < 0) f.x = w;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`;
        ctx.fill();
      });
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  // --- Wire DOM Events ---
  function bindEvents() {
    const params = new URLSearchParams(window.location.search);
    const showLab = params.get('lab') === '1' || params.get('demo') === '1' || params.get('preview') === '1' || window.location.pathname.startsWith('/v2') || window.location.pathname.startsWith('/sleigh_v2');
    const lab = document.getElementById('test-lab-bar');
    if (lab) {
      lab.style.display = (showLab && params.get('clean') !== '1') ? 'block' : 'none';
    }

    // Test Lab Table Switcher
    document.querySelectorAll('[data-table]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextSlug = btn.getAttribute('data-table');
        const u = new URL(window.location.href);
        u.searchParams.set('table', nextSlug);
        window.history.replaceState({}, '', u.toString());
        loadTableExperience(nextSlug, false);
      });
    });

    document.getElementById('lab-all-tables')?.addEventListener('change', (e) => {
      const nextSlug = e.target.value;
      if (!nextSlug) return;
      const u = new URL(window.location.href);
      u.searchParams.set('table', nextSlug);
      window.history.replaceState({}, '', u.toString());
      loadTableExperience(nextSlug, false);
    });

    // Test Lab Simulation Toggles
    document.querySelectorAll('[data-sim]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.simMode = btn.getAttribute('data-sim') || 'auto';
        state.userPickedMapTab = false;
        document.querySelectorAll('[data-sim]').forEach(b => b.classList.toggle('active', b === btn));
        renderHeaderAndHero();
        renderRoutesGrid();
        renderFrames(state.slug);
      });
    });

    // Unified Tabbed Map Stage Switcher & Anchor Sync (Option A)
    document.querySelectorAll('[data-map-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const nextTab = tabBtn.getAttribute('data-map-tab');
        setMapStageTab(nextTab, { userAction: true });
      });
    });

    document.getElementById('next-night-alert-btn')?.addEventListener('click', () => {
      openDoorstepAlertModal(state.nextUpcomingRouteId ? { routeId: state.nextUpcomingRouteId } : {});
    });

    document.getElementById('next-night-streets-btn')?.addEventListener('click', () => {
      setMapStageTab('streets', { userAction: true });
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href="#tracker"], a[href="#streets"]');
      if (!link) return;
      e.preventDefault();
      const href = link.getAttribute('href');
      const targetTab = href === '#tracker' ? 'tracker' : 'streets';
      setMapStageTab(targetTab, { userAction: true, scroll: true });
      try {
        if (window.location.hash !== href) history.replaceState(null, '', href);
      } catch (_) {}
    });

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '').toLowerCase();
      if (h === '#tracker' || h === '#streets') {
        setMapStageTab(h === '#tracker' ? 'tracker' : 'streets', { userAction: true });
      }
    });

    document.getElementById('lab-hide-btn')?.addEventListener('click', () => {
      const lab = document.getElementById('test-lab-bar');
      if (lab) lab.style.display = 'none';
    });

    // Route Filter Tabs & Inline Search
    document.querySelectorAll('[data-rfilter]').forEach(tab => {
      tab.addEventListener('click', () => {
        state.routeFilterTab = tab.getAttribute('data-rfilter') || 'upcoming';
        document.querySelectorAll('[data-rfilter]').forEach(t => t.classList.toggle('active', t === tab));
        renderRoutesGrid();
      });
    });

    document.getElementById('routes-filter-input')?.addEventListener('input', (e) => {
      state.routeFilterQuery = e.target.value;
      renderRoutesGrid();
    });

    // Gift Aid Tier Calculator Pills
    document.querySelectorAll('.tier-pill').forEach(btn => {
      btn.addEventListener('click', () => updateGiftAidCalculator(btn.getAttribute('data-amt')));
    });

    // Donate Triggers: Header, Hero, and Mobile Dock go direct to live campaign
    ['header-donate-btn', 'hero-donate-cta', 'mobile-dock-donate'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => openDonateFlow({ direct: true }));
    });

    // Impact / Thermometer Donate Trigger: Opens +25% Gift Aid modal if Gift Aid is ON, or direct if OFF
    document.getElementById('impact-donate-btn')?.addEventListener('click', () => openDonateFlow({ direct: false }));

    document.getElementById('hero-alert-cta')?.addEventListener('click', () => openDoorstepAlertModal({}));
    document.getElementById('hero-sec-alert')?.addEventListener('click', () => openDoorstepAlertModal({}));
    document.getElementById('open-grant-btn')?.addEventListener('click', () => openModal('grant-modal'));
    document.getElementById('open-cheer-btn')?.addEventListener('click', () => openModal('cheer-modal'));
    document.getElementById('open-photo-upload-btn')?.addEventListener('click', () => openModal('photo-modal'));

    document.getElementById('hero-share-cta')?.addEventListener('click', async () => {
      const shareUrl = window.location.href;
      const title = document.title;
      if (navigator.share) {
        try { await navigator.share({ title, url: shareUrl }); return; } catch (e) {}
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert('Sleigh tracker link copied to clipboard!');
      } catch (e) {}
    });

    // Music Toggle
    document.getElementById('music-toggle-btn')?.addEventListener('click', () => {
      if (!state.audioEl || state.proximityMuted) return;
      const lbl = document.getElementById('music-btn-label');
      if (state.isMusicPlaying) {
        state.audioEl.pause();
        state.isMusicPlaying = false;
        if (lbl) lbl.textContent = 'Jingles';
      } else {
        state.audioEl.play().then(() => {
          state.isMusicPlaying = true;
          if (lbl) lbl.textContent = 'Playing';
        }).catch(() => {});
      }
    });

    // Modal Closers - Document-level Click, Touchend & Pointer delegation
    const handleModalCloseAction = (e) => {
      const closeBtn = e.target.closest('[data-close], .modal-close-x');
      if (closeBtn) {
        e.preventDefault();
        e.stopPropagation();
        const id = closeBtn.getAttribute('data-close') || closeBtn.closest('.modal-backdrop-v2')?.id;
        if (id) closeModal(id);
        return;
      }
      const backdrop = e.target.closest('.modal-backdrop-v2');
      if (backdrop && (e.target === backdrop || e.target.classList.contains('modal-backdrop-v2'))) {
        e.preventDefault();
        closeModal(backdrop.id);
      }
    };

    document.addEventListener('click', handleModalCloseAction);
    document.addEventListener('touchend', handleModalCloseAction, { passive: false });

    // Escape Key closes active modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Form 1: +25% Gift Aid Pre-Checkout
    document.getElementById('v2-ga-skip')?.addEventListener('click', () => {
      const url = state.payload?.table?.donate_url || state.payload?.table?.justgiving_url || '';
      closeModal('giftaid-modal');
      if (url) window.open(url, '_blank', 'noopener');
    });

    document.getElementById('v2-giftaid-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('v2-ga-submit');
      btn.disabled = true;
      btn.textContent = 'Recording HMRC Gift Aid...';

      const body = {
        table_slug: state.slug,
        firstName: document.getElementById('v2-ga-first').value.trim(),
        lastName: document.getElementById('v2-ga-last').value.trim(),
        address1: document.getElementById('v2-ga-address').value.trim(),
        postcode: document.getElementById('v2-ga-postcode').value.trim().toUpperCase(),
        amount: parseFloat(document.getElementById('v2-ga-amount').value) || 5,
        email: document.getElementById('v2-ga-email').value.trim()
      };

      try {
        const res = await fetch(`${API_ORIGIN}/api/gift-aid?table=${encodeURIComponent(state.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          alert(data.error || 'Please check your Gift Aid details and try again.');
        } else {
          closeModal('giftaid-modal');
          const donateUrl = state.payload?.table?.donate_url || state.payload?.table?.justgiving_url || '';
          if (donateUrl) {
            window.open(donateUrl, '_blank', 'noopener');
          } else {
            alert('Thank you! Your +25% HMRC Gift Aid declaration has been recorded.');
          }
        }
      } catch (err) {
        alert('Network error — please try again.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i><span>Save +25% Gift Aid &amp; Continue to Donate &#8594;</span>';
      }
    });

    // Form 2: Doorstep 250m Proximity Email Alert
    document.getElementById('v2-alert-gps-btn')?.addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition((pos) => {
        state.alertCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const st = document.getElementById('v2-alert-coords-status');
        if (st) {
          st.style.display = 'block';
          st.textContent = `✓ GPS coordinates locked (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`;
        }
      });
    });

    document.getElementById('v2-alert-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('v2-alert-submit');
      const email = document.getElementById('v2-alert-email').value.trim();
      const pc = document.getElementById('v2-alert-postcode').value.trim();
      const routeId = document.getElementById('v2-alert-route').value || null;

      btn.disabled = true;
      btn.textContent = 'Activating Doorstep Alert...';

      try {
        let coords = state.alertCoords;
        if (!coords && pc) {
          const town = extractTownName(state.payload?.table, state.slug);
          const q = isLikelyUkPostcode(pc) ? pc : `${pc}, ${town}, UK`;
          const gRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=gb&limit=1&email=turbosanta@beverleyroundtable.co.uk&q=${encodeURIComponent(q)}`);
          const gData = await gRes.json();
          if (Array.isArray(gData) && gData[0]) {
            coords = { lat: parseFloat(gData[0].lat), lng: parseFloat(gData[0].lon) };
          }
        }
        if (!coords) {
          alert('Please enter a valid UK postcode or tap "Use GPS" so we know when Santa is 250m from your home!');
          btn.disabled = false;
          btn.textContent = 'Activate My Free Doorstep Alert';
          return;
        }

        const res = await fetch(`${API_ORIGIN}/api/subscribe?table=${encodeURIComponent(state.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table: state.slug,
            lat: coords.lat,
            lng: coords.lng,
            email,
            route_id: routeId
          })
        });
        const data = await res.json();
        if (!res.ok || data.ok === false) {
          alert(data.error || 'Could not register alert — please try again.');
        } else {
          try {
            if (email) localStorage.setItem('SANTA_NOTIFY_EMAIL', email);
            const pinObj = { lat: coords.lat, lng: coords.lng, email, table: state.slug, confirmed: true, subscribed: true, updated_at: Date.now() };
            localStorage.setItem('SANTA_NOTIFY_POINT', JSON.stringify(pinObj));
            sessionStorage.setItem('SANTA_NOTIFY_POINT', JSON.stringify(pinObj));
            const radarIframe = document.getElementById('tracker-iframe') || document.getElementById('v2-radar-iframe');
            if (radarIframe && radarIframe.contentWindow) {
              radarIframe.contentWindow.postMessage({ type: 'turbosanta-pin-saved', pin: pinObj }, '*');
            }
          } catch (e) {}
          closeModal('alert-modal');
          alert('🔔 Doorstep Alert Activated! Your house pin is now active on the live map, and we will email you when Santa approaches within 250m.');
        }
      } catch (err) {
        alert('Network error — please try again.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Activate My Free Doorstep Alert</span>';
      }
    });

    // Form 3: Local Cause Grant Nomination
    document.getElementById('v2-grant-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('v2-gr-submit');
      btn.disabled = true;
      btn.textContent = 'Submitting Nomination...';

      try {
        const res = await fetch(`${API_ORIGIN}/api/grants?table=${encodeURIComponent(state.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table: state.slug,
            org_name: document.getElementById('v2-gr-org').value.trim(),
            contact_name: document.getElementById('v2-gr-name').value.trim(),
            contact_email: document.getElementById('v2-gr-email').value.trim(),
            contact_phone: document.getElementById('v2-gr-phone').value.trim(),
            amount_requested: parseFloat(document.getElementById('v2-gr-amount').value) || 0,
            cause_summary: document.getElementById('v2-gr-summary').value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          alert(data.error || 'Could not submit nomination.');
        } else {
          closeModal('grant-modal');
          e.target.reset();
          alert(data.message || 'Thank you! Your local cause nomination has been sent to the Round Table committee.');
        }
      } catch (err) {
        alert('Network error — please try again.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i><span>Submit Local Cause Nomination</span>';
      }
    });

    // Form 4: Live Community Cheer
    document.getElementById('v2-cheer-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('v2-cheer-submit');
      btn.disabled = true;
      btn.textContent = 'Sending Cheer...';

      try {
        const res = await fetch(`${API_ORIGIN}/api/messages?table=${encodeURIComponent(state.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            authorName: document.getElementById('v2-cheer-author').value.trim() || 'Local Family',
            message: document.getElementById('v2-cheer-msg').value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || data.ok === false) {
          alert(data.error || 'Could not post cheer right now.');
        } else {
          closeModal('cheer-modal');
          e.target.reset();
          loadAndStartCheerTicker();
          alert('🎄 Festive cheer sent to Santa & the elves!');
        }
      } catch (err) {
        alert('Network error — please try again.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Send Festive Cheer</span>';
      }
    });

    // Form 5: Memory Wall Photo Upload (Client-side compressed JPEG -> POST /api/memory-book)
    document.getElementById('v2-photo-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fileInput = document.getElementById('v2-photo-file');
      const file = fileInput?.files?.[0];
      if (!file) return;

      const btn = document.getElementById('v2-photo-submit');
      btn.disabled = true;
      btn.textContent = 'Optimising & Uploading...';

      try {
        const imageData = await compressImageToDataUrl(file, 1280, 0.82);
        const res = await fetch(`${API_ORIGIN}/api/memory-book?table=${encodeURIComponent(state.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageData,
            caption: document.getElementById('v2-photo-caption').value.trim() || 'Spotted Santa!'
          })
        });
        const data = await res.json();
        if (!res.ok || data.ok === false) {
          alert(data.error || 'Could not upload photo right now.');
        } else {
          closeModal('photo-modal');
          e.target.reset();
          loadAndRenderMemoryWall();
          alert(data.requires_approval
            ? '📸 Thank you! Your photo has been submitted and will appear in the Memory Book once approved by our Round Table volunteers!'
            : '📸 Thank you! Your photo has been submitted to the Digital Memory Book!');
        }
      } catch (err) {
        alert('Could not process photo — please try another image.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i><span>Upload to Memory Book</span>';
      }
    });

    // Open Gift Aid checkout automatically if ?donate=1
    if (params.get('donate') === '1' && hasDonationLink()) {
      setTimeout(openDonateFlow, 600);
    }
  }

  function compressImageToDataUrl(file, maxDim = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const c = document.createElement('canvas');
          c.width = width;
          c.height = height;
          c.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function initPolishEffects() {
    const header = document.getElementById('site-header') || document.querySelector('.site-header');
    if (header) {
      const syncHeaderScroll = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 36);
      };
      syncHeaderScroll();
      window.addEventListener('scroll', syncHeaderScroll, { passive: true });
    }

    const revealSections = Array.from(document.querySelectorAll('.reveal-section'));
    if (!revealSections.length) return;

    const revealVisibleNow = () => {
      const vh = window.innerHeight || 800;
      revealSections.forEach(sec => {
        const rect = sec.getBoundingClientRect();
        if (rect.top < vh * 0.96) sec.classList.add('is-visible');
      });
    };

    if ('IntersectionObserver' in window) {
      const revObs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -24px 0px' });
      revealSections.forEach(sec => revObs.observe(sec));
      revealVisibleNow();
      setTimeout(() => {
        revealSections.forEach(sec => sec.classList.add('is-visible'));
      }, 900);
    } else {
      revealSections.forEach(sec => sec.classList.add('is-visible'));
    }
  }

  function cleanupLegacyCaches() {
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        navigator.serviceWorker.getRegistrations().then(regs => {
          regs.forEach(reg => {
            try { reg.update().catch(() => {}); } catch (_) {}
          });
        }).catch(() => {});
      }
      if ('caches' in window && caches.keys) {
        caches.keys().then(keys => {
          keys.forEach(k => {
            if (k !== 'sleigh-shell-v11' && (/^(?:sleigh-shell|turbosanta|santa-sleigh)/i.test(k))) {
              caches.delete(k).catch(() => {});
            }
          });
        }).catch(() => {});
      }
    } catch (_) {}
  }

  // --- Bootstrap ---
  document.addEventListener('DOMContentLoaded', () => {
    cleanupLegacyCaches();
    initSnowCanvas();
    initPolishEffects();
    bindFrameMessages();
    bindEvents();
    populateTestLabTablesDropdown();
    loadTableExperience(state.slug, true);
  });
})();
