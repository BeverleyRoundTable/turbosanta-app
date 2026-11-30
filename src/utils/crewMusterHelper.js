// Pure helper utilities for resolving crew member muster info, route timings,
// consolidated multi-route schedules, plain-text/WhatsApp summaries, CSV export,
// and printable sheets.

export const getVolName = (v) => v?.name || v?.['Volunteer Name'] || 'Volunteer';
export const getVolRole = (v) => v?.role || v?.Role || 'General Elf';
export const getVolPhone = (v) => v?.phone || v?.['Phone Number'] || '';
export const getVolEmail = (v) => v?.email || v?.Email || '';
export const getVolOrg = (v) => v?.organisation || v?.Organisation || '';
export const getVolRoute = (v) => v?.route_name || v?.RouteName || '';
export const getVolStatus = (v) =>
  v?.status || v?.['Check-in Status'] || (v?.checked_in ? 'Checked In' : 'Confirmed');
export const getVolBucket = (v) => v?.bucket_number || v?.['Bucket Number'] || '';

export function formatPhoneForWhatsApp(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '44' + cleaned.slice(1);
  }
  return cleaned;
}

export function getTodayIsoUk() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function parseRouteMeta(notes) {
  if (!notes || typeof notes !== 'string') return {};
  const match = notes.match(/<!--\s*ROUTE_META:\s*({.*?})\s*-->/s);
  if (!match || !match[1]) return {};
  try {
    const parsed = JSON.parse(match[1]);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function matchVolunteerRoute(vol, routes = []) {
  if (!vol || !Array.isArray(routes) || routes.length === 0) return null;
  if (vol.route_id != null && String(vol.route_id).trim() !== '') {
    const byId = routes.find((r) => r?.id != null && String(r.id) === String(vol.route_id));
    if (byId) return byId;
  }
  const routeName = String(getVolRoute(vol) || '').trim();
  if (!routeName) return null;
  const lower = routeName.toLowerCase();
  const byName = routes.find((r) => r?.name && String(r.name).trim().toLowerCase() === lower);
  if (byName) return byName;
  return routes.find((r) => r?.id != null && String(r.id) === routeName) || null;
}

export function subtractMinutesFromTime(timeStr, mins = 15) {
  if (!timeStr || typeof timeStr !== 'string') return '';
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return '';
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return '';
  let total = h * 60 + m - mins;
  total = ((total % 1440) + 1440) % 1440;
  const outH = Math.floor(total / 60);
  const outM = total % 60;
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`;
}

export function formatScheduleDate(dateStr) {
  if (!dateStr) return 'Date TBC';
  const raw = String(dateStr).trim();
  if (!raw) return 'Date TBC';
  try {
    const d = new Date(`${raw}T12:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  } catch {
    // fallback below
  }
  return raw;
}

export function resolveRouteMusterInfo(route, tableDefaults = {}) {
  const meta = parseRouteMeta(route?.notes);
  const isStatic = Boolean(meta.is_static || meta.route_type === 'static');

  const rawStart = String(route?.start_time || meta.static_stop_time || '').trim();
  const rawEnd = String(route?.end_time || '').trim();
  const startTime = rawStart || 'TBC';
  const endTime = rawEnd;
  const routeTimings =
    startTime !== 'TBC'
      ? endTime
        ? `${startTime} – ${endTime}`
        : `${startTime} onwards`
      : endTime
        ? `Until ${endTime}`
        : 'TBC';

  const musterLocation =
    String(route?.muster_point || '').trim() ||
    String(route?.meeting_point || '').trim() ||
    String(meta.meeting_point || meta.muster_point || '').trim() ||
    (isStatic ? String(meta.static_stop_name || route?.name || '').trim() : '') ||
    String(tableDefaults?.default_muster_point || '').trim() ||
    'TBC';

  const preStartMuster = rawStart ? subtractMinutesFromTime(rawStart, 15) : '';
  const musterTime =
    String(route?.muster_time || '').trim() ||
    String(meta.muster_time || '').trim() ||
    preStartMuster ||
    String(tableDefaults?.default_muster_time || '').trim() ||
    'TBC';

  const date = String(route?.date || '').trim();

  return {
    routeId: route?.id != null ? String(route.id) : '',
    routeName: String(route?.name || '').trim(),
    date,
    dateFormatted: formatScheduleDate(date),
    musterTime,
    musterLocation,
    startTime,
    endTime,
    routeTimings,
    isStatic,
  };
}

function normalizeEmailKey(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function normalizeNameKey(name) {
  return String(name || '').trim().toLowerCase();
}

export function getMemberKeyForVolunteer(vol, volunteers = []) {
  const email = normalizeEmailKey(getVolEmail(vol));
  if (email && email.includes('@')) {
    return `email:${email}`;
  }
  const nameKey = normalizeNameKey(getVolName(vol));
  const phoneDigits = normalizePhoneDigits(getVolPhone(vol));
  if (phoneDigits) {
    return `namephone:${nameKey}|${phoneDigits}`;
  }
  if (Array.isArray(volunteers) && volunteers.length > 0) {
    const emailMatches = new Set(
      volunteers
        .filter((v) => normalizeNameKey(getVolName(v)) === nameKey)
        .map((v) => normalizeEmailKey(getVolEmail(v)))
        .filter((e) => e && e.includes('@'))
    );
    if (emailMatches.size === 1) {
      return `email:${Array.from(emailMatches)[0]}`;
    }
  }
  return `name:${nameKey}`;
}

export function filterScheduleUpcoming(schedule = [], upcomingOnly = false, todayIso = null) {
  if (!upcomingOnly) return schedule;
  const cutoff = todayIso || getTodayIsoUk();
  return schedule.filter((item) => !item.date || item.date >= cutoff);
}

export function groupCrewMembers(volunteers = [], routes = [], tableDefaults = {}, todayIso = null) {
  if (!Array.isArray(volunteers) || volunteers.length === 0) return [];
  const effectiveToday = todayIso || getTodayIsoUk();

  // First pass: map unique name -> single email/phone group if uniquely known so signups missing email/phone merge cleanly
  const emailByName = new Map();
  const phoneKeyByName = new Map();
  for (const vol of volunteers) {
    const nameKey = normalizeNameKey(getVolName(vol));
    const email = normalizeEmailKey(getVolEmail(vol));
    const phoneDigits = normalizePhoneDigits(getVolPhone(vol));
    if (email && email.includes('@')) {
      if (!emailByName.has(nameKey)) emailByName.set(nameKey, new Set());
      emailByName.get(nameKey).add(`email:${email}`);
    } else if (phoneDigits) {
      if (!phoneKeyByName.has(nameKey)) phoneKeyByName.set(nameKey, new Set());
      phoneKeyByName.get(nameKey).add(`namephone:${nameKey}|${phoneDigits}`);
    }
  }

  const groups = new Map();

  volunteers.forEach((vol, idx) => {
    const name = String(getVolName(vol) || 'Volunteer').trim();
    const nameKey = normalizeNameKey(name);
    const email = String(getVolEmail(vol) || '').trim();
    const emailKey = normalizeEmailKey(email);
    const phone = String(getVolPhone(vol) || '').trim();
    const phoneDigits = normalizePhoneDigits(phone);
    const org = String(getVolOrg(vol) || '').trim();

    let key;
    if (emailKey && emailKey.includes('@')) {
      key = `email:${emailKey}`;
    } else if (phoneDigits) {
      key = `namephone:${nameKey}|${phoneDigits}`;
    } else {
      const emailCandidates = emailByName.get(nameKey);
      const phoneCandidates = phoneKeyByName.get(nameKey);
      if (emailCandidates && emailCandidates.size === 1) {
        key = Array.from(emailCandidates)[0];
      } else if (phoneCandidates && phoneCandidates.size === 1) {
        key = Array.from(phoneCandidates)[0];
      } else {
        key = `name:${nameKey}`;
      }
    }

    if (!groups.has(key)) {
      groups.set(key, {
        memberKey: key,
        name,
        email,
        phone,
        intlPhone: formatPhoneForWhatsApp(phone),
        organisation: org,
        seenSignupIds: new Set(),
        schedule: [],
      });
    }

    const member = groups.get(key);
    if (!member.email && email) member.email = email;
    if (!member.phone && phone) {
      member.phone = phone;
      member.intlPhone = formatPhoneForWhatsApp(phone);
    }
    if (!member.organisation && org) member.organisation = org;

    const signupId = vol?.id != null ? String(vol.id) : '';
    if (signupId) {
      if (member.seenSignupIds.has(signupId)) return;
      member.seenSignupIds.add(signupId);
    }

    const matchedRoute = matchVolunteerRoute(vol, routes);
    const resolved = resolveRouteMusterInfo(matchedRoute, tableDefaults);
    const fallbackRouteName = String(getVolRoute(vol) || '').trim() || 'Unassigned / General';

    member.schedule.push({
      signupId: signupId || `row_${idx}`,
      routeId: resolved.routeId || (vol?.route_id != null ? String(vol.route_id) : ''),
      routeName: resolved.routeName || fallbackRouteName,
      date: resolved.date,
      dateFormatted: resolved.dateFormatted,
      musterTime: resolved.musterTime,
      musterLocation: resolved.musterLocation,
      startTime: resolved.startTime,
      endTime: resolved.endTime,
      routeTimings: resolved.routeTimings,
      isStatic: resolved.isStatic,
      role: String(getVolRole(vol) || 'General Elf').trim(),
      bucketNumber: String(getVolBucket(vol) || '').trim(),
      status: String(getVolStatus(vol) || 'Confirmed').trim(),
      rawVolunteer: vol,
    });
  });

  const result = Array.from(groups.values()).map((member) => {
    member.schedule.sort((a, b) => {
      const da = a.date || '9999-99-99';
      const db = b.date || '9999-99-99';
      if (da !== db) return da.localeCompare(db);
      const ta = a.startTime && a.startTime !== 'TBC' ? a.startTime : '99:99';
      const tb = b.startTime && b.startTime !== 'TBC' ? b.startTime : '99:99';
      if (ta !== tb) return ta.localeCompare(tb);
      return (a.routeName || '').localeCompare(b.routeName || '', 'en', { sensitivity: 'base' });
    });

    const upcomingCount = filterScheduleUpcoming(member.schedule, true, effectiveToday).length;
    const { seenSignupIds, ...cleanMember } = member;
    return {
      ...cleanMember,
      totalRoutes: member.schedule.length,
      upcomingCount,
    };
  });

  result.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  return result;
}

export function filterCrewMembers(members = [], query = '') {
  if (!Array.isArray(members)) return [];
  const q = String(query || '').trim().toLowerCase();
  if (!q) return members;
  return members.filter((m) => {
    if ((m.name || '').toLowerCase().includes(q)) return true;
    if ((m.email || '').toLowerCase().includes(q)) return true;
    if ((m.phone || '').toLowerCase().includes(q)) return true;
    if ((m.organisation || '').toLowerCase().includes(q)) return true;
    return (m.schedule || []).some(
      (item) =>
        (item.routeName || '').toLowerCase().includes(q) ||
        (item.musterLocation || '').toLowerCase().includes(q) ||
        (item.role || '').toLowerCase().includes(q)
    );
  });
}

export function formatCrewMusterSummaryText(member, options = {}) {
  if (!member) return '';
  const { tableName = 'Round Table', trackerUrl = '', upcomingOnly = false, todayIso = null } = options;
  const items = filterScheduleUpcoming(member.schedule || [], upcomingOnly, todayIso);
  const scopeLabel = upcomingOnly ? 'Upcoming' : 'Signed-Up';

  const lines = [
    `🎅 *${String(tableName).toUpperCase()} SANTA SLEIGH — CREW MUSTER SCHEDULE*`,
    `👤 *Crew Member:* ${member.name}${member.organisation ? ` (${member.organisation})` : ''}`,
    `📅 *${scopeLabel} Routes:* ${items.length}`,
    '',
  ];

  if (items.length === 0) {
    lines.push('No matching route sign-ups found.');
  } else {
    items.forEach((item, idx) => {
      lines.push(`${idx + 1}. *${item.dateFormatted}* — *${item.routeName}*`);
      lines.push(`   ⏰ Muster: ${item.musterTime} | 📍 ${item.musterLocation}`);
      lines.push(`   🛷 Route Timings: ${item.routeTimings} | 🏷️ Role: ${item.role}${item.bucketNumber ? ` (Bucket #${item.bucketNumber})` : ''}`);
    });
  }

  if (trackerUrl) {
    lines.push('');
    lines.push(`📱 Live Sleigh Tracker: ${trackerUrl}`);
  }

  return lines.join('\n');
}

function escapeCsvCell(val) {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export const CREW_MUSTER_CSV_HEADERS = [
  'Name',
  'Role',
  'Phone',
  'Email',
  'Organisation',
  'Route Date',
  'Day & Date',
  'Route Name',
  'Muster Time',
  'Muster Location',
  'Route Start',
  'Route End',
  'Route Timings',
  'Bucket Number',
  'Status',
];

export function buildCrewMusterCsv(rows = []) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const csvRows = safeRows.map((row) =>
    [
      row.name,
      row.role,
      row.phone,
      row.email,
      row.organisation,
      row.date,
      row.dateFormatted,
      row.routeName,
      row.musterTime,
      row.musterLocation,
      row.startTime,
      row.endTime,
      row.routeTimings,
      row.bucketNumber,
      row.status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + [CREW_MUSTER_CSV_HEADERS.join(','), ...csvRows].join('\r\n');
}

export function memberScheduleToCsvRows(member, scheduleItems) {
  const items = Array.isArray(scheduleItems) ? scheduleItems : member?.schedule || [];
  return items.map((item) => ({
    name: member?.name || '',
    role: item.role,
    phone: member?.phone || '',
    email: member?.email || '',
    organisation: member?.organisation || '',
    date: item.date,
    dateFormatted: item.dateFormatted,
    routeName: item.routeName,
    musterTime: item.musterTime,
    musterLocation: item.musterLocation,
    startTime: item.startTime,
    endTime: item.endTime,
    routeTimings: item.routeTimings,
    bucketNumber: item.bucketNumber,
    status: item.status,
  }));
}

export function buildVolunteerListCsv(volunteers = [], routes = [], tableDefaults = {}) {
  const rows = (volunteers || []).map((v) => {
    const matched = matchVolunteerRoute(v, routes);
    const resolved = resolveRouteMusterInfo(matched, tableDefaults);
    return {
      name: getVolName(v),
      role: getVolRole(v),
      phone: getVolPhone(v),
      email: getVolEmail(v),
      organisation: getVolOrg(v),
      date: resolved.date,
      dateFormatted: resolved.dateFormatted,
      routeName: resolved.routeName || getVolRoute(v) || 'Unassigned / General',
      musterTime: resolved.musterTime,
      musterLocation: resolved.musterLocation,
      startTime: resolved.startTime,
      endTime: resolved.endTime,
      routeTimings: resolved.routeTimings,
      bucketNumber: getVolBucket(v),
      status: getVolStatus(v),
    };
  });

  // Sort chronologically if all rows belong to the same person or dates are present
  const uniqueNames = new Set(rows.map((r) => String(r.name || '').trim().toLowerCase()));
  if (uniqueNames.size <= 1) {
    rows.sort((a, b) => {
      const da = a.date || '9999-99-99';
      const db = b.date || '9999-99-99';
      if (da !== db) return da.localeCompare(db);
      const ta = a.startTime && a.startTime !== 'TBC' ? a.startTime : '99:99';
      const tb = b.startTime && b.startTime !== 'TBC' ? b.startTime : '99:99';
      if (ta !== tb) return ta.localeCompare(tb);
      return (a.routeName || '').localeCompare(b.routeName || '', 'en', { sensitivity: 'base' });
    });
  }

  return buildCrewMusterCsv(rows);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPrintableCrewMusterHtml(member, options = {}) {
  if (!member) return '';
  const { tableName = 'Round Table', trackerUrl = '', upcomingOnly = false, todayIso = null } = options;
  const items = filterScheduleUpcoming(member.schedule || [], upcomingOnly, todayIso);
  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const rowsHtml = items
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(item.dateFormatted)}</strong></td>
        <td><strong>${escapeHtml(item.routeName)}</strong></td>
        <td>${escapeHtml(item.role)}</td>
        <td class="highlight">${escapeHtml(item.musterTime)}</td>
        <td>${escapeHtml(item.musterLocation)}</td>
        <td>${escapeHtml(item.routeTimings)}</td>
        <td>${item.bucketNumber ? `#${escapeHtml(item.bucketNumber)}` : '—'}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Muster Schedule — ${escapeHtml(member.name)} (${escapeHtml(tableName)})</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #ffffff;
      margin: 24px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #d97706;
      padding-bottom: 12px;
      margin-bottom: 18px;
      gap: 16px;
    }
    .title { font-size: 20px; font-weight: 800; margin: 0 0 4px; color: #111827; }
    .subtitle { font-size: 13px; color: #4b5563; margin: 0; }
    .meta {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 18px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px 28px;
      font-size: 13px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #1f2937; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; }
    tr:nth-child(even) td { background: #f9fafb; }
    .highlight { font-weight: 700; color: #b45309; white-space: nowrap; }
    .footer { margin-top: 18px; font-size: 11.5px; color: #6b7280; display: flex; justify-content: space-between; }
    .print-btn {
      background: #d97706;
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
    }
    @media print {
      .no-print { display: none !important; }
      body { margin: 12px; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">🎅 ${escapeHtml(tableName)} Santa Sleigh — Crew Muster &amp; Route Schedule</h1>
      <p class="subtitle">Personalised schedule (${upcomingOnly ? 'Upcoming routes only' : 'All signed-up routes'}) • Generated ${escapeHtml(generatedDate)}</p>
    </div>
    <button type="button" class="print-btn no-print" onclick="window.print()">🖨️ Print / Save PDF</button>
  </div>
  <div class="meta">
    <div><strong>Crew Member:</strong> ${escapeHtml(member.name)}</div>
    ${member.organisation ? `<div><strong>Organisation:</strong> ${escapeHtml(member.organisation)}</div>` : ''}
    ${member.phone ? `<div><strong>Phone:</strong> ${escapeHtml(member.phone)}</div>` : ''}
    ${member.email ? `<div><strong>Email:</strong> ${escapeHtml(member.email)}</div>` : ''}
    <div><strong>Routes Shown:</strong> ${items.length}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Date</th>
        <th>Route</th>
        <th>Role</th>
        <th>Muster Time</th>
        <th>Muster Location</th>
        <th>Route Timings</th>
        <th>Bucket</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:18px;color:#6b7280;">No matching routes to display.</td></tr>'}
    </tbody>
  </table>
  <div class="footer">
    <span>Please arrive by muster time for high-vis vest, bucket allocation, and safety briefing.</span>
    ${trackerUrl ? `<span>Live Tracker: ${escapeHtml(trackerUrl)}</span>` : ''}
  </div>
</body>
</html>`;
}
