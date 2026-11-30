import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X, Search, Users, Calendar, MapPin, Clock, Copy, Check,
  Download, Printer, MessageCircle, Mail, FileText, Phone
} from 'lucide-react';
import {
  groupCrewMembers,
  filterCrewMembers,
  filterScheduleUpcoming,
  formatCrewMusterSummaryText,
  buildCrewMusterCsv,
  memberScheduleToCsvRows,
  buildPrintableCrewMusterHtml,
  getTodayIsoUk,
} from '../utils/crewMusterHelper';

export default function CrewMusterScheduleModal({
  isOpen,
  onClose,
  volunteers = [],
  routes = [],
  table = {},
  currentTableSlug = 'beverley',
  initialQuery = '',
  initialMemberKey = '',
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery || '');
  const [selectedMemberKey, setSelectedMemberKey] = useState(initialMemberKey || '');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [copiedState, setCopiedState] = useState(false);
  const searchInputRef = useRef(null);

  const tableDefaults = useMemo(
    () => ({
      default_muster_point: table?.default_muster_point || '',
      default_muster_time: table?.default_muster_time || '',
    }),
    [table?.default_muster_point, table?.default_muster_time]
  );

  const todayIso = useMemo(() => getTodayIsoUk(), []);

  const allMembers = useMemo(
    () => groupCrewMembers(volunteers, routes, tableDefaults, todayIso),
    [volunteers, routes, tableDefaults, todayIso]
  );

  const matchingMembers = useMemo(
    () => filterCrewMembers(allMembers, searchQuery),
    [allMembers, searchQuery]
  );

  // Sync initial props cleanly whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery(initialQuery || '');
    setSelectedMemberKey(initialMemberKey || '');
    setCopiedState(false);
    setUpcomingOnly(false);
    const timer = setTimeout(() => {
      if (searchInputRef.current) searchInputRef.current.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, initialQuery, initialMemberKey]);

  // Ensure selectedMemberKey points to a valid member in matchingMembers when possible
  useEffect(() => {
    if (!isOpen) return;
    if (matchingMembers.length === 0) return;
    const stillValid = matchingMembers.some((m) => m.memberKey === selectedMemberKey);
    if (!stillValid) {
      // Pick top-signup member if no search query, or first matching member when searching
      if (!searchQuery.trim()) {
        const sortedByCount = [...matchingMembers].sort(
          (a, b) => b.totalRoutes - a.totalRoutes || a.name.localeCompare(b.name)
        );
        setSelectedMemberKey(sortedByCount[0]?.memberKey || matchingMembers[0].memberKey);
      } else {
        setSelectedMemberKey(matchingMembers[0].memberKey);
      }
    }
  }, [isOpen, matchingMembers, selectedMemberKey, searchQuery]);

  if (!isOpen) return null;

  const selectedMember =
    matchingMembers.find((m) => m.memberKey === selectedMemberKey) ||
    matchingMembers[0] ||
    null;

  const displayedSchedule = selectedMember
    ? filterScheduleUpcoming(selectedMember.schedule, upcomingOnly, todayIso)
    : [];

  const tableName = table?.sleigh_display_name || table?.name || 'Round Table';
  const cleanSlug = String(currentTableSlug || 'beverley').trim().toLowerCase();
  const trackerUrl = `https://${cleanSlug}.roundtablesantasleigh.co.uk`;

  const summaryText = selectedMember
    ? formatCrewMusterSummaryText(selectedMember, {
        tableName,
        trackerUrl,
        upcomingOnly,
        todayIso,
      })
    : '';

  const emailSubject = selectedMember
    ? `🎅 Santa Sleigh Muster & Route Schedule — ${selectedMember.name} (${tableName})`
    : '';

  const quickChips =
    matchingMembers.length <= 8
      ? matchingMembers
      : [...matchingMembers]
          .sort((a, b) => b.totalRoutes - a.totalRoutes || a.name.localeCompare(b.name))
          .slice(0, 6);

  const triggerCsvDownload = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopySchedule = async () => {
    if (!summaryText) return;
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(summaryText);
        setCopiedState(true);
        setTimeout(() => setCopiedState(false), 2500);
        return;
      } catch {
        // fallback below
      }
    }
    window.prompt('Copy crew muster schedule:', summaryText);
  };

  const handleExportMemberCsv = () => {
    if (!selectedMember || displayedSchedule.length === 0) return;
    const rows = memberScheduleToCsvRows(selectedMember, displayedSchedule);
    const csv = buildCrewMusterCsv(rows);
    const memberSlug = String(selectedMember.name || 'crew')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerCsvDownload(csv, `${cleanSlug}_${memberSlug}_muster_schedule_${dateStamp}.csv`);
  };

  const handleExportAllMatchingCsv = () => {
    if (matchingMembers.length === 0) return;
    const rows = matchingMembers.flatMap((member) =>
      memberScheduleToCsvRows(
        member,
        filterScheduleUpcoming(member.schedule, upcomingOnly, todayIso)
      )
    );
    if (rows.length === 0) return;
    const csv = buildCrewMusterCsv(rows);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerCsvDownload(csv, `${cleanSlug}_matching_crew_muster_${dateStamp}.csv`);
  };

  const handlePrintSheet = () => {
    if (!selectedMember) return;
    const html = buildPrintableCrewMusterHtml(selectedMember, {
      tableName,
      trackerUrl,
      upcomingOnly,
      todayIso,
    });
    const win = window.open('', '_blank');
    if (!win) {
      alert('Please allow pop-ups in your browser to open the printable Muster Sheet.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '980px',
          maxHeight: '92vh',
          background: '#0d0d0b',
          border: '1px solid rgba(251, 175, 51, 0.45)',
          borderRadius: '14px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            background: '#151513',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(251, 175, 51, 0.16)',
                border: '1px solid rgba(251, 175, 51, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText size={18} color="var(--primary)" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 className="brand-font" style={{ margin: 0, fontSize: '18px', color: '#fff' }}>
                Crew Member Muster &amp; Route Schedule
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Search any volunteer to inspect and export all muster times, meeting locations, and route timings.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--border)',
              color: '#fff',
              borderRadius: '8px',
              width: '34px',
              height: '34px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            title="Close Muster Schedule"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ padding: '18px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Search & Quick-Pick Bar */}
          <div
            style={{
              background: '#151513',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: '1 1 250px', minWidth: '200px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Search Crew Member:
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type name, email, phone, org or route..."
                    style={{
                      width: '100%',
                      background: '#0d0d0b',
                      border: '1px solid var(--border)',
                      borderRadius: '6px',
                      padding: '8px 30px 8px 30px',
                      color: '#fff',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                    }}
                  />
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '7px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '2px',
                      }}
                      title="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div style={{ flex: '1 1 260px', minWidth: '210px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Select Crew Member ({matchingMembers.length} {matchingMembers.length === 1 ? 'person' : 'people'}):
                </label>
                <select
                  value={selectedMember?.memberKey || ''}
                  onChange={(e) => setSelectedMemberKey(e.target.value)}
                  disabled={matchingMembers.length === 0}
                  style={{
                    width: '100%',
                    background: '#0d0d0b',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    padding: '8px 10px',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                >
                  {matchingMembers.length === 0 ? (
                    <option value="">No matching crew members</option>
                  ) : (
                    matchingMembers.map((m) => (
                      <option key={m.memberKey} value={m.memberKey}>
                        {m.name} — {m.totalRoutes} {m.totalRoutes === 1 ? 'route' : 'routes'}
                        {m.email ? ` (${m.email})` : m.phone ? ` (${m.phone})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {matchingMembers.length > 1 && (
                <button
                  type="button"
                  onClick={handleExportAllMatchingCsv}
                  className="btn-secondary"
                  style={{
                    padding: '8px 12px',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderColor: 'rgba(59, 130, 246, 0.45)',
                    color: '#93c5fd',
                    height: '35px',
                  }}
                  title={`Export consolidated muster CSV for all ${matchingMembers.length} matching crew members`}
                >
                  <Download size={14} />
                  <span>Export All Matching ({matchingMembers.length}) CSV</span>
                </button>
              )}
            </div>

            {/* Quick-pick crew chips */}
            {quickChips.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {matchingMembers.length <= 8 ? 'Matches:' : 'Top Multi-Route Crew:'}
                </span>
                {quickChips.map((m) => {
                  const active = selectedMember?.memberKey === m.memberKey;
                  return (
                    <button
                      key={m.memberKey}
                      type="button"
                      onClick={() => setSelectedMemberKey(m.memberKey)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: active ? 700 : 600,
                        cursor: 'pointer',
                        border: active
                          ? '1px solid var(--primary)'
                          : '1px solid rgba(255,255,255,0.14)',
                        background: active
                          ? 'rgba(251, 175, 51, 0.2)'
                          : 'rgba(255,255,255,0.04)',
                        color: active ? 'var(--primary)' : '#e5e7eb',
                      }}
                    >
                      {m.name} ({m.totalRoutes})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Member Consolidated Schedule */}
          {!selectedMember ? (
            <div
              style={{
                padding: '32px 20px',
                textAlign: 'center',
                background: '#151513',
                borderRadius: '10px',
                border: '1px dashed var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              <Users size={34} style={{ opacity: 0.4, margin: '0 auto 10px', display: 'block' }} />
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>
                No Crew Member Matches &ldquo;{searchQuery}&rdquo;
              </div>
              <div style={{ fontSize: '13px' }}>
                Try searching a different name, email, phone number, or route name.
              </div>
            </div>
          ) : (
            <div
              style={{
                background: '#151513',
                border: '1px solid rgba(251, 175, 51, 0.3)',
                borderRadius: '10px',
                overflow: 'hidden',
              }}
            >
              {/* Member Header & Actions */}
              <div
                style={{
                  padding: '14px 16px',
                  background: 'rgba(251, 175, 51, 0.06)',
                  borderBottom: '1px solid rgba(251, 175, 51, 0.2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#fff' }}>
                      {selectedMember.name}
                    </h4>
                    {selectedMember.organisation && (
                      <span
                        style={{
                          fontSize: '11px',
                          background: 'rgba(255,255,255,0.1)',
                          color: '#e5e7eb',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontWeight: 600,
                        }}
                      >
                        {selectedMember.organisation}
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: '11px',
                        background: 'rgba(251, 175, 51, 0.18)',
                        color: 'var(--primary)',
                        border: '1px solid rgba(251, 175, 51, 0.4)',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontWeight: 700,
                      }}
                    >
                      {selectedMember.totalRoutes} {selectedMember.totalRoutes === 1 ? 'Route' : 'Routes'} Signed Up
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '6px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    {selectedMember.phone && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={12} /> {selectedMember.phone}
                      </span>
                    )}
                    {selectedMember.email && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Mail size={12} /> {selectedMember.email}
                      </span>
                    )}
                  </div>
                </div>

                {/* Scope Toggle Pills */}
                <div style={{ display: 'inline-flex', gap: '4px', background: '#0d0d0b', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => setUpcomingOnly(false)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      background: !upcomingOnly ? 'var(--primary)' : 'transparent',
                      color: !upcomingOnly ? '#000' : 'var(--text-muted)',
                    }}
                  >
                    All Routes ({selectedMember.totalRoutes})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpcomingOnly(true)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      background: upcomingOnly ? 'var(--primary)' : 'transparent',
                      color: upcomingOnly ? '#000' : 'var(--text-muted)',
                    }}
                  >
                    Upcoming Only ({selectedMember.upcomingCount})
                  </button>
                </div>
              </div>

              {/* Action Toolbar */}
              <div
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  onClick={handleCopySchedule}
                  disabled={displayedSchedule.length === 0}
                  className="btn-primary"
                  style={{
                    padding: '7px 12px',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: copiedState ? '#22c55e' : 'var(--primary)',
                    color: '#000',
                    fontWeight: 700,
                  }}
                >
                  {copiedState ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedState ? 'Schedule Copied!' : 'Copy Schedule (Text / WhatsApp)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportMemberCsv}
                  disabled={displayedSchedule.length === 0}
                  className="btn-secondary"
                  style={{
                    padding: '7px 12px',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderColor: 'rgba(59, 130, 246, 0.45)',
                    color: '#93c5fd',
                  }}
                >
                  <Download size={14} />
                  <span>Export Crew CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintSheet}
                  disabled={displayedSchedule.length === 0}
                  className="btn-secondary"
                  style={{
                    padding: '7px 12px',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Printer size={14} />
                  <span>Print / Save PDF</span>
                </button>

                {selectedMember.intlPhone && (
                  <a
                    href={`https://wa.me/${selectedMember.intlPhone}?text=${encodeURIComponent(summaryText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '7px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      background: '#22c55e',
                      color: '#000',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp Schedule</span>
                  </a>
                )}

                {selectedMember.email && (
                  <a
                    href={`mailto:${selectedMember.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(summaryText)}`}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid var(--border)',
                      color: 'var(--primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Mail size={14} />
                    <span>Email Schedule</span>
                  </a>
                )}
              </div>

              {/* Chronological Route & Muster Table */}
              {displayedSchedule.length === 0 ? (
                <div style={{ padding: '26px 18px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '14px', color: '#fff', fontWeight: 600, marginBottom: '6px' }}>
                    No upcoming routes found for {selectedMember.name}.
                  </div>
                  {upcomingOnly && selectedMember.totalRoutes > 0 && (
                    <button
                      type="button"
                      onClick={() => setUpcomingOnly(false)}
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12px', marginTop: '6px' }}
                    >
                      Show All {selectedMember.totalRoutes} Signed-Up Routes
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                    <thead>
                      <tr
                        style={{
                          background: '#0d0d0b',
                          borderBottom: '1px solid var(--border)',
                          color: 'var(--text-muted)',
                          fontSize: '11px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                        }}
                      >
                        <th style={{ padding: '10px 12px' }}>Date</th>
                        <th style={{ padding: '10px 12px' }}>Route</th>
                        <th style={{ padding: '10px 12px' }}>Role</th>
                        <th style={{ padding: '10px 12px' }}>Muster Time</th>
                        <th style={{ padding: '10px 12px' }}>Muster Location</th>
                        <th style={{ padding: '10px 12px' }}>Route Timings</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center' }}>Bucket</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedSchedule.map((item, idx) => (
                        <tr
                          key={item.signupId || idx}
                          style={{
                            borderBottom:
                              idx < displayedSchedule.length - 1
                                ? '1px solid rgba(255,255,255,0.06)'
                                : 'none',
                            background: idx % 2 === 0 ? '#11110f' : '#151513',
                          }}
                        >
                          <td style={{ padding: '10px 12px', whiteSpace: 'nowrap', color: '#e5e7eb', fontWeight: 600 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <Calendar size={12} color="var(--primary)" />
                              {item.dateFormatted}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', color: '#fff', fontWeight: 700 }}>
                            {item.routeName}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <span
                              style={{
                                background: 'rgba(34, 197, 94, 0.14)',
                                color: '#86efac',
                                border: '1px solid rgba(34, 197, 94, 0.35)',
                                padding: '2px 7px',
                                borderRadius: '4px',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.role}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                background: 'rgba(251, 175, 51, 0.18)',
                                color: 'var(--primary)',
                                border: '1px solid rgba(251, 175, 51, 0.45)',
                                padding: '3px 8px',
                                borderRadius: '5px',
                                fontWeight: 800,
                                fontSize: '12px',
                                display: 'inline-block',
                              }}
                            >
                              {item.musterTime}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', color: '#f3f4f6', maxWidth: '260px', lineHeight: 1.35 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: '5px' }}>
                              <MapPin size={13} color="#fbbf24" style={{ flexShrink: 0, marginTop: '2px' }} />
                              <span>{item.musterLocation}</span>
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', whiteSpace: 'nowrap', color: '#d1d5db' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <Clock size={12} color="var(--text-muted)" />
                              {item.routeTimings}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'center', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {item.bucketNumber ? `#${item.bucketNumber}` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
