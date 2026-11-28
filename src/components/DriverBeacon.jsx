import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Radio, Play, Square, Battery, ArrowLeft,
  ExternalLink, Navigation, Check
} from 'lucide-react';
import { getAdminAuthToken } from '../services/auth';

export default function DriverBeacon({ session, onBack, onQuickAnnouncement }) {
  // Mode: 'satnav' (Full Waze-style 3D Turn-by-Turn GPS Sat-Nav) | 'standby' (Low-Power Battery-Saver Beacon)
  const [cockpitMode, setCockpitMode] = useState('satnav');
  const [broadcastToast, setBroadcastToast] = useState('');
  const [crewAlert, setCrewAlert] = useState('');
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');

  // Standby Beacon Mode State
  const [isActive, setIsActive] = useState(false);
  const [gpsStats, setGpsStats] = useState({
    lat: null,
    lng: null,
    speedMph: 0,
    accuracyMeters: null,
    heading: null,
    roadName: 'Lapland Depot',
    lastFixTime: null,
    txCount: 0
  });

  const [batteryLevel, setBatteryLevel] = useState(null);
  const [transmissionLog, setTransmissionLog] = useState([]);
  const audioFeedback = true;

  const watchIdRef = useRef(null);
  const wakeLockRef = useRef(null);
  const roadNameRef = useRef('');
  const lastGeocodeRef = useRef(0);
  const lastGeoPosRef = useRef(null);
  const geoAbortRef = useRef(null);
  const geoSeqRef = useRef(0);
  const lastTxTsRef = useRef(0);
  const selectedRouteIdRef = useRef('');
  const satNavIframeRef = useRef(null);
  const autoPickedRouteRef = useRef(false);

  const tableSlug = session?.tableSlug || session?.tableId || 'beverley';
  const tableName = session?.tableName || 'Santa Sleigh';
  const mountNavUrl = `/tracker.html?table=${encodeURIComponent(tableSlug)}&driver=1${selectedRouteId ? `&route=${encodeURIComponent(selectedRouteId)}` : ''}`;

  // Lock document scroll so fixed 100dvh Driver Cockpit never overflows on mobile browsers
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlHeight = document.documentElement.style.height;
    const prevBodyHeight = document.body.style.height;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.height = '100%';
    document.body.style.height = '100%';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.height = prevHtmlHeight;
      document.body.style.height = prevBodyHeight;
    };
  }, []);

  // Monitor Battery
  useEffect(() => {
    let batteryObj = null;
    const onLevelChange = () => {
      if (batteryObj) setBatteryLevel(Math.round(batteryObj.level * 100));
    };
    if ('getBattery' in navigator) {
      navigator.getBattery().then(batt => {
        batteryObj = batt;
        setBatteryLevel(Math.round(batt.level * 100));
        batt.addEventListener('levelchange', onLevelChange);
      }).catch(() => {});
    }
    return () => {
      if (batteryObj) batteryObj.removeEventListener('levelchange', onLevelChange);
    };
  }, []);

  // Poll active Crew Alert & routes from Lead Elf / Admin Portal
  useEffect(() => {
    let cancelled = false;
    autoPickedRouteRef.current = false;
    const parseClockMin = (hm, fallbackMin = 18 * 60) => {
      const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})/);
      if (!m) return fallbackMin;
      const hh = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      return (isNaN(hh) || isNaN(mm)) ? fallbackMin : Math.max(0, Math.min(23 * 60 + 59, hh * 60 + mm));
    };
    const isClosed = (r) => {
      const st = String(r?.status_override || r?.status || '').trim().toLowerCase();
      return st.includes('completed') || st.includes('cancelled') || st.includes('canceled') || st.includes('postponed') || st.includes('finished') || st.includes('ended');
    };
    const pickBestDriverRoute = (payloadData) => {
      const list = Array.isArray(payloadData?.routes) ? payloadData.routes : [];
      if (list.length === 0) return null;
      const ls = payloadData?.live_sleigh || {};
      const preferredId = ls.is_fresh ? (ls.route_id || ls.active_route_id) : (ls.active_route_id || payloadData?.table?.active_route_id || null);
      if (preferredId) {
        const match = list.find(r => String(r.id) === String(preferredId));
        if (match && !isClosed(match)) return match;
      }
      const inProg = list.find(r => !isClosed(r) && String(r.status_override || r.status || '').trim().toLowerCase() === 'in progress');
      if (inProg) return inProg;
      const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
      const upcomingOpen = list
        .filter(r => !isClosed(r) && (!r.date || r.date >= todayIso))
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (parseClockMin(a.start_time, 18 * 60) - parseClockMin(b.start_time, 18 * 60)));
      return upcomingOpen[0] || list.find(r => !isClosed(r)) || list[0];
    };
    const pollAlert = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch(`https://turbosanta-api.beverley247.workers.dev/api/payload?table=${encodeURIComponent(tableSlug)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setCrewAlert(String(data?.table?.crew_alert || '').trim());
          const fetchedRoutes = Array.isArray(data?.routes) ? data.routes : [];
          setRoutes(fetchedRoutes);
          if (!autoPickedRouteRef.current && fetchedRoutes.length > 0) {
            autoPickedRouteRef.current = true;
            const best = pickBestDriverRoute(data);
            if (best?.id) {
              const nextId = String(best.id);
              selectedRouteIdRef.current = nextId;
              setSelectedRouteId(nextId);
            }
          }
        }
      } catch {}
    };
    pollAlert();
    const timer = setInterval(pollAlert, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [tableSlug]);

  const audioCtxRef = useRef(null);

  // Audio Ping generator using Web Audio API (for standby beacon)
  const playBeaconBeep = useCallback(() => {
    if (!audioFeedback) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch { /* ignore Web Audio errors */ }
  }, [audioFeedback]);

  const sessionToken = session?.googleCredential || session?.token || '';

  // Screen Wake Lock & High-Accuracy GPS Watch for Standby Mode
  useEffect(() => {
    if (cockpitMode !== 'standby' || !isActive) {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
      if (wakeLockRef.current) wakeLockRef.current.release().catch(() => {});
      return;
    }

    // 1. Activate Screen Wake Lock
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen')
        .then(lock => {
          wakeLockRef.current = lock;
        })
        .catch(err => {
          console.warn("WakeLock couldn't be granted:", err);
        });
    }

    // 2. High-Accuracy Continuous Watch
    const distMeters = (a, b) => {
      const R = 6371000;
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLng = ((b.lng - a.lng) * Math.PI) / 180;
      const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(s));
    };

    const sendTelemetryFix = (latVal, lngVal, speedVal, roadVal) => {
      lastTxTsRef.current = Date.now();
      const beaconSecret = sessionToken || getAdminAuthToken(tableSlug) || '';
      fetch(`https://turbosanta-api.beverley247.workers.dev/api/telemetry?table=${encodeURIComponent(tableSlug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${beaconSecret}`
        },
        body: JSON.stringify({
          lat: latVal,
          lng: lngVal,
          speed: speedVal,
          route_id: selectedRouteIdRef.current || null,
          road_name: roadVal || '',
          roadName: roadVal || '',
          secret: beaconSecret
        })
      })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          console.warn("GPS Beacon telemetry rejected:", errData);
        }
      })
      .catch(e => console.warn("GPS Beacon telemetry push failed:", e));
    };

    if ('geolocation' in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, speed, accuracy, heading } = pos.coords;
          const speedMph = speed ? Math.round(speed * 2.237) : 0;
          const accuracyMeters = Math.round(accuracy);
          const nowTime = new Date().toLocaleTimeString();

          const nowMs = Date.now();
          const movedEnough = !lastGeoPosRef.current || distMeters(lastGeoPosRef.current, { lat: latitude, lng: longitude }) >= 20;
          if (movedEnough && (nowMs - lastGeocodeRef.current >= 1500)) {
            lastGeocodeRef.current = nowMs;
            lastGeoPosRef.current = { lat: latitude, lng: longitude };
            if (geoAbortRef.current) {
              try { geoAbortRef.current.abort(); } catch {}
            }
            const ctrl = new AbortController();
            geoAbortRef.current = ctrl;
            const mySeq = ++geoSeqRef.current;

            fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1&email=turbosanta@beverleyroundtable.co.uk`, { signal: ctrl.signal })
              .then(r => (r.ok ? r.json() : null))
              .then(gData => {
                if (mySeq !== geoSeqRef.current || !gData || !gData.address) return;
                const a = gData.address;
                const rName = (a.road || a.pedestrian || a.residential || a.footway || a.path || a.hamlet || a.suburb || '').trim();
                if (rName && rName !== roadNameRef.current) {
                  roadNameRef.current = rName;
                  setGpsStats(prev => ({ ...prev, roadName: rName }));
                  if (Date.now() - lastTxTsRef.current >= 1200) {
                    sendTelemetryFix(latitude, longitude, speedMph, rName);
                  }
                }
              })
              .catch(() => {});
          }

          setGpsStats(prev => ({
            lat: latitude,
            lng: longitude,
            speedMph,
            accuracyMeters,
            heading: heading ? Math.round(heading) : null,
            roadName: roadNameRef.current || prev.roadName,
            lastFixTime: nowTime,
            txCount: prev.txCount + 1
          }));

          setTransmissionLog(prev => [
            `[${nowTime}] GPS FIX sent (${latitude.toFixed(5)}, ${longitude.toFixed(5)}) • ${accuracyMeters}m acc`,
            ...prev.slice(0, 4)
          ]);

          playBeaconBeep();
          sendTelemetryFix(latitude, longitude, speedMph, roadNameRef.current || '');
        },
        (err) => {
          console.error("GPS Beacon error:", err);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 2000,
          timeout: 10000
        }
      );
    }

    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
      if (wakeLockRef.current) wakeLockRef.current.release().catch(() => {});
      if (geoAbortRef.current) {
        try { geoAbortRef.current.abort(); } catch {}
      }
    };
  }, [cockpitMode, isActive, tableSlug, playBeaconBeep, sessionToken]);

  const handleDriverRouteChange = (nextRouteId) => {
    const cleanId = String(nextRouteId || '');
    selectedRouteIdRef.current = cleanId;
    setSelectedRouteId(cleanId);
    const chosen = routes.find(r => String(r.id) === cleanId);
    if (cockpitMode === 'satnav' && satNavIframeRef.current?.contentWindow && cleanId) {
      try {
        satNavIframeRef.current.contentWindow.postMessage({
          type: 'turbosanta-driver-select-route',
          routeId: cleanId
        }, '*');
      } catch {}
    } else if (cockpitMode === 'standby' && isActive && gpsStats.lat != null && gpsStats.lng != null) {
      const beaconSecret = sessionToken || getAdminAuthToken(tableSlug) || '';
      fetch(`https://turbosanta-api.beverley247.workers.dev/api/telemetry?table=${encodeURIComponent(tableSlug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${beaconSecret}`
        },
        body: JSON.stringify({
          lat: gpsStats.lat,
          lng: gpsStats.lng,
          speed: gpsStats.speedMph || 0,
          route_id: cleanId || null,
          road_name: roadNameRef.current || '',
          roadName: roadNameRef.current || '',
          secret: beaconSecret
        })
      }).catch(() => {});
    }
    if (chosen) {
      setBroadcastToast(`Active route switched to: ${chosen.name}`);
      setTimeout(() => setBroadcastToast(''), 2500);
    }
  };

  const todayUkIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
  const sortedDriverRoutes = [...routes].sort((a, b) => {
    const aToday = a?.date === todayUkIso ? 0 : 1;
    const bToday = b?.date === todayUkIso ? 0 : 1;
    if (aToday !== bToday) return aToday - bToday;
    return String(a?.date || '').localeCompare(String(b?.date || '')) || String(a?.start_time || '').localeCompare(String(b?.start_time || ''));
  });

  const triggerAnnouncement = (text) => {
    if (onQuickAnnouncement) {
      onQuickAnnouncement(text);
      setBroadcastToast(`Broadcasted: "${text}"`);
      setTimeout(() => setBroadcastToast(''), 3500);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      width: '100%',
      height: '100dvh',
      maxHeight: '100dvh',
      backgroundColor: '#0a0a09',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Open Sans, sans-serif',
      overflow: 'hidden',
      overscrollBehavior: 'none',
      zIndex: 9999
    }}>
      <style>{`
        .driver-cockpit-title { display: flex; }
        @media (max-width: 560px) {
          .driver-cockpit-title { display: none !important; }
        }
      `}</style>
      {/* Universal Top HUD Header */}
      <header style={{
        background: '#151513',
        padding: '7px 10px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '6px',
        flexShrink: 0,
        zIndex: 50
      }}>
        {/* Left: Back & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <button
            onClick={onBack}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 700,
              padding: '6px 9px',
              borderRadius: '8px',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <ArrowLeft size={15} />
            <span>Admin</span>
          </button>

          <div className="driver-cockpit-title" style={{ minWidth: 0, overflow: 'hidden' }}>
            <div className="brand-font" style={{ fontSize: '13px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <span>{tableName}</span>
              <span style={{ color: 'var(--primary)', fontSize: '11px' }}>• DRIVER</span>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher Pills */}
        <div style={{
          display: 'flex',
          background: 'rgba(0, 0, 0, 0.5)',
          padding: '2px',
          borderRadius: '10px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          flexShrink: 0
        }}>
          <button
            onClick={() => setCockpitMode('satnav')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              borderRadius: '7px',
              border: 'none',
              background: cockpitMode === 'satnav' ? 'var(--primary)' : 'transparent',
              color: cockpitMode === 'satnav' ? '#000' : 'var(--text-muted)',
              fontWeight: 800,
              fontSize: '11px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Navigation size={13} />
            <span>Sat-Nav</span>
          </button>

          <button
            onClick={() => setCockpitMode('standby')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              borderRadius: '7px',
              border: 'none',
              background: cockpitMode === 'standby' ? 'var(--primary)' : 'transparent',
              color: cockpitMode === 'standby' ? '#000' : 'var(--text-muted)',
              fontWeight: 800,
              fontSize: '11px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Radio size={13} />
            <span>Beacon</span>
          </button>
        </div>

        {/* Right: Actions & Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', flexShrink: 0 }}>
          {batteryLevel !== null && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: batteryLevel < 20 ? '#d31c1c' : '#86efac', fontWeight: 700, fontSize: '11px' }}>
              <Battery size={14} />
              <span>{batteryLevel}%</span>
            </span>
          )}

          <a
            href={mountNavUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: 'rgba(251, 175, 51, 0.12)',
              border: '1px solid var(--primary)',
              color: 'var(--primary)',
              padding: '5px 9px',
              borderRadius: '7px',
              fontSize: '11px',
              fontWeight: 700,
              textDecoration: 'none'
            }}
            title="Open pure fullscreen Sat-Nav in new window for dashboard phone mount"
          >
            <ExternalLink size={13} />
            <span style={{ display: 'inline' }}>Mount</span>
          </a>
        </div>
      </header>

      {/* Active Route Switcher Bar */}
      {sortedDriverRoutes.length > 0 && (
        <div style={{
          background: '#11110f',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexShrink: 0,
          zIndex: 49
        }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--primary)', whiteSpace: 'nowrap', letterSpacing: '0.5px' }}>
            🛷 ROUTE
          </span>
          <select
            aria-label="Select active sleigh route"
            value={selectedRouteId}
            onChange={(e) => handleDriverRouteChange(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              background: '#1b1b18',
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '7px',
              padding: '5px 8px',
              fontSize: '12px',
              fontWeight: 700,
              outline: 'none'
            }}
          >
            {sortedDriverRoutes.map((r) => {
              const st = String(r?.status_override || r?.status || '').trim().toLowerCase();
              const isDone = st.includes('completed') || st.includes('cancelled') || st.includes('postponed');
              const when = r?.date === todayUkIso ? `Tonight ${r.start_time || ''}${r.end_time ? `–${r.end_time}` : ''}` : `${r.date || ''} ${r.start_time || ''}`.trim();
              return (
                <option key={r.id} value={r.id}>
                  {r.name}{when ? ` (${when.trim()})` : ''}{isDone ? ' [Done]' : ''}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Active Crew Alert Banner from Lead Elf */}
      {crewAlert && (
        <div style={{
          background: 'rgba(211, 28, 28, 0.22)',
          borderBottom: '1px solid rgba(211, 28, 28, 0.5)',
          color: '#fff',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontSize: '12px',
          fontWeight: 700,
          flexShrink: 0,
          zIndex: 55
        }}>
          <span style={{ color: '#ff6b6b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', fontSize: '11px' }}>
            Lead Elf Alert:
          </span>
          <span>{crewAlert}</span>
        </div>
      )}

      {/* Broadcast Toast Notification */}
      {broadcastToast && (
        <div style={{
          background: '#00e676',
          color: '#000',
          fontWeight: 800,
          fontSize: '12px',
          padding: '8px 16px',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
          zIndex: 60
        }}>
          <Check size={16} />
          <span>{broadcastToast}</span>
        </div>
      )}

      {/* MODE 1: FULL 3D SAT-NAV COCKPIT (Waze-style Heading-Up Navigation) */}
      {cockpitMode === 'satnav' && (
        <div style={{ flex: 1, minHeight: 0, position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Embedded Fullscreen MapLibre 3D Turn-by-Turn GPS Tracker */}
          <iframe
            ref={satNavIframeRef}
            src={`/tracker.html?table=${encodeURIComponent(tableSlug)}&driver=1`}
            title="TurboSanta Sat-Nav Turn-by-Turn Cockpit"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              flex: 1,
              minHeight: 0,
              background: '#151513'
            }}
            allow="geolocation; wake-lock; autoplay"
          />

          {/* Quick 1-Tap Cab Announcements Bar (Overlaid at bottom) */}
          <div style={{
            background: 'rgba(18, 18, 16, 0.96)',
            backdropFilter: 'blur(10px)',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)',
            padding: '7px 10px',
            paddingBottom: 'calc(7px + env(safe-area-inset-bottom, 0px))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: '8px',
            overflowX: 'auto',
            flexWrap: 'nowrap',
            flexShrink: 0,
            scrollbarWidth: 'none',
            zIndex: 40
          }}>
            <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>
              📢 1-Tap Cab Alerts:
            </span>

            <button
              onClick={() => triggerAnnouncement("🎅 Ho Ho Ho! Santa has arrived on your street!")}
              style={{
                background: '#1c1c18',
                border: '1px solid #22c55e',
                color: '#86efac',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              🎅 Sleigh on Street!
            </button>

            <button
              onClick={() => triggerAnnouncement("📸 Pausing for 2 minutes for photos! Come say hello!")}
              style={{
                background: '#1c1c18',
                border: '1px solid var(--primary)',
                color: 'var(--primary)',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              📸 2-Min Photo Stop
            </button>

            <button
              onClick={() => triggerAnnouncement("⏳ Running 10 minutes late — don't worry, we're on our way!")}
              style={{
                background: '#1c1c18',
                border: '1px solid #d31c1c',
                color: '#fca5a5',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              ⏳ 10 Mins Late
            </button>

            <button
              onClick={() => triggerAnnouncement("🏃 Moving off to the next street! Thank you for the warm welcome!")}
              style={{
                background: '#1c1c18',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#fff',
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              🏃 Moving to Next Street
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: STANDBY BATTERY-SAVER BEACON */}
      {cockpitMode === 'standby' && (
        <div style={{
          flex: 1,
          padding: '24px 20px',
          maxWidth: '600px',
          margin: '0 auto',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          overflowY: 'auto'
        }}>
          {/* Big Giant Beacon Button */}
          <div style={{ textAlign: 'center', margin: '16px 0' }}>
            <button
              onClick={() => setIsActive(!isActive)}
              style={{
                width: 'min(220px, 55vw)',
                height: 'min(220px, 55vw)',
                borderRadius: '50%',
                background: isActive
                  ? 'radial-gradient(circle, #22c55e 0%, #15803d 100%)'
                  : 'radial-gradient(circle, #d31c1c 0%, #7f1d1d 100%)',
                border: '6px solid #ffffff',
                color: '#ffffff',
                fontFamily: 'Eurostile, sans-serif',
                fontSize: '20px',
                fontWeight: 900,
                textTransform: 'uppercase',
                boxShadow: isActive
                  ? '0 0 60px rgba(34, 197, 94, 0.8), inset 0 0 20px rgba(255,255,255,0.4)'
                  : '0 0 40px rgba(211, 28, 28, 0.5), inset 0 0 20px rgba(0,0,0,0.5)',
                cursor: 'pointer',
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'transform 0.15s'
              }}
            >
              {isActive ? <Square size={40} /> : <Play size={44} />}
              <span>{isActive ? "STOP BEACON" : "START BEACON"}</span>
            </button>

            <div style={{ marginTop: '14px' }}>
              <span className="brand-font" style={{
                fontSize: '16px',
                color: isActive ? '#86efac' : '#fca5a5',
                letterSpacing: '1px'
              }}>
                {isActive ? 'TRANSMITTING SANTA RADAR LIVE' : 'GPS BEACON STANDBY'}
              </span>
              <div style={{
                marginTop: '6px',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--primary)'
              }}>
                📍 {gpsStats.roadName || 'Locating street…'}
              </div>
            </div>
          </div>

          {/* Speedometer & Stats Card */}
          <div style={{
            background: '#151513',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            textAlign: 'center',
            gap: '10px',
            marginBottom: '16px'
          }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Speed</div>
              <div className="brand-font" style={{ fontSize: '32px', color: 'var(--primary)', lineHeight: 1.1 }}>
                {gpsStats.speedMph}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>MPH</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Accuracy</div>
              <div className="brand-font" style={{ fontSize: '32px', color: '#fff', lineHeight: 1.1 }}>
                {gpsStats.accuracyMeters ? `±${gpsStats.accuracyMeters}` : '—'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>METERS</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Fixes Sent</div>
              <div className="brand-font" style={{ fontSize: '32px', color: '#86efac', lineHeight: 1.1 }}>
                {gpsStats.txCount}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>PINGS</div>
            </div>
          </div>

          {/* 1-Tap Quick Action Presets */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 700 }}>
              Quick PA Alert (1-Tap Cab Broadcast):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                onClick={() => triggerAnnouncement("We're taking a quick 2-minute Reindeer Rest! Come wave to Santa!")}
                style={{
                  background: '#1c1c18',
                  border: '1px solid var(--primary)',
                  color: '#fff',
                  padding: '10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                ☕ 2-Min Reindeer Rest
              </button>

              <button
                onClick={() => triggerAnnouncement("Santa is running 10 minutes behind schedule. We're on our way!")}
                style={{
                  background: '#1c1c18',
                  border: '1px solid #d31c1c',
                  color: '#fff',
                  padding: '10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                ⏳ Running 10 Mins Late
              </button>
            </div>
          </div>

          {/* Transmission Log Terminal */}
          <div style={{
            background: '#0d0d0b',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '10px',
            padding: '10px 12px',
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#86efac',
            maxHeight: '80px',
            overflowY: 'auto'
          }}>
            {transmissionLog.length > 0 ? (
              transmissionLog.map((log, i) => <div key={i}>{log}</div>)
            ) : (
              <div style={{ color: 'var(--text-muted)' }}>Ready. Press START BEACON to transmit GPS.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
