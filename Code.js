/**
 * Sequins ✨ — Code.js    v0.4.238 — 2026-12-03    (pairs with Index.html v0.5.306)
 * Full history: git log. This header carries the LATEST change only.
 *
 * v0.4.238 setDayNightOff - night shift off for one day, stored beside floatingTeam
 *          in that day's breakOverrides.
 */

// ─── SHEET IDs ────────────────────────────────────────────────────────────────
const DEMANDS_SHEET_ID  = '1yOQ_xp3kGZ3hwqbNuZA_l5v2KsziDwr2YjRbdMOL_00';
const FORECAST_SHEET_ID = '1wyHr4QhvRGfyHgYURY7k5vLJFrpV3AX_wo5hkkk151A';
const FORECAST_TAB      = 'Summary';

// SKU attribute sources (replaces the old Seq Input aggregator)
const MASTER_DOC_SHEET_ID   = '1FRJ77-304M51SLwxrmljjZlrqv3YGMO_DRVrGu0pDBQ'; // Assembly Sequencing 2.0
const MASTER_DOC_TAB        = 'Master Document';   // cols G(name) - J(UPM), H(Optimal HC)
const MENU_LIBRARY_SHEET_ID = '1Exdh-emJxD7TohJ3IzjIQZDP3siPgjuVXhp3J7Gw2Ik'; // Menu Library
const MENU_LIBRARY_TAB      = 'Full Menu Summary';  // B=Category, C=SKU Name, L=Package, M=Allergens
// Food and packaging cost per unit. The Production Planner explodes every SKU
// into its ingredient lines, one row each, with a Standard Cost in column DL.
// The ITEM NUMBER in column D says which bucket a line belongs to:
//
//     E…  food          P…  packaging          L…  label
//
// Labels are packaging, per Cori 2026-10-21, so P and L sum together. Verified
// against the FPL Model Engine's own per-SKU figures before wiring: CHEDDAR_
// CHEESE food $0.3304 / pkg $0.1562 and CHIPS_GUAC food $0.7851 / pkg $0.2704,
// against $0.33/$0.15 and $0.79/$0.27 there. Same numbers, derived separately.
//
// The tab holds ONE production day, refreshed each planning run, so this is
// today's standard cost rather than an average. That is deliberate — Cori,
// 2026-10-21: pricing always moves, and a scenario is not worth delaying over
// one ingredient. A SKU that is not running that day gets no cost and is shown
// as unpriced rather than as zero.
const PLANNER_SHEET_ID      = '1jo9IlFEs_OBOofwyaccbt3nzKs0cWjXHLmgtWIRTsoc'; // Production Planner 4.0_MASTER
const RECIPE_MASTER_TAB     = 'Recipe Master (Buyer - Demand 1)';
const RECIPE_SKU_COL        = 3;   // C  SKU
const RECIPE_ITEM_COL       = 4;   // D  Ingredient Item Number — E / P / L
const RECIPE_COST_COL       = 116; // DL Standard Cost

// Sale price per unit — PV, what we sell the item for. Lives on its own tab in
// the same workbook, one row per SKU, already summed. (The tab name's spelling is
// theirs; do not 'fix' it or the lookup breaks.)
//
// Food and packaging deliberately do NOT come from here even though this tab
// carries them too. Recipe Master is the live explosion for the planning day, so
// it moves with ingredient prices, and it covers 62 of the 63 SKUs in the library
// against this tab's 55. The two agree where both have a SKU — CHEDDAR_CHEESE
// $0.33/$0.16 and CHIPS_GUAC $0.79/$0.27 — which is how this tab was validated.
// Bump whenever syncFpCosts_ changes what it stores. The client compares this
// against the stored stamp and refetches live when they differ, which is what
// stops a shape change meaning someone has to open the Apps Script editor and
// run a function by hand. It happened twice on 2026-10-21 and should not have
// happened once — a nightly job is supposed to be invisible.
//   1  food, pkg
//   2  + pv
const FP_COST_VERSION       = 2;
const PLANNER_COST_TAB      = 'Crrent Food & Pkg Cost';
const PCOST_NAME_COL        = 2;   // B  Item Name
const PCOST_PV_COL          = 4;   // D  Sale Price (PV)

const PROCESSING_SHEET_ID   = '1v_C2ZUR9_PjTqCO4XU16x2oRTvmvpdT43cs0d3tyh54'; // FPLModel Engine
const PROCESSING_TAB        = 'Processing Complexity'; // B=SKU Name, E=90 Day Duration/Unit
// Observed throughput. The analytics team drops one row per production run into
// this tab overnight - date, line, start, end, SKU, units - so units divided by
// elapsed time is a MEASURED units-per-minute, per SKU, on real days. Sequins
// otherwise plans every run from a single hand-entered UPM per SKU that is the
// same on every line and never changes.
const DATA_DROP_SHEET_ID    = '1GUVv-2suadVxGaVoQKU815l1_Oqu8hYAgwiStWEwrjI'; // Standard (Labor Planning) v/s Actual UPLH DoD
const DATA_DROP_TAB         = 'Data Drop';
const OBSERVED_UPM_DAYS     = 90;
const LABEL_LOG_SHEET_ID    = '17rfAQdNYSki1ndD5QzA8MACUmClGotmje4GccXfBMws'; // Label Versions & Updates
const LABEL_LOG_TAB         = 'Label Version Log'; // A=SKU, B=SKU Name, C=Version Number, D=Label Number, E=Label File, F=Label Status
// Published-plan archive (v0.5.33 storage rework): published plans no longer
// live in Script Properties (that's what kept overflowing the ~500KB budget).
// They append here as flat rows — one per SKU/break/unplaced, per line, per
// publish — frozen at publish time, versioned per week/day. This is the
// durable record AND the planned-vs-actual fact table for Snowflake/Hex.
const PLAN_ARCHIVE_SHEET_ID = '1oB70aPTc2SkJYA-LEXgCm7tMWOHxDzFGt39pXIkR2L0';
// War Room Metrics Database — the plant-wide metrics book other teams read.
// Row 91 of New Ops. Metrics is 'Assembly $ / unit plan'; row 1 is a date
// header, one column per calendar day, maintained ~2 weeks ahead by another
// team. Row 3 carries the weekday, which is what lets a typo'd date cell be
// caught rather than written into blindly.
const WAR_ROOM_SHEET_ID   = '1zwYuaxcIVjSixea0s2JfxWlClr4xLjeSn3aOPj6Kqlk';
const WAR_ROOM_TAB        = 'New Ops. Metrics';
const WAR_ROOM_COST_ROW   = 91;
const WAR_ROOM_DATE_ROW   = 1;
const WAR_ROOM_DOW_ROW    = 3;
// Assembly Sequencing 2.0 — the Google Sheets tool Sequins replaces. Publishing
// drops the plan into a dated copy of its template tab as a fallback: if Sequins
// is ever unavailable, the old tool still has the day's sequence and computes
// everything else off its own formulas. Sequins writes only the two input
// columns — SKU and Units — plus the date and each line's start time.
const ASM20_SHEET_ID      = '1FRJ77-304M51SLwxrmljjZlrqv3YGMO_DRVrGu0pDBQ';
const ASM20_TEMPLATE_TAB  = 'Main Sequencing Sheet';
const ASM20_COL_SLOT = 3, ASM20_COL_SKU = 4, ASM20_COL_UNITS = 5, ASM20_COL_START = 12;
const ASM20_DATE_CELL     = 'E4';
// Sequins line ids → the block labels used in that sheet.
const ASM20_LINE_ALIASES  = { 'NIGHT-1': 'NIGHT SHIFT LINE-1', 'NIGHT-2': 'NIGHT SHIFT LINE-2' };
const PLAN_ARCHIVE_TAB      = 'Published Plans';
const RUN_ACTUALS_TAB       = 'Run Sheet Actuals';  // same spreadsheet as PLAN_ARCHIVE_SHEET_ID
const RUN_SHIFT_TAB         = 'Run Sheet Shift';    // same spreadsheet as PLAN_ARCHIVE_SHEET_ID
const SANDBOX_TAB           = 'Sandboxes';  // same spreadsheet — see SANDBOXES below
// ─── CONFIG MIRROR (v0.4.64) ─────────────────────────────────────────────────
// SKU Library and Line Config are the only Sequins data that lived nowhere but
// Script Properties — the storage with a hard ceiling that fails silently. Every
// save now also writes a flat copy here, so the ruleset is readable outside the
// tool, survives a properties loss, and is joinable in Snowflake alongside the
// published plans.
//
// SNAPSHOT, not history: each write replaces the tab's contents, so what you
// read is always current. Signed off explicitly — this is the one place the
// no-automatic-deletion rule is waived, and only because these tabs are a
// derived mirror, never the record. The record is still Script Properties, and
// the audit log still says who saved when.
const SKU_LIB_MIRROR_TAB    = 'SKU Library';   // same spreadsheet
const LINE_CFG_MIRROR_TAB   = 'Line Config';   // same spreadsheet
// v0.4.84: rules were the third thing living only in Script Properties, and the
// one that decides behaviour nobody can see — greenBeltPackages, homeLines and
// lineSeeds are all in here, and none of them appear in any view. Key/value
// rather than one column per rule, so a new rule needs no schema change.
const RULES_MIRROR_TAB      = 'Sequencing Rules';
const RULES_MIRROR_HEADER   = ['Key','Value','UpdatedAt','UpdatedLocal','UpdatedBy'];
const SKU_LIB_MIRROR_HEADER = ['SKU','Active','Pending','Category','FcClass','PackageType','UnitsPerTote','UPM','OptimalHC','Allergens','LabelNumberVersion','LinesSunTh','LinesFriSat','FriSatOverride','UsdaPairedSku','Capper','NightShift','PreProcessed','UpdatedAt','UpdatedLocal','UpdatedBy'];
const LINE_CFG_MIRROR_HEADER = ['LineId','Label','Type','Room','HC','LineLead','Pool','StartTime','SandboxOnly','CapCapper','CapSmallCup','CapUsdaApproved','CapNight','Mon','Tue','Wed','Thu','Fri','Sat','Sun','UpdatedAt','UpdatedLocal','UpdatedBy'];
const DEMAND_ARCHIVE_TAB    = 'Demand Archive';  // same spreadsheet — see ARCHIVE OLD DEMAND
const DEMAND_STORE_TAB     = 'Demand Store';    // same spreadsheet — see DEMAND STORE below
const DEMAND_STORE_HEADER  = ['Week','Day','Payload','History','UpdatedAt'];
const STATE_STORE_TAB      = 'State Store';     // same spreadsheet — see STATE STORE below
const STATE_STORE_HEADER   = ['Name','Week','Day','Payload','UpdatedAt'];
// The date-keyed state that used to live in Script Properties. Anything keyed
// by week/day belongs here, not there — properties are for config sized by the
// menu and the staff list, never by the calendar.
const STATE_STORE_NAMES    = ['overrides','finishBy','breakOverrides','scenarios'];
const PLAN_ARCHIVE_HEADER   = ['PublishedAt','PublishedBy','Version','Week','Day','Date','Mode','Scenario','Line','Type','SeqPos','SKU','Qty','StartMin','EndMin','DurationMin','Allergens','USDA','Seed','PreProcessed','Overridden','OverrideBy','Note','HasAttrs','Blocking','FinishBy','LabelVersion'];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
// v0.4.5 split sequins_state into per-concern keys so a bad write from one
// view (e.g. Workbench) can't clobber unrelated sections (e.g. Sequencing
// Rules) via a stale read-modify-write of one shared blob. STATE_KEY is kept
// around, untouched after migration, as a cheap rollback safety net.
const STATE_KEY  = 'sequins_state'; // legacy blob — migrated from, no longer written
const STATE_KEYS = {
  skuLibrary:      'sequins_sku_library',
  sequencingRules: 'sequins_sequencing_rules',
  lineConfig:      'sequins_line_config',
  overrides:       'sequins_workbench_overrides',
  publishedPlans:  'sequins_published_plans',
  finishBy:        'sequins_finish_by',
  planners:        'sequins_planners',
  breakOverrides:  'sequins_break_overrides',
  scenarios:       'sequins_scenarios',
  sandboxes:       'sequins_sandboxes',
  floorViewers:    'sequins_floor_viewers',
  // Sandbox and nothing else. Narrower than every other role: it is for someone
  // who needs to model a week without being handed the live plan to edit.
  sandboxUsers:    'sequins_sandbox_users',
  // Food and packaging cost per unit, refreshed nightly. Sized by the menu, not
  // by the calendar, so it belongs in Script Properties: ~60 SKUs x two numbers.
  fpCosts:         'sequins_fp_costs'
};
// Demand is stored one Script Property per day (sequins_demand__<week>__
// <day>), with history in a separate per-day key, tracked by this index.
// This is the confirmed-working format — verified present and correct via
// debugDemandState() multiple times. v0.4.11-13 attempted consolidating this
// into a single key and got tangled in a real Script Properties total-size
// quota that took the app down further; that attempt was fully reverted.
const DEMAND_INDEX_KEY = 'sequins_demand_weeks';
const META_KEY   = 'sequins_meta'; // { lastModified }
const ADMINS_KEY = 'sequins_admins';
const AUDIT_SHEET_ID = '10yoKW7U76VW-GTuPTfNRxIQSTiegZqpOrDRZnZPI1Es';

// Stop reading SKU rows when we hit this sentinel in Demands 2025
const DEMANDS_STOP_SKU = 'VITAL_FARMS_EGGS';

// Default admins — always has full access
const DEFAULT_ADMINS = [
  'cori.blackburn@farmersfridge.com',
];

// Default rules editors — can edit line config + sequencing rules
const DEFAULT_RULES_EDITORS = [
  'cori.blackburn@farmersfridge.com',
  'smunshi@farmersfridge.com',
];

// ─── SERVE UI ─────────────────────────────────────────────────────────────────
function doGet(e) {
  // A token in the URL routes to the external read-only page instead of the
  // app. That page is rendered server-side with the week's plans already
  // embedded — it makes no google.script.run calls at all. That matters:
  // opening web app access up to ANYONE makes every server function reachable
  // from this URL, and getState() is not role-gated. A page with no callbacks
  // has no reach back into Sequins, so the surface does not widen.
  const token = e && e.parameter ? String(e.parameter.token || '').trim() : '';
  if (token) {
    return HtmlService.createHtmlOutput(buildExternalViewPage_(token))
      .setTitle('Sequins ✨ — Assembly Plan')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  return HtmlService
    .createHtmlOutputFromFile('Index')
    .setTitle('Sequins ✨')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ─── EXTERNAL VIEWERS (v0.4.53) ──────────────────────────────────────
// People outside farmersfridge.com — the on-site USDA counterpart, for
// instance. Google returns no email for a non-domain account, so they cannot
// be identified the way every other role is; a token in the URL is the only
// mechanism available. The email on the record is the label, the audit trail
// and the revoke handle, not an authentication factor.
//
// A token is a URL. Anyone it is forwarded to has the same view, and nothing
// can tell them apart. That is why these are labelled, logged on every use,
// and revocable one at a time.
const EXTERNAL_LINK_KEY = 'sequins_external_link';

// One shared link, not one per person. The people who need it — the USDA
// inspectors on site — already receive the daily plan email, so the link rides
// in that email and they click through. Per-person tokens were the safer
// design on paper and the wrong one in practice: nobody is going to maintain a
// roster to hand out URLs.
//
// The trade is explicit: this link works for anyone who has it, and the audit
// log can only record that it was opened, never by whom. Regenerate kills the
// old one instantly; that is the only control, and it is enough because the
// page is read-only and shows a production schedule, not anything sensitive.
function getExternalLink_() {
  const raw = PropertiesService.getScriptProperties().getProperty(EXTERNAL_LINK_KEY);
  try { return raw ? JSON.parse(raw) : null; }
  catch (e) { return null; }
}
function getExternalLink() {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  const rec = getExternalLink_();
  if (!rec || !rec.token) return { enabled: false };
  return { enabled: true, token: rec.token, url: getPublicWebAppUrl() + '?token=' + rec.token,
           createdBy: rec.createdBy || '', createdAt: rec.createdAt || '',
           uses: rec.uses || 0, lastSeenAt: rec.lastSeenAt || '' };
}
function regenerateExternalLink() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  // Utilities.getUuid, not Math.random — this string is the only thing between
  // a URL and the plan.
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().split('-')[0];
  const rec = { token: token, createdBy: user.email, createdAt: new Date().toISOString(),
                uses: 0, lastSeenAt: '' };
  safeSetProperty_(EXTERNAL_LINK_KEY, JSON.stringify(rec));
  writeAuditLog_(user.email, 'external_link_new', '', '', 'previous link revoked');
  return { ok: true, token: token, url: getPublicWebAppUrl() + '?token=' + token };
}
function disableExternalLink() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  safeSetProperty_(EXTERNAL_LINK_KEY, JSON.stringify({}));
  writeAuditLog_(user.email, 'external_link_off', '', '', 'external viewing turned off');
  return { ok: true };
}
// Returns true and records the hit, or false. An invalid token gets the same
// flat refusal regardless of why it failed.
function _resolveExternalToken_(token) {
  const t = String(token || '').trim();
  if (t.length < 20) return false;
  const rec = getExternalLink_();
  if (!rec || !rec.token || String(rec.token) !== t) return false;
  rec.uses = (rec.uses || 0) + 1;
  rec.lastSeenAt = new Date().toISOString();
  try { safeSetProperty_(EXTERNAL_LINK_KEY, JSON.stringify(rec)); } catch (e) {}
  try { writeAuditLog_('(external link)', 'external_view', '', '', 'plan opened'); } catch (e) {}
  return true;
}

function _extEsc_(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _extClock_(m) {
  const v = Number(m);
  if (!isFinite(v)) return '—';
  let h = Math.floor(v / 60) % 24, mm = Math.round(v % 60);
  if (mm === 60) { mm = 0; h = (h + 1) % 24; }
  const ap = h >= 12 ? 'PM' : 'AM', h12 = (h % 12) || 12;
  return h12 + ':' + ('0' + mm).slice(-2) + ' ' + ap;
}
function buildExternalViewPage_(token) {
  if (!_resolveExternalToken_(token)) {
    return '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<div style="font-family:system-ui,sans-serif;max-width:520px;margin:14vh auto;padding:0 24px;' +
      'text-align:center;color:#333"><div style="font-size:40px">🔒</div>' +
      '<h2 style="font-weight:600">This link is not valid</h2>' +
      '<p style="color:#666;line-height:1.6">It may have been revoked, or the address may be incomplete. ' +
      'Ask whoever sent it to issue a new one.</p></div>';
  }

  const wk = currentDemandWeek_();
  const days = [];
  if (wk) {
    ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].forEach(function(day) {
      let snap = null;
      try { snap = getPublishedPlan(wk.label, day); } catch (e) { snap = null; }
      if (!snap) return;
      const parsed = (typeof snap === 'string') ? JSON.parse(snap) : snap;
      if (!parsed || !parsed.lineState) return;
      const lines = [];
      (parsed.lines || []).forEach(function(line) {
        const ls = parsed.lineState[line.id];
        if (!ls || !(ls.slots || []).length) return;
        lines.push({
          label: line.label || line.id,
          start: _extClock_(ls.startMin),
          end: _extClock_((ls.startMin || 0) + (ls.totalMin || 0)),
          units: ls.totalUnits || 0,
          slots: (ls.slots || []).map(function(j) {
            return { sku: j.sku, qty: j.qty,
                     start: _extClock_(j.startClockMin), end: _extClock_(j.endClockMin),
                     usda: !!j.isUSDA,
                     label: j.labelVersion || '',
                     allergens: (j.allergenSet || []).join(', '),
                     unknown: !!j.allergenUnknown };
          }),
          breaks: (ls.breaks || []).map(function(b) {
            return { label: b.label, start: _extClock_(b.startClockMin), end: _extClock_(b.endClockMin) };
          })
        });
      });
      if (lines.length) days.push({ day: day, date: parsed.date || '', lines: lines });
    });
  }

  const payload = JSON.stringify({ week: wk ? wk.label : '', days: days })
    .replace(/</g, '\\u003c');   // never let plan text close the script tag

  return '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Sequins \u2728 \u2014 Assembly Plan</title><style>' +
    'body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;background:#f6f7f9;color:#1c1f23}' +
    '.wrap{max-width:1080px;margin:0 auto;padding:18px 16px 60px}' +
    'h1{font-size:17px;margin:0 0 2px}.sub{color:#6b7280;font-size:12px;margin-bottom:16px}' +
    '.days{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}' +
    '.day{border:1px solid #d7dae0;background:#fff;border-radius:8px;padding:8px 14px;cursor:pointer;' +
    'font-size:13px;line-height:1.3;text-align:center;min-width:82px}' +
    '.day.on{background:#0f766e;border-color:#0f766e;color:#fff}' +
    '.day small{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.05em;opacity:.75}' +
    '.line{background:#fff;border:1px solid #e3e5e9;border-radius:10px;margin-bottom:14px;overflow:hidden}' +
    '.lh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 14px;' +
    'background:#f0f2f5;border-bottom:1px solid #e3e5e9;font-weight:600;font-size:14px;flex-wrap:wrap}' +
    '.lh span{font-weight:400;color:#6b7280;font-size:12px}' +
    'table{width:100%;border-collapse:collapse}td{padding:7px 14px;border-top:1px solid #eef0f3;font-size:13px;vertical-align:top}' +
    '.q{text-align:right;white-space:nowrap;color:#374151}.t{white-space:nowrap;color:#6b7280;font-size:12px}' +
    '.tag{display:inline-block;font-size:10px;padding:1px 6px;border-radius:4px;background:#e0e7ff;color:#3730a3;margin-left:6px}' +
    '.al{color:#6b7280;font-size:11px;display:block;margin-top:2px}' +
    '.no{color:#b91c1c;font-size:11px;display:block;margin-top:2px;font-weight:600}' +
    '.br{background:#fffbeb;color:#92400e;font-size:12px}' +
    '.empty{background:#fff;border:1px dashed #d7dae0;border-radius:10px;padding:38px;text-align:center;color:#6b7280}' +
    '</style></head><body><div class="wrap">' +
    '<h1>Assembly Plan</h1>' +
    '<div class="sub">Read-only' + (wk ? ' \u00b7 ' + _extEsc_(wk.label) : '') +
    ' \u00b7 published plans only</div>' +
    '<div class="days" id="days"></div><div id="body"></div>' +
    '<div class="sub" style="margin-top:24px">Reload the page to pick up newly published days.</div>' +
    '</div><script>var D=' + payload + ';' +
    'function esc(t){return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}' +
    'function draw(i){' +
    'var ds=document.getElementById("days"),b=document.getElementById("body");' +
    'ds.innerHTML=D.days.map(function(d,n){return \'<div class="day\'+(n===i?" on":"")+\'" onclick="draw(\'+n+\')">\'' +
    '+"<small>"+esc(d.day)+"</small>"+esc(d.date||"")+"</div>";}).join("");' +
    'if(!D.days.length){b.innerHTML=\'<div class="empty">No published plans for this week yet.</div>\';return;}' +
    'var d=D.days[i];b.innerHTML=d.lines.map(function(L){' +
    'var rows=L.slots.map(function(s){return "<tr><td>"+esc(s.sku)+(s.usda?\'<span class="tag">USDA</span>\':"")' +
    '+(s.unknown?\'<span class="no">NO ALLERGEN DATA</span>\':(s.allergens?\'<span class="al">\'+esc(s.allergens)+"</span>":""))+(s.label==="NO ACTIVE LABEL"?\'<span class="no">NO ACTIVE LABEL</span>\':(s.label?\'<span class="al">Label \'+esc(s.label)+"</span>":""))' +
    '+\'</td><td class="q">\'+Number(s.qty||0).toLocaleString()+\'</td><td class="t">\'+esc(s.start)+" \\u2013 "+esc(s.end)+"</td></tr>";}).join("");' +
    'var brs=(L.breaks||[]).map(function(x){return \'<tr class="br"><td>\'+esc(x.label)+\'</td><td class="q"></td><td class="t">\'+esc(x.start)+" \\u2013 "+esc(x.end)+"</td></tr>";}).join("");' +
    'return \'<div class="line"><div class="lh"><div>\'+esc(L.label)+"</div><span>"+esc(L.start)+" \\u2013 "+esc(L.end)' +
    '+" \\u00b7 "+Number(L.units||0).toLocaleString()+\' units</span></div><table>\'+rows+brs+"</table></div>";}).join("");}' +
    'draw(0);<\/script></body></html>';
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
function getCurrentUser() {
  const email      = Session.getActiveUser().getEmail();
  const admins     = getAdminList_();
  const isAdmin    = admins.map(a => a.toLowerCase()).includes(email.toLowerCase());
  const planners   = getSection_(STATE_KEYS.planners) || [];
  const isPlanner  = planners.map(p => p.toLowerCase()).includes(email.toLowerCase());
  const rulesEditors = getRulesEditorList_();
  const canEditRules = isAdmin || rulesEditors.map(r => r.toLowerCase()).includes(email.toLowerCase());
  const floorViewers = getSection_(STATE_KEYS.floorViewers) || [];
  const isFloorViewer = floorViewers.map(f => f.toLowerCase()).includes(email.toLowerCase());
  const sandboxUsers = getSection_(STATE_KEYS.sandboxUsers) || [];
  const isSandboxUser = sandboxUsers.map(s => s.toLowerCase()).includes(email.toLowerCase());
  return { email, isAdmin, isPlanner, canEditRules, isFloorViewer, isSandboxUser,
           name: email.split('@')[0] };
}

// v0.4.133: for functions a SCHEDULER calls but a browser must not.
//
// A plain isAdmin throw would be wrong here. Time-driven triggers run with no
// interactive caller and Session.getActiveUser() can come back empty in that
// context, which would silently kill the nightly label and allergen syncs and the
// weekly UPM update. Breaking a working sync to close a hole nobody has used is a
// bad trade.
//
// So: no identifiable caller means the scheduler, and it passes. A real caller is
// held to the admin bar. That matches how every other role check here already
// works — getCurrentUser() reads the same getActiveUser(), so if it could not
// identify a browser caller, roles would have been broken all along.
function assertAdminOrScheduled_() {
  let email = '';
  try { email = Session.getActiveUser().getEmail() || ''; } catch (e) { email = ''; }
  if (!email) return;                       // scheduled run, no interactive caller
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
}

function getAdminList_() {
  const props  = PropertiesService.getScriptProperties();
  const stored = props.getProperty(ADMINS_KEY);
  try { return stored ? JSON.parse(stored) : DEFAULT_ADMINS; }
  catch(e) { return DEFAULT_ADMINS; }
}

// Public wrapper — client-side google.script.run cannot call functions
// with a trailing underscore (private-by-convention), so this exposes
// the same data through a normal function name.
function getAdminListForClient() {
  return getAdminList_();
}

function getRulesEditorList_() {
  const props  = PropertiesService.getScriptProperties();
  const stored = props.getProperty('sequins_rules_editors');
  try { return stored ? JSON.parse(stored) : DEFAULT_RULES_EDITORS; }
  catch(e) { return DEFAULT_RULES_EDITORS; }
}

function saveRulesEditors(list) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  safeSetProperty_('sequins_rules_editors', JSON.stringify(list));
  return { ok: true };
}

function addAdmin(email) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const list = getAdminList_();
  if (!list.map(e => e.toLowerCase()).includes(email.toLowerCase())) list.push(email.toLowerCase());
  safeSetProperty_(ADMINS_KEY, JSON.stringify(list));
  return { ok: true };
}

function removeAdmin(email) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  if (email.toLowerCase() === user.email.toLowerCase()) throw new Error("Can't remove yourself");
  const list = getAdminList_().filter(e => e.toLowerCase() !== email.toLowerCase());
  safeSetProperty_(ADMINS_KEY, JSON.stringify(list));
  return { ok: true };
}

// ─── STATE ────────────────────────────────────────────────────────────────────
function getSection_(key) {
  const raw = PropertiesService.getScriptProperties().getProperty(key);
  try { return raw ? JSON.parse(raw) : null; }
  catch(e) { return null; }
}

// Every write in the app funnels through here (or through setDemandDay_'s
// PropertiesService calls below), so fixing it once here protects every
// write path uniformly. If Script Properties' shared total storage quota
// is hit, and the legacy sequins_state blob is still sitting there fully
// verified redundant (migration flag confirms everything in it is already
// safe elsewhere), delete it to free room and retry once automatically.
function safeSetProperty_(key, value) {
  const props = PropertiesService.getScriptProperties();
  try {
    props.setProperty(key, value);
  } catch (e) {
    const isQuota = String(e.message || '').toLowerCase().indexOf('quota') !== -1;
    if (isQuota && props.getProperty(MIGRATION_FLAG_KEY) && props.getProperty(STATE_KEY)) {
      Logger.log('Write to "' + key + '" hit storage quota — reclaiming legacy sequins_state blob and retrying.');
      props.deleteProperty(STATE_KEY);
      props.setProperty(key, value);
    } else {
      throw e;
    }
  }
}

function setSection_(key, value) {
  safeSetProperty_(key, JSON.stringify(value));
  touchLastModified_();
}

function touchLastModified_() {
  safeSetProperty_(META_KEY, JSON.stringify({ lastModified: new Date().toISOString() }));
}

// One-time split of the legacy sequins_state blob into per-concern keys.
// Runs on every getState() call but is a no-op once any new key exists,
// so it's cheap after the first post-deploy load. Legacy key is left in
// place (unread, unwritten) as a rollback safety net.
function demandDayKey_(weekLabel, day) {
  return 'sequins_demand__' + String(weekLabel).replace(/[^A-Za-z0-9]+/g, '_') + '__' + day;
}

function demandHistoryKey_(weekLabel, day) {
  return 'sequins_demand_hist__' + String(weekLabel).replace(/[^A-Za-z0-9]+/g, '_') + '__' + day;
}

// A full day's SKU-level snapshot repeated 5x (the old embedded history
// array) is what actually blew past comfortable size — history is stored
// separately from the live day and slimmed to metadata (mode/date/SKU
// count/total units/when), not the full per-SKU quantities.
function slimHistoryEntry_(dayLike) {
  const skus = (dayLike && dayLike.skus) || {};
  let totalUnits = 0;
  Object.keys(skus).forEach(function(s) { totalUnits += (skus[s] || 0); });
  return {
    mode: (dayLike && dayLike.mode) || '',
    date: (dayLike && dayLike.date) || '',
    skuCount: Object.keys(skus).length,
    totalUnits: totalUnits,
    savedAt: (dayLike && dayLike.savedAt) || new Date().toISOString()
  };
}

// ─── DEMAND STORE ──────────────────────────────────────────────
// Demand is Sheet rows, not Script Properties. One row per week/day in the
// 'Demand Store' tab of the archive spreadsheet. There is no ceiling here,
// nothing to prune, and nothing to run on a schedule. Published plans made
// this same move and stopped being a source of failures the day they did.
function demandStoreSheet_() {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(DEMAND_STORE_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(DEMAND_STORE_TAB);
    sheet.getRange(1, 1, 1, DEMAND_STORE_HEADER.length).setValues([DEMAND_STORE_HEADER]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Per-execution cache. getState() calls getAllDemand_ once and the fetch and
// publish paths call getDemandWeek_/getDemandDay_ repeatedly, so this is one
// getValues() per execution rather than one per lookup. Cleared on every write.
var DEMAND_STORE_CACHE_ = null;

function demandStoreRead_() {
  if (DEMAND_STORE_CACHE_) return DEMAND_STORE_CACHE_;
  const sheet = demandStoreSheet_();
  const last = sheet.getLastRow();
  const map = {};
  if (last > 1) {
    const vals = sheet.getRange(2, 1, last - 1, DEMAND_STORE_HEADER.length).getValues();
    for (let i = 0; i < vals.length; i++) {
      const wk = String(vals[i][0] || ''), day = String(vals[i][1] || '');
      if (!wk || !day) continue;
      map[demandStoreKey_(wk, day)] = { row: i + 2, payload: vals[i][2], history: vals[i][3] };
    }
  }
  DEMAND_STORE_CACHE_ = map;
  return map;
}

function demandStoreKey_(weekLabel, day) { return String(weekLabel) + '\u0000' + String(day); }

function demandStoreParse_(cell) {
  if (!cell) return null;
  try { return JSON.parse(cell); } catch (e) { return null; }
}

// Upsert one row. Returns the parsed-back payload so callers can verify.
function demandStoreWrite_(weekLabel, day, dayData, history) {
  const sheet = demandStoreSheet_();
  const map = demandStoreRead_();
  const k = demandStoreKey_(weekLabel, day);
  const row = [weekLabel, day, JSON.stringify(dayData), JSON.stringify(history || []), new Date().toISOString()];
  if (map[k]) sheet.getRange(map[k].row, 1, 1, row.length).setValues([row]);
  else        sheet.appendRow(row);
  DEMAND_STORE_CACHE_ = null;
  return true;
}

// Sheet first, legacy property second. The fallback is what makes this
// deployable before the migration has been run — a day that has not moved
// yet still reads correctly.
function getDemandDay_(weekLabel, day) {
  const hit = demandStoreRead_()[demandStoreKey_(weekLabel, day)];
  if (hit) {
    const parsed = demandStoreParse_(hit.payload);
    if (parsed) return parsed;
  }
  return getSection_(demandDayKey_(weekLabel, day));
}

// ─── FORECAST ACCURACY ──────────────────────────────────────────
// Nothing new is captured for this. Every day already keeps its last five saves
// in the Demand Store history column, slimmed to mode, SKU count, total units
// and when, so a day that has reached an actual carries its own forecast trail.
//
// This hands back the raw pairs and lets the client do the arithmetic, the same
// division of labour as the sequencer: the horizon is a thing you want to move
// and re-read instantly, and a round trip per horizon would make that a chore.
//
// What the 'actual' IS matters and is easy to misread. It is the demand pushed
// from the Planner, which is what we committed to build, not what the floor
// recorded building. Run Sheet Actuals is still empty. So this answers how close
// Compiled lands to the plan we settle on, which is the question Demand Planning
// is actually being asked, but it is not a measurement of production.
function forecastAccuracyData() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');

  const store = demandStoreRead_();
  const out = [];
  Object.keys(store).forEach(function(key) {
    const rec = store[key];
    const pay = demandStoreParse_(rec.payload);
    if (!pay || pay.mode !== 'actual' || !pay.date) return;

    let act = 0;
    const skus = pay.skus || {};
    const actN = Object.keys(skus).length;
    Object.keys(skus).forEach(function(s) { act += Math.round(Number(skus[s]) || 0); });
    if (act <= 0) return;

    const hist = demandStoreParse_(rec.history) || [];
    const day0 = new Date(pay.date + 'T12:00:00').getTime();
    const fc = [];
    hist.forEach(function(h) {
      if (!h || h.mode !== 'forecast' || !(h.totalUnits > 0) || !h.savedAt) return;
      // Lead time is MEASURED from the saved stamp, never assumed from position
      // in the array. The five entries are whenever someone happened to save,
      // so they sit anywhere from a fortnight to three months out.
      const lead = Math.round((day0 - new Date(h.savedAt).getTime()) / 86400000);
      if (lead < 0) return;
      fc.push({ u: Math.round(h.totalUnits), n: h.skuCount || 0, lead: lead });
    });
    if (!fc.length) return;

    const parts = key.split('\u0000');
    out.push({ weekLabel: parts[0], day: parts[1], date: pay.date,
               act: act, actN: actN, fc: fc });
  });

  out.sort(function(a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  return { days: out };
}

function getDemandHistory_(weekLabel, day) {
  const hit = demandStoreRead_()[demandStoreKey_(weekLabel, day)];
  if (hit) return demandStoreParse_(hit.history) || [];
  return getSection_(demandHistoryKey_(weekLabel, day)) || [];
}

// ─── STATE STORE ───────────────────────────────────────────────
// overrides / finishBy / breakOverrides / scenarios. All four are [week][day]
// shaped and none was ever pruned, so in properties they only grew. One row
// per name/week/day here instead.
function stateStoreSheet_() {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(STATE_STORE_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(STATE_STORE_TAB);
    sheet.getRange(1, 1, 1, STATE_STORE_HEADER.length).setValues([STATE_STORE_HEADER]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

var STATE_STORE_CACHE_ = null;

function stateStoreRead_() {
  if (STATE_STORE_CACHE_) return STATE_STORE_CACHE_;
  const sheet = stateStoreSheet_();
  const last = sheet.getLastRow();
  const map = {};
  if (last > 1) {
    const vals = sheet.getRange(2, 1, last - 1, STATE_STORE_HEADER.length).getValues();
    for (let i = 0; i < vals.length; i++) {
      const name = String(vals[i][0] || ''), wk = String(vals[i][1] || ''), day = String(vals[i][2] || '');
      if (!name || !wk || !day) continue;
      let payload = null;
      try { payload = JSON.parse(vals[i][3]); } catch (e) { continue; }
      if (!map[name]) map[name] = {};
      if (!map[name][wk]) map[name][wk] = {};
      map[name][wk][day] = { row: i + 2, payload: payload };
    }
  }
  STATE_STORE_CACHE_ = map;
  return map;
}

// Legacy property first, Sheet on top. Same fallback shape demand uses, so this
// is correct before, during and after migration.
function stateStoreGet_(name) {
  const out = {};
  const legacy = getSection_(STATE_KEYS[name]) || {};
  Object.keys(legacy).forEach(function(wk) {
    out[wk] = {};
    Object.keys(legacy[wk] || {}).forEach(function(d) { out[wk][d] = legacy[wk][d]; });
  });
  const rows = stateStoreRead_()[name] || {};
  Object.keys(rows).forEach(function(wk) {
    if (!out[wk]) out[wk] = {};
    Object.keys(rows[wk]).forEach(function(d) { out[wk][d] = rows[wk][d].payload; });
  });
  return out;
}

function stateStorePut_(name, weekLabel, day, payload) {
  const sheet = stateStoreSheet_();
  const hit = (stateStoreRead_()[name] || {})[weekLabel];
  const cell = hit && hit[day];
  const row = [name, weekLabel, day, JSON.stringify(payload), new Date().toISOString()];
  if (cell) sheet.getRange(cell.row, 1, 1, row.length).setValues([row]);
  else      sheet.appendRow(row);
  STATE_STORE_CACHE_ = null;
  try { touchLastModified_(); }
  catch (e) { Logger.log('lastModified bump failed after ' + name + ' write (non-fatal, data is in the Sheet): ' + e.message); }
}

function stateStoreDelete_(name, weekLabel, day) {
  const hit = (stateStoreRead_()[name] || {})[weekLabel];
  const cell = hit && hit[day];
  if (!cell) return false;
  stateStoreSheet_().deleteRow(cell.row);
  STATE_STORE_CACHE_ = null;
  return true;
}

function parseWeekLabel_(label) {
  const m = String(label || '').match(/Wk\s*(\d+)\s*\u00b7\s*(\d+)/);
  return m ? { wk: Number(m[1]), yr: Number(m[2]) } : null;
}

// Workbench overrides are kept for the current and upcoming weeks only. This is
// safe to drop rather than archive because writeSkuMoveLog_ has appended every
// single move to the 'SKU Moves' tab since day one, and published plans bake
// Overridden/OverrideBy into the archive rows — so the permanent record of what
// was moved and what shipped both survive. What is dropped is only the live pin
// for a week already in the past, which nothing re-renders.
// Runs as housekeeping inside a move the user just made. Never on a timer.
function pruneOverridesBeforeCurrentWeek_() {
  const cur = currentDemandWeek_();
  if (!cur) return 0;
  const cutoff = weekRank_(cur.wk, cur.yr);
  const rows = stateStoreRead_()['overrides'] || {};
  const doomed = [];
  Object.keys(rows).forEach(function(wk) {
    const parsed = parseWeekLabel_(wk);
    if (!parsed || weekRank_(parsed.wk, parsed.yr) >= cutoff) return;
    Object.keys(rows[wk]).forEach(function(d) { doomed.push({ row: rows[wk][d].row, label: wk + ' / ' + d }); });
  });
  if (!doomed.length) return 0;
  const sheet = stateStoreSheet_();
  // Bottom-up: deleting a row shifts every row beneath it.
  doomed.sort(function(a, b) { return b.row - a.row; });
  doomed.forEach(function(x) { sheet.deleteRow(x.row); });
  STATE_STORE_CACHE_ = null;
  Logger.log('Pruned ' + doomed.length + ' override row(s) older than ' + cur.label + ': ' +
             doomed.map(function(x) { return x.label; }).join(', '));
  return doomed.length;
}

// Union of what is in the Sheet and what is still in the legacy index, so
// the day list is complete mid-migration.
function demandIndex_() {
  const idx = {};
  const map = demandStoreRead_();
  Object.keys(map).forEach(function(k) {
    const parts = k.split('\u0000');
    if (!idx[parts[0]]) idx[parts[0]] = [];
    if (idx[parts[0]].indexOf(parts[1]) === -1) idx[parts[0]].push(parts[1]);
  });
  const legacy = getSection_(DEMAND_INDEX_KEY) || {};
  Object.keys(legacy).forEach(function(wk) {
    if (!idx[wk]) idx[wk] = [];
    (legacy[wk] || []).forEach(function(d) { if (idx[wk].indexOf(d) === -1) idx[wk].push(d); });
  });
  return idx;
}

// dayData is the live day (skus/mode/date/publishedBy/publishedAt), no
// embedded history. prevDay (optional) is the live day being replaced — if
// present, it's slimmed and pushed onto that day's history key, capped at 5.
function setDemandDay_(weekLabel, day, dayData, prevDay) {
  let hist = getDemandHistory_(weekLabel, day);
  // A nightly snapshot re-saves a day whether or not Compiled moved, so an
  // unconditional push would bury five real revisions under ninety identical
  // ones. Only a CHANGE earns a history entry; an unchanged re-save leaves the
  // trail exactly as it was, which is also what makes the trail readable as a
  // list of revisions rather than a list of cron firings.
  if (prevDay && !(hist.length && sameDemandSkus_(prevDay.skus || {}, dayData.skus || {}))) {
    hist = [slimHistoryEntry_(prevDay)].concat(hist).slice(0, DEMAND_HISTORY_MAX);
  }
  demandStoreWrite_(weekLabel, day, dayData, hist);
  // Bumps sequins_meta so the client's 8-second poll notices. Deliberately
  // non-fatal: the demand is already committed to the Sheet, and a full
  // property store must never again be able to fail a demand write. If this
  // is the line that throws, the data is safe and the tab is one refresh
  // behind — which is a nuisance, not a data loss.
  try {
    touchLastModified_();
  } catch (e) {
    Logger.log('lastModified bump failed after demand write (non-fatal, data is in the Sheet): ' + e.message);
  }
}

// Returns { day: liveDayData } for a week — no history embedded, matching
// what the mode/date checks in publish/fetch functions actually need.
function getDemandWeek_(weekLabel) {
  const idx = demandIndex_();
  const days = idx[weekLabel] || [];
  const weekData = {};
  days.forEach(function(day) {
    const d = getDemandDay_(weekLabel, day);
    if (d) weekData[day] = d;
  });
  return weekData;
}

// Full assembly for the client — reattaches each day's history from its
// separate key. Confirmed working, confirmed present, this is the format
// your data has actually been sitting in correctly all along.
function getAllDemand_() {
  const idx = demandIndex_();
  const demand = {};
  Object.keys(idx).forEach(function(weekLabel) {
    demand[weekLabel] = {};
    idx[weekLabel].forEach(function(day) {
      const d = getDemandDay_(weekLabel, day);
      if (d) {
        const withHistory = Object.assign({}, d);
        withHistory.history = getDemandHistory_(weekLabel, day);
        demand[weekLabel][day] = withHistory;
      }
    });
  });
  return demand;
}

// Explicit, admin-only, single-day delete — the ONLY way a demand day is
// ever removed. Always a direct user action from the Load Demand admin
// panel (button click, confirmed client-side), never automatic or looped
// over multiple days in the background. Audit-logged like other admin actions.
function clearDemandDay(weekLabel, day) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const props = PropertiesService.getScriptProperties();
  const existed = getDemandDay_(weekLabel, day) !== null;
  // Sheet row first, then the legacy keys if this day never migrated.
  const hit = demandStoreRead_()[demandStoreKey_(weekLabel, day)];
  if (hit) {
    demandStoreSheet_().deleteRow(hit.row);
    DEMAND_STORE_CACHE_ = null;
  }
  props.deleteProperty(demandDayKey_(weekLabel, day));
  props.deleteProperty(demandHistoryKey_(weekLabel, day));
  const idx = getSection_(DEMAND_INDEX_KEY) || {};
  if (idx[weekLabel]) {
    idx[weekLabel] = idx[weekLabel].filter(function(d) { return d !== day; });
    props.setProperty(DEMAND_INDEX_KEY, JSON.stringify(idx));
  }
  writeAuditLog_(user.email, 'clear_demand_day', weekLabel, day, existed ? 'cleared' : 'was already empty');
  return { ok: true };
}

// One-time split of the legacy sequins_state blob into per-concern keys.
// Gated on its own flag (not "does some other key already exist") and each
// field migrates in its own try/catch, so one field that's too large for a
// single Script Property (demand, historically) can't silently abort the
// rest and can't get skipped forever by looking like "already done".
const MIGRATION_FLAG_KEY = 'sequins_migrated_v1';

// Temporary diagnostic — run this directly from the Apps Script editor
// (select debugDemandState from the function dropdown, click Run, then
// View > Logs) to see the actual current state of migration + demand
// storage, without hunting through the Executions list for the right run.
// Read-only, safe to run any time, safe to leave in.
function debugDemandState() {
  const props = PropertiesService.getScriptProperties();
  const legacyRaw = props.getProperty(STATE_KEY);
  const migrated = props.getProperty(MIGRATION_FLAG_KEY);
  const idx = getSection_(DEMAND_INDEX_KEY);
  const allKeys = props.getKeys();
  const demandDayKeys = allKeys.filter(function(k) { return k.indexOf('sequins_demand__') === 0; });
  const demandHistKeys = allKeys.filter(function(k) { return k.indexOf('sequins_demand_hist__') === 0; });
  let totalPropsBytes = 0;
  allKeys.forEach(function(k) { totalPropsBytes += k.length + (props.getProperty(k) || '').length; });

  Logger.log('--- Sequins demand diagnostic ---');
  Logger.log('Legacy sequins_state present: ' + (legacyRaw ? 'YES (' + legacyRaw.length + ' chars)' : 'NO'));
  Logger.log('Migration flag (sequins_migrated_v1) set: ' + (migrated ? 'YES' : 'NO'));
  Logger.log('Demand index (sequins_demand_weeks): ' + (idx ? JSON.stringify(idx) : 'MISSING'));
  Logger.log('Demand day keys found: ' + demandDayKeys.length + (demandDayKeys.length ? ' -> ' + demandDayKeys.slice(0,10).join(', ') + (demandDayKeys.length > 10 ? ' ...' : '') : ''));
  Logger.log('Demand history keys found: ' + demandHistKeys.length);
  Logger.log('Total Script Properties usage: ~' + totalPropsBytes + ' bytes of ~500,000 byte budget');
  Logger.log('--- end diagnostic ---');
}

function migrateLegacyState_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(MIGRATION_FLAG_KEY)) return;

  const legacyRaw = props.getProperty(STATE_KEY);
  if (!legacyRaw) { props.setProperty(MIGRATION_FLAG_KEY, 'true'); return; }

  let legacy;
  try { legacy = JSON.parse(legacyRaw); }
  catch(e) { Logger.log('Legacy state parse failed: ' + e.message); props.setProperty(MIGRATION_FLAG_KEY, 'true'); return; }

  Object.keys(STATE_KEYS).forEach(function(field) {
    if (legacy[field] === undefined) return;
    try { props.setProperty(STATE_KEYS[field], JSON.stringify(legacy[field])); }
    catch(e) { Logger.log('Migration failed for section "' + field + '": ' + e.message); }
  });

  if (legacy.demand) {
    Object.keys(legacy.demand).forEach(function(weekLabel) {
      Object.keys(legacy.demand[weekLabel]).forEach(function(day) {
        try {
          const src = legacy.demand[weekLabel][day];
          const liveData = { skus: src.skus, mode: src.mode, date: src.date, publishedBy: src.publishedBy, publishedAt: src.publishedAt };
          setDemandDay_(weekLabel, day, liveData, null);
          if (src.history && src.history.length) {
            const slimHist = src.history.map(slimHistoryEntry_).slice(0, DEMAND_HISTORY_MAX);
            setSection_(demandHistoryKey_(weekLabel, day), slimHist);
          }
        } catch(e) {
          Logger.log('Migration failed for demand day "' + weekLabel + '/' + day + '": ' + e.message);
        }
      });
    });
  }

  try { props.setProperty(META_KEY, JSON.stringify({ lastModified: legacy.lastModified || new Date().toISOString() })); }
  catch(e) { Logger.log('Migration failed for meta/lastModified: ' + e.message); }

  props.setProperty(MIGRATION_FLAG_KEY, 'true');
  Logger.log('sequins_state migration complete (see above for any per-field failures).');
}

// Assembles the same shape the client has always consumed, from the split
// keys, so Index.html needs zero changes on the read side.
function getState() {
  migrateLegacyState_();
  const meta = getSection_(META_KEY) || {};
  return {
    demand:          getAllDemand_(),
    skuLibrary:      getSection_(STATE_KEYS.skuLibrary) || {},
    // lineConfig and sequencingRules must default to null/undefined, NOT an
    // empty array — Index.html's getRules()/line-config lookups do
    // `STATE.x || DEFAULT_x`, and [] is truthy in JS, so a wrong default
    // here silently defeats that fallback instead of triggering it. This
    // caused runSequencer to crash on `rules.greenBeltPackages.indexOf(...)`
    // whenever sequencingRules resolved to [] instead of the real rules object.
    lineConfig:      getSection_(STATE_KEYS.lineConfig),
    overrides:       stateStoreGet_('overrides'),
    finishBy:        stateStoreGet_('finishBy'),
    publishedPlans:  {}, // v0.5.33: published plans now live in the archive Sheet, not Script Properties. Client lazy-loads per day via getPublishedPlan(). Kept as {} so nothing downstream breaks.
    planners:        getSection_(STATE_KEYS.planners) || [],
    breakOverrides:  stateStoreGet_('breakOverrides'),
    scenarios:       stateStoreGet_('scenarios'),
    planEmail:       planEmailAll_(),
    sandboxes:       getSection_(STATE_KEYS.sandboxes) || [],
    floorViewers:    getSection_(STATE_KEYS.floorViewers) || [],
    sandboxUsers:    getSection_(STATE_KEYS.sandboxUsers) || [],
    sequencingRules: getSection_(STATE_KEYS.sequencingRules),
    fpCosts:         getSection_(STATE_KEYS.fpCosts) || null,
    lastModified:    meta.lastModified || null
  };
}

function getLastModified() {
  const meta = getSection_(META_KEY);
  return meta ? (meta.lastModified || null) : null;
}

// ─── DEMAND FETCH: COMPILED FORECAST ─────────────────────────────────────────
// v0.4.105: the year in the label used to be new Date().getFullYear(), so every
// week was stamped with the CURRENT year whichever year it actually belonged to.
// Week 1 of next year came back as 'Wk 1 · 2026' and sat at the top of the
// dropdown above Wk 33 — and the label is the storage key everywhere in Sequins,
// so that was wrong data and not merely wrong order. Row 3 carries the real
// dates; the year now comes from those.
//
// Taken from the LAST day of the week, not the first and not the ISO week-year.
// This sheet numbers weeks by planning year: its Week 1 is the one containing
// Jan 1, which for 2027 runs Dec 28 - Jan 3. First-day would call that 2026. So
// would ISO, which counts it week 53 of 2026 because its Thursday is Dec 31 —
// right by the standard, wrong for this source. The last day lands in January in
// every straddling case, and any week that does not straddle New Year has all
// seven days in one year anyway.
// The Compiled Forecast numbers its weeks without a year, so the year has to be
// read off the dates in the column. Taking it from whatever day column happens
// to exist breaks on the one week a year that crosses New Year: the Summary tab
// tags only MONDAY columns, so 'Week 1' resolved to its Monday, 2026-12-28, and
// labelled itself Wk 1 · 2026 — sorting above Wk 40 instead of after Wk 52. Every
// other week survived on luck, its Monday and its Sunday being in the same year.
//
// Rule: a LOW week number takes the year the week ENDS in, anything else the year
// it STARTS in. Dec 28 2026 – Jan 3 2027 is one physical week with two possible
// names: the forecast calls it Week 1 (-> Wk 1 · 2027) and Finance has been
// calling it Week 53 (-> Wk 53 · 2026). Both sort after Wk 52 · 2026 and both
// resolve to the same seven days, which is what actually matters downstream.
// Cori confirmed the convention 2026-10-01.
// Returns the week number AND the year, because the number itself can be wrong
// at the turn of the year.
//
// Cori, 2026-10-02: "W1 2027 begins 1/4/2027." The Compiled Forecast currently
// labels the Dec 28 – Jan 3 week as "Week 1", which by that rule is week 53 of
// 2026. Finance already call it W53 and the forecast is expected to catch up.
// A week numbered 1 whose MONDAY is still in December is that mislabel, and is
// renumbered here so Sequins is right before the source is — and so it does not
// change label once the source is fixed. When the forecast does say Week 53,
// the ordinary high-number branch lands on exactly the same Wk 53 · 2026.
//
// Only this one week is corrected. The forecast’s January weeks look shifted by
// one for the same reason, but nobody has stated that as a rule and guessing at
// it would silently renumber weeks people are already planning against.
function forecastWeekParts_(wkNum, anyDate) {
  const d = (anyDate instanceof Date) ? anyDate : new Date(anyDate);
  if (!d || isNaN(d.getTime())) return { wk: parseInt(wkNum, 10), yr: new Date().getFullYear() };
  const dow = d.getDay();                                   // 0 = Sunday
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (dow === 0 ? 6 : dow - 1));
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  let wk = parseInt(wkNum, 10);
  if (wk <= 1 && mon.getMonth() === 11) return { wk: 53, yr: mon.getFullYear() };
  return { wk: wk, yr: (wk <= 4) ? sun.getFullYear() : mon.getFullYear() };
}
function forecastWeekYear_(wkNum, anyDate) {
  return forecastWeekParts_(wkNum, anyDate).yr;
}
function forecastWeekLabel_(wkNum, anyDate) {
  const x = forecastWeekParts_(wkNum, anyDate);
  return 'Wk ' + x.wk + ' · ' + x.yr;
}

function fetchForecastWeeks() {
  const ss    = SpreadsheetApp.openById(FORECAST_SHEET_ID);
  const sheet = ss.getSheetByName(FORECAST_TAB);
  if (!sheet) throw new Error('Tab "' + FORECAST_TAB + '" not found in Compiled Forecast');

  const lastCol = sheet.getLastColumn();
  const row1    = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const row2    = sheet.getRange(2, 1, 1, lastCol).getValues()[0];
  const row3    = sheet.getRange(3, 1, 1, lastCol).getValues()[0];

  const weeks = {};
  const DAYS  = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

  row1.forEach((cell, ci) => {
    const wkMatch = String(cell).match(/Week\s+(\d+)/i);
    if (!wkMatch) return;
    const wkNum   = parseInt(wkMatch[1]);
    const dayName = String(row2[ci]).trim();
    if (!DAYS.includes(dayName)) return;
    const dateVal = row3[ci];
    if (!weeks[wkNum]) weeks[wkNum] = { wkNum, days: [], last: null };
    weeks[wkNum].days.push(dayName);
    if (dateVal instanceof Date && (!weeks[wkNum].last || dateVal > weeks[wkNum].last)) {
      weeks[wkNum].last = dateVal;
    }
  });

  const thisYear = new Date().getFullYear();
  const out = Object.keys(weeks).map(k => {
    const w = weeks[k];
    const parts = w.last ? forecastWeekParts_(w.wkNum, w.last) : { wk: w.wkNum, yr: thisYear };
    const year = parts.yr;
    if (w.days.length > 7) {
      Logger.log('fetchForecastWeeks: week ' + w.wkNum + ' has ' + w.days.length +
        ' day columns - the same week number may appear twice and they have been merged under ' + year);
    }
    return { label: 'Wk ' + parts.wk + ' · ' + year, wkNum: parts.wk, year, days: w.days };
  });
  return out.sort((a, b) => a.year - b.year || a.wkNum - b.wkNum);
}


// ─── NON-ASSEMBLY (CPG / BEVERAGE) EXCLUSION ─────────────────────────────────
// The Compiled Forecast and Demands 2025 both carry the FULL menu, including
// beverages and packaged CPG. Those are never built on a line — Pick Pack and
// procurement own them — so they must not enter Sequins' demand at all. They
// used to stay out only because the SKU Library was hand-curated; the moment
// "Pull attributes from source sheets" ran it created library rows for every SKU
// in the demand, and they started getting sequenced.
//
// Menu Library's Package column already answers this cleanly: Beverage_* and
// CPG_* are the non-assembly package types, everything else is a jar or a box.
// Verified against all 53 active menu items — 6 excluded, 0 false positives
// (the Snack items are Deep box / 4oz jar and DO get assembled).
//
// FAIL-OPEN on purpose: if Menu Library can't be read, this returns an empty set
// and nothing is excluded. Silently dropping demand because a lookup failed
// would be far worse than letting a few beverages through.
// ^cpg (not ^cpg_): Menu Library writes the package as bare 'CPG' on 9 older
// items and 'CPG_Product_*' on the rest. ^bev covers 'Bev' and 'Beverage_*'.
// Verified against 79 archived daily plans: nothing this matches has ever run
// on an assembly line, and nothing that has ever run matches it.
const NON_ASSEMBLY_PACKAGE_RE = /^(beverage|cpg|bev)/i;
function nonAssemblySkus_() {
  const set = {};
  try {
    const sheet = SpreadsheetApp.openById(MENU_LIBRARY_SHEET_ID).getSheetByName(MENU_LIBRARY_TAB);
    if (!sheet) { Logger.log('nonAssemblySkus_: Menu Library tab not found - excluding nothing.'); return set; }
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return set;
    const data = sheet.getRange(2, 1, lastRow - 1, 12).getValues(); // A:L
    data.forEach(function(row) {
      const name = String(row[2] || '').trim();          // col C  CMS_Back_End_Name
      const pkg  = String(row[11] || '').trim();         // col L  Package
      if (!name || !pkg) return;
      if (NON_ASSEMBLY_PACKAGE_RE.test(pkg)) set[normalizeSku_(name)] = pkg;
    });
    Logger.log('nonAssemblySkus_: ' + Object.keys(set).length + ' non-assembly SKUs identified.');
  } catch (e) {
    Logger.log('nonAssemblySkus_ failed (' + e.message + ') - excluding nothing.');
  }
  return set;
}

function fetchForecastWeekData(weekLabel) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  return forecastWeekData_(weekLabel);
}

// Ungated. Reads the Compiled Forecast and nothing else, writes nothing, and
// exists so a trigger can reach it. Everything that reaches it from outside
// still carries its own check.
function forecastWeekData_(weekLabel) {
  const ss    = SpreadsheetApp.openById(FORECAST_SHEET_ID);
  const sheet = ss.getSheetByName(FORECAST_TAB);
  if (!sheet) throw new Error('Tab "' + FORECAST_TAB + '" not found');

  const lastCol = sheet.getLastColumn();
  const lastRow = sheet.getLastRow();
  const allData = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const tz      = Session.getScriptTimeZone();
  const DAYS    = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

  // Scan row 3 for Date objects and row 2 for day names, collecting every
  // day that shares the same week label — found by carrying the last-seen
  // row-1 value forward across merged cells. This must run in full every
  // time, not just on "first load": an earlier version only did this scan
  // when Sequins had no dates stored yet for the week, and otherwise only
  // looked for dates it already knew about. That meant a week whose stored
  // data was ever incomplete (e.g. only 3 of 7 days, from an actual/forecast
  // mixup) could never discover the remaining days even though they were
  // sitting right there in the sheet — exactly what happened to Wk 28.
  const weekCols = [];
  let lastLabel = '';
  for (let ci = 0; ci < lastCol; ci++) {
    const cell = String(allData[0][ci] || '').trim();
    if (cell) lastLabel = cell;
    const wkMatch = lastLabel.match(/Week\s+(\d+)/i);
    if (!wkMatch) continue;
    const dayName = String(allData[1][ci] || '').trim();
    if (!DAYS.includes(dayName)) continue;
    const dateVal = allData[2][ci];
    if (forecastWeekLabel_(wkMatch[1], dateVal) !== weekLabel) continue;
    const dateStr = dateVal instanceof Date
      ? Utilities.formatDate(new Date(dateVal), tz, 'yyyy-MM-dd') : '';
    weekCols.push({ col: ci, day: dayName, date: dateStr });
  }

  if (!weekCols.length) throw new Error('Week ' + weekLabel + ' not found in Summary tab');

  const skuData = {};
  const dates   = {};
  // A dated column is a day, even when every SKU on it is zero. Without this a
  // day the forecast has taken to zero simply vanishes from the payload, and
  // publishForecastWeek only walks what it is given, so the OLD day survives the
  // refresh untouched. That is what happened to Wk 48 Thursday: Thanksgiving
  // went to zero in Compiled on 2026-11-06 and Sequins carried on showing the
  // 26,934 units published on 10-01, which is a plan for a day the plant is
  // closed.
  weekCols.forEach(function(wc) { dates[wc.day] = wc.date; skuData[wc.day] = {}; });

  // SKU names are in col C (index 2), starting row 16 (index 15).
  // Non-assembly SKUs (beverages, packaged CPG) are excluded here, at the door —
  // the forecast carries the whole menu but Sequins only sequences what gets
  // built on a line.
  const nonAssembly = nonAssemblySkus_();
  const excluded = {};
  for (let r = 15; r < allData.length; r++) {
    const skuVal = allData[r][2];
    if (!skuVal) continue;
    const skuName = String(skuVal).trim();
    if (!skuName || skuName === 'SKU') continue;
    if (nonAssembly[normalizeSku_(skuName)]) { excluded[skuName] = nonAssembly[normalizeSku_(skuName)]; continue; }
    weekCols.forEach(function(wc) {
      const qty = Math.round(parseFloat(allData[r][wc.col]) || 0);
      if (qty <= 0) return;
      skuData[wc.day][skuName] = qty;
    });
  }

  const excludedList = Object.keys(excluded).sort();
  if (excludedList.length) Logger.log('fetchForecastWeekData: excluded ' + excludedList.length + ' non-assembly SKUs - ' + excludedList.join(', '));
  return { weekLabel, skuData, dates, mode: 'forecast', excluded: excludedList };
}

// ─── DEMAND FETCH: ACTUALS (DEMANDS 2025) ─────────────────────────────────────
function fetchActualDemand(startDate, endDate, haveDates) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');

  const start = new Date(startDate + 'T12:00:00');
  const end   = new Date(endDate   + 'T12:00:00');
  const tz    = Session.getScriptTimeZone();
  const ss    = SpreadsheetApp.openById(DEMANDS_SHEET_ID);
  // Days already captured as actuals. A PAST day is frozen evidence — never
  // re-read or overwritten; what we saw that day is the record. A day that has
  // not happened yet is not evidence of anything: orders are still landing, so
  // re-fetching it is the whole point. v0.4.44 splits those two cases, which the
  // old membership-only test conflated — it froze tomorrow as hard as last month.
  // "Today" is deliberately re-fetchable: freezing it would reproduce this exact
  // block every morning for the day being corrected.
  // Computed from the script timezone, never the browser clock, so a wrong or
  // tampered client cannot unfreeze real history.
  const haveSet = {}; (haveDates || []).forEach(function(d){ haveSet[d] = true; });
  const todayStr = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');

  const allSheets  = ss.getSheets();
  const weekSheets = allSheets.filter(s => /\d{4}\s+Week\s+\d+/i.test(s.getName()));
  if (!weekSheets.length) throw new Error('No weekly tabs found in Demands 2025. Expected names like "2026 Week 27".');

  const nonAssembly = nonAssemblySkus_();
  const excludedA   = {};
  const skuData  = {};
  const byDate   = {};
  const skipped  = {}; // captured + past: frozen, not re-read
  const refreshed = {}; // captured + today/future: re-read, replacing stored values

  weekSheets.forEach(sheet => {
    const lastCol = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();
    if (lastCol < 3 || lastRow < 4) return;

    const sheetName = sheet.getName();
    const wm = sheetName.match(/(\d{4})\s+Week\s+(\d+)/i);
    const sheetWeekLabel = wm ? ('Wk ' + wm[2] + ' · ' + wm[1]) : sheetName;

    // SKIP #1 (speed): if this tab's week can't overlap the requested range,
    // don't even read it. Approximate the week's dates from the tab name and
    // pad generously (±10 days) so boundary-overlap dates are never lost — we
    // still fully read any tab that could contain an in-range date.
    if (wm) {
      const approx = new Date(parseInt(wm[1], 10), 0, 1);
      approx.setDate(approx.getDate() + (parseInt(wm[2], 10) - 1) * 7);
      const winStart = new Date(approx); winStart.setDate(winStart.getDate() - 10);
      const winEnd   = new Date(approx); winEnd.setDate(winEnd.getDate() + 10);
      if (winEnd < start || winStart > end) return; // outside range — skip tab, no read
    }

    // Read just the date row (row 3) first — cheap — to decide which date
    // columns are in range AND not already captured. Only do the expensive
    // full-sheet read if this tab actually has NEW dates to fetch.
    const dateRow = sheet.getRange(3, 1, 1, lastCol).getValues()[0];
    const dateCols = [];
    for (let ci = 2; ci <= 8 && ci < dateRow.length; ci++) {
      const cellVal = dateRow[ci];
      if (!cellVal) continue;
      const cellDate = cellVal instanceof Date ? new Date(cellVal) : new Date(cellVal);
      if (isNaN(cellDate.getTime())) continue;
      cellDate.setHours(12, 0, 0, 0);
      if (cellDate < start || cellDate > end) continue;
      const dateStr = Utilities.formatDate(cellDate, tz, 'yyyy-MM-dd');
      const dayStr  = Utilities.formatDate(cellDate, tz, 'EEEE');
      // SKIP #2 (freeze): already captured AND in the past — leave it frozen.
      // Captured but today or later falls through and is re-read, recorded in
      // `refreshed` so the client can state plainly that stored values were
      // replaced rather than doing it silently.
      if (haveSet[dateStr] && dateStr < todayStr) { skipped[dateStr] = dayStr; continue; }
      if (haveSet[dateStr]) refreshed[dateStr] = dayStr;
      dateCols.push({ col: ci, date: dateStr, day: dayStr });
      byDate[dateStr] = { day: dayStr, col: ci, weekLabel: sheetWeekLabel };
    }
    if (!dateCols.length) return; // nothing new in this tab — skip the full read

    const allData = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    // Non-assembly SKUs excluded at the door, same as the forecast. Stop at sentinel.
    for (let r = 3; r < allData.length; r++) {
      const skuVal = allData[r][0];
      if (!skuVal) continue;
      const skuName = String(skuVal).trim();
      if (!skuName) continue;
      if (skuName.toUpperCase() === DEMANDS_STOP_SKU) break;
      if (nonAssembly[normalizeSku_(skuName)]) { excludedA[skuName] = true; continue; }
      dateCols.forEach(dc => {
        const qty = Math.round(parseFloat(allData[r][dc.col]) || 0);
        if (qty <= 0) return;
        const key = dc.day + '|' + dc.date;
        if (!skuData[key]) skuData[key] = {};
        skuData[key][skuName] = (skuData[key][skuName] || 0) + qty;
      });
    }
  });

  const skippedList = Object.keys(skipped).sort().map(function(d){ return { date: d, day: skipped[d] }; });
  const refreshedList = Object.keys(refreshed).sort().map(function(d){ return { date: d, day: refreshed[d] }; });
  if (!Object.keys(byDate).length) {
    if (skippedList.length) return { skuData: {}, byDate: {}, dates: [], mode: 'actual', skipped: skippedList, refreshed: refreshedList };
    throw new Error('No dates found between ' + startDate + ' and ' + endDate + ' in Demands 2025.');
  }

  const datesList = Object.entries(byDate)
    .map(([date, info]) => ({ date, day: info.day, col: info.col, weekLabel: info.weekLabel }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const excludedList = Object.keys(excludedA).sort();
  if (excludedList.length) Logger.log('fetchActualDemand: excluded ' + excludedList.length + ' non-assembly SKUs - ' + excludedList.join(', '));
  return { skuData, byDate, dates: datesList, mode: 'actual', skipped: skippedList, refreshed: refreshedList, excluded: excludedList };
}

// ─── PUBLISH DEMAND ───────────────────────────────────────────────────────────
function publishForecastWeek(weekLabel, skuData, dates) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');

  const weekData = getDemandWeek_(weekLabel);
  let daysLoaded = 0, daysCleared = 0;

  // An empty day is ambiguous, so the week decides which it is. If SOME day has
  // numbers then a zero day is a real zero and the stored day is cleared; if
  // NOTHING in the week has numbers then Compiled has simply not been filled in
  // yet, and wiping seven days of stored demand over that would be a disaster.
  //
  // Clearing stored demand is deletion, which this project does not do without
  // being asked. Cori signed this off on 2026-11-06, for this case only: a day
  // the forecast now says is zero. Never an actual — the guard below still
  // leaves those alone.
  const weekHasData = Object.keys(skuData).some(function(d) {
    return Object.keys(skuData[d] || {}).length > 0;
  });

  Object.entries(skuData).forEach(([day, skus]) => {
    const existing = weekData[day];
    if (existing && existing.mode === 'actual') return;
    const isEmpty = Object.keys(skus || {}).length === 0;
    if (isEmpty && !weekHasData) return;              // week not filled in yet
    if (isEmpty && !existing) return;                 // nothing stored, nothing to clear
    const newDay = {
      skus, mode: 'forecast', date: dates[day] || '',
      publishedBy: user.email, publishedAt: new Date().toISOString()
    };
    setDemandDay_(weekLabel, day, newDay, existing);
    if (isEmpty) daysCleared++; else daysLoaded++;
  });

  writeAuditLog_(user.email, 'publish_forecast', weekLabel, '',
    daysLoaded + ' days' + (daysCleared ? (', ' + daysCleared + ' cleared to zero') : ''));
  return { ok: true, weekLabel, daysLoaded, daysCleared };
}

function publishActualDays(entries) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');

  const byWeek = {};
  entries.forEach(entry => { (byWeek[entry.weekLabel] = byWeek[entry.weekLabel] || []).push(entry); });

  Object.keys(byWeek).forEach(weekLabel => {
    const weekData = getDemandWeek_(weekLabel);
    byWeek[weekLabel].forEach(entry => {
      const { day, date, skus } = entry;
      const existing = weekData[day];
      const newDay = {
        skus, mode: 'actual', date,
        publishedBy: user.email, publishedAt: new Date().toISOString()
      };
      setDemandDay_(weekLabel, day, newDay, existing);
      weekData[day] = newDay;
      writeAuditLog_(user.email, 'publish_actual', weekLabel, day, Object.keys(skus).length + ' SKUs');
    });
  });

  return { ok: true, daysLoaded: entries.length };
}

// ─── PUSHED DEMAND (Demand tab in the archive Sheet) ─────────────────────────
// The Production Planner writes Assembly Summary A:C into a Demand tab on every
// CSV Automater run (SequinsDemandPush.gs on that side). This reads it.
//
// WHY THIS IS PULL-ON-OPEN, NOT A TRIGGER: Room Zoom feels automatic because
// getPlans() runs inside doGet — it re-reads on page load, no background job.
// Copying that shape means demand can never change underneath you mid-plan,
// which matters because Workbench recomputes live on every render. A time-driven
// trigger would have been able to move the plan while you were working it.
//
// The planner writes a DATE. Sequins keys on 'Wk 33 · 2026' + day name, built in
// fetchForecastWeekData from the Compiled Forecast header plus
// new Date().getFullYear(). Rather than reproduce that formula (and its quirk of
// using today's year rather than the labelled week's), the date -> week/day map
// is read from the same Compiled Forecast rows the manual fetch reads, so the
// two can't disagree about what a week is called.
const PUSHED_DEMAND_TAB = 'Demand';  // same spreadsheet as PLAN_ARCHIVE_SHEET_ID

// ─── LABOR SHARE (Pick Tock ⏱️ → Sequins) ───────────────────────────────────
// On nights Pick Pack needs help, assembly finishes early and those people walk
// over. Pick Tock decides that: tick "doing it", and it works out when assembly
// bodies are due on the pick line. Assembly therefore has to be DONE five minutes
// before that, which is exactly the curfew Sequins already has.
//
// Same shape as the demand push: Pick Tock writes rows into a tab in the archive
// Sheet, Sequins reads them and writes its answer back into the same rows. One
// sheet, one direction each way, and the whole exchange is visible to a human
// without either app running.
//
// Cori, 2026-10-21, on what the answer has to be worth: she wants an error in
// Pick Tock when they disagree. So Sequins NEVER overwrites a curfew a person
// set to a different time — it reports the conflict and leaves theirs alone. A
// curfew this sync set is its own to update or clear; a human's is not.
const LABOR_SHARE_TAB    = 'Labor Share';  // same spreadsheet as PLAN_ARCHIVE_SHEET_ID
const LABOR_SHARE_HEADER = ['Date','Sharing','AssemblyStart','Units','WrittenAt','WrittenBy',
                            'Curfew','AppliedAt','Status','Note'];
// Walk-over time between the assembly floor finishing and bodies on the pick
// line. A constant rather than a rule because nobody has said it varies; if it
// ever does, it becomes a sequencingRules field and the Pick Tock side reads it.
const LABOR_SHARE_LEAD_MIN = 5;
// Marks a curfew as this sync's rather than a person's. Additive — every existing
// reader of finishBy takes {enabled,time} and ignores the rest.
const LABOR_SHARE_SOURCE = 'labor-share';
// Stamped onto every day this importer writes. It is what separates a pushed
// day from a Demands 2025 actual now that both carry mode 'actual'.
const PUSHED_SOURCE     = 'assembly_summary';
// Was 5. That cap dates from when a history entry was a full per-SKU snapshot
// and the whole thing lived in Script Properties against a 500KB ceiling. An
// entry is now five numbers, and it lives in the Sheet, so a longer trail costs
// about a kilobyte per day and buys the forecast-accuracy view a readable
// history instead of five arbitrary points.
const DEMAND_HISTORY_MAX = 24;

// Resolves a Demand-tab date cell to 'yyyy-MM-dd'. Display value first (already
// correct in the spreadsheet's own timezone), then the raw Date as a last resort.
// A Date is read via its own component parts rather than Utilities.formatDate,
// because formatting in the script timezone is precisely what caused the
// off-by-one day.
function normalizePushedDate_(displayVal, rawVal, tz) {
  const s = String(displayVal || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);          // 8/12/2026
  if (m) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    return rawVal.getFullYear() + '-' +
           ('0' + (rawVal.getMonth() + 1)).slice(-2) + '-' +
           ('0' + rawVal.getDate()).slice(-2);
  }
  return '';
}

function forecastDateMap_() {
  const sheet = SpreadsheetApp.openById(FORECAST_SHEET_ID).getSheetByName(FORECAST_TAB);
  if (!sheet) throw new Error('Tab "' + FORECAST_TAB + '" not found in Compiled Forecast');

  const lastCol = sheet.getLastColumn();
  const rows    = sheet.getRange(1, 1, 3, lastCol).getValues();
  const tz      = Session.getScriptTimeZone();
  const DAYS    = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

  const map = {};
  let lastLabel = '';
  for (let ci = 0; ci < lastCol; ci++) {
    const cell = String(rows[0][ci] || '').trim();
    if (cell) lastLabel = cell;                       // carry forward across merged cells
    const wkMatch = lastLabel.match(/Week\s+(\d+)/i);
    if (!wkMatch) continue;
    const dayName = String(rows[1][ci] || '').trim();
    if (!DAYS.includes(dayName)) continue;
    const dateVal = rows[2][ci];
    if (!(dateVal instanceof Date)) continue;
    const dateStr = Utilities.formatDate(new Date(dateVal), tz, 'yyyy-MM-dd');
    map[dateStr] = {
      weekLabel: forecastWeekLabel_(wkMatch[1], dateVal),
      day: dayName
    };
  }
  return map;
}

// Groups the Demand tab by date. Latest PushedAt per date wins, so a re-push
// that landed twice can't produce a half-merged day.
function readPushedDemandRows_() {
  const ss  = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  const tab = ss.getSheetByName(PUSHED_DEMAND_TAB);
  if (!tab) return { days: {}, missing: true };

  const lastRow = tab.getLastRow();
  if (lastRow < 2) return { days: {}, missing: false };

  const tz     = Session.getScriptTimeZone();
  const rng    = tab.getRange(2, 1, lastRow - 1, 8);
  const values = rng.getValues();
  // Dates come from DISPLAY values, not raw values (v0.4.46). The push writes
  // the string '2026-08-12'; Sheets coerces that to a Date at midnight in the
  // SPREADSHEET's timezone, and reformatting it in the SCRIPT's timezone then
  // shifts it a day. That is exactly what happened on the first real push — 53
  // rows written for 08-12 read back as 08-11, which the actuals guard caught.
  // The display value is whatever the cell shows, so it round-trips no matter
  // how the two timezones differ.
  const disp   = rng.getDisplayValues();

  // Same door as both manual fetches: beverages and packaged CPG never enter
  // Sequins. Fails open if Menu Library can't be read (nonAssemblySkus_ returns
  // {}), which excludes nothing rather than silently dropping real demand.
  const nonAssembly = nonAssemblySkus_();

  const days = {};
  let excluded = 0, skippedRows = 0;

  values.forEach(function(r, i) {
    const pushedAt = r[0] instanceof Date
      ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd HH:mm:ss') : String(r[0] || '').trim();
    const dateStr = normalizePushedDate_(disp[i][1], r[1], tz);
    const sku = String(r[5] || '').trim();
    const qty = Math.round(parseFloat(String(r[6] || '').replace(/,/g, '')) || 0);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !sku || qty <= 0) { skippedRows++; return; }
    if (nonAssembly[normalizeSku_(sku)]) { excluded++; return; }

    if (!days[dateStr]) days[dateStr] = { skus: {}, pushedAt: pushedAt, source: String(r[7] || '') };
    // A later push for the same date supersedes: reset rather than merge.
    if (pushedAt > days[dateStr].pushedAt) {
      days[dateStr] = { skus: {}, pushedAt: pushedAt, source: String(r[7] || '') };
    } else if (pushedAt < days[dateStr].pushedAt) {
      return;
    }
    days[dateStr].skus[sku] = qty;
  });

  return { days: days, missing: false, excluded: excluded, skippedRows: skippedRows };
}

// True when two per-SKU demand maps are the same set of SKUs at the same
// quantities. Order-independent; quantities compared as rounded numbers because
// the pushed side is rounded on read and the stored side may have been written
// by a different fetch.
// SKU count and unit total for one stored or pushed day, for the audit line.
function demandTotals_(d) {
  const s = (d && d.skus) || {};
  const k = Object.keys(s);
  let u = 0;
  k.forEach(function(n) { u += Math.round(Number(s[n]) || 0); });
  return { n: k.length, u: u };
}

function sameDemandSkus_(a, b) {
  a = a || {}; b = b || {};
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i];
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (Math.round(Number(a[k]) || 0) !== Math.round(Number(b[k]) || 0)) return false;
  }
  return true;
}

// Decides, per pushed date, whether it should land — without writing anything.
// Both the preview and the importer run through this, so what you're shown and
// what happens can't drift apart.
function planPushedDemandImport_() {
  const pushed = readPushedDemandRows_();
  if (pushed.missing) return { missing: true, items: [] };

  const map   = forecastDateMap_();
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const items = [];

  Object.keys(pushed.days).sort().forEach(function(dateStr) {
    const pd  = pushed.days[dateStr];
    const loc = map[dateStr];
    const skuCount = Object.keys(pd.skus).length;
    let units = 0;
    Object.keys(pd.skus).forEach(function(s) { units += pd.skus[s]; });

    const base = { date: dateStr, skuCount: skuCount, units: units, pushedAt: pd.pushedAt };

    if (!loc) {
      items.push(Object.assign({}, base, { action: 'skip',
        reason: 'date not found in Compiled Forecast — no week/day to file it under' }));
      return;
    }

    const existing = getDemandDay_(loc.weekLabel, loc.day);
    const item = Object.assign({}, base, { weekLabel: loc.weekLabel, day: loc.day });

    if (existing && existing.mode === 'actual' && existing.source !== PUSHED_SOURCE) {
      // A Demands 2025 actual is the floor's own record and outranks a push.
      // A pushed day is itself stored as an actual now, so the test is the
      // SOURCE, not the mode — otherwise the first push would lock the day
      // against every push after it.
      items.push(Object.assign({}, item, { action: 'skip', reason: 'day already captured as a Demands 2025 actual' }));
    } else if (existing && dateStr < today) {
      // Past days are evidence. Nothing automatic reaches backwards.
      items.push(Object.assign({}, item, { action: 'skip', reason: 'past day already loaded — left alone' }));
    } else if (existing && sameDemandSkus_(existing.skus, pd.skus) &&
               existing.mode === 'actual' && existing.source === PUSHED_SOURCE) {
      // Idempotency is decided by the DATA, not by the PushedAt stamp. The stamp
      // only says a push happened; it says nothing about whether what is stored
      // matches it, so a mismatch could sit there reported as "already
      // imported" with the old numbers still on screen. Comparing the per-SKU
      // quantities converges instead: different means replace, and it stops
      // replacing the moment the two agree.
      // The mode/source test is part of "nothing to do", not decoration. A day
      // imported by an older build carries the same quantities but mode
      // 'forecast', and a quantities-only test skipped it as identical — which
      // left the badge stuck on forecast with no way to ever correct it. Any
      // stored day that does not already look like a pushed day gets rewritten
      // even when the numbers match.
      items.push(Object.assign({}, item, { action: 'skip', reason: 'identical to what is already loaded' }));
    } else {
      items.push(Object.assign({}, item, {
        action: existing ? 'replace' : 'add',
        prevSkuCount: existing ? Object.keys(existing.skus || {}).length : 0
      }));
    }
  });

  return { missing: false, items: items, excluded: pushed.excluded, skippedRows: pushed.skippedRows };
}

// ─── PULL FROM THE PLANNER ──────────────────────────────────────
// 'Check now' only re-reads what has already been written FOR us. When Demand
// Planning changes a day after the Planner push has run, the Demand tab holds
// nothing new and Check now correctly reports nothing to do, which reads as the
// app being broken. On 2026-11-20, 11/21 had moved by 265 units across 37 SKUs
// in the Planner and there was no way to fetch it without opening the Planner's
// own Apps Script. This is that way.
//
// Sequins is executeAs USER_DEPLOYING, so it opens the daily copy with Cori's
// own Drive access whoever is clicking. It writes into the SAME Demand tab the
// push writes, with a fresh PushedAt, because readPushedDemandRows_ keeps the
// latest stamp per date and supersedes rather than merges. One channel, one
// audit trail, and every guard in importPushedDemand still applies: an actual
// it will not overwrite, a past day it leaves alone, identical data it skips.
const PLANNER_DAILY_FOLDER = '1xEPBJg9qTUc8065JhdD8iKThiMm5PMa3';
const PLANNER_ASM_TAB      = 'Assembly Summary';
// Titles are 'PP 4.0 11.21.2026'. Month and day are NOT reliably zero padded,
// so the title is parsed and the numbers compared, never built and matched as a
// string. A folder also holds unrelated files (Demands 11.16.2026), which this
// skips rather than mistaking for a day's plan.
const PLANNER_COPY_RE      = /^PP\s*4\.0\s+(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/i;

function findPlannerCopy_(dateStr) {
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const want = Number(m[2]) + '|' + Number(m[3]) + '|' + Number(m[1]);
  // Drive is reached ONLY here, and only to read names. If the scope has not
  // been granted yet the raw failure is an opaque permission stack trace, so
  // say what it actually needs instead.
  let it;
  try { it = DriveApp.getFolderById(PLANNER_DAILY_FOLDER).getFiles(); }
  catch (e) { return { noDrive: true }; }
  while (it.hasNext()) {
    const f = it.next(), nm = f.getName(), t = nm.match(PLANNER_COPY_RE);
    if (!t) continue;
    if (Number(t[1]) + '|' + Number(t[2]) + '|' + Number(t[3]) !== want) continue;
    // The same guard the push carries. A master is a template, not a day's plan.
    if (/master/i.test(nm)) return { blocked: nm };
    return { id: f.getId(), name: nm };
  }
  return null;
}

// Admin only, which is what importPushedDemand already requires. Writing rows a
// planner then could not import would leave the Demand tab ahead of the store.
// Run this ONCE from the script editor to grant the Drive read permission the
// folder lookup needs, then never again.
//
// Running some other function does not do it. Apps Script asks for consent when
// the code it is about to run reaches for something it has not been granted, so
// getCurrentUser completed without a prompt on 2026-11-23 and left Drive exactly
// as unauthorized as before. Nothing else in this project touches DriveApp, so
// there was no function that WOULD ask. This is that function: it touches Drive
// and does nothing else.
//
// Private helpers (trailing underscore) are not offered in the editor's run
// dropdown, which is why this is public despite being a one-time errand.
function grantDriveAccess() {
  const name = DriveApp.getFolderById(PLANNER_DAILY_FOLDER).getName();
  Logger.log('Drive is readable. Planner daily folder: ' + name);
  return name;
}

// Accepts a pasted Drive URL or a bare file ID.
function plannerRefId_(ref) {
  const s = String(ref || '').trim();
  if (!s) return '';
  const m = s.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(s) ? s : '';
}

function pullPlannerDay(dateStr, ref) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) throw new Error('Pick a production date.');

  const loc = forecastDateMap_()[dateStr];
  if (!loc) throw new Error(dateStr + ' is not in the Compiled Forecast, so there is no week and day to file it under.');

  let found = null;
  const refId = plannerRefId_(ref);
  if (refId) {
    let ss;
    try { ss = SpreadsheetApp.openById(refId); }
    catch (e) { throw new Error('Could not open that link. Paste the Planner copy URL from its address bar. (' + e.message + ')'); }
    found = { id: refId, name: ss.getName() };
    if (/master/i.test(found.name)) throw new Error('Refusing to read "' + found.name + '". That is a master.');
  } else {
    found = findPlannerCopy_(dateStr);
    if (found && found.noDrive) throw new Error('Paste the Planner copy link in the box below and press the button again. ' +
      'Finding the copy by name needs the Drive read permission, which is not granted right now.');
    if (!found) throw new Error('No Planner copy for ' + dateStr + ' in the daily folder. Paste its link below instead.');
    if (found.blocked) throw new Error('Refusing to read "' + found.blocked + '". That is a master.');
  }

  const tab = SpreadsheetApp.openById(found.id).getSheetByName(PLANNER_ASM_TAB);
  if (!tab) throw new Error('"' + PLANNER_ASM_TAB + '" not found in ' + found.name + '.');
  const lastRow = tab.getLastRow();
  if (lastRow < 2) throw new Error(found.name + ' has an empty ' + PLANNER_ASM_TAB + '.');

  const rng  = tab.getRange(2, 1, lastRow - 1, 3);   // Production Date, SKU, Quantity
  const vals = rng.getValues();
  const disp = rng.getDisplayValues();               // dates survive the timezone, same as the Demand tab read
  const tz   = Session.getScriptTimeZone();

  const skus = {};
  let rows = 0, units = 0, otherDates = 0;
  vals.forEach(function(r, i) {
    const d = normalizePushedDate_(disp[i][0], r[0], tz);
    if (d !== dateStr) { if (d) otherDates++; return; }
    const sku = String(r[1] || '').trim();
    const qty = Math.round(parseFloat(String(r[2] || '').replace(/,/g, '')) || 0);
    if (!sku || qty <= 0) return;
    skus[sku] = qty; rows++; units += qty;
  });
  // The copy named for a date has to actually CARRY that date. Without this a
  // half-built or mis-named file would write another day's numbers onto this one
  // and the import would accept them, because by then they look like a push.
  if (!rows) throw new Error(found.name + ' has no ' + PLANNER_ASM_TAB + ' rows for ' + dateStr +
    (otherDates ? ' (it carries ' + otherDates + ' rows for other dates).' : '.'));

  const wkm   = String(loc.weekLabel).match(/(\d+)\D+(\d{4})/);
  const stamp = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
  // Source is the workbook, exactly as the push writes it, so a pull and a push
  // are the same kind of row afterwards. WHO pulled it goes to the audit log.
  const out = Object.keys(skus).map(function(s) {
    return [stamp, dateStr, loc.day, wkm ? wkm[1] : '', wkm ? wkm[2] : '', s, skus[s], found.name];
  });

  const dt = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID).getSheetByName(PUSHED_DEMAND_TAB);
  if (!dt) throw new Error('Tab "' + PUSHED_DEMAND_TAB + '" not found in the archive.');
  dt.getRange(dt.getLastRow() + 1, 1, out.length, 8).setValues(out);

  writeAuditLog_(user.email, 'pull_planner', loc.weekLabel, loc.day,
    found.name + ' → ' + rows + ' SKUs, ' + units + ' units');

  const res = importPushedDemand();
  return { ok: true, date: dateStr, weekLabel: loc.weekLabel, day: loc.day,
           source: found.name, rows: rows, units: units,
           imported: res.imported || 0, items: res.items || [] };
}

// Read-only. Client calls this on load to find out whether anything is waiting.
function getPushedDemandStatus() {
  try {
    const plan = planPushedDemandImport_();
    if (plan.missing) return { ok: true, missing: true, pending: 0, items: [] };
    const pending = plan.items.filter(function(i) { return i.action !== 'skip'; });
    return { ok: true, missing: false, pending: pending.length, items: plan.items };
  } catch (err) {
    Logger.log('getPushedDemandStatus failed: ' + err.message);
    return { ok: false, error: err.message, pending: 0, items: [] };
  }
}

// Commits. Admin only, same as every other demand write. Returns the same item
// list the preview shows, with each one marked done or skipped.
// Who is doing this. From the web app, the normal admin gate applies. From the
// EDITOR, Session.getActiveUser() throws unless the manifest carries the
// userinfo.email scope — and anyone with editor access to this project is
// already more privileged than any admin list, so failing the gate there is
// pure friction. Falls back to the effective user and says so in the log.
function pushedDemandActor_() {
  try {
    const user = getCurrentUser();
    if (!user.isAdmin) throw new Error('Not authorized');
    return user;
  } catch (err) {
    if (String(err.message || '').indexOf('Not authorized') !== -1) throw err;
    let email = '';
    try { email = Session.getEffectiveUser().getEmail(); } catch (e2) { email = 'editor'; }
    Logger.log('pushedDemandActor_: running from the editor as ' + email +
               ' (Session.getActiveUser unavailable — admin gate skipped)');
    return { email: email, isAdmin: true, viaEditor: true };
  }
}

function importPushedDemand() {
  assertAdminOrScheduled_();
  const user = pushedDemandActor_();

  const plan = planPushedDemandImport_();
  if (plan.missing) return { ok: true, missing: true, imported: 0, items: [] };

  let imported = 0;
  // One line per day that was written, so an import that did something
  // surprising says so somewhere durable. '(NO CHANGE)' is the tell: the day
  // was rewritten with the numbers it already had, which is what happened on
  // 2026-10-15 and is what we are watching for.
  const notes = [];
  plan.items.forEach(function(item) {
    if (item.action === 'skip') return;
    const pushed = readPushedDemandRows_().days[item.date];
    if (!pushed) { item.action = 'skip'; item.reason = 'row vanished between plan and write'; return; }

    const existing = getDemandDay_(item.weekLabel, item.day);
    const before = demandTotals_(existing);
    const after  = demandTotals_({ skus: pushed.skus });
    item.changed = !(existing && sameDemandSkus_(existing.skus, pushed.skus));
    notes.push(item.date + ' ' + item.action + ' ' +
      (existing
        ? (before.n + '\u2192' + after.n + ' SKUs, ' + before.u + '\u2192' + after.u + ' units' +
           (item.changed ? '' : ' (NO CHANGE)') +
           (existing.mode !== 'actual' || existing.source !== PUSHED_SOURCE
              ? (' [was ' + (existing.mode || '?') + '/' + (existing.source || 'none') + ']') : ''))
        : (after.n + ' SKUs, ' + after.u + ' units')));
    const newDay = {
      skus: pushed.skus,
      mode: 'actual',             // v0.4.56 — see below
      date: item.date,
      publishedBy: user.email,
      publishedAt: new Date().toISOString(),
      pushedAt: pushed.pushedAt,  // which push produced this day
      source: PUSHED_SOURCE       // which fetch produced this day
    };
    // mode is 'actual' as of v0.4.56. The planner push IS the committed build
    // quantity, not a projection, and storing it as 'forecast' meant the floor
    // read a committed number wearing a forecast badge with nothing on the row
    // to say otherwise. Two consequences, both wanted: publishForecastWeek now
    // leaves these days alone (it skips actuals), so a Compiled Forecast pull
    // cannot walk back a pushed day; and publishActualDays still overwrites
    // freely, so the real Demands 2025 numbers replace this once the day has
    // actually run.
    setDemandDay_(item.weekLabel, item.day, newDay, existing);
    imported++;
  });

  if (imported) {
    // A push for a date the Compiled Forecast does not cover is skipped with
    // nothing to show for it — no error, no day, no message. Counting it here
    // is the only trace that it happened.
    const unmapped = plan.items.filter(function(i) {
      return i.action === 'skip' && /not found in Compiled Forecast/.test(i.reason || '');
    }).length;
    const shown = notes.slice(0, 8).join('; ') +
                  (notes.length > 8 ? ('; +' + (notes.length - 8) + ' more') : '');
    writeAuditLog_(user.email, 'import_pushed_demand', '', '',
      imported + ' day(s) from Assembly Summary — ' + shown +
      (unmapped ? ('  [' + unmapped + ' unmapped date(s) skipped]') : ''));
    // Courtesy, not the job — postSlack_ swallows its own failures.
    if (NOTIFY_PUSHED_DEMAND) {
      try { notifyPushedDemand_(plan.items); } catch (e) { Logger.log('notifyPushedDemand_: ' + e.message); }
    } else {
      Logger.log('notifyPushedDemand_: paused (NOTIFY_PUSHED_DEMAND=false)');
    }
  }
  Logger.log('importPushedDemand: ' + imported + ' day(s) imported; ' +
             plan.items.filter(function(i) { return i.action === 'skip'; }).length + ' skipped');
  return { ok: true, missing: false, imported: imported, items: plan.items };
}

// Editor-dropdown preview. Writes nothing.
function previewPushedDemand() {
  const plan = planPushedDemandImport_();
  Logger.log('--- Pushed demand preview (nothing written) ---');
  if (plan.missing) {
    Logger.log('No "' + PUSHED_DEMAND_TAB + '" tab in the archive Sheet yet — nothing has been pushed.');
    return;
  }
  if (!plan.items.length) { Logger.log('Demand tab is present but empty.'); return; }
  plan.items.forEach(function(i) {
    Logger.log('  ' + i.date + '  ' + (i.weekLabel ? i.weekLabel + ' / ' + i.day : '(unmapped)') +
               '  ' + i.skuCount + ' SKUs, ' + i.units + ' units  ->  ' +
               i.action.toUpperCase() + (i.reason ? ' (' + i.reason + ')' : ''));
  });
  Logger.log('Excluded non-assembly rows: ' + (plan.excluded || 0) +
             '; unusable rows: ' + (plan.skippedRows || 0));
}

// 'HH:MM' or a Sheets time value -> minutes from midnight. Same coercion problem
// as _finishByMin_, which is why the display value is read rather than the raw.
function laborShareMin_(disp, raw) {
  const m = String(disp || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    const ap = (m[3] || '').toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + mm;
  }
  if (raw instanceof Date && !isNaN(raw.getTime())) return raw.getHours() * 60 + raw.getMinutes();
  const n = parseFloat(raw);
  if (isFinite(n) && n > 0 && n < 1) return Math.round(n * 1440);   // Sheets day fraction
  return null;
}
function minToHHMM_(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2);
}

// Reads what Pick Tock asked for, applies what it can, and writes the answer
// back into the same rows. Never throws into its caller — a curfew that did not
// get set must not take down a demand import riding on the same trigger.

// Why the labor share curfew did or did not land, for one week. Returns text; the admin
// panel renders it. Cori 2026-10-28: the Labor Share tab said "ok" for a day whose curfew was
// not on, and "ok" only means a matching curfew was already there, not that this sync set one.
// Reads the same stateStoreGet_ the app and the sync both use, so what it prints is what they
// see.
function diagLaborShare(weekLabel) {
  const out = [];
  const fbAll = stateStoreGet_('finishBy');
  const wk = weekLabel || '';
  out.push('Curfew store (stateStoreGet_ "finishBy")');
  const weeks = Object.keys(fbAll).sort();
  if (!weeks.length) out.push('  the store is EMPTY, no week has a curfew');
  else out.push('  weeks held: ' + weeks.join(', '));
  const forWeek = wk ? (fbAll[wk] || null) : null;
  if (wk) {
    if (!forWeek) out.push('  "' + wk + '" is NOT in the store');
    else {
      out.push('  "' + wk + '" holds:');
      Object.keys(forWeek).forEach(function (d) {
        const e = forWeek[d] || {};
        out.push('    ' + d + ': enabled=' + (!!e.enabled) + '  time=' + (e.time || '(none)')
          + '  source=' + (e.source || '(set by hand)') + '  setAt=' + (e.setAt || '-'));
      });
    }
  }

  out.push('');
  out.push('Labor Share tab, and what each date resolves to');
  let map = {};
  try { map = forecastDateMap_(); }
  catch (e) { out.push('  could not read the Compiled Forecast: ' + e.message); }
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  const tab = ss.getSheetByName(LABOR_SHARE_TAB);
  if (!tab) { out.push('  no Labor Share tab'); return out.join('\n'); }
  const last = tab.getLastRow();
  if (last < 2) { out.push('  the tab is empty'); return out.join('\n'); }
  const rng  = tab.getRange(2, 1, last - 1, LABOR_SHARE_HEADER.length);
  const vals = rng.getValues(), disp = rng.getDisplayValues();
  out.push('  rows: ' + (last - 1) + '   (sheet lastRow ' + last + ')');
  vals.forEach(function (r, i) {
    const dateStr = normalizePushedDate_(disp[i][0], r[0], Session.getScriptTimeZone());
    const loc = dateStr ? map[dateStr] : null;
    if (wk && loc && loc.weekLabel !== wk) return;
    if (wk && !loc) return;
    const sharing = /^(y|yes|true|1)$/i.test(String(r[1] || '').trim());
    const startMin = laborShareMin_(disp[i][2], r[2]);
    const want = (sharing && startMin !== null)
      ? minToHHMM_(Math.max(0, startMin - LABOR_SHARE_LEAD_MIN)) : '';
    const cur = (loc && fbAll[loc.weekLabel] && fbAll[loc.weekLabel][loc.day]) || null;
    out.push('  row ' + (i + 2) + '  ' + (dateStr || '(no date)')
      + '  -> ' + (loc ? loc.weekLabel + ' ' + loc.day : 'NOT IN THE FORECAST'));
    out.push('      sheet says: sharing=' + (sharing ? 'yes' : 'no')
      + '  start=' + (disp[i][2] || '-') + '  curfew col G=' + (disp[i][6] || '-')
      + '  status=' + (disp[i][8] || '-'));
    out.push('      we would want: ' + (want || '(nothing)')
      + '   store has: ' + (cur ? ('enabled=' + !!cur.enabled + ' time=' + (cur.time || '-')
        + ' source=' + (cur.source || 'by hand')) : 'NOTHING'));
    if (want && !cur) out.push('      >>> the sheet claims a curfew but the store has none');
    if (want && cur && cur.enabled && cur.time !== want) {
      out.push('      >>> store disagrees with what the sheet asked for');
    }
    if (want && cur && !cur.enabled) out.push('      >>> store has it switched OFF');
  });
  return out.join('\n');
}
function applyLaborShare_() {
  const ss  = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  const tab = ss.getSheetByName(LABOR_SHARE_TAB);
  if (!tab) return { ok: true, missing: true, applied: 0, rows: 0 };
  const lastRow = tab.getLastRow();
  if (lastRow < 2) return { ok: true, missing: false, applied: 0, rows: 0 };

  const n     = lastRow - 1;
  const rng   = tab.getRange(2, 1, n, LABOR_SHARE_HEADER.length);
  const vals  = rng.getValues();
  const disp  = rng.getDisplayValues();
  const map   = forecastDateMap_();
  const stamp = new Date().toISOString();
  // Read the whole finishBy store once, not per row. Refreshed after each write
  // so a later row sees what an earlier one did — two rows can land on one day.
  let fbAll   = stateStoreGet_('finishBy');

  let applied = 0, conflicts = 0, cleared = 0;
  const back = [];   // [Curfew, AppliedAt, Status, Note] per row, one write

  vals.forEach(function(r, i) {
    const dateStr = normalizePushedDate_(disp[i][0], r[0], Session.getScriptTimeZone());
    const sharing = /^(y|yes|true|1)$/i.test(String(r[1] || '').trim());
    const loc     = dateStr ? map[dateStr] : null;

    if (!dateStr)      { back.push(['', stamp, 'skipped', 'no date on this row']); return; }
    if (!loc)          { back.push(['', stamp, 'skipped', dateStr + ' is not in the Compiled Forecast']); return; }

    const cur = (fbAll[loc.weekLabel] && fbAll[loc.weekLabel][loc.day]) || null;
    const curSetByUs = !!(cur && cur.source === LABOR_SHARE_SOURCE);

    // Untick clears, per Cori 2026-10-21 — but only a curfew this sync set.
    if (!sharing) {
      if (cur && cur.enabled && !curSetByUs) {
        conflicts++;
        back.push(['', stamp, 'conflict',
          'not sharing, but a curfew of ' + (cur.time || '?') + ' is set in Sequins by hand']);
        return;
      }
      if (cur && cur.enabled) {
        saveFinishByInternal_(loc.weekLabel, loc.day, { enabled: false, time: '' }, LABOR_SHARE_SOURCE);
        fbAll = stateStoreGet_('finishBy');
        cleared++;
        back.push(['', stamp, 'cleared', 'labor share turned off']);
        return;
      }
      back.push(['', stamp, 'not sharing', '']);
      return;
    }

    const startMin = laborShareMin_(disp[i][2], r[2]);
    if (startMin === null) { back.push(['', stamp, 'skipped', 'no assembly start time']); return; }
    const want = minToHHMM_(Math.max(0, startMin - LABOR_SHARE_LEAD_MIN));

    if (cur && cur.enabled && cur.time === want) {
      back.push([want, stamp, 'ok', '']);   // already right, whoever set it
      return;
    }
    if (cur && cur.enabled && !curSetByUs) {
      conflicts++;
      back.push([cur.time || '', stamp, 'conflict',
        'Sequins has ' + cur.time + ' set by hand; this asks for ' + want]);
      return;
    }
    saveFinishByInternal_(loc.weekLabel, loc.day, { enabled: true, time: want }, LABOR_SHARE_SOURCE);
    fbAll = stateStoreGet_('finishBy');
    applied++;
    back.push([want, stamp, 'set', 'assembly start ' + (disp[i][2] || '') + ' less ' + LABOR_SHARE_LEAD_MIN + ' min']);
  });

  tab.getRange(2, 7, back.length, 4).setValues(back);   // one write, cols G:J
  Logger.log('applyLaborShare_: ' + applied + ' set, ' + cleared + ' cleared, ' + conflicts + ' conflict(s)');
  return { ok: true, missing: false, rows: back.length, applied: applied, cleared: cleared, conflicts: conflicts };
}

// saveFinishBy without the user gate, and carrying provenance. The public
// saveFinishBy stays exactly as it was — a person setting a curfew leaves no
// source, which is what makes 'set by hand' detectable at all.
function saveFinishByInternal_(weekLabel, day, obj, source) {
  const entry = { enabled: !!(obj && obj.enabled), time: (obj && obj.time) || '' };
  if (source) { entry.source = source; entry.setAt = new Date().toISOString(); }
  stateStorePut_('finishBy', weekLabel, day, entry);
  writeAuditLog_(source || 'system', 'save_finish_by', weekLabel, day,
                 entry.enabled ? entry.time : 'off');
}

// Admin or scheduled. Returns the counts so a caller can say what happened.
function syncLaborShare() {
  assertAdminOrScheduled_();
  try { return applyLaborShare_(); }
  catch (e) { Logger.log('syncLaborShare failed: ' + e.message); return { ok: false, error: e.message }; }
}

// ─── PUSHED DEMAND TRIGGER ────────────────────────────────────────────────────
// Runs importPushedDemand() on a timer so an ALREADY-OPEN tab fills in without a
// refresh. It works because setDemandDay_ -> setSection_ bumps sequins_meta's
// lastModified, and the client already polls getLastModified() every 8 seconds
// and re-pulls state when it changes. So the trigger writes, and every open
// session notices within 8s. No client change was needed for this.
//
// One consequence worth knowing: Workbench recomputes live on every render, so
// demand arriving mid-session can move an unpublished plan. Line Sequence is
// safe — it renders the published snapshot and never moves until you publish.
// ─── NIGHTLY FORECAST SNAPSHOT ───────────────────────────────────
// Until now a forecast revision only became a data point if somebody happened
// to press Load all weeks after Kristen sent one. Cori, 2026-11-24: “I don't
// always remember to hit that button.” Which is the same shape as the UPM
// refresh that sat behind opening SKU Library and went nineteen days without
// running: work that must happen on a schedule, hung off a page someone has to
// visit.
//
// Rides pushedDemandTrigger rather than taking its own trigger, for the reason
// recorded there: that one demonstrably fires and is checkable in the audit
// log. The due-check is what makes it daily.
const FORECAST_SNAP_KEY  = 'sequins_forecast_snapshot';
const FORECAST_SNAP_HOUR = 20;      // 8pm, Cori 2026-11-24
const FORECAST_SNAP_WEEKS = 12;     // enough runway to feed the 56-day horizon

// ─── CHANNEL SNAPSHOT ────────────────────────────────────────────
// Compiled runs about 4% above the orders that arrive, worst on the smallest
// days. Retail is 13-16% of a week and swings 9.7% to 30.4% inside one, while
// fridge moves smoothly, so retail is the obvious suspect. Nobody can check it:
// the channel tabs hold only the forward window, so there is no history of what
// Compiled said about a day, by channel, before that day arrived.
//
// This makes that history. It is purely additive: it reads the Summary tab that
// is already open for the demand snapshot and appends a few rows a night.
//
// Rows are found by their LABEL in column C, never by row number. This workbook
// has 38 tabs and is edited by several people, and a hardcoded row 7 becomes
// the wrong row the first time somebody inserts one above it.
const CHANNEL_SNAP_TAB  = 'Forecast Channels';
const CHANNEL_SNAP_DAYS = 56;      // eight weeks forward, which covers every horizon
const CHANNEL_LABELS = {
  total:  'Total Units',
  exCpg:  'Total Units- Excl CPG & Drinks',
  retail: 'Retail Volume Units'
};

function snapshotChannels_() {
  const sheet = SpreadsheetApp.openById(FORECAST_SHEET_ID).getSheetByName(FORECAST_TAB);
  if (!sheet) throw new Error('Tab "' + FORECAST_TAB + '" not found in Compiled Forecast');
  const lastCol = sheet.getLastColumn();
  const grid = sheet.getRange(1, 1, 12, lastCol).getValues();
  const disp = sheet.getRange(1, 1, 12, lastCol).getDisplayValues();
  const tz = Session.getScriptTimeZone();

  // The date row is whichever of the top rows actually carries dates, not a
  // row number taken on faith.
  let dateRow = -1, best = 0;
  for (let r = 0; r < 12; r++) {
    let n = 0;
    for (let col = 0; col < lastCol; col++) if (grid[r][col] instanceof Date) n++;
    if (n > best) { best = n; dateRow = r; }
  }
  if (dateRow < 0) throw new Error('No date row found on ' + FORECAST_TAB);

  const rowOf = {};
  Object.keys(CHANNEL_LABELS).forEach(function(k) {
    const want = CHANNEL_LABELS[k].toLowerCase();
    for (let r = 0; r < 12; r++) {
      for (let col = 0; col < Math.min(6, lastCol); col++) {
        if (String(grid[r][col] || '').trim().toLowerCase() === want) { rowOf[k] = r; return; }
      }
    }
  });
  const missing = Object.keys(CHANNEL_LABELS).filter(function(k) { return rowOf[k] === undefined; });
  if (missing.length) throw new Error('Summary rows not found by label: ' + missing.join(', '));

  const today = new Date(); today.setHours(0,0,0,0);
  const horizon = new Date(today.getTime() + CHANNEL_SNAP_DAYS * 86400000);
  const stamp = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
  const num = function(r, col) {
    const v = String(disp[r][col] || '').replace(/[,$\s]/g, '');
    const n = parseFloat(v);
    return isFinite(n) ? Math.round(n) : null;
  };

  const out = [];
  for (let col = 0; col < lastCol; col++) {
    const d = grid[dateRow][col];
    if (!(d instanceof Date) || isNaN(d.getTime())) continue;
    if (d < today || d > horizon) continue;
    const total = num(rowOf.total, col);
    const retail = num(rowOf.retail, col);
    // A dark day reads '-' and comes back null. Recording it as zero would
    // make a closure look like a forecast of nothing.
    if (total === null) continue;
    out.push([stamp, Utilities.formatDate(d, tz, 'yyyy-MM-dd'), total,
              num(rowOf.exCpg, col), retail,
              (retail === null ? null : total - retail)]);
  }
  if (!out.length) return { rows: 0 };

  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let tab = ss.getSheetByName(CHANNEL_SNAP_TAB);
  if (!tab) {
    tab = ss.insertSheet(CHANNEL_SNAP_TAB);
    tab.appendRow(['SnapshotAt','Date','TotalUnits','TotalExclCpgDrinks','RetailUnits','NonRetailUnits']);
    tab.getRange(2, 2, tab.getMaxRows() - 1, 1).setNumberFormat('@');
  }
  tab.getRange(tab.getLastRow() + 1, 1, out.length, 6).setValues(out);
  return { rows: out.length };
}

function snapshotForecastIfDue_() {
  const props = PropertiesService.getScriptProperties();
  const tz    = Session.getScriptTimeZone();
  const now   = new Date();
  if (now.getHours() < FORECAST_SNAP_HOUR) return { ran: false, reason: 'before ' + FORECAST_SNAP_HOUR + ':00' };
  const today = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  if (String(props.getProperty(FORECAST_SNAP_KEY) || '') === today) return { ran: false, reason: 'already ran today' };

  // Claim the day BEFORE the work, not after. A run that dies half way through
  // has still written some days, and retrying every fifteen minutes until
  // midnight would re-walk the same weeks over and over.
  props.setProperty(FORECAST_SNAP_KEY, today);

  const lock = LockService.getScriptLock();
  let got = false;
  try { got = lock.tryLock(1000); } catch (e) { got = false; }
  if (!got) return { ran: false, reason: 'busy' };

  try {
    const weeks = fetchForecastWeeks().slice(0, FORECAST_SNAP_WEEKS);
    let saved = 0, skippedActual = 0, unchanged = 0, failed = 0, seen = 0;
    weeks.forEach(function(w) {
      let data;
      try { data = forecastWeekData_(w.label); }
      catch (e) { failed++; Logger.log('snapshot: ' + w.label + ' unreadable: ' + e.message); return; }
      const weekData = getDemandWeek_(w.label);
      Object.keys(data.skuData || {}).forEach(function(day) {
        seen++;
        const skus = data.skuData[day] || {};
        const existing = weekData[day];
        // The same two guards the manual publish carries. An actual is the
        // record and a snapshot must never touch it, and an empty week means
        // Compiled is not filled in yet rather than that everything is zero.
        if (existing && existing.mode === 'actual') { skippedActual++; return; }
        if (!Object.keys(skus).length) return;
        if (existing && sameDemandSkus_(existing.skus, skus)) { unchanged++; return; }
        setDemandDay_(w.label, day, {
          skus: skus, mode: 'forecast', date: (data.dates || {})[day] || '',
          publishedBy: 'nightly snapshot', publishedAt: new Date().toISOString()
        }, existing);
        saved++;
      });
    });
    // seen is the honest one. Zero days examined means the run accomplished
    // nothing whatever the other counters say, so it leads and it is loud.
    const line = (seen === 0)
      ? ('NOTHING READ \u2014 ' + weeks.length + ' weeks, ' + failed + ' unreadable')
      : (weeks.length + ' weeks, ' + seen + ' days read, ' + saved + ' revised, ' +
         unchanged + ' unchanged, ' + skippedActual + ' already actual' +
         (failed ? (', ' + failed + ' unreadable') : ''));
    // Separate try: the channel capture is new and additive, and must never be
    // the reason the demand snapshot is reported as failed.
    let chRows = 0, chErr = '';
    try { chRows = (snapshotChannels_() || {}).rows || 0; }
    catch (e) { chErr = e.message; Logger.log('snapshotChannels_ failed: ' + e.message); }
    const full = line + ' | channels: ' + (chErr ? ('FAILED, ' + chErr) : (chRows + ' day(s)'));
    Logger.log('snapshotForecastIfDue_: ' + full);
    writeAuditLog_('nightly snapshot', 'forecast_snapshot', '', '', full);
    return { ran: true, weeks: weeks.length, seen: seen, saved: saved,
             unchanged: unchanged, skippedActual: skippedActual, failed: failed,
             channelRows: chRows };
  } catch (e) {
    Logger.log('snapshotForecastIfDue_ failed: ' + e.message);
    return { ran: false, error: e.message };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

function pushedDemandTrigger() {
  assertAdminOrScheduled_();
  try {
    const res = importPushedDemand();
    Logger.log('pushedDemandTrigger: imported ' + ((res && res.imported) || 0) + ' day(s)');
  } catch (err) {
    Logger.log('pushedDemandTrigger failed: ' + err.message);
  }

  // After the import, for the same reason the UPM catch-up goes last: the
  // demand landing is the job, and a snapshot that throws must not take it
  // down. No-op before 8pm and after it has run once, so the cost on the other
  // ninety-odd firings a day is one property read.
  try {
    snapshotForecastIfDue_();
  } catch (err) {
    Logger.log('pushedDemandTrigger failed: ' + err.message);
  }

  // The weekly UPM refresh rides along here, because this trigger demonstrably
  // fires and the Sunday one does not. Confirmed 2026-10-21: opening the SKU
  // Library after 19 days updated 47 UPMs in one go, which is not what a weekly
  // job that is running leaves behind.
  //
  // Until now the only caller of catchUpUpmIfDue_ was getUpmAutoStatus, reached
  // only by an admin opening the SKU Library view. That is a poor place for it:
  // the refresh waits on someone visiting one page, and so does the code that
  // reinstalls a missing trigger — so a trigger that goes missing can only be
  // repaired by the person who would not notice it was gone.
  //
  // catchUpUpmIfDue_ is already a no-op before seven days have passed and takes
  // a lock, so running it every fifteen minutes costs one property read. It goes
  // AFTER the import on purpose: the demand landing is the job, and if reading
  // the Data Drop ever runs long it must not take that with it.
  try {
    const up = catchUpUpmIfDue_();
    if (up.ran) Logger.log('pushedDemandTrigger: UPM catch-up — ' + up.message);
  } catch (e) {
    Logger.log('pushedDemandTrigger: UPM catch-up failed: ' + e.message);
  }
  // Repair the Sunday trigger if it is gone. Idempotent and never throws.
  try { ensureWeeklyUpmTrigger_(); } catch (e) {}

  // Labor share, for the same reason the UPM catch-up is here: this trigger
  // demonstrably fires. It is cheap — one sheet read — and it is what makes the
  // Pick Tock check go green without anyone opening Sequins.
  try {
    const ls = applyLaborShare_();
    if (ls && (ls.applied || ls.cleared || ls.conflicts)) {
      Logger.log('pushedDemandTrigger: labor share — ' + JSON.stringify(ls));
    }
  } catch (e) {
    Logger.log('pushedDemandTrigger: labor share failed: ' + e.message);
  }
}

// Default every 15 minutes. Apps Script's Run button can't pass arguments, so
// the interval lives here — edit the constant and re-install to change it.
// Accepted values are 1, 5, 10, 15 and 30.
// v0.4.133 — ADMIN GATE ON MAINTENANCE FUNCTIONS.
// Apps Script exposes EVERY global function to google.script.run, whether or not
// the UI ever calls it. These six are editor-only maintenance and none is wired
// to a button, but any signed-in farmersfridge.com account could invoke them
// from a browser console — and with executeAs USER_DEPLOYING they would run with
// the deployer's permissions. Two of them delete data.
//
// Not a theoretical worry as of 2026-09-25: Cori is circulating the app link
// inside FF, so the set of people who can reach the front door is about to grow.
// 'Nobody would' is not an access control.
//
// Session.getActiveUser() returns the real email when these are run from the
// Apps Script editor too, so the owner's own maintenance runs still pass.
function installPushedDemandTrigger() {
  // Editor-run. getCurrentUser() throws there without the userinfo.email scope.
  assertAdminOrScheduled_();
  const EVERY_MINUTES = 15;
  const existing = ScriptApp.getProjectTriggers().filter(function(t) {
    return t.getHandlerFunction() === 'pushedDemandTrigger';
  });
  if (existing.length) {
    Logger.log('pushedDemandTrigger already installed (' + existing.length + ') — no action taken. ' +
               'Run removePushedDemandTrigger() first if you want to change the interval.');
    return;
  }
  ScriptApp.newTrigger('pushedDemandTrigger').timeBased().everyMinutes(EVERY_MINUTES).create();
  Logger.log('Installed pushedDemandTrigger, every ' + EVERY_MINUTES + ' minutes.');
}

function removePushedDemandTrigger() {
  assertAdminOrScheduled_();
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'pushedDemandTrigger') { ScriptApp.deleteTrigger(t); n++; }
  });
  Logger.log('Removed ' + n + ' pushedDemandTrigger(s).');
}

// ─── OBSERVED THROUGHPUT (v0.4.109) ───────────────────────────────
/**
 * Average units-per-minute per SKU, measured from the analytics team's Data Drop.
 *
 * Weighted, not a mean of means: total units / total minutes. A 3,000-unit run
 * and a 90-unit run are not equally informative about the rate a line holds, and
 * averaging their two UPMs would treat them as if they were.
 *
 * Window is the last `days` (default 90) counted back from today. A SKU with
 * less history than that simply contributes what it has - `days` is a ceiling,
 * not a requirement - so a SKU three weeks old still gets a number, with runs
 * and dayCount returned so the caller can see how thin it is.
 *
 * Rows carrying 'Units per Minute Flag' = Y are EXCLUDED. On the sample I could
 * read, flagged rows are a tenth of the data with a median rate near three times
 * the unflagged population, which reads as the analytics team marking anomalies.
 * That is inference, not documentation: `flagged` is returned per SKU so the
 * exclusion is visible, and if the team says Y means something else this is the
 * one line to change.
 */
function fetchObservedUpm(days) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  const window = Number(days) > 0 ? Number(days) : OBSERVED_UPM_DAYS;

  const sheet = SpreadsheetApp.openById(DATA_DROP_SHEET_ID).getSheetByName(DATA_DROP_TAB);
  if (!sheet) throw new Error('Tab "' + DATA_DROP_TAB + '" not found in the Data Drop workbook.');
  const lastRow = sheet.getLastRow(), lastCol = Math.min(sheet.getLastColumn(), 40);
  if (lastRow < 2) return { skus: {}, rows: 0, used: 0, window: window };

  const all = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const head = all[0].map(function(h) { return String(h || '').trim(); });
  const col = function(name) { return head.indexOf(name); };
  const iDate = col('Date'), iLine = col('Line'), iSku = col('Item Sku'),
        iStart = col('Second of Chicago Start Time'), iEnd = col('Second of Chicago End Time'),
        iUnits = col('Units Produced'), iFlag = col('Units per Minute Flag'),
        // Crew size per run. Present in the drop, which makes observed UPLH
        // possible alongside UPM - and UPLH is the number that actually compares
        // to Menu's optimal headcount.
        iPop = col('Line Population');
  if (iSku < 0 || iStart < 0 || iEnd < 0 || iUnits < 0) {
    throw new Error('Data Drop columns moved - expected Item Sku / start / end / Units Produced, got: ' + head.join(', '));
  }

  const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - window);

  // v0.4.111: day keys are built by arithmetic, not Utilities.formatDate, and
  // the timezone is read ONCE. The first cut called both — plus
  // Session.getScriptTimeZone() — inside a loop over ~10,800 rows, which is
  // roughly 21,000 Apps Script service calls and took minutes rather than
  // seconds. The cells already come out of the sheet in script time, so
  // reading their own components is both free and more correct than
  // re-formatting them through a timezone.
  const dayKey = function(ms) {
    const x = new Date(ms);
    return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
  };

  // Cells may arrive as Dates or as text depending on how the drop wrote them.
  const asTime = function(v) {
    if (v instanceof Date) return v.getTime();
    const t = Date.parse(String(v || ''));
    return isNaN(t) ? null : t;
  };

  const out = {};
  let used = 0, skippedFlag = 0, skippedTime = 0, skippedOld = 0;
  for (let r = 1; r < all.length; r++) {
    const row = all[r];
    // v0.4.111: raw uppercased name, NOT normalizeSku_. That helper strips every
    // non-alphanumeric character, so CHICKEN_CAESAR_SALAD becomes
    // CHICKENCAESARSALAD - which matches nothing, because the SKU Library is
    // keyed on name.toUpperCase() with the underscores intact. Keyed that way
    // the comparison showed a blank library UPM for every single SKU.
    const sku = String(row[iSku] || '').trim().toUpperCase();
    if (!sku) continue;

    const d = asTime(row[iDate]);
    if (d !== null && d < cutoff.getTime()) { skippedOld++; continue; }

    const units = parseFloat(String(row[iUnits] || '').replace(/,/g, ''));
    const a = asTime(row[iStart]), b = asTime(row[iEnd]);
    if (a === null || b === null || !isFinite(units) || units <= 0) { skippedTime++; continue; }
    let mins = (b - a) / 60000;
    if (mins < 0) mins += 1440;                 // run crossed midnight
    if (!(mins > 0) || mins > 720) { skippedTime++; continue; }   // 12h+ is not one run

    if (!out[sku]) out[sku] = { units: 0, minutes: 0, runs: 0, flagged: 0, days: {}, lines: {},
                                personMin: 0, popMin: 0, first: null, last: null };
    const o = out[sku];

    if (iFlag >= 0 && /^y$/i.test(String(row[iFlag] || '').trim())) { o.flagged++; skippedFlag++; continue; }

    o.units += units; o.minutes += mins; o.runs++;
    // Weighted by minutes, not a flat mean: a crew of 11 for two hours should
    // count for more than a crew of 8 for twenty minutes.
    if (iPop >= 0) {
      const pop = parseFloat(String(row[iPop] || '').replace(/,/g, ''));
      if (isFinite(pop) && pop > 0) { o.personMin += pop * mins; o.popMin += mins; }
    }
    if (iLine >= 0) o.lines[String(row[iLine] || '').trim()] = true;
    if (d !== null) {
      o.days[dayKey(d)] = true;
      if (o.first === null || d < o.first) o.first = d;
      if (o.last === null || d > o.last) o.last = d;
    }
    used++;
  }

  const skus = {};
  Object.keys(out).forEach(function(k) {
    const o = out[k];
    if (!(o.minutes > 0) || !o.runs) return;
    skus[k] = {
      upm: Math.round((o.units / o.minutes) * 10) / 10,
      hc:  o.popMin > 0 ? Math.round((o.personMin / o.popMin) * 10) / 10 : null,
      uplh: o.personMin > 0 ? Math.round(o.units / (o.personMin / 60)) : null,
      runs: o.runs, flagged: o.flagged,
      dayCount: Object.keys(o.days).length,
      lineCount: Object.keys(o.lines).length,
      units: Math.round(o.units),
      first: o.first ? dayKey(o.first) : '',
      last:  o.last  ? dayKey(o.last)  : ''
    };
  });

  Logger.log('fetchObservedUpm: ' + Object.keys(skus).length + ' SKUs from ' + used + ' runs in the last ' +
    window + ' days (skipped ' + skippedOld + ' older, ' + skippedFlag + ' flagged, ' + skippedTime + ' unusable times).');
  return { skus: skus, rows: all.length - 1, used: used, window: window,
           skippedFlag: skippedFlag, skippedTime: skippedTime, skippedOld: skippedOld };
}

// Writes the observed-vs-library comparison to its own tab so it can be shared
// with people who do not use Sequins. Cori: "can you grab me a comparison by SKU
// (in a spreadsheet) what we have in Sequins now and what the 90 day is... I want
// to show it to Samad & Matt before I just update the UPMs".
//
// Writes to the archive workbook, never to the Data Drop or any source sheet,
// and touches nothing in the SKU Library itself. Adopting a value stays a
// separate, human decision - this only lays the two numbers side by side.
const UPM_COMPARE_TAB = 'UPM Comparison';
// v0.4.112: three columns. The first cut wrote sixteen - delta, crew, UPLH,
// runs, days, lines, units, first seen, last seen, notes - and Cori's reaction
// to opening it was the correct one: "who is going to read all of this???"
// She asked for what Sequins has and what 90 days of production says, per SKU.
// This sheet exists to be put in front of two people who do not use the app, so
// anything they would have to skip past is working against it. The detail all
// still exists on screen in SKU Library for whoever wants it.
const UPM_COMPARE_HEADER = ['SKU', 'Sequins UPM', '90-Day Actual UPM'];

function exportUpmComparison(days) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');

  const obs = fetchObservedUpm(days);
  const lib = getSection_(STATE_KEYS.skuLibrary) || {};
  const libByNorm = {};
  Object.keys(lib).forEach(function(k) { libByNorm[normalizeSku_(k)] = k; });

  // Only SKUs with BOTH numbers. A row with one side blank is not a comparison,
  // and thirty of them buried the rows that are.
  //
  // What is left out is reported, but only for SKUs Sequins ACTUALLY SEQUENCES.
  // Cori, on the first cut: "You have a bunch of stuff you know we don't use in
  // Sequins and you're telling me there's no runs in the window -- I mean no
  // sh*t sherlock". Beverages and CPG never touch a line, so saying they had no
  // production is noise that hides the only version of that sentence worth
  // reading: an assembly SKU that should have run and did not. Same package
  // test the sequencer itself uses, and pending/inactive are excluded too.
  const sequenced = function(m) {
    return !!m && m.active !== false && !m.pending && !NON_ASSEMBLY_PACKAGE_RE.test(String(m.packageType || '').trim());
  };
  let noLibUpm = 0;
  const missing = [];
  const rows = [];
  Object.keys(obs.skus).sort().forEach(function(k) {
    let m = lib[k];
    if (!m) { const alt = libByNorm[normalizeSku_(k)]; if (alt) m = lib[alt]; }
    const cur = m ? parseFloat(m.upm) : NaN;
    if (!isFinite(cur) || cur <= 0) { noLibUpm++; return; }
    rows.push([k, Math.round(cur * 10) / 10, obs.skus[k].upm]);
  });
  const obsByNorm = {};
  Object.keys(obs.skus).forEach(function(k) { obsByNorm[normalizeSku_(k)] = true; });
  Object.keys(lib).sort().forEach(function(k) {
    if (!sequenced(lib[k])) return;
    if (obs.skus[k] || obsByNorm[normalizeSku_(k)]) return;
    missing.push(k);
  });

  writeConfigMirror_(UPM_COMPARE_TAB, UPM_COMPARE_HEADER, rows);
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  const sheet = ss.getSheetByName(UPM_COMPARE_TAB);

  Logger.log('exportUpmComparison: ' + rows.length + ' comparable SKUs; ' + missing.length +
    ' sequenced SKUs with no production in window' + (missing.length ? ' (' + missing.join(', ') + ')' : '') +
    '; ' + noLibUpm + ' with no UPM in Sequins.');
  return { ok: true, rows: rows.length, window: obs.window, used: obs.used,
           missing: missing, noLibUpm: noLibUpm,
           url: ss.getUrl() + '#gid=' + (sheet ? sheet.getSheetId() : '') };
}

// ─── SKU ATTRIBUTES (real sources — no guessing) ─────────────────────────────
// ─── DATA DROP HEALTH + WEEKLY UPM UPDATE (v0.4.113) ────────────────────────
// Samad signed off on adopting the 90-day average and refreshing it weekly.
// Cori: "I want to install a flag here tho - if for some reason we are not
// collecting data correctly from that spreadsheet I need Sequins to throw a flag
// at anyone with admin access who opens Sequins."
//
// That flag is the whole safety story. An automatic weekly write into the SKU
// Library is only safe while the thing it reads is healthy, and the failure that
// matters is SILENT: the drop stops arriving, the tab gets renamed, a column
// moves. Nothing breaks loudly — Sequins just keeps planning off an average that
// is quietly ageing. So the same check gates the weekly job AND warns admins.
const UPM_AUTO_KEY = 'sequins_upm_auto_status';        // one small bounded blob
const UPM_UPDATE_HEADER = ['At','By','SKU','Old UPM','New UPM','Runs','Days','Window Days'];
const DATA_DROP_MAX_AGE_DAYS = 3;   // it lands daily; 3 covers a weekend plus slack

function dataDropHealth() {
  const out = { ok: false, lastDate: '', ageDays: null, rows: 0, message: '' };
  let sheet;
  try { sheet = SpreadsheetApp.openById(DATA_DROP_SHEET_ID).getSheetByName(DATA_DROP_TAB); }
  catch (e) { out.message = 'Cannot open the Data Drop workbook — ' + e.message; return out; }
  if (!sheet) { out.message = 'Tab "' + DATA_DROP_TAB + '" is gone from the Data Drop workbook.'; return out; }

  const lastRow = sheet.getLastRow();
  out.rows = Math.max(0, lastRow - 1);
  if (lastRow < 2) { out.message = 'The Data Drop tab is empty.'; return out; }

  const head = sheet.getRange(1, 1, 1, Math.min(sheet.getLastColumn(), 40)).getValues()[0]
                    .map(function(h) { return String(h || '').trim(); });
  const need = ['Date','Item Sku','Second of Chicago Start Time','Second of Chicago End Time','Units Produced'];
  const gone = need.filter(function(n) { return head.indexOf(n) < 0; });
  if (gone.length) { out.message = 'Data Drop columns moved or were renamed — missing: ' + gone.join(', '); return out; }

  // Newest date anywhere in the column, not just the last row: the drop appends,
  // but assuming order would let one stray row read as an all-clear.
  const dates = sheet.getRange(2, head.indexOf('Date') + 1, lastRow - 1, 1).getValues();
  let newest = null;
  for (let i = 0; i < dates.length; i++) {
    const v = dates[i][0];
    const t = (v instanceof Date) ? v.getTime() : Date.parse(String(v || ''));
    if (!isNaN(t) && (newest === null || t > newest)) newest = t;
  }
  if (newest === null) { out.message = 'No readable dates in the Data Drop.'; return out; }

  const d = new Date(newest);
  out.lastDate = d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2);
  const today = new Date(); today.setHours(0,0,0,0);
  out.ageDays = Math.round((today.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (out.ageDays > DATA_DROP_MAX_AGE_DAYS) {
    out.message = 'The Data Drop has not updated since ' + out.lastDate + ' (' + out.ageDays +
                  ' days ago). UPMs are no longer being refreshed from current production.';
    return out;
  }
  out.ok = true;
  return out;
}

// Cori, 2026-10-02: "I need for it to refresh on its own once a week."
//
// The time-based trigger is the intended mechanism and it has not produced a run
// since 2026-09-03 — four Sundays. Reporting that over and over is not the job;
// refreshing the UPMs is. So the weekly update no longer depends on Apps Script
// firing: if the last recorded run is a week old, the next admin to open Sequins
// runs it. The trigger stays as the normal path and this is the backstop.
//
// Under a lock, because two admins opening the app together would otherwise both
// read the Data Drop and both write. tryLock rather than waitLock: if another
// run already has it, this page load has nothing to add and should not sit
// waiting on 12,000 rows.
function catchUpUpmIfDue_() {
  let last = null;
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty(UPM_AUTO_KEY) || 'null'); } catch (e) {}
  const lastAt = (last && last.at) ? new Date(last.at).getTime() : 0;
  const ageDays = (Date.now() - lastAt) / 86400000;
  if (isFinite(ageDays) && ageDays < 7) return { ran: false, ageDays: ageDays };
  const lock = LockService.getScriptLock();
  let got = false;
  try { got = lock.tryLock(1000); } catch (e) { got = false; }
  if (!got) return { ran: false, busy: true };
  try {
    const r = applyObservedUpm_(OBSERVED_UPM_DAYS, 'weekly catch-up');
    Logger.log('catchUpUpmIfDue_: ran after ' + Math.round(ageDays) + ' days — ' + r.message);
    return { ran: true, changed: r.changed, message: r.message, ok: r.ok };
  } catch (e) {
    Logger.log('catchUpUpmIfDue_ failed: ' + e.message);
    return { ran: false, error: e.message };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// Live health AND how the last run went — a job that failed on Sunday is exactly
// as invisible as a feed that stopped.
function getUpmAutoStatus() {
  const user = getCurrentUser();
  if (!user.isAdmin) return { admin: false };
  let last = null;
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty(UPM_AUTO_KEY) || 'null'); } catch (e) {}
  // Ensuring it here means an admin opening Sequins is enough to heal it.
  const trig = ensureWeeklyUpmTrigger_();
  // ...and if the trigger is not actually firing, do the work anyway.
  const caught = catchUpUpmIfDue_();
  if (caught.ran) {
    try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty(UPM_AUTO_KEY) || 'null'); } catch (e) {}
  }
  return { admin: true, health: dataDropHealth(), last: last, caughtUp: caught,
           weeklyOn: trig.ok, triggerError: trig.ok ? '' : trig.error };
}

// Internal so the trigger can run without a user session. actor is recorded
// either way, so the audit log tells a person apart from the weekly job.
function applyObservedUpm_(days, actor) {
  const health = dataDropHealth();
  const stamp = { at: new Date().toISOString(), actor: actor, ok: false, changed: 0, checked: 0, message: '' };
  if (!health.ok) {
    // Refuse rather than write an average built on a feed already known to be bad.
    stamp.message = 'Skipped — ' + health.message;
    PropertiesService.getScriptProperties().setProperty(UPM_AUTO_KEY, JSON.stringify(stamp));
    Logger.log('applyObservedUpm_: ' + stamp.message);
    return { ok: false, changed: 0, checked: 0, message: stamp.message, health: health };
  }

  const obs = fetchObservedUpm(days);
  const lib = getSection_(STATE_KEYS.skuLibrary) || {};
  const libByNorm = {};
  Object.keys(lib).forEach(function(k) { libByNorm[normalizeSku_(k)] = k; });

  const changes = [];
  Object.keys(obs.skus).forEach(function(k) {
    const key = lib[k] ? k : libByNorm[normalizeSku_(k)];
    if (!key) return;
    const m = lib[key];
    if (!m || m.active === false || m.pending) return;
    if (NON_ASSEMBLY_PACKAGE_RE.test(String(m.packageType || '').trim())) return;
    const before = parseFloat(m.upm), raw = obs.skus[k].upm;
    if (!isFinite(raw) || raw <= 0) return;
    // Store the figure to a tenth, and compare against THAT.
    //
    // This used to compare Math.round(before*10) with Math.round(after*10) and
    // then store `after` raw. So a library value of 16.31309524 against a
    // measured 16.3 looked identical, the row was skipped, and the eleven
    // decimal places stayed. Only SKUs whose measurement had moved by a tenth
    // or more were ever tidied, which is why re-applying appeared to do nothing
    // to the long values.
    const after = Math.round(raw * 10) / 10;
    if (isFinite(before) && before === after) return;
    m.upm = after;
    changes.push([new Date().toISOString(), actor, key, isFinite(before) ? before : '', after,
                  obs.skus[k].runs, obs.skus[k].dayCount, obs.window]);
  });

  if (changes.length) {
    setSection_(STATE_KEYS.skuLibrary, lib);
    mirrorConfigSafely_('sku', lib, actor);
    // Append-only history, so a week that moved something the wrong way can be
    // found and reversed rather than merely noticed.
    const tab = runSheetTab_('UPM Updates', UPM_UPDATE_HEADER);
    tab.getRange(tab.getLastRow() + 1, 1, changes.length, UPM_UPDATE_HEADER.length).setValues(changes);
  }

  stamp.ok = true; stamp.changed = changes.length; stamp.checked = Object.keys(obs.skus).length;
  stamp.message = changes.length + ' UPM(s) updated from ' + obs.used + ' runs over ' + obs.window + ' days.';
  PropertiesService.getScriptProperties().setProperty(UPM_AUTO_KEY, JSON.stringify(stamp));
  writeAuditLog_(actor, 'apply_observed_upm', '', '', stamp.message);
  Logger.log('applyObservedUpm_: ' + stamp.message);
  return { ok: true, changed: changes.length, checked: stamp.checked, message: stamp.message, health: health };
}

// ─── DATA DROP ANALYSIS (v0.4.122) ──────────────────────────────────────────
// One read, several questions. The drop is ~10,900 rows and getValues on it is
// the expensive part, so the parse happens once and each analysis consumes the
// same array. Doing otherwise meant reading the sheet twice in a single call.
const CAPPER_LINE = 'LINE-6';

function readDataDropRuns_() {
  const sheet = SpreadsheetApp.openById(DATA_DROP_SHEET_ID).getSheetByName(DATA_DROP_TAB);
  if (!sheet) throw new Error('Tab "' + DATA_DROP_TAB + '" not found.');
  const lastRow = sheet.getLastRow(), lastCol = Math.min(sheet.getLastColumn(), 40);
  if (lastRow < 2) return [];

  const all = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const head = all[0].map(function(h) { return String(h || '').trim(); });
  const iDate = head.indexOf('Date'), iLine = head.indexOf('Line'), iSku = head.indexOf('Item Sku'),
        iStart = head.indexOf('Second of Chicago Start Time'), iEnd = head.indexOf('Second of Chicago End Time'),
        iUnits = head.indexOf('Units Produced'), iFlag = head.indexOf('Units per Minute Flag'),
        iPop = head.indexOf('Line Population');
  if (iSku < 0 || iStart < 0 || iEnd < 0 || iUnits < 0 || iDate < 0) throw new Error('Data Drop columns moved.');

  const asTime = function(v) {
    if (v instanceof Date) return v.getTime();
    const t = Date.parse(String(v || '')); return isNaN(t) ? null : t;
  };

  const runs = [];
  for (let r = 1; r < all.length; r++) {
    const row = all[r];
    const sku = String(row[iSku] || '').trim().toUpperCase();
    if (!sku) continue;
    if (iFlag >= 0 && /^y$/i.test(String(row[iFlag] || '').trim())) continue;   // flagged as anomalous
    const d = asTime(row[iDate]); if (d === null) continue;
    const units = parseFloat(String(row[iUnits] || '').replace(/,/g, ''));
    const a = asTime(row[iStart]), b = asTime(row[iEnd]);
    if (a === null || b === null || !isFinite(units) || units <= 0) continue;
    let mins = (b - a) / 60000;
    if (mins < 0) mins += 1440;
    if (!(mins > 0) || mins > 720) continue;
    const pop = iPop >= 0 ? parseFloat(String(row[iPop] || '').replace(/,/g, '')) : NaN;
    runs.push({ d: d, sku: sku, line: String(row[iLine] || '').trim().toUpperCase(),
                units: units, mins: mins, pop: isFinite(pop) && pop > 0 ? pop : 0 });
  }
  return runs;
}

function bucket_() { return { u: 0, m: 0, pm: 0, days: {} }; }
function addRun_(b, r) {
  b.u += r.units; b.m += r.mins; if (r.pop) b.pm += r.pop * r.mins;
  const dt = new Date(r.d);
  b.days[dt.getFullYear() + '-' + dt.getMonth() + '-' + dt.getDate()] = true;
}
function finish_(b) {
  const dc = Object.keys(b.days).length;
  if (!(b.m > 0) || !dc) return null;
  return { upm: Math.round(b.u / b.m * 10) / 10,
           uplh: b.pm > 0 ? Math.round(b.u / (b.pm / 60)) : null,
           days: dc,
           // Units per week from production DAYS, not calendar weeks: a SKU running
           // three days a week and one running seven are not comparable on
           // calendar time.
           perWeek: Math.round(b.u * 7 / dc) };
}

// A quarter against the previous quarter: the last 90 days versus the 90 before
// them. `days` is the length of ONE quarter, so the span read is twice that.
function upmHalvesFrom_(runs, window) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = today.getTime() - 2 * window * 86400000;
  const mid   = today.getTime() - window * 86400000;
  const out = {};
  runs.forEach(function(r) {
    if (r.d < start) return;
    const half = (r.d < mid) ? 'early' : 'late';
    if (!out[r.sku]) out[r.sku] = { early: bucket_(), late: bucket_() };
    addRun_(out[r.sku][half], r);
  });
  const skus = {};
  Object.keys(out).forEach(function(k) {
    skus[k] = { early: finish_(out[k].early), late: finish_(out[k].late) };
  });
  return skus;
}

// Capper recipes, last 90 days, as they are. Cori: "this isn't making any sense.
// Let's reboot this and just report last 90 days of capper recipes data instead."
//
// The before/after version is gone rather than patched. It rested on a move date
// INFERRED from the first run on LINE-6, and the Data Drop cannot confirm that —
// it records which line ran, not whether the capper was running on it. Two
// rounds of fixes made the arithmetic right and left the foundation guessed,
// which is the wrong thing to keep polishing.
//
// This reports measurements instead: what each capper recipe actually did over
// the window. Nothing here depends on knowing when anything moved.
function capperLast90From_(runs, window) {
  const lib = getSection_(STATE_KEYS.skuLibrary) || {};
  const libByNorm = {};
  Object.keys(lib).forEach(function(k) { libByNorm[normalizeSku_(k)] = k; });
  const isCapperSku = function(sku) {
    let m = lib[sku];
    if (!m) { const alt = libByNorm[normalizeSku_(sku)]; if (alt) m = lib[alt]; }
    return !!(m && m.capper);
  };

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = today.getTime() - window * 86400000;

  const out = {};
  runs.forEach(function(r) {
    if (r.d < start) return;
    if (!isCapperSku(r.sku)) return;
    if (!out[r.sku]) out[r.sku] = { onLine6: bucket_(), offLine6: bucket_() };
    const o = out[r.sku];
    if (r.line === CAPPER_LINE) addRun_(o.onLine6, r);
    else addRun_(o.offLine6, r);
  });

  const rows = [];
  Object.keys(out).sort().forEach(function(k) {
    const o = out[k];
    const on = finish_(o.onLine6), off = finish_(o.offLine6);
    if (!on && !off) return;
    rows.push({ sku: k,
                // LINE-6, not 'the capper'. Cori, twice: "just because it runs on
                // line 6 doesn't mean the capper ran". The drop records the line and
                // nothing about whether the machine was in use, so the field names
                // say line. A share-of-runs-on-the-capper figure was the same claim
                // in percentage form and is gone.
                l6Upm:    on  ? on.upm  : null,  l6Uplh:    on  ? on.uplh  : null,  l6Days:    on  ? on.days  : 0,
                otherUpm: off ? off.upm : null,  otherUplh: off ? off.uplh : null,  otherDays: off ? off.days : 0,
                perWeek: (on ? on.perWeek : 0) + (off ? off.perWeek : 0) });
  });
  return rows;
}

function getUpmMovers(days) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  const w = Number(days) > 0 ? Number(days) : OBSERVED_UPM_DAYS;
  const runs = readDataDropRuns_();

  const halves = upmHalvesFrom_(runs, w);
  const moved = [];
  Object.keys(halves).forEach(function(k) {
    const a = halves[k].early, b = halves[k].late;
    if (!a || !b || !(a.upm > 0)) return;
    // Volume rides along because it is usually the explanation. A rate that fell
    // because the runs got shorter is not a line that got slower.
    moved.push({ sku: k, from: a.upm, to: b.upm, pct: Math.round((b.upm - a.upm) / a.upm * 100),
                 fromWk: a.perWeek, toWk: b.perWeek, fromDays: a.days, toDays: b.days,
                 fromUplh: a.uplh, toUplh: b.uplh });
  });
  moved.sort(function(x, y) { return y.pct - x.pct; });

  const capper = capperLast90From_(runs, w);
  return { window: w, compared: moved.length,
           up: moved.filter(function(m) { return m.pct > 0; }).slice(0, 5),
           down: moved.filter(function(m) { return m.pct < 0; }).reverse().slice(0, 5),
           capper: capper, capperCount: capper.length,
           note: moved.length ? '' : 'Not enough production in both quarters to compare.' };
}
function applyObservedUpm(days) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  return applyObservedUpm_(days || OBSERVED_UPM_DAYS, user.email);
}

// Trigger entry point. Trivial on purpose — everything it needs in order to
// refuse lives inside applyObservedUpm_.
function weeklyUpmUpdate() {
  assertAdminOrScheduled_();
  applyObservedUpm_(OBSERVED_UPM_DAYS, 'weekly trigger');
}

// v0.4.115: no switch. Cori: "I don't really want to turn it on and off tho -
// can we just make it run by itself without a check box?" So the trigger installs
// itself and re-installs itself if it ever goes missing.
//
// The checkbox never worked anyway, and the reason is worth recording: creating a
// trigger needs the script.scriptapp OAuth scope, which was NOT in appsscript.json
// — this project's other triggers were all installed by hand from the Apps Script
// editor, where that permission is granted interactively. From the web app the
// call simply failed, and getUpmAutoStatus swallowed it and reported 'off', so
// the box unticked itself every time. The scope is in the manifest now.
//
// Idempotent and quiet: called on every admin load, creates nothing if a trigger
// is already there, and never throws into the caller — a missing permission must
// not take the health banner down with it.
function ensureWeeklyUpmTrigger_() {
  try {
    const has = ScriptApp.getProjectTriggers().some(function(t) {
      return t.getHandlerFunction() === 'weeklyUpmUpdate';
    });
    if (has) return { ok: true, installed: false };
    // Sunday early morning: the week's production has landed, and nobody has yet
    // opened the app on Monday to plan against it.
    ScriptApp.newTrigger('weeklyUpmUpdate').timeBased()
      .onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(4).create();
    Logger.log('ensureWeeklyUpmTrigger_: installed the weekly UPM trigger.');
    return { ok: true, installed: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * Pulls SKU attributes for a given list of SKU names directly from the
 * three source sheets that the old Seq Input formulas referenced:
 *   - Master Document (UPM, Optimal HC)
 *   - Full Menu Summary (Package, Allergens, Menu Category)
 *   - Processing Complexity (90 Day Duration/Unit)
 * Returns a map keyed by SKU name (uppercased) -> attributes.
 * SKUs not found in these sources are flagged, not guessed.
 */
// Food and packaging per unit, summed from the Recipe Master ingredient lines.
// See the constants above for the E / P / L rule. Returns { costs, day, n }.
function recipeMasterCosts_(wantedKeys) {
  const rm = SpreadsheetApp.openById(PLANNER_SHEET_ID).getSheetByName(RECIPE_MASTER_TAB);
  if (!rm) throw new Error('Tab "' + RECIPE_MASTER_TAB + '" not found in the Production Planner');
  const lastRow = rm.getLastRow();
  if (lastRow < 2) return { costs: {}, day: '', n: 0 };

  const n     = lastRow - 1;
  const ids   = rm.getRange(2, RECIPE_SKU_COL, n, 2).getValues();  // C:D
  const cells = rm.getRange(2, RECIPE_COST_COL, n, 1).getValues(); // DL
  // Which production day this explosion is for, so the number carries its date.
  const day   = String(rm.getRange(2, 1).getDisplayValue() || '').trim();

  const food = {}, pkg = {}, seen = {};
  ids.forEach((row, i) => {
    const name = String(row[0] || '').trim();
    if (!name) return;
    const key = normalizeSku_(name);
    if (wantedKeys && !wantedKeys.has(key)) return;
    // The SKU counts as priced the moment it appears, even on a line carrying
    // no cost — a sub-recipe row reads $0.0000 and is not a gap.
    seen[key] = true;
    const item = String(row[1] || '').trim().toUpperCase().charAt(0);
    const cost = parseFloat(String(cells[i][0]).replace(/[$,\s]/g, ''));
    if (!isFinite(cost) || !item) return;
    if (item === 'E') food[key] = (food[key] || 0) + cost;
    else if (item === 'P' || item === 'L') pkg[key] = (pkg[key] || 0) + cost;
  });

  const costs = {};
  Object.keys(seen).forEach(key => {
    costs[key] = {
      food: Math.round((food[key] || 0) * 10000) / 10000,
      pkg:  Math.round((pkg[key]  || 0) * 10000) / 10000
    };
  });

  // Sale price, from the tab that keeps one row per SKU. A SKU with no row keeps
  // no pv at all rather than a zero — zero would read as 'we sell it for nothing'
  // and quietly make cutting it look free.
  try {
    const pc = SpreadsheetApp.openById(PLANNER_SHEET_ID).getSheetByName(PLANNER_COST_TAB);
    if (pc) {
      const pLast = pc.getLastRow();
      if (pLast > 1) {
        const prows = pc.getRange(2, PCOST_NAME_COL, pLast - 1, PCOST_PV_COL - PCOST_NAME_COL + 1).getValues();
        let nPv = 0;
        prows.forEach(row => {
          const nm = String(row[0] || '').trim();
          if (!nm) return;
          const key = normalizeSku_(nm);
          if (wantedKeys && !wantedKeys.has(key)) return;
          const pv = parseFloat(String(row[PCOST_PV_COL - PCOST_NAME_COL]).replace(/[$,\s]/g, ''));
          if (!isFinite(pv) || pv <= 0) return;
          if (!costs[key]) costs[key] = { food: 0, pkg: 0 };
          costs[key].pv = Math.round(pv * 100) / 100;
          nPv++;
        });
        Logger.log('plannerCosts_: ' + nPv + ' SKU(s) carry a sale price');
      }
    }
  } catch(e) { Logger.log('Sale price fetch failed: ' + e.message); }
  Logger.log('recipeMasterCosts_: priced ' + Object.keys(costs).length + ' SKU(s) from ' + (day || 'an undated tab'));
  return { costs: costs, day: day, n: Object.keys(costs).length };
}

// Refreshes the stored food and packaging costs. Reads every SKU the Recipe
// Master lists — no wanted-key filter — so a SKU added to the library later is
// already priced rather than waiting for the next night.
//
// Writes its own section and NOTHING else. It deliberately does not touch the
// SKU Library: a nightly job that rewrites that store is how CAESAR_PASTA_BOWL
// disappeared on 2026-10-02, and no automatic job should be able to do that
// again. Cost is a copy of the Planner's number, so it has its own home.
function syncFpCosts_() {
  const fp = recipeMasterCosts_(null);
  const payload = { v: FP_COST_VERSION, costs: fp.costs, day: fp.day, at: new Date().toISOString(), n: fp.n };
  setSection_(STATE_KEYS.fpCosts, payload);
  return { skus: fp.n, day: fp.day };
}

// Nightly at 2am, per Cori 2026-10-21 — reading the Planner on every click was
// too slow to sit behind a button she presses while someone is waiting. The
// numbers only change when the Planner is rebuilt, so once a night is plenty.
function fpCostSyncTrigger() {
  assertAdminOrScheduled_();
  try { Logger.log('fpCostSyncTrigger: ' + JSON.stringify(syncFpCosts_())); }
  catch(e) { Logger.log('fpCostSyncTrigger failed: ' + e.message); }
}

// Run ONCE from the editor. Idempotent — checks first, so it cannot duplicate.
function installFpCostTrigger() {
  // Editor-run. getCurrentUser() throws there without the userinfo.email scope,
  // which is what broke the first attempt on 2026-10-21.
  assertAdminOrScheduled_();
  const existing = ScriptApp.getProjectTriggers().filter(function(t) {
    return t.getHandlerFunction() === 'fpCostSyncTrigger';
  });
  if (existing.length) {
    Logger.log('fpCostSyncTrigger already installed (' + existing.length + ') — no action taken.');
    return;
  }
  ScriptApp.newTrigger('fpCostSyncTrigger').timeBased().everyDays(1).atHour(2).create();
  Logger.log('Installed daily fpCostSyncTrigger (~2am script timezone).');
}

// Fills the store immediately, so the cut table is fast before 2am ever runs.
function runFpCostSyncNow() {
  assertAdminOrScheduled_();
  const res = syncFpCosts_();
  Logger.log('runFpCostSyncNow: ' + JSON.stringify(res));
  return res;
}

// The FALLBACK path, for a session that opens before the nightly sync has ever
// run. The cut table uses STATE.fpCosts when it is there and only calls this
// when it is not — reading the Planner live costs several seconds, which is too
// long to sit behind a button someone presses with a colleague waiting.
//
// Read-only and stores nothing. The client holds the result for the session.
// Reads the Planner AND saves what it read, so this is the last slow click
// rather than every click until 2am. v0.4.188 only read, which meant a store
// written before the current shape stayed stale all day and the fallback fired
// every single time — the same annoyance it was meant to end.
//
// Writing here is not background work: it happens because someone asked for the
// cut table, and it writes exactly what the nightly job writes, to the section
// that job owns. Nothing of anyone's is touched.
function fetchFpCosts(skuNames) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules && !user.isPlanner && !user.isSandboxUser) throw new Error('Not authorized');
  const stored = getSection_(STATE_KEYS.fpCosts);
  if (stored && stored.costs && (stored.v || 0) >= FP_COST_VERSION) return stored;
  // Stale or missing — refresh the whole set, not just the SKUs asked for, so
  // the next caller finds a complete store rather than another partial one.
  syncFpCosts_();
  return getSection_(STATE_KEYS.fpCosts);
}

function fetchSkuAttributesFor(skuNames) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');

  const wantedKeys = new Set(skuNames.map(s => normalizeSku_(s)));
  const result = {};
  const notFound = new Set(skuNames.map(s => s.toUpperCase()));

  // 1. Master Document — UPM (col J) + Optimal HC (col H), keyed by col G
  try {
    const mdSheet = SpreadsheetApp.openById(MASTER_DOC_SHEET_ID).getSheetByName(MASTER_DOC_TAB);
    if (mdSheet) {
      const lastRow = mdSheet.getLastRow();
      const data = mdSheet.getRange(1, 7, lastRow, 4).getValues(); // cols G:J
      data.forEach(row => {
        const name = String(row[0] || '').trim();
        if (!name) return;
        const key = normalizeSku_(name);
        if (!wantedKeys.has(key)) return;
        const hc  = parseFloat(row[1]); // col H
        const upm = parseFloat(row[3]); // col J
        if (!result[key]) result[key] = {};
        if (isFinite(hc))  result[key].optimalHC = hc;
        if (isFinite(upm)) result[key].upm = upm;
      });
    }
  } catch(e) { Logger.log('Master Document fetch failed: ' + e.message); }

  // 2. Full Menu Summary — Category (col B), Package (col L), Allergens (col M), keyed by col C
  try {
    const mlSheet = SpreadsheetApp.openById(MENU_LIBRARY_SHEET_ID).getSheetByName(MENU_LIBRARY_TAB);
    if (mlSheet) {
      const lastRow = mlSheet.getLastRow();
      const data = mlSheet.getRange(2, 2, lastRow - 1, 16).getValues(); // cols B:Q starting row 2
      data.forEach(row => {
        const name = String(row[1] || '').trim(); // col C = index 1 (0=B,1=C)
        if (!name) return;
        const key = normalizeSku_(name);
        if (!wantedKeys.has(key)) return;
        const category  = String(row[0] || '').trim();  // col B = index 0
        const packageTy = String(row[10] || '').trim();  // col L = index 10
        const allergens = String(row[11] || '').trim();  // col M = index 11
        if (!result[key]) result[key] = {};
        if (category)  result[key].category    = category;
        if (packageTy)  result[key].packageType = packageTy;
        if (allergens)  result[key].allergens   = allergens;
      });
    }
  } catch(e) { Logger.log('Menu Library fetch failed: ' + e.message); }

  // 3. Processing Complexity — 90 Day Duration/Unit (col E), keyed by col B
  try {
    const pcSheet = SpreadsheetApp.openById(PROCESSING_SHEET_ID).getSheetByName(PROCESSING_TAB);
    if (pcSheet) {
      const lastRow = pcSheet.getLastRow();
      const data = pcSheet.getRange(2, 2, lastRow - 1, 4).getValues(); // cols B:E starting row 2
      data.forEach(row => {
        const name = String(row[0] || '').trim(); // col B = index 0
        if (!name) return;
        const key = normalizeSku_(name);
        if (!wantedKeys.has(key)) return;
        const dur90 = parseFloat(row[3]); // col E = index 3
        if (!result[key]) result[key] = {};
        if (isFinite(dur90)) result[key].duration90Day = dur90;
      });
    }
  } catch(e) { Logger.log('Processing Complexity fetch failed: ' + e.message); }

  // 4. Recipe Master — food and packaging cost per unit.
  try {
    const fp = recipeMasterCosts_(wantedKeys);
    Object.keys(fp.costs).forEach(key => {
      if (!result[key]) result[key] = {};
      result[key].foodCost  = fp.costs[key].food;
      result[key].pkgCost   = fp.costs[key].pkg;
      if (fp.day) result[key].fpCostDay = fp.day;
    });
  } catch(e) { Logger.log('Recipe Master fetch failed: ' + e.message); }

  // Mark which originally-requested SKUs found nothing at all
  Object.keys(result).forEach(key => {
    // crude reverse-match: if we found anything for this key, clear it from notFound
    skuNames.forEach(orig => {
      if (normalizeSku_(orig) === key) notFound.delete(orig.toUpperCase());
    });
  });

  return { attributes: result, notFound: Array.from(notFound) };
}

function normalizeSku_(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}


// ─── RUN SHEET ACTUALS (v0.4.59) ─────────────────────────────────────────────
/**
 * Where the floor's entries land. Two tabs in the plan archive, alongside
 * Published Plans, because that spreadsheet is already the fact table for the
 * Snowflake/Hex planned-vs-actual work and actuals belong next to the plan
 * they're measured against.
 *
 *   Run Sheet Actuals — one row per SKU, per line, per day.
 *   Run Sheet Shift   — one row per line, per day (who ran it, held-over totes).
 *
 * Both carry the PLANNED figures next to the actual ones. That's deliberate
 * denormalization: the plan can be republished under a day, and an actual that
 * only stored "1,125 units" would silently start being measured against a
 * different plan. Freezing the planned value on the row makes the variance a
 * subtraction between two columns rather than a join back to a moving target.
 *
 * Upsert, not append. A line lead editing a start time six times over a shift
 * should leave one row, not six. The natural keys are Date+Line+SKU and
 * Date+Line respectively.
 *
 * Nothing here deletes. Clearing a field on the tablet writes an empty cell and
 * the row stays — a blank is a fact about what was recorded, and reclaiming the
 * row would destroy the rest of it.
 */
const RUN_ACTUALS_HEADER = ['UpdatedAt','UpdatedBy','Week','Day','Date','Room','Line','LineLabel','SeqPos','SKU',
                            'PlannedUnits','PlannedFullTotes','PlannedPartialUnits','LabelVersion',
                            'ActualStart','ActualEnd','ActualPeople','ActualUnits',
                            'ActualFullTotes','ActualPartialUnits',
                            // v0.4.108. Appended rather than filed with the other Planned
                            // columns on purpose: inserting mid-header would shift every
                            // column of any row already written. Order is cosmetic, an
                            // off-by-one in a floor record is not.
                            'PlannedPeople',
                            // v0.4.128. Appended, like PlannedPeople, so an existing
                            // tab keeps every column where it already was.
                            'CapperRunning'];
const RUN_SHIFT_HEADER   = ['UpdatedAt','UpdatedBy','Week','Day','Date','Room','Line','LineLabel','LineLeadName','HeldOverTotes'];

function runSheetTab_(name, header) {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.setFrozenRows(1);
    Logger.log('runSheetTab_: created "' + name + '".');
    return sheet;
  }
  // v0.4.108: a tab created before a column was added still carries the old,
  // narrower header, and runSheetUpsert_ reads and writes header.length columns
  // — so it would throw the moment the header grew. Widen and restamp row 1.
  // EXTEND ONLY: columns are appended, never reordered, so existing data keeps
  // its positions and no cell is rewritten.
  if (sheet.getMaxColumns() < header.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), header.length - sheet.getMaxColumns());
  }
  const cur = sheet.getRange(1, 1, 1, header.length).getValues()[0];
  const same = header.every(function(h, i) { return String(cur[i] || '') === h; });
  if (!same) {
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    Logger.log('runSheetTab_: header on "' + name + '" widened to ' + header.length + ' columns.');
  }
  return sheet;
}

// Shared upsert. keyCols are 0-based indices whose combined value identifies a
// row. Writes are batched — one setValues per changed row, one appendRow-free
// block write for new rows — per the no-setValue house rule.
function runSheetUpsert_(sheet, header, rows, keyCols) {
  if (!rows.length) return { updated: 0, added: 0 };
  const lastRow = sheet.getLastRow();
  const existing = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, header.length).getValues() : [];
  const index = {};
  existing.forEach(function(r, i) {
    index[keyCols.map(function(c) { return String(r[c] || '').trim().toUpperCase(); }).join('\u0001')] = i;
  });

  const appends = [];
  let updated = 0;
  rows.forEach(function(row) {
    const key = keyCols.map(function(c) { return String(row[c] || '').trim().toUpperCase(); }).join('\u0001');
    if (index.hasOwnProperty(key)) {
      sheet.getRange(index[key] + 2, 1, 1, header.length).setValues([row]);
      updated++;
    } else {
      appends.push(row);
      index[key] = existing.length + appends.length - 1;
    }
  });
  if (appends.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, appends.length, header.length).setValues(appends);
  }
  return { updated: updated, added: appends.length };
}

/**
 * Called from My Line. payload:
 *   { week, day, date, room, line, lineLabel, leadName, heldOverTotes,
 *     rows:[{ seqPos, sku, plannedUnits, plannedFullTotes, plannedPartialUnits,
 *              labelVersion, start, end, people, units }] }
 *
 * Floor viewers and admins only. A planner with no floor role has no business
 * recording what a line actually did.
 */
function saveRunSheetActuals(payload) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isFloorViewer) throw new Error('Not authorized');
  if (!payload || !payload.date || !payload.line) throw new Error('Missing date or line');

  const now  = new Date().toISOString();
  const week = payload.week || '';
  const day  = payload.day || '';
  const date = String(payload.date);
  const line = String(payload.line);
  const room = payload.room || '';
  const lbl  = payload.lineLabel || line;

  const shiftRow = [now, user.email, week, day, date, room, line, lbl,
                    payload.leadName || '', payload.heldOverTotes || ''];
  runSheetUpsert_(runSheetTab_(RUN_SHIFT_TAB, RUN_SHIFT_HEADER), RUN_SHIFT_HEADER, [shiftRow], [4, 6]);

  const rows = (payload.rows || []).map(function(r) {
    return [now, user.email, week, day, date, room, line, lbl,
            r.seqPos || '', String(r.sku || ''),
            r.plannedUnits || '', r.plannedFullTotes === null || r.plannedFullTotes === undefined ? '' : r.plannedFullTotes,
            r.plannedPartialUnits === null || r.plannedPartialUnits === undefined ? '' : r.plannedPartialUnits,
            r.labelVersion || '',
            r.start || '', r.end || '', r.people || '', r.units || '',
            '', '',   // ActualFullTotes / ActualPartialUnits — reserved, see header
            r.plannedPeople === undefined || r.plannedPeople === null ? '' : r.plannedPeople,
            r.capperRunning || ''];
  });
  const res = rows.length
    ? runSheetUpsert_(runSheetTab_(RUN_ACTUALS_TAB, RUN_ACTUALS_HEADER), RUN_ACTUALS_HEADER, rows, [4, 6, 9])
    : { updated: 0, added: 0 };

  Logger.log('saveRunSheetActuals: ' + date + ' ' + line + ' — ' + res.updated + ' updated, ' + res.added + ' added, by ' + user.email);
  return { ok: true, updated: res.updated, added: res.added, savedAt: now };
}

/** Reads back what's already recorded, so a tablet reopened mid-shift shows it. */
function getRunSheetActuals(date, line) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isFloorViewer) throw new Error('Not authorized');
  const out = { rows: {}, leadName: '', heldOverTotes: '' };
  const d = String(date || '').trim().toUpperCase(), l = String(line || '').trim().toUpperCase();
  if (!d || !l) return out;

  const sh = runSheetTab_(RUN_SHIFT_TAB, RUN_SHIFT_HEADER);
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, RUN_SHIFT_HEADER.length).getValues().forEach(function(r) {
      if (String(r[4]).trim().toUpperCase() === d && String(r[6]).trim().toUpperCase() === l) {
        out.leadName = r[8] || ''; out.heldOverTotes = r[9] === 0 ? '0' : (r[9] || '');
      }
    });
  }
  const sa = runSheetTab_(RUN_ACTUALS_TAB, RUN_ACTUALS_HEADER);
  if (sa.getLastRow() > 1) {
    sa.getRange(2, 1, sa.getLastRow() - 1, RUN_ACTUALS_HEADER.length).getValues().forEach(function(r) {
      if (String(r[4]).trim().toUpperCase() !== d || String(r[6]).trim().toUpperCase() !== l) return;
      out.rows[String(r[9]).toUpperCase()] = {
        start: r[14] || '', end: r[15] || '',
        people: r[16] === 0 ? '0' : (r[16] || ''), units: r[17] === 0 ? '0' : (r[17] || '')
      };
    });
  }
  return out;
}

function saveSkuLibrary(library) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  setSection_(STATE_KEYS.skuLibrary, library);
  const mirrorErr = mirrorConfigSafely_('sku', library, user.email);
  return { ok: true, mirror: mirrorErr };
}

// ─── UNITS PER TOTE (ported out of Assembly Sequencing 2.0) ──────────────────
/**
 * The tote count the floor reads off the legacy "New Assembly Run Sheet".
 * Ported here as data rather than fetched, because the 2.0 workbook is being
 * retired and the SKU Library is the tool's own source of truth for SKU facts.
 *
 * Tote size is per-SKU and cannot be derived from packageType — the same
 * package carries different counts (Wrap Box 28/32/54, 4oz Jar 140/162,
 * 16oz Jar 24/48, 32oz 12/18/23), which is exactly why it needs its own field.
 *
 * Lifted from that workbook's static "Pkging Types" tab (col A / col C) and
 * cross-checked against the 8/17 run sheet: every SKU running that day
 * reproduces its printed # Full Totes and # Units in Partial Tote exactly.
 */
const UNITS_PER_TOTE_SEED = {
  ALFREDO_CHIX_PROTEIN_BOWL:23, ALMOND_BUTTER_OATMEAL:48, APPLE_CINNAMON_OATS:48,
  APPLE_PECAN_CHICKEN_SALAD:23, APPLE_PECAN_SALAD:23, ASIAN_CHOPPED_SALAD:23,
  BACON_SANDWICH_BREAKFAST:54, BAJA_BOWL:48, BAJA_BOWL_042026:48, BAJA_CHICKEN_WRAP_202209:54,
  BBQ_CHIX_PROTEIN_BOWL:23, BBQ_RANCH_SALAD:23, BERRY_GRANOLA_YOGURT:48,
  BEYOND_BREAKFAST_BOWL:48, BILL_KIM_BOWL:48, BLACKENED_CHICKEN:140, BLUEBERRY_CHIA_OATS:48,
  BRAISED_CHICKEN_HEAT:24, BUFFALO_CHICKEN_SALAD:23, BUFFALO_MAC_HEAT:24,
  BURRATA_CAPRESE_SALAD:23, BURRITO_BOWL:48, BURRITO_BOWL_202501:48,
  BURRITO_CHIX_PROTEIN_BOWL:23, BUTTERNUT_FARRO_BOWL:48, CAPRESE_SALAD:23,
  CAPRESE_SALAD_202305:23, CAULI_SHAWARMA_SALAD:23, CHEDDAR_CHEESE:140, CHICKEN_BACON_SALAD:23,
  CHICKEN_CAESAR_SALAD:23, CHICKEN_CAPRESE_BOWL:24, CHICKEN_DUMPLING_HEAT:48,
  CHICKEN_MIXED_GREENS_SALAD:23, CHICKEN_SALAD_WRAP_TWO:32, CHICKEN_TIKKA_HEAT:48,
  CHILE_LIME_CAESAR_SALAD:23, CHILI_BRAISED_PORK:48, CHIMICHURRI_STEAK_BOWL_202601:23,
  CHIMICHURRI_STEAK_PROTEIN_BOWL:23, CHIPOTLE_TURKEY_SANDWICH_202501:36,
  CHIPOTLE_TURKEY_SANDWICH_FULL:32, CHIPS_GUAC:28, CHIX_BREAKFAST_BOWL:48,
  CHIX_CLUB_SANDWICH:36, CHOCOLATE_CHIA_PUDDING:48, CHOCOLATE_CHIA_PUDDING_072023:48,
  CHOCOLATE_PRETZELS:140, CHOCOLATE_TRAIL_MIX:140, CHOCOLATE_TRAIL_MIX_BIG:48,
  CLASSIC_CHIX_SALAD_BOWL:48, COOKIE_DOUGH_BITES:140, COOKIE_DOUGH_BITES_BIG:48,
  COSTCO_APPLE_PECAN_SALAD:12, COSTCO_BAJA_BOWL:12, COSTCO_BERRY_YOGURT_1OF2:36,
  COSTCO_CAPRESE_PASTA_BOWL:12, COSTCO_CAPRESE_SALAD:12, COSTCO_DILL_PICKLE_SALAD:12,
  COSTCO_GREEN_GODDESS_SALAD:12, COSTCO_HARVEST_GRAIN_BOWL:12, COSTCO_MEDITERRANEAN_SALAD:18,
  COSTCO_MEDITERRANEAN_SALAD_1OF2:18, COSTCO_MEX_STREET_CORN_SALAD:12,
  COSTCO_NORTH_NAPA_SALAD:12, COSTCO_PINEAPPLE_CHIA_1OF2:36, COSTCO_SOUTHWEST_SALAD:12,
  COSTCO_SW_RANCH_SALAD:12, COSTCO_TRUFFLE_COUSCOUS:12, COSTCO_USDA_CHIX_CAESAR_SALAD:12,
  COSTCO_USDA_SW_CHILI_CHIX_SALAD:18, CPK_BBQ_SALAD:23, CRUNCHY_THAI_BOWL:48,
  DILL_PICKLE_SALAD:23, ELIS_CHEESECAKE_CUP:140, ELOTE_SALAD:23, ELOTE_SALAD_202201:23,
  ENCHILADA_ROJA_BOWL:48, ENCHILADA_ROJA_HEAT:24, FAJITA_GROATS_BOWL:48, FALAFEL_BITES:140,
  FALAFEL_BOWL:48, FRUIT_CUP:48, FUJI_APPLE_CHIX_SALAD:23, GREEK_SALAD_202510:23,
  GREEK_SALAD_NEW:23, GREEN_GODDESS_SALAD:23, GRILLED_CHICKEN:140, GRILLED_CHICKEN_BIG:48,
  GRILLED_CHIX_VEG_BOWL:48, HAM_SANDWICH:36, HAM_SANDWICH_RETAIL:27, HARD_BOILED_EGGS:162,
  HARVEST_GRAIN_BOWL:24, HARVEST_SALAD:23, HONG_KONG_BOWL:48, HP_GRILLED_CHIX_VEG_BOWL:23,
  HUEVOS_RANCHEROS_BOWL:48, ITALIAN_CHOPPED_SALAD:23, ITALIAN_CHOPPED_SALAD_202209:23,
  ITALIAN_WRAP:54, ITALIAN_WRAP_202502:54, KIMCHI_BOWL:48, LARGE_GRILLED_CHICKEN:79,
  MEDI_BOWL:48, MEDI_CHIX_PROTEIN_BOWL:23, MEXICAN_CAESAR_SALAD:23, NAPA_CHICKPEA_WRAP:54,
  NORTH_NAPA_SALAD:23, PECAN_PIE_BITES:140, PERSIAN_GODDESS_SALAD:23,
  PESTO_CHICKEN_SALAD_SANDWICH:36, PESTO_CHICKEN_SALAD_WRAP:54, PESTO_CHICKEN_WRAP:54,
  PESTO_CHIX_PROTEIN_BOWL_MOZZ:23, PESTO_CHIX_PROTEIN_BOWL_PARM:23, PESTO_PASTA_BOWL:48,
  PESTO_PASTA_SAMPLE:48, PESTO_TURKEY_WRAP:54, PINEAPPLE_CHIA_BIG:48,
  PINEAPPLE_CHIA_PUDDING:162, PROTEIN_CHIX_COBB_SALAD:23, PROTEIN_TURKEY_WRAP:54,
  SAUSAGE_BURRITO_BREAKFAST:54, SESAME_GINGER_CHOPPED_SALAD:23, SHAWARMA_CHIX_PROTEIN_BOWL:23,
  SIDE_SALAD:32, SMOKED_CHEDDAR_COBB:23, SNACK_BOX_CHARCUTERIE:36, SNACK_BOX_MEDITERRANEAN:36,
  SONOMA_SALAD:23, SONOMA_SALAD_VALUE:24, SOUTHWEST_CHIX_SALAD:23, SOUTHWEST_SALAD:23,
  STEAKHOUSE_CHOPPED_SALAD:23, STEAK_CUP:140, STEAK_SOUTHWEST_SALAD:23,
  STRAWBERRY_CREAM_CHIA:48, STRAWBERRY_SALAD:23, SW_CHIPOTLE_SALAD:23, SW_RANCH_VALUE:24,
  TACO_CHIX_PROTEIN_BOWL:23, THAI_CRUNCH_SALAD:23, THAI_NOODLE_BOWL:48, TRUFFLE_COUSCOUS:48,
  TRUFFLE_COUSCOUS_202201:24, TRUFFLE_COUSCOUS_202309:48, TURKEY_APPLE_WRAP:54,
  TURKEY_CLUB_SANDWICH:36, TURKEY_COBB_SALAD:23, TURKEY_COBB_SALAD_202501:23,
  TURKEY_HARVEST_BOWL:24, TURKEY_SANDWICH:36, TURKEY_SANDWICH_RETAIL:27,
  TURKEY_SANDWICH_VALUE:36, TUSCAN_ROTINI_SAUSAGE:48, TUSCN_CHIX_SANDWICH:36,
  USDA_BAJA_CHIC_WRAP:54, USDA_CAESAR_CHIC_SALAD:23, USDA_CHEF_SALAD_TURKEY:23,
  USDA_CHICKEN_BACON_SALAD:23, USDA_HP_TURKEY_WRAP:54, USDA_HUMMUS_PROTEIN_BOWL:23,
  USDA_ITALIAN_TURKEY_WRAP:54, USDA_PESTO_CHIX_PROTEIN_BOWL:23,
  USDA_PESTO_CHIX_PROTEIN_BOWL_042026:23, USDA_PESTO_CHIX_WRAP_052026:54,
  USDA_PESTO_TURKEY_WRAP:54, USDA_RANCH_BBQ_CHIC_SALAD:23, USDA_SANTA_FE_SALAD:23,
  USDA_SOUTHWESTERN_VALUE_SALAD:23, USDA_SW_CHILI_CHIX_SALAD:23,
  USDA_TACO_CHIX_PROTEIN_BOWL:23, USDA_TURKEY_APPLE_WRAP:54, USDA_TURKEY_COBB_SALAD:23,
  USDA_VALUE_CSR_CHIC:23, VEGGIE_TIKKA_HEAT:48, VEG_BREAKFAST_BOWL:48, VEG_COBB_SALAD:23,
  VEG_HUMMUS:48, WRAP_SHAWARMA_CHICKPEA:54
};

/**
 * One-time port. Writes unitsPerTote onto matching SKU Library entries.
 *
 * Fills blanks ONLY. A value already sitting in the library — whether typed by
 * a planner or seeded by an earlier run — is left alone and reported, never
 * overwritten. Nothing is deleted. Re-running is therefore safe, and after the
 * first run the library, not this table, is where the number lives.
 *
 * Run from the editor. Logger.log only, per house convention.
 */
function seedUnitsPerTote() {
  assertAdminOrScheduled_();
  const library = getSection_(STATE_KEYS.skuLibrary) || {};
  const keys = Object.keys(library);
  if (!keys.length) {
    Logger.log('seedUnitsPerTote: SKU Library is empty — nothing to seed.');
    return;
  }

  // Match on the same normalized key the rest of the attribute plumbing uses,
  // so punctuation drift between the two systems can't cause a silent miss.
  const seedByNorm = {};
  Object.keys(UNITS_PER_TOTE_SEED).forEach(function(sku) {
    seedByNorm[normalizeSku_(sku)] = UNITS_PER_TOTE_SEED[sku];
  });

  const filled = [], kept = [], missing = [];
  keys.forEach(function(key) {
    const rec = library[key] || {};
    const val = seedByNorm[normalizeSku_(key)];
    if (!(val > 0)) { missing.push(key); return; }
    const existing = parseFloat(rec.unitsPerTote);
    if (isFinite(existing) && existing > 0) {
      if (existing !== val) kept.push(key + ' (library ' + existing + ', seed ' + val + ')');
      return;
    }
    rec.unitsPerTote = val;
    library[key] = rec;
    filled.push(key);
  });

  if (filled.length) setSection_(STATE_KEYS.skuLibrary, library);

  Logger.log('seedUnitsPerTote: filled ' + filled.length + ', already set ' + (keys.length - filled.length - missing.length) + ', no seed row ' + missing.length + '.');
  if (kept.length)    Logger.log('  kept existing (seed differs): ' + kept.join('; '));
  if (missing.length) Logger.log('  no tote size on file: ' + missing.join(', '));
}

// ─── LABEL VERSION SYNC (from Label Versions & Updates sheet) ────────────────
/**
 * Syncs labelNumberVersion onto every SKU already sitting in the SKU
 * Library, from the "Label Versions & Updates" sheet's "Label Version Log"
 * tab — the real source of truth WH and QA both check before running a
 * line. Keyed by col A (SKU), filtered to rows whose col F (Label Status)
 * contains ACTIVE or NEW (anything else — retired, pending, etc. — is
 * treated as not currently valid). Stored value combines Version Number
 * (col C) + Label Number (col D), e.g. "R001 · 35804-001". SKUs in the
 * library with no matching ACTIVE/NEW row get "NO ACTIVE LABEL" so a
 * missing label can't quietly slip through on a busy screen. UI red-flag
 * rendering is a separate follow-up — this function only writes the data.
 *
 * Read-only against the source sheet. Only writes to Sequins' own SKU
 * Library section, via the normal setSection_ -> safeSetProperty_ path, so
 * it gets the same quota protection as every other write in the app.
 */
function syncLabelVersions_() {
  const library = getSection_(STATE_KEYS.skuLibrary) || {};
  const skuKeys = Object.keys(library);
  if (!skuKeys.length) {
    Logger.log('syncLabelVersions_: SKU Library is empty — nothing to sync.');
    return { ok: true, matched: 0, unmatched: 0 };
  }

  // normalized SKU -> "Version · LabelNumber"
  const labelMap = {};
  try {
    const sheet = SpreadsheetApp.openById(LABEL_LOG_SHEET_ID).getSheetByName(LABEL_LOG_TAB);
    if (!sheet) throw new Error('Tab "' + LABEL_LOG_TAB + '" not found in Label Versions & Updates');
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const data = sheet.getRange(2, 1, lastRow - 1, 6).getValues(); // cols A:F
      data.forEach(function(row) {
        const sku = String(row[0] || '').trim();
        if (!sku) return;
        const status = String(row[5] || '').toUpperCase(); // col F
        if (status.indexOf('ACTIVE') === -1 && status.indexOf('NEW') === -1) return;
        const versionNum = String(row[2] || '').trim(); // col C
        const labelNum    = String(row[3] || '').trim(); // col D
        let combined = '';
        if (versionNum && labelNum) combined = versionNum + ' · ' + labelNum;
        else combined = versionNum || labelNum;
        if (!combined) return;
        labelMap[normalizeSku_(sku)] = combined;
      });
    }
  } catch(e) {
    Logger.log('syncLabelVersions_ failed to read Label Version Log: ' + e.message);
    return { ok: false, error: e.message };
  }

  let matched = 0, unmatched = 0;
  skuKeys.forEach(function(key) {
    const norm = normalizeSku_(key);
    if (labelMap[norm]) {
      library[key].labelNumberVersion = labelMap[norm];
      matched++;
    } else {
      library[key].labelNumberVersion = 'NO ACTIVE LABEL';
      unmatched++;
    }
  });

  setSection_(STATE_KEYS.skuLibrary, library);
  Logger.log('syncLabelVersions_ complete — matched ' + matched + ', unmatched (NO ACTIVE LABEL) ' + unmatched + '.');
  return { ok: true, matched: matched, unmatched: unmatched };
}

// Trigger handler — installed via installLabelVersionSyncTrigger() below,
// runs once daily. Wrapped in its own try/catch since a time-driven trigger
// has no client to surface an error to; a failure just needs to be visible
// in Executions/Logs, not thrown into the void.
function labelVersionSyncTrigger() {
  assertAdminOrScheduled_();
  try {
    const result = syncLabelVersions_();
    Logger.log('labelVersionSyncTrigger: ' + JSON.stringify(result));
  } catch(e) {
    Logger.log('labelVersionSyncTrigger failed: ' + e.message);
  }
}

// Run ONCE from the Apps Script editor (function dropdown -> select this ->
// Run) to install the daily trigger. Safe to re-run — checks for an
// existing trigger on this handler first, so it can never create duplicates.
function installLabelVersionSyncTrigger() {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  const existing = ScriptApp.getProjectTriggers().filter(function(t) {
    return t.getHandlerFunction() === 'labelVersionSyncTrigger';
  });
  if (existing.length) {
    Logger.log('labelVersionSyncTrigger already installed (' + existing.length + ' trigger(s)) — no action taken.');
    return;
  }
  ScriptApp.newTrigger('labelVersionSyncTrigger')
    .timeBased()
    .everyDays(1)
    .atHour(3)
    .create();
  Logger.log('Installed daily labelVersionSyncTrigger (~3am script timezone).');
}

// Admin-callable manual resync — same logic as the daily trigger, for
// testing now or an on-demand refresh without waiting for the next 3am run.
function runLabelVersionSyncNow() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const result = syncLabelVersions_();
  writeAuditLog_(user.email, 'sync_label_versions', '', '', JSON.stringify(result));
  return result;
}

// ─── ALLERGEN SYNC (from Menu Library "Full Menu Summary") ──────────────────
/**
 * Menu Library is THE source of truth for allergens — it overwrites Sequins'
 * value outright, no merge. Reads col A (Status), col C (SKU) and col M
 * (allergens), keeping only rows whose Status is Active.
 *
 * Stored RAW, deliberately unparsed. The real values are messy free text —
 * "Milk & Soy", "Wheat, Soy, Milk" (unordered), "Milk, Tree Nuts (Walnuts), &
 * Wheat", "Soy, Tree Nuts (Almond & Cashew). Contains Sulfites." — and cleaning
 * them here would mean deciding, in code, what a label says.
 *
 * The one transformation: anything meaning "nobody entered this" becomes the
 * sentinel NO ALLERGEN DATA. Menu Library writes allergen-free three ways
 * ("None", "N/A", "No Allergens") and all three are kept verbatim, because they
 * are real answers. Blank and the literal "No import" are NOT answers and must
 * never read as allergen-free. Index.html treats the sentinel as worst-case
 * (all six allergens), so such a SKU can never seed a food-contact chain.
 */
const ALLERGEN_SENTINEL = 'NO ALLERGEN DATA';
function allergenIsUnknown_(v) {
  const lo = String(v == null ? '' : v).trim().toLowerCase();
  return !lo || lo === 'no import' || lo === 'unknown' || lo === 'tbd';
}
// Every SKU with real demand in any stored week/day. The guard below needs this:
// deactivating a SKU removes it from sequencing entirely, so a SKU that is
// missing from Menu Library but HAS demand must never be auto-deactivated —
// that would silently drop units out of the plan.
// v0.4.78 FIX. This guard is what stops the daily sync deactivating a SKU that
// is actually scheduled. It used to enumerate days from DEMAND_INDEX_KEY only —
// the LEGACY Script Properties index — which does not list days that have moved
// to the Demand Store sheet. Every sheet-migrated week was therefore invisible
// here, so a SKU carrying real demand read as undemanded and got switched off,
// again the next night, and again, however many times someone reactivated it by
// hand. That is not a data problem; that is this function lying.
//
// Now reads the sheet FIRST and the legacy index second, matching getDemandDay_.
function demandedSkus_() {
  const out = {};
  function absorb(d) {
    const skus = (d && d.skus) || {};
    Object.keys(skus).forEach(function(sku) {
      if ((skus[sku] || 0) > 0) out[normalizeSku_(sku)] = true;
    });
  }
  const map = demandStoreRead_();
  Object.keys(map).forEach(function(k) { absorb(demandStoreParse_(map[k].payload)); });
  const idx = getSection_(DEMAND_INDEX_KEY) || {};
  Object.keys(idx).forEach(function(week) {
    (idx[week] || []).forEach(function(day) { absorb(getDemandDay_(week, day)); });
  });
  return out;
}

function syncAllergens_() {
  const library = getSection_(STATE_KEYS.skuLibrary) || {};
  const keys = Object.keys(library);
  if (!keys.length) {
    Logger.log('syncAllergens_: SKU Library is empty - nothing to sync.');
    return { ok: true, matched: 0, unknown: 0, notFound: 0, notFoundList: [] };
  }
  // v0.4.83: TWO maps, because Menu Library answers two different questions and
  // they were being conflated.
  //   menuMap  — Active rows only. Owns ACTIVE STATUS, unchanged.
  //   anyMap   — every named row whatever its Status. Owns ALLERGEN DATA.
  // A SKU being launched sits at Status "Upcoming" with its allergens already
  // filled in, and reading only the Active list meant that real data was ignored
  // and NO ALLERGEN DATA stamped over the top of it — including over allergens
  // someone had hand-entered in Sequins. Allergens are allergens regardless of
  // launch status. Whether the SKU is active is a separate question and still
  // belongs to the Active list.
  const menuMap = {}, anyMap = {};
  const sheet = SpreadsheetApp.openById(MENU_LIBRARY_SHEET_ID).getSheetByName(MENU_LIBRARY_TAB);
  if (!sheet) throw new Error('Tab "' + MENU_LIBRARY_TAB + '" not found in Menu Library');
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const data = sheet.getRange(2, 1, lastRow - 1, 13).getValues(); // cols A:M
    data.forEach(function(row) {
      const name = String(row[2] || '').trim();                          // col C
      if (!name) return;
      const norm = normalizeSku_(name);
      const allerg = String(row[12] || '').trim();                       // col M
      // First writer wins per status tier: an Active row's allergens should not
      // be shadowed by a later Upcoming row for the same name.
      const isActive = String(row[0] || '').trim().toLowerCase() === 'active'; // col A
      if (isActive) { menuMap[norm] = allerg; anyMap[norm] = allerg; }
      else if (!Object.prototype.hasOwnProperty.call(anyMap, norm)) anyMap[norm] = allerg;
    });
  }
  let matched = 0, unknown = 0, notFound = 0, deactivated = 0, reactivated = 0, upcoming = 0;
  const notFoundList = [], deactivatedList = [], liveButUnlisted = [], upcomingList = [];
  const demanded = demandedSkus_();
  let skipped = 0; const skippedList = [];
  keys.forEach(function(key) {
    // LOCALLY AUTHORED (v0.4.34): a SKU staged in Sequins before Menu Library
    // knows about it. It is absent from the Active list by definition, so the
    // block below would stamp NO ALLERGEN DATA over hand-entered allergens and
    // then deactivate it — destroying the staging work overnight. Left entirely
    // alone until someone clears the flag, at which point Menu Library resumes
    // ownership as normal. Pending rows are always exempt for the same reason.
    if (library[key].pending || library[key].locallyAuthored) {
      skipped++; if (skippedList.length < 40) skippedList.push(key);
      return;
    }
    const norm = normalizeSku_(key);
    if (!Object.prototype.hasOwnProperty.call(menuMap, norm)) {
      // Absent from Menu Library's Active list. Menu Library owns Active status,
      // so this SKU should drop out of Sequins WITHOUT anyone maintaining a
      // second list by hand.
      // THE GUARD: unless it has demand. Deactivating a SKU removes it from
      // sequencing, so auto-deactivating something that's actually scheduled
      // would quietly delete units from the plan. Those stay active and get
      // named loudly instead — that's a data problem upstream, not a reason to
      // drop production.
      // v0.4.83: take allergens from a non-Active Menu Library row when one
      // exists, rather than stamping the sentinel over real data.
      const offList = Object.prototype.hasOwnProperty.call(anyMap, norm) ? anyMap[norm] : null;
      if (offList !== null && !allergenIsUnknown_(offList)) {
        library[key].allergens = offList;
        upcoming++; if (upcomingList.length < 25) upcomingList.push(key);
      } else {
        library[key].allergens = ALLERGEN_SENTINEL;
        notFound++; if (notFoundList.length < 25) notFoundList.push(key);
      }
      if (demanded[norm]) {
        if (liveButUnlisted.length < 25) liveButUnlisted.push(key);
      } else if (library[key].active !== false) {
        library[key].active = false;   // flag flipped only; nothing is deleted
        deactivated++; if (deactivatedList.length < 40) deactivatedList.push(key);
      }
      return;
    }
    // On Menu Library's Active list — so it is active here too, even if someone
    // had switched it off locally.
    if (library[key].active === false) { library[key].active = true; reactivated++; }
    const raw = menuMap[norm];
    if (allergenIsUnknown_(raw)) { library[key].allergens = ALLERGEN_SENTINEL; unknown++; }
    else { library[key].allergens = raw; matched++; }
  });
  safeSetProperty_(STATE_KEYS.skuLibrary, JSON.stringify(library));
  const result = { ok: true, matched: matched, unknown: unknown, notFound: notFound,
    notFoundList: notFoundList, deactivated: deactivated, reactivated: reactivated,
    deactivatedList: deactivatedList, liveButUnlisted: liveButUnlisted,
    skipped: skipped, skippedList: skippedList,
    upcoming: upcoming, upcomingList: upcomingList };
  Logger.log('syncAllergens_ complete - ' + JSON.stringify(result));
  return result;
}
// Daily handler. Own try/catch: a time-driven run has no client to throw to, so
// a failure needs to land in Executions rather than vanish.
function allergenSyncTrigger() {
  assertAdminOrScheduled_();
  try { Logger.log('allergenSyncTrigger: ' + JSON.stringify(syncAllergens_())); }
  catch(e) { Logger.log('allergenSyncTrigger failed: ' + e.message); }
}
// Run ONCE from the editor. Idempotent - checks first, so it cannot duplicate.
function installAllergenSyncTrigger() {
  // Editor-run. getCurrentUser() throws there without the userinfo.email scope.
  assertAdminOrScheduled_();
  const existing = ScriptApp.getProjectTriggers().filter(function(t) {
    return t.getHandlerFunction() === 'allergenSyncTrigger';
  });
  if (existing.length) {
    Logger.log('allergenSyncTrigger already installed (' + existing.length + ') - no action taken.');
    return;
  }
  ScriptApp.newTrigger('allergenSyncTrigger').timeBased().everyDays(1).atHour(3).create();
  Logger.log('Installed daily allergenSyncTrigger (~3am script timezone).');
}
function runAllergenSyncNow() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const result = syncAllergens_();
  writeAuditLog_(user.email, 'sync_allergens', '', '', JSON.stringify(result));
  return result;
}

// ─── LINE CONFIG + RULES ──────────────────────────────────────────────────────
// ─── CONFIG MIRROR ───────────────────────────────────────────────────────────
// Rewrite one mirror tab from scratch: clear the old body, write header + rows
// in a single setValues. One block write, per the no-setValue-in-a-loop rule.
// UpdatedAt is forced to text so the ISO stamp doesn't re-serialize through the
// spreadsheet timezone on the way in.
function writeConfigMirror_(tabName, header, rows) {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.setFrozenRows(1);
    Logger.log('writeConfigMirror_: created "' + tabName + '".');
  }
  const last = sheet.getLastRow();
  if (last > 0) sheet.getRange(1, 1, last, sheet.getMaxColumns()).clearContent();
  const block = [header].concat(rows);
  // v0.4.91: force text on time-like columns BEFORE writing, not after. Sheets
  // coerces "06:30" into a time serial on setValues, so StartTime was landing
  // as 0.2708333333333333 and the Line Config mirror stopped being readable —
  // and formatting it afterwards cannot recover the original string. Same
  // reason getDisplayValues() exists on the read side.
  ['UpdatedAt', 'UpdatedLocal', 'StartTime'].forEach(function (name) {
    const c = header.indexOf(name) + 1;
    if (c > 0) sheet.getRange(1, c, block.length, 1).setNumberFormat('@');
  });
  sheet.getRange(1, 1, block.length, header.length).setValues(block);
  return rows.length;
}

// v0.4.93: a plain local stamp beside the ISO one. UTC is right for machines
// and misleading in a sheet a human reads — 15:44Z reads as afternoon when it is
// 10:44 in Chicago. Script timezone, not hardcoded, so it follows appsscript.json.
function mirrorStampLocal_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

function mirrorSkuLibrary_(library, email) {
  const at = new Date().toISOString();
  const local = mirrorStampLocal_();
  const keys = Object.keys(library || {}).sort();
  const rows = keys.map(function (k) {
    const s = library[k] || {};
    return [
      k, s.active !== false, !!s.pending, s.category || '', s.fcClass || '',
      s.packageType || '', s.unitsPerTote || '', s.upm || '',
      s.optimalHC === undefined || s.optimalHC === '' ? '' : s.optimalHC,
      s.allergens || '',
      s.labelNumberVersion || '',
      (s.admissibleLines || []).join(', '),
      (s.admissibleLinesFriSat || []).join(', '),
      !!s.friSatOverride, s.usdaPairedSku || '',
      !!s.capper, !!s.nightShift, !!s.preProcessed, at, local, email || ''
    ];
  });
  return writeConfigMirror_(SKU_LIB_MIRROR_TAB, SKU_LIB_MIRROR_HEADER, rows);
}

function mirrorLineConfig_(lines, email) {
  const at = new Date().toISOString();
  const local = mirrorStampLocal_();
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const rows = (lines || []).map(function (l) {
    const caps = l.caps || {};
    const d = l.days || {};
    return [
      l.id || '', l.label || '', l.type || '', l.room || '',
      Number(l.hc) || 0, Number(l.lineLead) || 0, l.pool || '',
      l.startTime || '', !!l.sandboxOnly,
      !!caps.capper, !!caps.smallCup, caps.usdaApproved !== false, !!caps.night
    ].concat(days.map(function (x) { return !!d[x]; })).concat([at, local, email || '']);
  });
  return writeConfigMirror_(LINE_CFG_MIRROR_TAB, LINE_CFG_MIRROR_HEADER, rows);
}

function mirrorRules_(rules, email) {
  const at = new Date().toISOString();
  const local = mirrorStampLocal_();
  const keys = Object.keys(rules || {}).sort();
  const rows = keys.map(function (k) {
    const v = rules[k];
    // Objects and arrays go in as JSON so nested rules (homeLines, lineSeeds)
    // stay readable and round-trippable rather than stringifying to [object].
    const out = (v !== null && typeof v === 'object') ? JSON.stringify(v) : String(v);
    return [k, out, at, local, email || ''];
  });
  return writeConfigMirror_(RULES_MIRROR_TAB, RULES_MIRROR_HEADER, rows);
}

// Best-effort, exactly like the publish fan-out. The save is the record; the
// mirror is a courtesy. A sheet hiccup must never cost someone their edit.
// v0.4.88: returns a message instead of swallowing the failure into Logger.log.
// The mirror silently failed to record a SKU Library save and there was no way
// to see it — the tab just kept an old timestamp while the app reported success,
// so the mirror looked authoritative when it was stale. Exactly the class of
// invisible failure this session kept tripping over. Still non-fatal: the save
// is the record and a sheet problem must never cost an edit. But the caller
// hands the message back to the client so it lands in the status line.
function mirrorConfigSafely_(kind, payload, email) {
  try {
    const n = (kind === 'sku')   ? mirrorSkuLibrary_(payload, email)
            : (kind === 'rules') ? mirrorRules_(payload, email)
                                 : mirrorLineConfig_(payload, email);
    Logger.log('config mirror: wrote ' + n + ' ' + kind + ' rows.');
    return null;
  } catch (e) {
    const msg = 'Config mirror did NOT record this save (' + kind + '): ' + e.message;
    Logger.log(msg);
    return msg;
  }
}

function saveLineConfig(lineConfig) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  setSection_(STATE_KEYS.lineConfig, lineConfig);
  writeAuditLog_(user.email, 'save_line_config', '', '', lineConfig.length + ' lines');
  const mirrorErr = mirrorConfigSafely_('line', lineConfig, user.email);
  return { ok: true, mirror: mirrorErr };
}

function saveSequencingRules(rules) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  setSection_(STATE_KEYS.sequencingRules, rules);
  writeAuditLog_(user.email, 'save_rules', '', '', JSON.stringify(rules));
  const mirrorErr = mirrorConfigSafely_('rules', rules, user.email);
  return { ok: true, mirror: mirrorErr };
}

// ─── BREAK OVERRIDES (per week/day, per line) ─────────────────────────────────
// Breaks are computed client-side per line/day from that day's real
// sequenced runtime (see Index.html applyLineBreaks) — this section only
// stores the day-level EXCEPTIONS to that computation: a specific line's
// break toggled on/off or moved for one day, or the whole day running with
// a floating team so breaks don't block line time. Gated identically to
// Line Config (Admin + Rules Editor) since this is the same tier of
// consequential, floor-affecting change. Stored separately from demand so
// it's untouched by demand reloads/clears.
function saveBreakOverride(weekLabel, day, lineId, brk, field, val) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  const overrides = stateStoreGet_('breakOverrides');
  if (!overrides[weekLabel]) overrides[weekLabel] = {};
  if (!overrides[weekLabel][day]) overrides[weekLabel][day] = { lines: {} };
  if (!overrides[weekLabel][day].lines) overrides[weekLabel][day].lines = {};
  if (!overrides[weekLabel][day].lines[lineId]) overrides[weekLabel][day].lines[lineId] = {};
  if (!overrides[weekLabel][day].lines[lineId][brk]) overrides[weekLabel][day].lines[lineId][brk] = {};
  overrides[weekLabel][day].lines[lineId][brk][field] = val;
  stateStorePut_('breakOverrides', weekLabel, day, overrides[weekLabel][day]);
  writeAuditLog_(user.email, 'save_break_override', weekLabel, day, lineId + ' ' + brk + '.' + field + '=' + val);
  return { ok: true };
}

function setDayFloatingTeam(weekLabel, day, val) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  const overrides = stateStoreGet_('breakOverrides');
  if (!overrides[weekLabel]) overrides[weekLabel] = {};
  if (!overrides[weekLabel][day]) overrides[weekLabel][day] = { lines: {} };
  overrides[weekLabel][day].floatingTeam = !!val;
  stateStorePut_('breakOverrides', weekLabel, day, overrides[weekLabel][day]);
  writeAuditLog_(user.email, 'set_floating_team', weekLabel, day, String(!!val));
  return { ok: true };
}

// Night shift off for ONE day. Assembly decides this per date now, which is new:
// Line Config's day boxes are the recurring weekly pattern, and a scenario is a
// what-if you have to select. Neither says "we are not running night on the 23rd".
//
// Rides the breakOverrides section rather than taking a fifth [week][day] one.
// That section already holds floatingTeam, which is not a break override either:
// it is the day's staffing settings. Script Properties is near quota and every
// new date-keyed section is another migration to carry.
function setDayNightOff(weekLabel, day, val) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules) throw new Error('Not authorized');
  const overrides = stateStoreGet_('breakOverrides');
  if (!overrides[weekLabel]) overrides[weekLabel] = {};
  if (!overrides[weekLabel][day]) overrides[weekLabel][day] = { lines: {} };
  overrides[weekLabel][day].nightOff = !!val;
  stateStorePut_('breakOverrides', weekLabel, day, overrides[weekLabel][day]);
  writeAuditLog_(user.email, 'set_night_off', weekLabel, day, String(!!val));
  return { ok: true };
}

// ─── PLANNER MANAGEMENT ───────────────────────────────────────────────────────
function savePlanners(planners) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  setSection_(STATE_KEYS.planners, planners);
  return { ok: true };
}

// ─── FLOOR VIEWER MANAGEMENT (My Line tablet access) ──────────────────────────
// No line is pinned to a person here on purpose — anyone on this list can log
// into any tablet and pick which line they're looking at (see Index.html's
// My Line picker). That's deliberate: if a tablet dies, whoever grabs the
// spare just picks their line, no reassignment needed.
function saveFloorViewers(list) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  setSection_(STATE_KEYS.floorViewers, list);
  return { ok: true };
}

// Sandbox-only access. Admin sets it, same as every other list.
function saveSandboxUsers(list) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  setSection_(STATE_KEYS.sandboxUsers, list);
  writeAuditLog_(user.email, 'save_sandbox_users', '', '', (list || []).length + ' on the list');
  return { ok: true };
}


// ─── STAFFING SCENARIOS (per week/day) ────────────────────────────────────────
// A scenario is just a named subset of that day's normally-available lines
// (list of excluded lineIds) — lets a planner preview "what if Line-6 is
// down" against the same demand before deciding what to publish. Whole
// day's scenario object (list + which one's currently selected) is replaced
// on every save, same shape client sends. Gated same tier as publish/
// Workbench overrides since this is exploratory planning, not admin config.
function saveScenarios(weekLabel, day, dayScenarios) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  stateStorePut_('scenarios', weekLabel, day, dayScenarios);
  writeAuditLog_(user.email, 'save_scenarios', weekLabel, day, (dayScenarios.list || []).length + ' scenarios');
  return { ok: true };
}

// ─── SANDBOXES (what-if modelling) ────────────────────────────────────────────
// A sandbox is a saved what-if: a baseline week + days, a swap list, stub
// attributes for incoming SKUs, a volume basis, and optional line exclusions.
// Deliberately NOT called a "scenario" — that word already means a staffing
// subset elsewhere in this file.
//
// v0.4.39 — STORED IN A SHEET, NOT SCRIPT PROPERTIES. Script Properties has a
// shared ~500KB budget across every key in the script, and adding a sandbox
// started failing with "exceeded the property storage quota". Sandboxes are tiny
// (under 1KB each), so they were never the cause — they were just the write that
// tipped an already-full budget over. Published plans were moved out for exactly
// this reason; this follows that precedent. Sandboxes now live as rows in the
// archive spreadsheet, which has no such ceiling and grows freely.
//
// One row per sandbox: Id | Name | Week | UpdatedBy | UpdatedAt | JSON.
// Upsert by id, never a whole-list write, so a client with a stale view cannot
// flatten storage (kept from v0.4.37).
const MAX_SANDBOXES = 100;   // sheet-backed now; the old cap of 20 was a quota guard
function sandboxSheet_() {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(SANDBOX_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(SANDBOX_TAB);
    sheet.getRange(1, 1, 1, 6).setValues([['Id', 'Name', 'Week', 'UpdatedBy', 'UpdatedAt', 'JSON']]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
function readSandboxRows_() {
  const sheet = sandboxSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { sheet: sheet, rows: [], list: [] };
  const rows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  const list = [];
  rows.forEach(function(r, i) {
    const id = String(r[0] || '').trim();
    if (!id) return;
    try {
      const sb = JSON.parse(r[5]);
      if (sb && sb.id) { sb.__row = i + 2; list.push(sb); }
    } catch (e) {
      Logger.log('readSandboxRows_: row ' + (i + 2) + ' (' + id + ') has unparseable JSON - skipped, not deleted.');
    }
  });
  return { sheet: sheet, rows: rows, list: list };
}
// One-time lift of anything still in the old Script Property into the sheet.
// COPIES ONLY — the property is left exactly as it is. Freeing that space is a
// deletion, so it needs an explicit run of reclaimSandboxProperty() below rather
// than happening quietly here.
function migrateSandboxesToSheet_() {
  const legacy = getSection_(STATE_KEYS.sandboxes);
  if (!Array.isArray(legacy) || !legacy.length) return 0;
  const cur = readSandboxRows_();
  const have = {};
  cur.list.forEach(function(x) { have[x.id] = true; });
  const toAdd = legacy.filter(function(x) { return x && x.id && !have[x.id]; });
  if (!toAdd.length) return 0;
  const rows = toAdd.map(function(sb) {
    return [sb.id, sb.name || '', sb.week || '', sb.createdBy || '', new Date().toISOString(), JSON.stringify(sb)];
  });
  cur.sheet.getRange(cur.sheet.getLastRow() + 1, 1, rows.length, 6).setValues(rows);
  Logger.log('migrateSandboxesToSheet_: copied ' + rows.length + ' sandbox(es) from Script Properties. Property left untouched.');
  return rows.length;
}
function getSandboxes() {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules && !user.isSandboxUser) throw new Error('Not authorized');
  migrateSandboxesToSheet_();
  const list = readSandboxRows_().list.map(function(sb) { delete sb.__row; return sb; });
  Logger.log('getSandboxes: returning ' + list.length);
  return list;
}
function saveSandbox(sb) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules && !user.isSandboxUser) throw new Error('Not authorized');
  if (!sb || !sb.id) throw new Error('Sandbox needs an id');
  migrateSandboxesToSheet_();
  const cur = readSandboxRows_();
  const row = [sb.id, sb.name || '', sb.week || '', user.email, new Date().toISOString(), JSON.stringify(sb)];
  let existing = null;
  cur.list.forEach(function(x) { if (x.id === sb.id) existing = x; });
  if (existing) {
    cur.sheet.getRange(existing.__row, 1, 1, 6).setValues([row]);
  } else {
    if (cur.list.length >= MAX_SANDBOXES) throw new Error('Sandbox limit is ' + MAX_SANDBOXES + ' — delete one first');
    cur.sheet.getRange(cur.sheet.getLastRow() + 1, 1, 1, 6).setValues([row]);
  }
  const list = readSandboxRows_().list.map(function(x) { delete x.__row; return x; });
  writeAuditLog_(user.email, existing ? 'update_sandbox' : 'create_sandbox', '', '', sb.id + ' / ' + (sb.name || ''));
  return { ok: true, count: list.length, sandboxes: list };
}
// The ONLY path that removes a sandbox. Named id, one row, audited.
function deleteSandboxById(id) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules && !user.isSandboxUser) throw new Error('Not authorized');
  if (!id) throw new Error('No sandbox id given');
  const cur = readSandboxRows_();
  let target = null;
  cur.list.forEach(function(x) { if (x.id === id) target = x; });
  if (!target) {
    const list = cur.list.map(function(x) { delete x.__row; return x; });
    return { ok: true, count: list.length, sandboxes: list, notFound: true };
  }
  cur.sheet.deleteRow(target.__row);
  const list = readSandboxRows_().list.map(function(x) { delete x.__row; return x; });
  writeAuditLog_(user.email, 'delete_sandbox', '', '', id);
  return { ok: true, count: list.length, sandboxes: list };
}
// Read-only. Reports what is ACTUALLY stored, in both places, plus how much
// Script Properties space the legacy key is still holding.
function debugSandboxState() {
  const raw = PropertiesService.getScriptProperties().getProperty(STATE_KEYS.sandboxes);
  const sheetList = readSandboxRows_().list;
  const out = {
    sheetTab: SANDBOX_TAB,
    inSheet: sheetList.length,
    sandboxes: sheetList.map(function(x) {
      return { id: x.id, name: x.name, week: x.week, days: x.days || [],
               swaps: (x.swaps || []).length, stubs: Object.keys(x.stubs || {}).length,
               volume: (x.volume && x.volume.mode) || 'none', row: x.__row };
    }),
    legacyPropertyExists: raw !== null,
    legacyPropertyBytes: raw ? raw.length : 0,
    note: raw ? 'Legacy Script Property still present. Once the sheet copies look right, run reclaimSandboxProperty() to free that space.' : 'No legacy property.'
  };
  Logger.log(JSON.stringify(out, null, 2));
  return out;
}
// EXPLICIT, MANUAL deletion of the legacy Script Property, to free quota. Run
// from the editor, never automatically, and only after the sheet holds every
// sandbox — it verifies that itself and refuses otherwise.
// ─── DEMAND HISTORY PRUNE ─────────────────────────────────────────────────────
// sequins_demand_hist__<week>__<day> holds publish METADATA only — mode, date,
// publishedBy, publishedAt — capped at 5 entries per day. No SKU maps, so nothing
// here is demand and nothing here feeds the sequencer. It is a convenience audit
// trail, and for anything actually published the archive spreadsheet holds the
// same facts permanently.
//
// These keys are ~27% of the Script Properties budget, which is currently over
// 100% and failing every write including Load Demand. Clearing them is the
// cheapest way back to a working tool.
//
// TWO STEPS ON PURPOSE. preview first, then the delete, and the delete is never
// called by anything else in this file — no trigger, no UI button, no automatic
// path. It also refuses to touch any key that does not carry the history prefix,
// so a mistake here cannot reach demand.
const DEMAND_HIST_PREFIX = 'sequins_demand_hist__';
function previewPruneDemandHistory() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const keys = Object.keys(props).filter(function(k) { return k.indexOf(DEMAND_HIST_PREFIX) === 0; });
  let bytes = 0;
  keys.forEach(function(k) { bytes += (props[k] || '').length + k.length; });
  let total = 0;
  Object.keys(props).forEach(function(k) { total += (props[k] || '').length + k.length; });
  const out = {
    wouldDelete: keys.length,
    wouldFreeBytes: bytes,
    totalNow: total,
    totalAfter: total - bytes,
    budget: 500000,
    pctNow: Math.round(total / 5000),
    pctAfter: Math.round((total - bytes) / 5000),
    sample: keys.slice(0, 8),
    demandDayKeysUntouched: Object.keys(props).filter(function(k) {
      return k.indexOf('sequins_demand__') === 0;
    }).length
  };
  Logger.log('--- prune preview (NOTHING DELETED) ---');
  Logger.log('History keys: ' + out.wouldDelete + ' — ' + out.wouldFreeBytes + ' bytes');
  Logger.log('Budget: ' + out.totalNow + ' (' + out.pctNow + '%) -> ' + out.totalAfter + ' (' + out.pctAfter + '%)');
  Logger.log('Demand day keys that will NOT be touched: ' + out.demandDayKeysUntouched);
  Logger.log('Sample: ' + out.sample.join(', '));
  Logger.log('If that looks right, run pruneDemandHistory().');
  return out;
}
function pruneDemandHistory() {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  const sp = PropertiesService.getScriptProperties();
  const props = sp.getProperties();
  const keys = Object.keys(props).filter(function(k) { return k.indexOf(DEMAND_HIST_PREFIX) === 0; });
  if (!keys.length) { Logger.log('pruneDemandHistory: nothing to prune.'); return { ok: true, deleted: 0, freed: 0 }; }
  let freed = 0, deleted = 0;
  keys.forEach(function(k) {
    // Belt and braces: a key must carry the history prefix to be removable here.
    if (k.indexOf(DEMAND_HIST_PREFIX) !== 0) return;
    freed += (props[k] || '').length + k.length;
    sp.deleteProperty(k);
    deleted++;
  });
  const after = sp.getProperties();
  let total = 0;
  Object.keys(after).forEach(function(k) { total += (after[k] || '').length + k.length; });
  Logger.log('pruneDemandHistory: deleted ' + deleted + ' history key(s), freed ' + freed + ' bytes.');
  Logger.log('Script Properties now ~' + total + ' bytes of ~500,000 (' + Math.round(total / 5000) + '%).');
  Logger.log('Demand day keys remaining: ' + Object.keys(after).filter(function(k) { return k.indexOf('sequins_demand__') === 0; }).length);
  try { writeAuditLog_(Session.getActiveUser().getEmail(), 'prune_demand_history', '', '', deleted + ' keys / ' + freed + ' bytes'); } catch (e) {}
  return { ok: true, deleted: deleted, freed: freed, totalAfter: total };
}

// ─── ARCHIVE OLD DEMAND ───────────────────────────────────────────────────────
// Sequins keeps the CURRENT week in Script Properties and nothing older. Earlier
// weeks are written to a Demand Archive tab in the archive spreadsheet first,
// then removed from properties — archive-then-delete, verified in between, never
// the other way round.
//
// Rows carry an Environment column. Everything archived now is TEST: the rules
// and algorithms are still being settled, so this demand was never a production
// plan and should never be read as one. Later rows can be written PROD without
// changing the shape.
//
// This is the same move published plans and sandboxes already made. It also
// leaves demand somewhere Hex can query directly, which a Script Properties blob
// never could — so it's a step toward planned-vs-actual rather than a detour
// around a quota.
//
// Manual, two-step, and nothing else in this file calls them.
function demandArchiveSheet_() {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(DEMAND_ARCHIVE_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(DEMAND_ARCHIVE_TAB);
    sheet.getRange(1, 1, 1, 11).setValues([['Week', 'Day', 'Date', 'Mode', 'Environment',
      'SKUs', 'Units', 'PublishedBy', 'PublishedAt', 'ArchivedAt', 'JSON']]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
// Which week is "now"? Week numbers come from the source sheets rather than being
// computed, so the honest signal is the dates already stored: the current week is
// the one whose date span contains today. Falls back to the latest week that has
// already started, and returns null rather than guessing if neither holds.
// Reads the Demand Store tab. It used to scan Script Properties for
// sequins_demand__* keys, which the v0.4.48 migration deletes — so after
// migrating it returned null and silently disabled everything downstream of it.
function currentDemandWeek_() {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const spans = {};
  const store = demandStoreRead_();
  Object.keys(store).forEach(function(k) {
    const label = k.split('\u0000')[0];
    const parsed = parseWeekLabel_(label);
    if (!parsed) return;
    const d = demandStoreParse_(store[k].payload);
    const dt = d && d.date ? String(d.date).slice(0, 10) : '';
    if (!dt) return;
    if (!spans[label]) spans[label] = { label: label, wk: parsed.wk, yr: parsed.yr, min: dt, max: dt };
    if (dt < spans[label].min) spans[label].min = dt;
    if (dt > spans[label].max) spans[label].max = dt;
  });
  const labels = Object.keys(spans);
  if (!labels.length) return null;
  let hit = null;
  labels.forEach(function(l) {
    const sp = spans[l];
    if (sp.min <= today && today <= sp.max) hit = sp;
  });
  if (hit) return hit;
  labels.forEach(function(l) {
    const sp = spans[l];
    if (sp.min <= today && (!hit || sp.min > hit.min)) hit = sp;
  });
  return hit;
}
function collectArchivable_(props, cutoff) {
  const hit = [];
  Object.keys(props).forEach(function(k) {
    const m = k.match(/^sequins_demand(_hist)?__Wk_(\d+)_(\d+)__(.+)$/);
    if (!m) return;
    const wk = Number(m[2]), yr = Number(m[3]);
    if (weekRank_(wk, yr) >= cutoff) return;
    hit.push({ key: k, isHist: !!m[1], week: wk, year: yr, day: m[4],
               label: 'Wk ' + wk + ' \u00b7 ' + yr, bytes: (props[k] || '').length + k.length });
  });
  return hit;
}
// ─── DEMAND MIGRATION ─────────────────────────────────────────
// Read-only. Drives the banner in Load Demand so the migration is something
// you can see and click, not something you have to remember to run.
function demandMigrationStatus() {
  const props = PropertiesService.getScriptProperties();
  const legacy = getSection_(DEMAND_INDEX_KEY) || {};
  let days = 0, bytes = 0;
  Object.keys(legacy).forEach(function(wk) {
    (legacy[wk] || []).forEach(function(day) {
      const raw = props.getProperty(demandDayKey_(wk, day));
      if (!raw) return;
      days++;
      bytes += raw.length + (props.getProperty(demandHistoryKey_(wk, day)) || '').length;
    });
  });
  let inSheet = 0;
  Object.keys(demandStoreRead_()).forEach(function() { inSheet++; });
  // The four date-keyed state keys. Reported alongside demand so one card and
  // one button cover everything that does not belong in properties.
  let stateKeys = 0, stateBytes = 0;
  STATE_STORE_NAMES.forEach(function(name) {
    const raw = props.getProperty(STATE_KEYS[name]);
    if (!raw || raw === '{}') return;
    stateKeys++;
    stateBytes += raw.length;
  });
  const sbRaw = props.getProperty(STATE_KEYS.sandboxes);
  if (sbRaw && sbRaw !== '[]') { stateKeys++; stateBytes += sbRaw.length; }
  return { ok: true, legacyDays: days, legacyKB: Math.round(bytes / 1024), sheetDays: inSheet,
           stateKeys: stateKeys, stateKB: Math.round(stateBytes / 1024) };
}

// Moves every legacy demand day into the Demand Store tab and frees the
// property bytes. Verifies each day landed in the Sheet BEFORE deleting its
// keys; a day that fails verification keeps its keys and is reported as
// skipped. The legacy index is only removed when nothing was skipped, so a
// partial run is safe to re-run. Admin only, explicit click, never automatic.
// Moves overrides / finishBy / breakOverrides / scenarios into the State Store
// tab and deletes the property keys. Verifies each name landed before deleting.
// Same rules as the demand migration: explicit click, never automatic, and a
// key that fails verification is left exactly where it is.
function migrateStateToSheet() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const props = PropertiesService.getScriptProperties();
  let moved = 0, skipped = 0, freed = 0;
  for (let n = 0; n < STATE_STORE_NAMES.length; n++) {
    const name = STATE_STORE_NAMES[n], key = STATE_KEYS[name];
    const legacy = getSection_(key);
    if (!legacy || !Object.keys(legacy).length) continue;
    const raw = props.getProperty(key) || '';
    let wrote = 0, failed = 0;
    Object.keys(legacy).forEach(function(wk) {
      Object.keys(legacy[wk] || {}).forEach(function(day) {
        stateStorePut_(name, wk, day, legacy[wk][day]);
        wrote++;
      });
    });
    SpreadsheetApp.flush();
    STATE_STORE_CACHE_ = null;
    const back = stateStoreRead_()[name] || {};
    Object.keys(legacy).forEach(function(wk) {
      Object.keys(legacy[wk] || {}).forEach(function(day) {
        if (!back[wk] || !back[wk][day]) failed++;
      });
    });
    if (failed) {
      Logger.log('Verify FAILED for ' + name + ': ' + failed + ' of ' + wrote +
                 ' day(s) not readable back \u2014 property key LEFT IN PLACE.');
      skipped++;
      continue;
    }
    freed += raw.length + key.length;
    props.deleteProperty(key);
    moved += wrote;
  }
  // The legacy sandbox blob is the last non-config key. Folded in here so this
  // is genuinely the final click rather than setting up another one.
  // reclaimSandboxProperty verifies every sandbox is in the Sandboxes tab first
  // and refuses outright if any is missing, so this cannot lose one.
  try {
    const sb = reclaimSandboxProperty();
    if (sb && sb.ok && sb.freed) freed += sb.freed;
    else if (sb && sb.refused) { skipped++; Logger.log('Legacy sandbox key left in place \u2014 open Sandbox once, then re-run.'); }
  } catch (e) {
    Logger.log('Sandbox reclaim failed (non-fatal): ' + e.message);
  }
  const freedKB = Math.round(freed / 1024);
  writeAuditLog_(user.email, 'migrate_state_to_sheet', '', '',
                 moved + ' day-row(s) moved, ' + skipped + ' key(s) skipped, ~' + freedKB + 'KB freed');
  Logger.log('State migration: ' + moved + ' day-row(s) moved, ' + skipped + ' skipped, ~' + freedKB + 'KB freed.');
  return { ok: true, moved: moved, skipped: skipped, freedKB: freedKB };
}

function migrateDemandToSheet() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  const props = PropertiesService.getScriptProperties();
  const legacy = getSection_(DEMAND_INDEX_KEY) || {};
  let moved = 0, skipped = 0, freed = 0;
  const weeks = Object.keys(legacy);
  for (let w = 0; w < weeks.length; w++) {
    const wk = weeks[w], days = legacy[wk] || [];
    for (let d = 0; d < days.length; d++) {
      const day = days[d];
      const dayKey = demandDayKey_(wk, day), histKey = demandHistoryKey_(wk, day);
      const payload = getSection_(dayKey);
      if (!payload) continue;                       // already gone, nothing to move
      const hist = getSection_(histKey) || [];
      demandStoreWrite_(wk, day, payload, hist);
      SpreadsheetApp.flush();
      const back = demandStoreRead_()[demandStoreKey_(wk, day)];
      const parsed = back ? demandStoreParse_(back.payload) : null;
      const wantSkus = Object.keys((payload && payload.skus) || {}).length;
      const gotSkus  = Object.keys((parsed  && parsed.skus)  || {}).length;
      if (!parsed || gotSkus !== wantSkus) {
        Logger.log('Verify FAILED for ' + wk + ' / ' + day + ' (' + gotSkus + ' of ' + wantSkus +
                   ' SKUs read back) — legacy keys LEFT IN PLACE.');
        skipped++;
        continue;
      }
      freed += (props.getProperty(dayKey) || '').length + (props.getProperty(histKey) || '').length;
      props.deleteProperty(dayKey);
      props.deleteProperty(histKey);
      moved++;
    }
  }
  if (skipped === 0) props.deleteProperty(DEMAND_INDEX_KEY);
  const freedKB = Math.round(freed / 1024);
  writeAuditLog_(user.email, 'migrate_demand_to_sheet', '', '',
                 moved + ' day(s) moved, ' + skipped + ' skipped, ~' + freedKB + 'KB freed');
  Logger.log('Demand migration: ' + moved + ' moved, ' + skipped + ' skipped, ~' + freedKB + 'KB freed.');
  return { ok: true, moved: moved, skipped: skipped, freedKB: freedKB };
}

// OBSOLETE as of v0.4.49. These existed only to relieve pressure on the Script
// Properties store, which demand no longer uses — it lives in the Demand Store
// tab, which has no ceiling worth pruning against. Kept as no-ops rather than
// deleted so an old bookmark or editor run says so instead of throwing.
function previewArchiveOldDemand() {
  Logger.log('previewArchiveOldDemand is obsolete — demand lives in the "' + DEMAND_STORE_TAB +
             '" tab now, not Script Properties. Nothing to archive.');
  return { ok: true, obsolete: true };
}
function archiveOldDemand() {
  Logger.log('archiveOldDemand is obsolete — demand lives in the "' + DEMAND_STORE_TAB +
             '" tab now, not Script Properties. Nothing to archive.');
  return { ok: true, obsolete: true };
}
function previewArchiveOldDemand_LEGACY_() {
  const cur = currentDemandWeek_();
  if (!cur) { Logger.log('previewArchiveOldDemand: could not identify the current week from stored dates.'); return { ok: false }; }
  const props = PropertiesService.getScriptProperties().getProperties();
  const hit = collectArchivable_(props, weekRank_(cur.wk, cur.yr));
  const byWeek = {};
  let bytes = 0, days = 0;
  hit.forEach(function(h) {
    byWeek[h.label] = byWeek[h.label] || { bytes: 0, days: 0 };
    byWeek[h.label].bytes += h.bytes;
    if (!h.isHist) { byWeek[h.label].days++; days++; }
    bytes += h.bytes;
  });
  let total = 0;
  Object.keys(props).forEach(function(k) { total += (props[k] || '').length + k.length; });
  Logger.log('--- archive preview (NOTHING WRITTEN OR DELETED) ---');
  Logger.log('Current week, kept: ' + cur.label + '  (' + cur.min + ' to ' + cur.max + ')');
  Logger.log('Would archive ' + days + ' day(s) across ' + Object.keys(byWeek).length + ' week(s), then free ' + bytes + ' bytes:');
  Object.keys(byWeek).sort().forEach(function(w) {
    Logger.log('  ' + w + ': ' + byWeek[w].days + ' days, ' + byWeek[w].bytes + ' bytes');
  });
  Logger.log('Budget: ' + total + ' (' + Math.round(total / 5000) + '%) -> ' + (total - bytes) + ' (' + Math.round((total - bytes) / 5000) + '%)');
  Logger.log('Archived to tab "' + DEMAND_ARCHIVE_TAB + '", Environment = TEST.');
  Logger.log('If that looks right, run archiveOldDemand().');
  return { ok: true, currentWeek: cur.label, days: days, bytes: bytes, byWeek: byWeek, totalAfter: total - bytes };
}
function archiveOldDemand_LEGACY_(environment) {
  const env = environment || 'TEST';
  const cur = currentDemandWeek_();
  if (!cur) throw new Error('Could not identify the current week from stored dates — aborting rather than guessing.');
  const sp = PropertiesService.getScriptProperties();
  const props = sp.getProperties();
  const cutoff = weekRank_(cur.wk, cur.yr);
  const hit = collectArchivable_(props, cutoff);
  const dayKeys = hit.filter(function(h) { return !h.isHist; });
  if (!dayKeys.length) { Logger.log('archiveOldDemand: nothing older than ' + cur.label + '.'); return { ok: true, archived: 0, deleted: 0, freed: 0 }; }

  const sheet = demandArchiveSheet_();
  // Days already in the archive are skipped rather than written twice — a retry
  // after a refused run would otherwise leave duplicate rows behind. Their
  // properties still get removed below, because the data is already safe.
  const already = {};
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().forEach(function(r) {
      already[String(r[0]) + '||' + String(r[1])] = true;
    });
  }
  const toWrite = dayKeys.filter(function(h) { return !already[h.label + '||' + h.day]; });
  const skipped = dayKeys.length - toWrite.length;
  const now = new Date().toISOString();
  const rows = toWrite.map(function(h) {
    let d = {};
    try { d = JSON.parse(props[h.key]) || {}; } catch (e) { d = {}; }
    const skus = d.skus || {};
    let units = 0;
    Object.keys(skus).forEach(function(k) { units += Number(skus[k]) || 0; });
    return [h.label, h.day, d.date || '', d.mode || '', env, Object.keys(skus).length, units,
            d.publishedBy || '', d.publishedAt || '', now, props[h.key]];
  });
  if (rows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 11).setValues(rows);
    SpreadsheetApp.flush();
  }
  if (skipped) Logger.log('archiveOldDemand: ' + skipped + ' day(s) were already archived — not written again.');

  // VERIFY BEFORE DELETING. Re-read the tab and confirm every week/day landed;
  // if even one is missing, nothing is removed from properties.
  const lastRow = sheet.getLastRow();
  const check = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const present = {};
  check.forEach(function(r) { present[String(r[0]) + '||' + String(r[1])] = true; });
  const missing = dayKeys.filter(function(h) { return !present[h.label + '||' + h.day]; });
  if (missing.length) {
    Logger.log('archiveOldDemand: REFUSED to delete — ' + missing.length + ' day(s) did not land in the archive: ' +
               missing.slice(0, 10).map(function(h) { return h.label + ' ' + h.day; }).join(', '));
    return { ok: false, refused: true, archived: rows.length, missing: missing.length };
  }

  let freed = 0, deleted = 0;
  hit.forEach(function(h) {
    if (weekRank_(h.week, h.year) >= cutoff) return;   // re-check per key
    sp.deleteProperty(h.key); freed += h.bytes; deleted++;
  });
  let idx = {};
  try { idx = JSON.parse(props['sequins_demand_weeks'] || '{}'); } catch (e) { idx = {}; }
  const keptIdx = {}, dropped = [];
  Object.keys(idx).forEach(function(w) {
    const m = w.match(/Wk\s*(\d+).*?(\d{4})/);
    if (m && weekRank_(m[1], m[2]) < cutoff) { dropped.push(w); return; }
    keptIdx[w] = idx[w];
  });
  sp.setProperty('sequins_demand_weeks', JSON.stringify(keptIdx));
  const after = sp.getProperties();
  let total = 0;
  Object.keys(after).forEach(function(k) { total += (after[k] || '').length + k.length; });
  Logger.log('archiveOldDemand: archived ' + rows.length + ' new day(s) as ' + env +
             (skipped ? ' (' + skipped + ' already present)' : '') +
             ', then deleted ' + deleted + ' key(s), freed ' + freed + ' bytes.');
  Logger.log('Weeks removed: ' + (dropped.join(', ') || 'none'));
  Logger.log('Weeks remaining: ' + Object.keys(keptIdx).sort().join(', '));
  Logger.log('Script Properties now ~' + total + ' bytes of ~500,000 (' + Math.round(total / 5000) + '%).');
  try { writeAuditLog_(Session.getActiveUser().getEmail(), 'archive_demand', '', '', rows.length + ' days as ' + env + ', freed ' + freed); } catch (e) {}
  return { ok: true, archived: rows.length, deleted: deleted, freed: freed, totalAfter: total, droppedWeeks: dropped };
}

// ─── RETIRE OLD DEMAND WEEKS ──────────────────────────────────────────────────
// Demand day keys are ~3.5KB each and there are 140 of them — they ARE the
// budget. History keys turned out to be ~175 bytes each, so pruning those alone
// does not get under the ceiling.
//
// Retiring a past week removes its stored demand from Script Properties. That is
// recoverable, which is the only reason this is acceptable: actuals live in
// Demands 2025 and can be re-fetched for any date range, and published plans are
// already in the archive spreadsheet. Nothing unique is lost.
//
// Guards, because this deletes real demand:
//   - refuses any week at or after the cutoff, so today and the future are safe
//   - cutoff must be supplied explicitly; there is no default and no "clean up
//     anything old" behaviour
//   - preview first, and nothing else in this file calls either function
//   - the demand index is updated in the same pass, so the UI cannot offer a week
//     whose days no longer exist
const DEMAND_KEY_RE = /^sequins_demand(_hist)?__Wk_(\d+)_(\d+)__(.+)$/;
function weekRank_(week, year) { return Number(year) * 100 + Number(week); }
function collectRetirable_(props, cutoffYear, cutoffWeek) {
  const cutoff = weekRank_(cutoffWeek, cutoffYear);
  const hit = [];
  Object.keys(props).forEach(function(k) {
    const m = k.match(DEMAND_KEY_RE);
    if (!m) return;
    const wk = Number(m[2]), yr = Number(m[3]);
    if (weekRank_(wk, yr) >= cutoff) return;   // at or after cutoff — untouched
    hit.push({ key: k, week: wk, year: yr, label: 'Wk ' + wk + ' \u00b7 ' + yr,
               bytes: (props[k] || '').length + k.length });
  });
  return hit;
}
function previewRetireDemandBefore(cutoffYear, cutoffWeek) {
  if (!cutoffYear || !cutoffWeek) throw new Error('Give a cutoff, e.g. previewRetireDemandBefore(2026, 32)');
  const props = PropertiesService.getScriptProperties().getProperties();
  const hit = collectRetirable_(props, cutoffYear, cutoffWeek);
  const byWeek = {};
  let bytes = 0;
  hit.forEach(function(h) { byWeek[h.label] = (byWeek[h.label] || 0) + h.bytes; bytes += h.bytes; });
  let total = 0;
  Object.keys(props).forEach(function(k) { total += (props[k] || '').length + k.length; });
  Logger.log('--- retire preview (NOTHING DELETED) ---');
  Logger.log('Cutoff: anything before Wk ' + cutoffWeek + ' \u00b7 ' + cutoffYear);
  Logger.log('Keys: ' + hit.length + ' — ' + bytes + ' bytes');
  Object.keys(byWeek).sort().forEach(function(w) { Logger.log('  ' + w + ': ' + byWeek[w] + ' bytes'); });
  Logger.log('Budget: ' + total + ' (' + Math.round(total / 5000) + '%) -> ' +
             (total - bytes) + ' (' + Math.round((total - bytes) / 5000) + '%)');
  Logger.log('Weeks kept: ' + Object.keys(JSON.parse(props['sequins_demand_weeks'] || '{}')).filter(function(w) {
    const m = w.match(/Wk (\d+).*?(\d{4})/); return m ? weekRank_(m[1], m[2]) >= weekRank_(cutoffWeek, cutoffYear) : true;
  }).join(', '));
  Logger.log('If that looks right, run retireDemandBefore(' + cutoffYear + ', ' + cutoffWeek + ').');
  return { keys: hit.length, bytes: bytes, byWeek: byWeek, totalNow: total, totalAfter: total - bytes };
}
function retireDemandBefore(cutoffYear, cutoffWeek) {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  if (!cutoffYear || !cutoffWeek) throw new Error('Give a cutoff, e.g. retireDemandBefore(2026, 32)');
  const sp = PropertiesService.getScriptProperties();
  const props = sp.getProperties();
  const hit = collectRetirable_(props, cutoffYear, cutoffWeek);
  if (!hit.length) { Logger.log('retireDemandBefore: nothing older than the cutoff.'); return { ok: true, deleted: 0, freed: 0 }; }
  const cutoff = weekRank_(cutoffWeek, cutoffYear);
  let freed = 0, deleted = 0;
  hit.forEach(function(h) {
    // Re-check the cutoff per key rather than trusting the collected list.
    if (weekRank_(h.week, h.year) >= cutoff) return;
    sp.deleteProperty(h.key); freed += h.bytes; deleted++;
  });
  // Keep the index honest — a week listed with no day keys behind it is worse
  // than a week that is simply gone.
  let idx = {};
  try { idx = JSON.parse(props['sequins_demand_weeks'] || '{}'); } catch (e) { idx = {}; }
  const keptIdx = {}, droppedWeeks = [];
  Object.keys(idx).forEach(function(w) {
    const m = w.match(/Wk\s*(\d+).*?(\d{4})/);
    if (m && weekRank_(m[1], m[2]) < cutoff) { droppedWeeks.push(w); return; }
    keptIdx[w] = idx[w];
  });
  sp.setProperty('sequins_demand_weeks', JSON.stringify(keptIdx));
  const after = sp.getProperties();
  let total = 0;
  Object.keys(after).forEach(function(k) { total += (after[k] || '').length + k.length; });
  Logger.log('retireDemandBefore: deleted ' + deleted + ' key(s), freed ' + freed + ' bytes.');
  Logger.log('Weeks removed from the index: ' + (droppedWeeks.join(', ') || 'none'));
  Logger.log('Weeks remaining: ' + Object.keys(keptIdx).sort().join(', '));
  Logger.log('Script Properties now ~' + total + ' bytes of ~500,000 (' + Math.round(total / 5000) + '%).');
  Logger.log('These weeks can be re-fetched from Demands 2025 if ever needed.');
  try { writeAuditLog_(Session.getActiveUser().getEmail(), 'retire_demand', '', '', 'before Wk ' + cutoffWeek + '/' + cutoffYear + ': ' + deleted + ' keys, ' + freed + ' bytes'); } catch (e) {}
  return { ok: true, deleted: deleted, freed: freed, totalAfter: total, droppedWeeks: droppedWeeks };
}

// ─── PROPERTY SIZE BREAKDOWN ──────────────────────────────────────────────────
// Read-only. debugDemandState() reports the TOTAL against the budget; this says
// where the bytes actually are, so pruning targets the right thing instead of the
// most obvious thing. Groups by key prefix, biggest first, and lists the largest
// individual keys.
function debugPropertySizes() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const keys = Object.keys(props);
  const groups = {};
  const each = [];
  keys.forEach(function(k) {
    const bytes = (props[k] || '').length + k.length;
    each.push({ key: k, bytes: bytes });
    let g;
    if (k.indexOf('sequins_demand_hist__') === 0) g = 'demand history';
    else if (k.indexOf('sequins_demand__') === 0) g = 'demand days';
    else if (k === 'sequins_demand_weeks') g = 'demand index';
    else if (k === STATE_KEYS.skuLibrary) g = 'SKU library';
    else if (k === STATE_KEYS.publishedPlans) g = 'published plans (legacy key)';
    else if (k === STATE_KEYS.overrides) g = 'workbench overrides';
    else if (k === STATE_KEYS.sandboxes) g = 'sandboxes (legacy key)';
    else if (k === STATE_KEYS.lineConfig || k === STATE_KEYS.sequencingRules) g = 'config + rules';
    else g = 'other';
    if (!groups[g]) groups[g] = { bytes: 0, count: 0 };
    groups[g].bytes += bytes; groups[g].count++;
  });
  let total = 0;
  Object.keys(groups).forEach(function(g) { total += groups[g].bytes; });
  const ranked = Object.keys(groups).map(function(g) {
    return { group: g, count: groups[g].count, bytes: groups[g].bytes,
             pct: total ? Math.round(groups[g].bytes / total * 1000) / 10 : 0 };
  }).sort(function(a, b) { return b.bytes - a.bytes; });
  each.sort(function(a, b) { return b.bytes - a.bytes; });

  // Per-week demand totals, so retiring old weeks can be costed before doing it.
  const byWeek = {};
  keys.forEach(function(k) {
    const m = k.match(/^sequins_demand(?:_hist)?__(Wk_\d+_\d+)__/);
    if (!m) return;
    if (!byWeek[m[1]]) byWeek[m[1]] = 0;
    byWeek[m[1]] += (props[k] || '').length + k.length;
  });
  const weeks = Object.keys(byWeek).sort().map(function(w) { return { week: w, bytes: byWeek[w] }; });

  Logger.log('--- Script Properties size breakdown ---');
  Logger.log('Total: ' + total + ' bytes of ~500,000 (' + Math.round(total / 5000) + '% of budget)');
  Logger.log('Keys: ' + keys.length);
  ranked.forEach(function(r) {
    Logger.log('  ' + r.group + ': ' + r.bytes + ' bytes across ' + r.count + ' key(s) — ' + r.pct + '%');
  });
  Logger.log('Largest single keys:');
  each.slice(0, 12).forEach(function(e) { Logger.log('  ' + e.key + ': ' + e.bytes); });
  Logger.log('Demand bytes per week (day + history keys):');
  weeks.forEach(function(w) { Logger.log('  ' + w.week + ': ' + w.bytes); });
  Logger.log('--- end breakdown ---');
  return { total: total, budget: 500000, keys: keys.length, groups: ranked, largest: each.slice(0, 12), weeks: weeks };
}
function reclaimSandboxProperty() {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  const raw = PropertiesService.getScriptProperties().getProperty(STATE_KEYS.sandboxes);
  if (raw === null) { Logger.log('reclaimSandboxProperty: nothing to reclaim.'); return { ok: true, freed: 0 }; }
  let legacy = [];
  try { legacy = JSON.parse(raw) || []; } catch (e) { legacy = []; }
  const inSheet = {};
  readSandboxRows_().list.forEach(function(x) { inSheet[x.id] = true; });
  const missing = legacy.filter(function(x) { return x && x.id && !inSheet[x.id]; }).map(function(x) { return x.id; });
  if (missing.length) {
    Logger.log('reclaimSandboxProperty: REFUSED. Not yet in the sheet: ' + missing.join(', ') +
               '. Open the Sandbox view once to migrate, then run this again.');
    return { ok: false, refused: true, missing: missing };
  }
  PropertiesService.getScriptProperties().deleteProperty(STATE_KEYS.sandboxes);
  Logger.log('reclaimSandboxProperty: deleted legacy key, freed ' + raw.length + ' bytes. ' +
             legacy.length + ' sandbox(es) verified present in the sheet first.');
  return { ok: true, freed: raw.length, verified: legacy.length };
}

// ─── FINISH-BY (CURFEW) ──────────────────────────────────────
// Per week/day: { enabled: bool, time: 'HH:MM' }. Whole day's object replaces on
// save, same pattern as break overrides and scenarios.
//
// AS OF 2026-10-21 the engine ENFORCES this rather than warning about it: fits()
// rejects any job that would end past the cap, and the unplaced reason reads
// "cannot take it without passing the 2:00 PM cap". So setting a curfew reshapes
// the plan and can push SKUs to unplaced.
//
// This comment previously said the opposite, and that was probably true when it
// was written. Cori, 2026-10-21: "they keep changing the rules and capabilities
// ... it probably was true at some point and maybe it will be in the future."
// Read the date, not the tense — and check fits() before relying on either.
//
// It matters now because Pick Tock sets these automatically from its labor-share
// tick, which means an outside system is changing what the floor builds.
function saveFinishBy(weekLabel, day, obj) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner && !user.canEditRules) throw new Error('Not authorized');
  const entry = { enabled: !!(obj && obj.enabled), time: (obj && obj.time) || '' };
  stateStorePut_('finishBy', weekLabel, day, entry);
  const all = {}; all[weekLabel] = {}; all[weekLabel][day] = entry;
  writeAuditLog_(user.email, 'save_finish_by', weekLabel, day, all[weekLabel][day].enabled ? all[weekLabel][day].time : 'off');
  return { ok: true };
}

// ─── PUBLISHED PLAN ───────────────────────────────────────────────────────────
// ─── PUBLISHED-PLAN ARCHIVE (flat, append-only, in a Google Sheet) ──────────
function r2_(n) { const v = Number(n); return isNaN(v) ? 0 : Math.round(v * 100) / 100; }
// Sheets coerces '16:00' into a real time value on write, so it reads back as a
// Date (1899-12-30T16:00) — String() on that yields a long date string and any
// HH:MM parse fails, silently killing the curfew on every published view.
// Normalise every shape to MINUTES FROM MIDNIGHT, which nothing can coerce:
//   Date -> h*60+m | 0<n<1 (Sheets day fraction) -> n*1440 | n -> minutes
//   'HH:MM' anywhere in a string -> parsed | blank -> ''
function _finishByMin_(v) {
  if (v === '' || v === null || v === undefined) return '';
  // LEGACY ROWS (written by v0.4.26 as the text '15:30', which Sheets coerced to
  // a real time-of-day). Reading that back with getHours() converts into the
  // SCRIPT's timezone — and this archive Sheet was created programmatically, so
  // it sits in UTC while the script runs America/Chicago. A 3:30 PM goal came
  // back as 9:30 AM: exactly six hours out, silently. Format in the SHEET's own
  // timezone instead, which is the timezone the value was written in.
  // A Sheets time-of-day is a fraction of a day, which Apps Script materializes
  // as a timestamp on 1899-12-30 UTC. '15:30' is therefore 1899-12-30T15:30:00Z,
  // and the digits are already correct — so read them with NO conversion.
  // getHours() applied Chicago (gave 9:30) and formatDate applied the sheet's
  // timezone (gave 7:30); both were wrong for the same reason. getUTC* is right.
  if (v instanceof Date) return v.getUTCHours() * 60 + v.getUTCMinutes();
  if (typeof v === 'number') { if (v > 0 && v < 1) return Math.round(v * 1440); return Math.round(v); }
  const str = String(v).trim();
  const m = str.match(/(\d{1,2}):(\d{2})/);
  if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  if (/^\d{1,4}$/.test(str)) return parseInt(str, 10);  // plain-text minutes
  return '';
}
// Sheets silently coerces date-looking strings on write, so these columns come
// back as Date objects. Flatten to plain text before it leaves the server.
function _asText_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v == null ? '' : v);
}
function planArchiveSheet_() {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  let sheet = ss.getSheetByName(PLAN_ARCHIVE_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(PLAN_ARCHIVE_TAB);
    sheet.getRange(1, 1, 1, PLAN_ARCHIVE_HEADER.length).setValues([PLAN_ARCHIVE_HEADER]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
  // FinishBy and LabelVersion are stored as plain text/numbers and must never be
  // re-interpreted as dates or times — that coercion is what produced the
  // six-hour timezone shift above. Pin the format once, cheaply.
  try {
    const w = PLAN_ARCHIVE_HEADER.length;
    sheet.getRange(1, w - 1, sheet.getMaxRows(), 2).setNumberFormat('@');
  } catch (e) { Logger.log('planArchiveSheet_: could not pin trailing column format: ' + e.message); }

}
// Next version number for a given week+day (your "count on the end" convention,
// as a column). Scans the Week/Day/Version columns once.
function nextPlanVersion_(sheet, weekLabel, day) {
  const last = sheet.getLastRow();
  if (last < 2) return 1;
  const vals = sheet.getRange(2, 3, last - 1, 3).getValues(); // C=Version, D=Week, E=Day
  let max = 0;
  vals.forEach(function(r) {
    if (String(r[1]) === String(weekLabel) && String(r[2]) === String(day)) {
      const v = parseInt(r[0], 10) || 0;
      if (v > max) max = v;
    }
  });
  return max + 1;
}
// Append one publish's worth of flat rows. The snapshot is the slim client
// snapshot (lineState/lines/jobs/unplaced/meta).
// ─── FORECAST PLANS, for Holiday Run Rules (v0.4.228) ────────────────────────
// Cori 2026-12-02: Holiday Run Rules shows Assembly lines, night shift, end time and units per
// day, and those used to need a PUBLISH, which arms the plan email and writes War Room and
// Assembly Sequencing 2.0. This is the plan WITHOUT any of that. Two senders, both on purpose:
// Load Holiday Weeks in Load Demand (Cori only, v0.5.305; the live engine, the same steps as
// doPublishPlan) and the Holiday Sandbox's day-volumes send. Nothing sends by itself. One row per slot, same column names as Published Plans where they overlap, plus one
// TOTAL row per day carrying the day's demand units. Each send replaces that date's rows.
// Dates more than 7 days past are dropped on every write, so the tab stays small.
// Nothing in Sequins reads it back. It is not a planning record.
const FORECAST_PLANS_TAB    = 'Forecast Plans';
// Stamped on rows sent from Holiday Planning's day volumes, so the tab says
// where a row came from. Nothing reads it to decide anything: Load Holiday
// Weeks overwrites these when Cori presses it, which is what they are for.
const PLAN_MODE_HOLIDAY     = 'holiday-volumes';
const FORECAST_PLANS_HEADER = ['WrittenAt','WrittenBy','Week','Day','Date','Mode','Line','Type','SeqPos','SKU','Qty','StartMin','EndMin'];

function saveForecastPlans(days) {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  if (!days || !days.length) return { ok: true, wrote: 0 };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { throw new Error('Another save is in progress. Nothing was written.'); }
  try {
    const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
    let sh = ss.getSheetByName(FORECAST_PLANS_TAB);
    if (!sh) {
      sh = ss.insertSheet(FORECAST_PLANS_TAB);
      sh.getRange(1, 1, 1, FORECAST_PLANS_HEADER.length).setValues([FORECAST_PLANS_HEADER]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    const W = FORECAST_PLANS_HEADER.length;
    sh.getRange(1, 1, sh.getMaxRows(), W).setNumberFormat('@');   // everything as text: dates must not shift
    const last = sh.getLastRow();
    const have = last > 1 ? sh.getRange(2, 1, last - 1, W).getDisplayValues() : [];
    const tz = Session.getScriptTimeZone();
    const cutoff = Utilities.formatDate(new Date(Date.now() - 7 * 86400000), tz, 'yyyy-MM-dd');
    // Last write wins, always. A holiday send is a stand-in until Demand
    // Planning republishes Compiled, and the forecast taking over the moment it
    // lands is the point, not a hazard.
    const replacing = {};
    days.forEach(function(d) { if (/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) replacing[d.date] = 1; });
    const keep = have.filter(function(r) { const dt = String(r[4] || ''); return dt && dt >= cutoff && !replacing[dt]; });
    const stamp = new Date().toISOString(), who = user.email || '';
    const add = [];
    days.forEach(function(d) {
      if (!replacing[d.date]) return;
      const base = [stamp, who, String(d.week || ''), String(d.day || ''), d.date, String(d.mode || '')];
      add.push(base.concat(['', 'TOTAL', '', '', String(Number(d.units) || 0), '', '']));
      (d.slots || []).forEach(function(x) {
        add.push(base.concat([String(x[0] || ''), 'SKU', String(x[1] || ''), String(x[2] || ''), String(Number(x[3]) || 0),
          x[4] == null ? '' : String(x[4]), x[5] == null ? '' : String(x[5])]));
      });
    });
    const out = keep.concat(add);
    if (last > 1) sh.getRange(2, 1, last - 1, W).clearContent();
    if (out.length) sh.getRange(2, 1, out.length, W).setValues(out);   // one write
    return { ok: true, wrote: Object.keys(replacing).length, rows: add.length };
  } finally {
    lock.releaseLock();
  }
}

function savePublishedPlan(weekLabel, day, snap) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  const sheet = planArchiveSheet_();

  // v0.4.129: the whole read-then-append is under a lock now. It was not, and
  // the sequence is a textbook race: nextPlanVersion_ reads the max version,
  // then the append targets getLastRow() + 1. Two publishes close enough
  // together — two people, or one double-click — compute the SAME target row,
  // and the second setValues overwrites the first's block. The first day keeps
  // its version number and loses its rows, which reads back as never published.
  // Nothing threw, so the client's rollback never fired and it reported success.
  const lock = LockService.getScriptLock();
  try { lock.waitLock(30000); }
  catch (e) { throw new Error('Another publish is in progress and did not finish within 30 seconds. Nothing was written — try again.'); }
  try {
  const version = nextPlanVersion_(sheet, weekLabel, day);
  const pubAt = snap.publishedAt || new Date().toISOString();
  const pubBy = snap.publishedBy || user.email;
  const scen  = snap.scenarioName || 'Baseline';
  const mode  = snap.mode || '';
  const date  = snap.date || '';
  const hasAttrsBySku = {};
  (snap.jobs || []).forEach(function(j) { hasAttrsBySku[j.sku] = j.hasAttrs !== false; });
  const rows = [];
  function base(line, type, seqPos, sku, qty) {
    return [pubAt, pubBy, version, weekLabel, day, date, mode, scen, line, type, seqPos, sku, qty];
  }
  const finishBy = _finishByMin_(snap.finishBy); // stored as minutes, never a time value
  // Label version is FROZEN into the row at publish time. It used to be read
  // live from the SKU Library at render time, which meant the daily label sync
  // silently changed the label number shown on an ALREADY-PUBLISHED plan — wrong
  // for a QA-facing view, where the whole point is what was current at publish.
  const pubLib = getSection_(STATE_KEYS.skuLibrary) || {};
  function labelFor(sku) {
    const m = pubLib[String(sku || '').toUpperCase()];
    return (m && m.labelNumberVersion) || '';
  }
  function tailSku(arr) { return tail(arr, labelFor(arr[11])); }  // index 11 = SKU
  function tail(arr, labelVer) { // pad, then stamp the two trailing columns
    while (arr.length < PLAN_ARCHIVE_HEADER.length - 2) arr.push('');
    arr.push(finishBy); arr.push(labelVer || ''); return arr;
  }
  const ls = snap.lineState || {};
  Object.keys(ls).forEach(function(lineId) {
    const line = ls[lineId];
    (line.slots || []).forEach(function(s, i) {
      rows.push(tailSku(base(lineId, 'SKU', i + 1, s.sku, s.qty)
        .concat([s.startClockMin, s.endClockMin, '', (s.allergenSet || []).join(', '),
          !!s.isUSDA, !!s.isSeed, !!s.isPreProcessed, !!s.overridden, s.overrideMovedBy || '',
          s.overrideNote || '', hasAttrsBySku[s.sku] !== false, ''])));
    });
    (line.breaks || []).forEach(function(b) {
      // v0.4.32: break position goes in SeqPos (was ''). buildLineCards places
      // breaks by index, so without it the published view dropped them silently.
      rows.push(tail(base(lineId, 'BREAK', (b.position != null ? b.position : ''), b.label, '')
        .concat([b.startClockMin, b.endClockMin, b.durationMin, '', false, false, false, false, '', '', '', !!b.blocking])));
    });
  });
  (snap.unplaced || []).forEach(function(u) {
    rows.push(tailSku(base('', 'UNPLACED', '', u.sku, u.qty)
      .concat(['', '', '', '', false, false, false, false, '', u.unplacedReason || '', hasAttrsBySku[u.sku] !== false, ''])));
  });
  // A publish that produces no rows used to skip the write and still return
  // ok:true, so the client cached a snapshot nothing on disk backed. There is no
  // legitimate empty publish: refuse it and let the client's rollback fire.
  if (!rows.length) {
    throw new Error('Nothing to publish — the sequenced plan produced no rows. Nothing was written.');
  }
  const firstRow = sheet.getLastRow() + 1;
  sheet.getRange(firstRow, 1, rows.length, PLAN_ARCHIVE_HEADER.length).setValues(rows);
  SpreadsheetApp.flush();   // make the write real before reading it back

  // VERIFY. The point of this function is that the plan is on disk; saying so
  // without looking is how a false success happens. Read back exactly the block
  // just written and confirm every row carries this week, day and version — that
  // catches a short write, a clobbered block, and a write that landed somewhere
  // other than where it was aimed.
  const back = sheet.getRange(firstRow, 1, rows.length, PLAN_ARCHIVE_HEADER.length).getValues();
  let verified = 0;
  for (let i = 0; i < back.length; i++) {
    if (String(back[i][2]) === String(version) &&
        String(back[i][3]) === String(weekLabel) &&
        String(back[i][4]) === String(day)) verified++;
  }
  if (verified !== rows.length) {
    writeAuditLog_(user.email, 'publish_verify_failed', weekLabel, day,
      'v' + version + ' — wrote ' + rows.length + ', verified ' + verified);
    throw new Error('The plan did not save correctly: ' + rows.length + ' rows were written but only ' +
      verified + ' could be read back. The plan is NOT stored. Nothing else was changed — publish again.');
  }
  writeAuditLog_(user.email, 'publish_plan', weekLabel, day,
    'v' + version + ' · ' + rows.length + ' rows · verified');

  // v0.4.132: publishing now ANNOUNCES itself. Every other open browser polls
  // getLastModified every 8 seconds and drops its cached plans when it moves —
  // which is how a colleague's screen stops insisting a published day is not
  // published. Until now a publish never touched this: it only moved by accident,
  // when arming the plan email happened to write to the State Store, and that arm
  // is wrapped in a try/catch precisely because it is allowed to fail. A refresh
  // signal that works by luck is not a signal.
  //
  // Deliberately after the verify and deliberately non-fatal. The plan is already
  // on disk and confirmed by this point; failing the publish over a stale-cache
  // hint would trade a real record for a cosmetic one.
  try { touchLastModified_(); }
  catch (e) { Logger.log('lastModified bump failed after publish (non-fatal, plan is stored): ' + e.message); }
  // War Room write is deliberately AFTER the archive write and deliberately
  // cannot fail the publish. The plan is the record; the metrics cell is a
  // downstream courtesy. Anything that goes wrong comes back as a message the
  // client shows next to the publish result.
  let warRoom = null;
  try {
    warRoom = writeWarRoomPlanCost_(date, Number(snap.warRoomPerUnit));
  } catch (e) {
    warRoom = { ok: false, message: 'War Room: unexpected error — ' + e.message + '. Plan published; nothing written.' };
  }
  if (warRoom) writeAuditLog_(user.email, 'war_room_write', weekLabel, day, warRoom.message);
  // Arm the email. Deliberately last and deliberately non-fatal — an armed
  // flag is a reminder, not a record, and must never cost a published plan.
  try { armPlanEmail_(weekLabel, day, date); }
  catch (e) { Logger.log('plan email arm failed (non-fatal): ' + e.message); }
  let asm20 = null;
  try { asm20 = writeAssemblySequencing20_(snap, date); }
  catch (e) { asm20 = { ok: false, message: 'Assembly Sequencing 2.0: unexpected error — ' + e.message }; }
  if (asm20) writeAuditLog_(user.email, 'asm20_backup', weekLabel, day, asm20.message);
  return { ok: true, version: version, rows: rows.length, verified: verified,
           warRoom: warRoom, asm20: asm20 };
  } finally {
    // Released even when a verify failure throws — a stuck lock would block
    // every later publish for the full 30 seconds apiece.
    try { lock.releaseLock(); } catch (e) {}
  }
}
// ─── WAR ROOM: Assembly $ / unit plan (v0.4.51) ──────────────────────────────
// Replaces loadDailyEmailToRow91, which searched Gmail for the daily Assembly
// Plan email and scraped the first $0.xxx out of the body. That approach only
// ever worked when the plan's date was TODAY and when the mail came from one
// specific sender; publishing writes the cell directly instead, keyed off the
// plan's own date, so a Friday plan published on Thursday lands correctly.
//
// Column matching, in order of preference:
//   1. exact date match in row 1 whose row 3 weekday agrees  → write
//   2. no match, or weekday disagrees → derive the column arithmetically from
//      a verified anchor and confirm the neighbours read date−1 and date+1
//   3. neighbours disagree too → refuse, and say why
// Step 2 exists because the header has been a perfectly contiguous daily
// sequence for its whole life (259 columns, no gaps, no duplicates), so a
// single mistyped cell is recoverable from its surroundings. Step 3 is for
// when the structure itself has changed, which is not a typo.
function _wrParseDate_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  }
  const m = String(v == null ? '' : v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
    return (d.getMonth() === Number(m[1]) - 1 && d.getDate() === Number(m[2])) ? d : null;
  }
  const iso = String(v == null ? '' : v).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  return null;
}
function _wrDayNum_(d) { return Math.round(d.getTime() / 86400000); }
function _wrFmt_(d) { return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); }

function writeWarRoomPlanCost_(planDateRaw, perUnit) {
  const planDate = _wrParseDate_(planDateRaw);
  if (!planDate) return { ok: false, message: 'War Room: plan has no usable date, nothing written.' };
  if (!(typeof perUnit === 'number' && isFinite(perUnit) && perUnit > 0)) {
    return { ok: false, message: 'War Room: no $/unit to write (plan has no units?), nothing written.' };
  }
  let sheet;
  try {
    sheet = SpreadsheetApp.openById(WAR_ROOM_SHEET_ID).getSheetByName(WAR_ROOM_TAB);
  } catch (e) {
    return { ok: false, message: 'War Room: cannot open the sheet — ' + e.message + '. Plan published; row ' + WAR_ROOM_COST_ROW + ' not written.' };
  }
  if (!sheet) return { ok: false, message: 'War Room: tab "' + WAR_ROOM_TAB + '" not found. Plan published; nothing written.' };

  const lastCol = sheet.getLastColumn();
  if (lastCol < 2) return { ok: false, message: 'War Room: date header row is empty.' };
  const hdr = sheet.getRange(WAR_ROOM_DATE_ROW, 1, 1, lastCol).getValues()[0];
  const dow = sheet.getRange(WAR_ROOM_DOW_ROW, 1, 1, lastCol).getDisplayValues()[0];
  const DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const wantDow = DOW[planDate.getDay()];
  const parsed = hdr.map(_wrParseDate_);
  const target = _wrDayNum_(planDate);

  // 1 — exact match, weekday agreeing. More than one such column is refused
  // rather than resolved: the old loader took the first and could be silently
  // wrong, and writing another team's column is worse than writing nothing.
  const exact = [];
  for (let i = 0; i < parsed.length; i++) {
    if (parsed[i] && _wrDayNum_(parsed[i]) === target) exact.push(i + 1);
  }
  const clean = exact.filter(function(c) {
    const w = String(dow[c - 1] || '').trim();
    return !w || w === wantDow;
  });
  if (clean.length === 1) {
    sheet.getRange(WAR_ROOM_COST_ROW, clean[0]).setValue(perUnit);
    return { ok: true, column: clean[0],
      message: 'War Room: wrote $' + perUnit.toFixed(3) + ' to row ' + WAR_ROOM_COST_ROW +
               ', column ' + _wrColName_(clean[0]) + ' (' + _wrFmt_(planDate) + ').' };
  }
  if (clean.length > 1) {
    return { ok: false, message: 'War Room: ' + clean.length + ' columns in row 1 read ' + _wrFmt_(planDate) +
      '. Refusing to guess which one — fix the duplicate header and republish. Nothing written.' };
  }

  // 2 — derive by position. Anchor on the nearest column whose date parses,
  // whose weekday agrees, and whose own neighbours are one day either side.
  let anchor = -1, anchorDay = 0;
  for (let i = 0; i < parsed.length; i++) {
    if (!parsed[i]) continue;
    const w = String(dow[i] || '').trim();
    if (w && w !== DOW[parsed[i].getDay()]) continue;
    const dn = _wrDayNum_(parsed[i]);
    const L = parsed[i - 1], R = parsed[i + 1];
    const okL = !L || _wrDayNum_(L) === dn - 1, okR = !R || _wrDayNum_(R) === dn + 1;
    if (!okL || !okR) continue;
    if (anchor === -1 || Math.abs(dn - target) < Math.abs(anchorDay - target)) { anchor = i; anchorDay = dn; }
  }
  if (anchor === -1) {
    return { ok: false, message: 'War Room: no column for ' + _wrFmt_(planDate) +
      ' and the header is too irregular to derive one. Nothing written.' };
  }
  const idx = anchor + (target - anchorDay);
  if (idx < 0 || idx >= parsed.length) {
    return { ok: false, message: 'War Room: ' + _wrFmt_(planDate) +
      ' falls outside the date header (it runs to ' +
      (parsed[parsed.length - 1] ? _wrFmt_(parsed[parsed.length - 1]) : '?') + '). Nothing written.' };
  }
  const L2 = parsed[idx - 1], R2 = parsed[idx + 1];
  const bracketed = (L2 && _wrDayNum_(L2) === target - 1) || (R2 && _wrDayNum_(R2) === target + 1);
  const dowOk = !String(dow[idx] || '').trim() || String(dow[idx]).trim() === wantDow;
  if (!bracketed || !dowOk) {
    return { ok: false, message: 'War Room: no column reads ' + _wrFmt_(planDate) +
      ' and position ' + _wrColName_(idx + 1) + ' does not check out against its neighbours. Nothing written.' };
  }
  sheet.getRange(WAR_ROOM_COST_ROW, idx + 1).setValue(perUnit);
  return { ok: true, column: idx + 1, byPosition: true,
    message: 'War Room: wrote $' + perUnit.toFixed(3) + ' to row ' + WAR_ROOM_COST_ROW + ', column ' +
             _wrColName_(idx + 1) + ' BY POSITION — that header cell reads "' +
             String(hdr[idx] == null ? '(blank)' : hdr[idx]) + '" but its neighbours confirm ' +
             _wrFmt_(planDate) + '. Worth fixing the header.' };
}
function _wrColName_(n) {
  let s = '';
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
// ─── ASSEMBLY PLAN EMAIL (v0.4.51) ───────────────────────────────────────────
// The daily plan email used to be hand-written off a spreadsheet. It now
// renders from the published snapshot, but sending stays a deliberate human
// act: publishing ARMS the email, a person sends it. The armed/sent state is
// keyed by week/day in the State Store rather than held in the session, so an
// unsent plan keeps nagging across reloads and across people until someone
// actually sends it. Body HTML is NOT stored — it is re-rendered from the
// published plan on demand, so a stored email can never drift from the plan
// it describes.
// The deployed web-app URL, for the "open the plan" link in the email. Only
// the server can resolve it; the client caches it after load.
// Holiday Planning produces an ask for Demand Planning, and an ask has to leave
// the app. A Sheet rather than Slides because the useful half is a column of
// numbers somebody will paste into a plan — Slides would make it a picture of
// numbers. Cori, 2026-10-02.
//
// A NEW file each time, named for the week and the moment. These are proposals;
// overwriting last week’s would destroy the record of what was proposed when,
// and nothing here is the system of record anyway.
//
// The client does the modelling — the engine lives there — so this takes the
// finished rows and only writes them. It invents no numbers of its own.
function exportHolidayPlan(payload) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.canEditRules && !user.isSandboxUser) throw new Error('Not authorized');
  const p = (typeof payload === 'string') ? JSON.parse(payload) : (payload || {});
  if (!p.week || !p.options || !p.options.length) throw new Error('Nothing to export — run the options first.');

  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const ss = SpreadsheetApp.create('Holiday Plan — ' + p.week + ' — ' + stamp);
  const sh = ss.getSheets()[0];
  sh.setName('Options');

  const rows = [];
  rows.push(['Holiday plan', p.week, '', '', '', '', '', '', '', '', '']);
  rows.push(['Holiday', p.holiday || '', '', 'Week total', p.total || '', '', 'Evenness', p.even == null ? '' : p.even, '', 'Built', stamp]);
  rows.push(['Day split and mix from', (p.shapeWeeks || []).join(', '), '', p.shapeBasis || '', '', '', '', '', '', 'By', user.email || '']);
  rows.push([]);

  const DAYS = p.days || [];
  rows.push(['Option'].concat(DAYS).concat(['Shifts worked', 'Shifts lost', 'Labor', 'Holiday pay', 'Total', 'vs baseline']));
  p.options.forEach(function(o) {
    rows.push([o.name].concat((o.split || []).map(function(v) { return v === null ? 'closed' : v; }))
      .concat([o.offered, o.lost, o.labor, o.holiday, o.total, o.baseline ? '' : o.delta]));
  });
  rows.push([]);

  // The whole point of the export: the daily numbers to hand back.
  rows.push(['TO SEND DEMAND PLANNING', p.pick ? p.pick.name : '']);
  rows.push(['Day', 'Date', 'Units']);
  if (p.pick && p.pick.rows) p.pick.rows.forEach(function(r) { rows.push([r.day, r.date, r.units]); });

  const width = rows.reduce(function(m, r) { return Math.max(m, r.length); }, 0);
  const padded = rows.map(function(r) { while (r.length < width) r.push(''); return r; });
  sh.getRange(1, 1, padded.length, width).setValues(padded);   // one write
  sh.getRange(1, 1, 1, width).setFontWeight('bold');
  sh.getRange(5, 1, 1, width).setFontWeight('bold');
  sh.setFrozenRows(5);

  // Money should read as money. The four cost columns sit after the day columns
  // and the two shift counts, so their position follows the week, not a constant.
  const nDays = DAYS.length;
  const firstCost = 1 + nDays + 2 + 1;        // Option + days + worked/lost, 1-based
  const nOpts = p.options.length;
  if (nOpts > 0) {
    sh.getRange(6, firstCost, nOpts, 4).setNumberFormat('$#,##0');
    sh.getRange(6, 2, nOpts, nDays).setNumberFormat('#,##0');
  }
  // and the split that gets handed over — 'closed' rows stay text, which a
  // number format leaves alone.
  if (p.pick && p.pick.rows && p.pick.rows.length) {
    sh.getRange(rows.length - p.pick.rows.length + 1, 3, p.pick.rows.length, 1).setNumberFormat('#,##0');
  }
  for (let i = 1; i <= width; i++) sh.autoResizeColumn(i);

  // ── Cuts, on their own tab ────────────────────────────────────────────────
  // Only written when the cut table has actually been run. An empty heading
  // reads as 'we looked and found nothing', which is not the same thing.
  if (p.cuts || p.cutScenarios) writeCutTabs_(ss, p, user);

  try { writeAuditLog_(user.email, 'export_holiday_plan', p.week, '', ss.getId()); } catch (e) {}
  return { url: ss.getUrl(), name: ss.getName() };
}

// The two cut tables, laid out the way the screen reads them: what each SKU is
// worth, then what each option costs with them all taken out. Money formats are
// applied by range because the columns move with the content.
function writeCutTabs_(ss, p, user) {
  const sh = ss.insertSheet('Cuts');
  const rows = [];
  const money = [];   // [firstRow, firstCol, nRows, nCols] to format as $
  const plain = [];   // the same, as #,##0

  if (p.cuts) {
    const C = p.cuts;
    rows.push(['WORTH CUTTING?', '', '', '', '', '', '', '']);
    rows.push(['Under (units/week)', C.wkMax || '', 'or under on any day', C.dayMax || '',
               'Food & packaging from', C.costDay || '', 'Processing $/unit', C.procRate || 0]);
    if (C.unpriced) {
      rows.push(['NOTE', C.unpriced + ' of these have no food or packaging cost \u2014 those rows are labor only']);
    }
    rows.push([]);
    rows.push(['SKU', 'Units that week', 'Thinnest day', 'On', 'Food', 'Packaging',
               'Labor (assembly + processing)', 'Total saved', 'What else changes']);
    const first = rows.length + 1;
    (C.rows || []).forEach(function(r) {
      rows.push([r.sku, r.units, r.thinUnits, r.thinDay, r.food, r.pkg, r.labor, r.saved, r.note]);
    });
    if (C.rows && C.rows.length) {
      plain.push([first, 2, C.rows.length, 2]);
      money.push([first, 5, C.rows.length, 4]);
    }
    rows.push([]);
  }

  if (p.cutScenarios) {
    const S = p.cutScenarios;
    rows.push(['WHAT EACH OPTION COSTS IF WE CUT ' + (S.skus || []).length]);
    rows.push(['Cut', (S.skus || []).join(', ')]);
    rows.push(['Food & packaging and PV are NOT in Total \u2014 the week builds the same units whichever days close']);
    if (S.noPv && S.noPv.length) {
      rows.push(['NOTE', 'No sale price for ' + S.noPv.join(', ') + ' \u2014 PV given up is understated']);
    }
    rows.push([]);
    rows.push(['Option', 'Labor (assembly + processing)', 'Holiday pay', 'Less: saved by cutting',
               'Total', 'vs baseline', 'F&P we would not spend', 'PV we would not make', 'Net']);
    const first = rows.length + 1;
    (S.rows || []).forEach(function(r) {
      rows.push([r.name, r.labor, r.holiday || '', -r.laborSaved, r.total,
                 r.baseline ? '' : r.vsBase, r.fpAvoided, -r.pvLost, r.net]);
    });
    if (S.rows && S.rows.length) money.push([first, 2, S.rows.length, 8]);
  }

  const width = rows.reduce(function(m, r) { return Math.max(m, r.length); }, 0);
  const padded = rows.map(function(r) { while (r.length < width) r.push(''); return r; });
  sh.getRange(1, 1, padded.length, width).setValues(padded);   // one write
  money.forEach(function(m) { sh.getRange(m[0], m[1], m[2], m[3]).setNumberFormat('$#,##0'); });
  plain.forEach(function(m) { sh.getRange(m[0], m[1], m[2], m[3]).setNumberFormat('#,##0'); });
  sh.getRange(1, 1, 1, width).setFontWeight('bold');
  for (let i = 1; i <= width; i++) sh.autoResizeColumn(i);
}

// ─── SLACK NOTIFY (v0.4.169) ─────────────────────────────────────────────────
// Cori messages Samad and Matt by hand whenever pushed demand lands and is ready
// to publish. She is away from 2026-10-09, so it has to happen without her.
//
// Hung on importPushedDemand rather than on a timer or on the Planner side. The
// Planner pushes and never learns whether the import succeeded, so anything sent
// from there would be announcing a hope. This fires on the one event that means
// the data is actually in: a day written into the demand store.
//
// The webhook URL is a CREDENTIAL and this repo is public, so it lives in Script
// Properties and is never returned to the client — getSlackStatus says whether
// one is set and how the last post went, never what it is.
// The notice fires when demand actually LANDS — that is the thing Cori wants
// announced. What it must never do is repeat itself.
//
// On 2026-10-15 one import named 10/15 and 10/16 when neither had changed: both
// were already loaded and the run rewrote them with identical numbers. The data
// was never wrong, but the message was, and that channel is Samad's and Matt's.
//
// The cause of that rewrite is still open. The guard does not depend on finding
// it: notifyPushedDemand_ names only days whose per-SKU quantities actually
// moved, so a no-op rewrite is silent whatever the skip logic does. An import
// where nothing moved says nothing at all.
//
// This constant stays as a kill switch. Set it false to silence the channel
// without touching the webhook or stopping the import.
const NOTIFY_PUSHED_DEMAND = true;

const SLACK_WEBHOOK_KEY = 'slackWebhookUrl';
const SLACK_LAST_KEY    = 'slackLastResult';

function setSlackWebhook(url) {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  const u = String(url || '').trim();
  if (!u) throw new Error('Paste the webhook URL first.');
  if (!/^https:\/\/hooks\.slack\.com\//.test(u)) {
    throw new Error('That is not a Slack webhook. It should start https://hooks.slack.com/');
  }
  PropertiesService.getScriptProperties().setProperty(SLACK_WEBHOOK_KEY, u);
  writeAuditLog_(getCurrentUser().email, 'slack_webhook_set', '', '', '');
  return { ok: true };
}
function clearSlackWebhook() {
  if (!getCurrentUser().isAdmin) throw new Error('Not authorized');
  PropertiesService.getScriptProperties().deleteProperty(SLACK_WEBHOOK_KEY);
  writeAuditLog_(getCurrentUser().email, 'slack_webhook_cleared', '', '', '');
  return { ok: true };
}
function getSlackStatus() {
  if (!getCurrentUser().isAdmin) return { admin: false };
  const sp = PropertiesService.getScriptProperties();
  const url = sp.getProperty(SLACK_WEBHOOK_KEY) || '';
  let last = null;
  try { last = JSON.parse(sp.getProperty(SLACK_LAST_KEY) || 'null'); } catch (e) {}
  // Only ever the tail, so someone can confirm WHICH hook without reading it.
  return { admin: true, set: !!url, tail: url ? url.slice(-6) : '', last: last };
}

// Posts, records how it went, and NEVER throws into the caller. A notification
// failing must not take down the import that triggered it — the demand landing
// is the job, telling people is the courtesy.
function postSlack_(text) {
  const sp = PropertiesService.getScriptProperties();
  const url = sp.getProperty(SLACK_WEBHOOK_KEY);
  const stamp = { at: new Date().toISOString(), ok: false, message: '' };
  if (!url) { stamp.message = 'no webhook set'; sp.setProperty(SLACK_LAST_KEY, JSON.stringify(stamp)); return stamp; }
  try {
    const res = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ text: text }), muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    stamp.ok = (code === 200);
    stamp.message = stamp.ok ? 'sent' : ('Slack returned ' + code + ': ' + res.getContentText().slice(0, 120));
  } catch (e) {
    stamp.message = e.message;
  }
  sp.setProperty(SLACK_LAST_KEY, JSON.stringify(stamp));
  Logger.log('postSlack_: ' + stamp.message);
  return stamp;
}
function testSlackWebhook() {
  const user = getCurrentUser();
  if (!user.isAdmin) throw new Error('Not authorized');
  return postSlack_(':white_check_mark: Test from Sequins — sent by ' + user.email + '. This is what the demand notice will look like.');
}

// One message per import, never one per day: the trigger runs every 15 minutes
// and a backfill can land several days at once. A run that imported nothing says
// nothing at all.
// Cori’s own wording, which she has been sending by hand for months:
//
//     9/30 is available in Sequins ✨
//
// No units, no week label, no finish times. She asked for the date and the fact,
// and a notice people actually read beats one that carries everything it could.
// v0.4.169 shipped my version of this; this is hers, plus the link she liked —
// on its own line so the sentence stays intact.
//
// One message per import, never one per day. Three pushes land on a Friday at
// different times, so three messages is expected and correct — what would be
// wrong is three messages for one import. A run that imports nothing says
// nothing.
function notifyPushedDemand_(items) {
  // 'changed' is set by importPushedDemand for every day it writes: false when
  // the day was rewritten with the quantities it already had. Those are real
  // writes and belong in the Audit Log, but there is nothing to tell anyone.
  const done = (items || []).filter(function(i) {
    return i.action !== 'skip' && i.date && i.changed !== false;
  });
  if (!done.length) return;
  const seen = {}, dates = [];
  done.forEach(function(i) {
    // yyyy-mm-dd -> m/d, the way she writes it
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(i.date));
    const label = m ? (parseInt(m[2], 10) + '/' + parseInt(m[3], 10)) : String(i.date);
    if (seen[label]) return;
    seen[label] = true; dates.push(label);
  });
  let list;
  if (dates.length === 1) list = dates[0] + ' is';
  else if (dates.length === 2) list = dates[0] + ' and ' + dates[1] + ' are';
  else list = dates.slice(0, -1).join(', ') + ' and ' + dates[dates.length - 1] + ' are';
  const url = getWebAppUrl();
  postSlack_(list + ' available in Sequins :sparkles:' +
             (url ? ('\n<' + url + '|Open Sequins>') : ''));
}

// ScriptApp.getService().getUrl() is NOT the address anyone opens. On 2026-10-02
// the Slack link landed on "Sorry, unable to open the file at this time": getUrl()
// returned a THIRD deployment id, neither @HEAD nor the versioned /exec the floor
// and planners load. Same script, dead address. It is not a reliable source and
// nothing should go back to it.
//
// The live /exec is written here on purpose, even though the repo is public.
// appsscript.json sets access DOMAIN, so this url admits farmersfridge.com and
// nobody else, and every server function re-checks the caller's role regardless.
// That makes it an identifier like the sheet ids already in this repo, not a
// credential. The webhook, which IS a credential, stays in Script Properties.
//
// If the deployment is ever recreated rather than updated, this line changes with
// it — `clasp deployments`, the @<number> entry.
const APP_URL = 'https://script.google.com/a/macros/farmersfridge.com/s/' +
                'AKfycbwYyFv4K3NL2j9y-lMEwJ0BO5Su42yi-HzQeuLTSWpj-5odQXOdq8XEhRwrA3sFCq44/exec';

function getWebAppUrl() {
  return APP_URL;
}
// The same URL with the Workspace domain segment stripped. getUrl() returns
// script.google.com/a/farmersfridge.com/macros/s/.../exec, and that /a/<domain>/
// prefix forces a Workspace sign-in no matter what the deployment's access is
// set to — so an external viewer following it lands on "unable to open the
// file" rather than the plan. The plain /macros/s/.../exec form is the one that
// honours "Anyone". Internal links keep using getWebAppUrl(); only the external
// link needs this.
function getPublicWebAppUrl() {
  return String(getWebAppUrl() || '')
    .replace(/\/a\/macros\/[^\/]+\//, '/macros/')
    .replace(/\/a\/[^\/]+\/macros\//, '/macros/');
}
function planEmailAll_() {
  const rows = stateStoreRead_()['planEmail'] || {};
  const out = {};
  Object.keys(rows).forEach(function(wk) {
    out[wk] = {};
    Object.keys(rows[wk]).forEach(function(d) { out[wk][d] = rows[wk][d].payload; });
  });
  return out;
}
function armPlanEmail_(weekLabel, day, dateStr) {
  stateStorePut_('planEmail', weekLabel, day, {
    status: 'pending', date: dateStr || '', armedAt: new Date().toISOString()
  });
}
// Publishing again re-arms: the numbers moved, so a previously-sent email is
// now stale and someone needs to send the new one.
function sendAssemblyPlanEmail(weekLabel, day, subject, htmlBody) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  const rules = getSection_(STATE_KEYS.sequencingRules) || {};
  const to = String(rules.planEmailRecipients || '').split(/[,;\s]+/)
    .filter(function(a) { return a.indexOf('@') > 0; }).join(',');
  if (!to) throw new Error('No recipients set. Sequencing Rules \u2192 Assembly plan email \u2192 Recipients.');
  if (!subject) throw new Error('No subject line \u2014 refusing to send.');
  if (!htmlBody) throw new Error('No email body \u2014 refusing to send.');
  const cc = String(rules.planEmailCc || '').split(/[,;\s]+/)
    .filter(function(a) { return a.indexOf('@') > 0; }).join(',');
  const opts = { to: to, subject: subject, htmlBody: htmlBody, name: 'Sequins \u2728' };
  if (cc) opts.cc = cc;
  MailApp.sendEmail(opts);
  stateStorePut_('planEmail', weekLabel, day, {
    status: 'sent', subject: subject, sentBy: user.email,
    sentAt: new Date().toISOString(), to: to, cc: cc || ''
  });
  writeAuditLog_(user.email, 'send_plan_email', weekLabel, day, subject + ' \u2192 ' + to);
  return { ok: true, to: to, cc: cc || '', sentBy: user.email };
}
// Dismissing is NOT sending. It clears the nag for a day that genuinely does
// not need an email (a republish to fix a typo, a scenario nobody acts on).
// Recorded so it is visible who decided that.
function dismissPlanEmail(weekLabel, day, reason) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  stateStorePut_('planEmail', weekLabel, day, {
    status: 'dismissed', dismissedBy: user.email,
    dismissedAt: new Date().toISOString(), reason: String(reason || '')
  });
  writeAuditLog_(user.email, 'dismiss_plan_email', weekLabel, day, String(reason || ''));
  return { ok: true };
}
// ─── ASSEMBLY SEQUENCING 2.0 BACKUP WRITE (v0.4.51) ──────────────────────────
// Duplicates the template tab, names it after the plan date, and writes the
// sequence into the two input columns. Everything else on that tab is formulas
// and is left strictly alone — the old tool recalculates the plan itself, which
// is the point: it proves the fallback still works end to end.
//
// Units are written as VALUES, deliberately overwriting the array formula that
// pulls from CMS Demands. That decouples the backup from a feed that may stop.
//
// Refuses rather than half-writes. A backup that looks complete but isn't is
// worse than none, so a line with no block, or a sequence longer than its
// block, aborts the whole thing and reports which line.
function _asm20Blocks_(sheet) {
  const lastRow = Math.min(sheet.getLastRow(), 400);
  const col = sheet.getRange(1, 1, lastRow, 12).getDisplayValues();
  const blocks = {};
  for (let i = 0; i < col.length; i++) {
    if (String(col[i][4] || '').trim() !== '# Units') continue;   // col E marks a header
    const name = String(col[i][2] || '').trim();                  // col C holds the line
    if (!name) continue;
    const rows = [];
    for (let j = i + 1; j < col.length && j < i + 40; j++) {
      const slot = String(col[j][2] || '').trim();
      if (/^\d+$/.test(slot)) rows.push(j + 1);
      else if (String(col[j][3] || '').trim() === 'Total') break;
    }
    if (rows.length) blocks[name.toUpperCase()] = { first: rows[0], last: rows[rows.length - 1], cap: rows.length };
  }
  return blocks;
}
function _asm20TabName_(d, ss) {
  const base = (d.getMonth() + 1) + '.' + d.getDate() + '.' + d.getFullYear();
  if (!ss.getSheetByName(base)) return base;
  for (let n = 2; n < 40; n++) {
    const nm = base + ' (' + n + ')';
    if (!ss.getSheetByName(nm)) return nm;
  }
  return base + ' (' + new Date().getTime() + ')';
}
function writeAssemblySequencing20_(snap, planDateRaw) {
  const d = _wrParseDate_(planDateRaw);
  if (!d) return { ok: false, message: 'Assembly Sequencing 2.0: plan has no usable date, nothing written.' };
  let ss, tpl;
  try {
    ss  = SpreadsheetApp.openById(ASM20_SHEET_ID);
    tpl = ss.getSheetByName(ASM20_TEMPLATE_TAB);
  } catch (e) {
    return { ok: false, message: 'Assembly Sequencing 2.0: cannot open the sheet — ' + e.message + '. Nothing written.' };
  }
  if (!tpl) return { ok: false, message: 'Assembly Sequencing 2.0: tab "' + ASM20_TEMPLATE_TAB + '" not found. Nothing written.' };

  const blocks = _asm20Blocks_(tpl);
  // Validate EVERYTHING before touching the spreadsheet.
  const plan = [], problems = [];
  (snap.lines || []).forEach(function(line) {
    const ls = (snap.lineState || {})[line.id];
    const slots = (ls && ls.slots) || [];
    if (!slots.length) return;
    const key = String(ASM20_LINE_ALIASES[line.id] || line.id).toUpperCase();
    const b = blocks[key];
    if (!b) { problems.push('no block for ' + line.id); return; }
    if (slots.length > b.cap) {
      problems.push(line.id + ' has ' + slots.length + ' SKUs but its block holds ' + b.cap);
      return;
    }
    plan.push({ block: b, slots: slots, startMin: ls.startMin });
  });
  if (problems.length) {
    return { ok: false, message: 'Assembly Sequencing 2.0: not written — ' + problems.join('; ') +
      '. Add the block in ' + ASM20_TEMPLATE_TAB + ' and republish.' };
  }
  if (!plan.length) return { ok: false, message: 'Assembly Sequencing 2.0: nothing sequenced, no tab created.' };

  const name = _asm20TabName_(d, ss);
  let tab;
  try {
    tab = tpl.copyTo(ss).setName(name);
    ss.setActiveSheet(tab); ss.moveActiveSheet(2);
  } catch (e) {
    return { ok: false, message: 'Assembly Sequencing 2.0: could not create tab "' + name + '" — ' + e.message };
  }
  try {
    tab.getRange(ASM20_DATE_CELL).setValue(d);
    plan.forEach(function(p) {
      const cap = p.block.cap, sku = [], qty = [];
      for (let i = 0; i < cap; i++) {
        sku.push([i < p.slots.length ? p.slots[i].sku : '']);
        qty.push([i < p.slots.length ? (p.slots[i].qty || 0) : '']);
      }
      tab.getRange(p.block.first, ASM20_COL_SKU,   cap, 1).setValues(sku);
      tab.getRange(p.block.first, ASM20_COL_UNITS, cap, 1).setValues(qty);
      if (p.startMin != null) {
        tab.getRange(p.block.first, ASM20_COL_START)
           .setValue(Utilities.formatDate(
             new Date(2000, 0, 1, Math.floor(p.startMin / 60), Math.round(p.startMin % 60)),
             Session.getScriptTimeZone(), 'HH:mm:ss'));
      }
    });
    // Blank any block the plan did not use, so a copied template never shows
    // yesterday's SKUs sitting there looking like today's plan.
    const used = {};
    plan.forEach(function(p) { used[p.block.first] = true; });
    Object.keys(blocks).forEach(function(k) {
      const b = blocks[k];
      if (used[b.first]) return;
      const blank = [];
      for (let i = 0; i < b.cap; i++) blank.push(['', '']);
      tab.getRange(b.first, ASM20_COL_SKU, b.cap, 2).setValues(blank);
    });
  } catch (e) {
    return { ok: false, message: 'Assembly Sequencing 2.0: tab "' + name + '" was created but the write failed — ' +
      e.message + '. Check it before relying on it.' };
  }
  return { ok: true, tab: name,
    message: 'Assembly Sequencing 2.0: wrote ' + plan.length + ' lines to tab "' + name + '".' };
}
// Hide dated tabs older than the cutoff. HIDE, never delete — these are the
// fallback record and deleting them is not this function's business.
function hideOldAssembly20Tabs(daysOld) {
  const keep = Number(daysOld) || 3;
  const ss = SpreadsheetApp.openById(ASM20_SHEET_ID);
  const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - keep);
  let n = 0;
  ss.getSheets().forEach(function(sh) {
    const m = String(sh.getName()).trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(\s*\(\d+\))?$/);
    if (!m) return;
    const d = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
    if (d < cutoff && !sh.isSheetHidden()) { sh.hideSheet(); n++; }
  });
  Logger.log('hideOldAssembly20Tabs: hid ' + n + ' tab(s) older than ' + keep + ' days');
  return { ok: true, hidden: n };
}
// Unpublish = append a tombstone version (append-only; history preserved).
function unpublishPlan(weekLabel, day) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner) throw new Error('Not authorized');
  const sheet = planArchiveSheet_();
  // Same lock as savePublishedPlan, and for the same reason: this also reads the
  // version then appends at getLastRow() + 1. An unpublish racing a publish would
  // overwrite the plan's block with a one-row tombstone — losing the plan AND
  // leaving the day looking deliberately unpublished rather than broken.
  const lock = LockService.getScriptLock();
  try { lock.waitLock(30000); }
  catch (e) { throw new Error('Another publish or unpublish is in progress and did not finish within 30 seconds. Nothing was written.'); }
  try {
  const version = nextPlanVersion_(sheet, weekLabel, day);
  const row = [new Date().toISOString(), user.email, version, weekLabel, day, '', '', '', '', 'UNPUBLISHED', '', '', '', '', '', '', '', false, false, false, false, '', '', '', '', '', ''];
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, PLAN_ARCHIVE_HEADER.length).setValues([row]);
  writeAuditLog_(user.email, 'unpublish_plan', weekLabel, day, 'v' + version);
  // Same reason, opposite direction: without this an unpublished day stays on
  // every other screen looking live.
  try { touchLastModified_(); }
  catch (e) { Logger.log('lastModified bump failed after unpublish (non-fatal): ' + e.message); }
  return { ok: true, version: version };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}
// Read the latest published plan for a week/day back from the archive and
// rebuild the snapshot shape the client views expect. null if never published
// (or latest version is a tombstone).
function getPublishedPlan(weekLabel, day) {
  const ss = SpreadsheetApp.openById(PLAN_ARCHIVE_SHEET_ID);
  const sheet = ss.getSheetByName(PLAN_ARCHIVE_TAB);
  const last = sheet ? sheet.getLastRow() : 0;
  if (!sheet || last < 2) return null;
  const H = {}; PLAN_ARCHIVE_HEADER.forEach(function(h, i){ H[h] = i; });
  // STEP 1 — narrow index scan. Read only Version/Week/Day (cols C:E) to find
  // the latest version for this day and the row span it occupies. The archive
  // is append-only, so reading all 25 columns of every row (what this used to
  // do) got steadily slower with every publish, forever.
  const idx = sheet.getRange(2, 3, last - 1, 3).getValues();
  let maxV = 0;
  for (let i = 0; i < idx.length; i++) {
    if (String(idx[i][1]) === String(weekLabel) && String(idx[i][2]) === String(day)) {
      const v = parseInt(idx[i][0], 10) || 0;
      if (v > maxV) maxV = v;
    }
  }
  if (!maxV) return null;
  let firstRow = -1, lastRow = -1;
  for (let i = 0; i < idx.length; i++) {
    if (String(idx[i][1]) === String(weekLabel) && String(idx[i][2]) === String(day) &&
        (parseInt(idx[i][0], 10) || 0) === maxV) {
      const rowNum = i + 2;
      if (firstRow < 0) firstRow = rowNum;
      lastRow = rowNum;
    }
  }
  if (firstRow < 0) return null;
  // STEP 2 — cached rebuild. Keyed on week|day|version, so a new publish bumps
  // the version and invalidates it automatically; nothing stale can be served.
  // CacheService only (expires on its own, holds no source of truth, deletes
  // nothing) — the archive Sheet remains the sole record.
  const ck = 'plan|v2|' + weekLabel + '|' + day + '|' + maxV; // v2 = finishBy-as-minutes
  const cache = CacheService.getScriptCache();
  let hit = null; try { hit = cache.get(ck); } catch (e) { hit = null; }
  if (hit) return hit;
  // STEP 3 — read only that block, not the whole tab.
  const rows = sheet.getRange(firstRow, 1, lastRow - firstRow + 1, PLAN_ARCHIVE_HEADER.length).getValues()
    .filter(function(r){ return String(r[H.Week]) === String(weekLabel) && String(r[H.Day]) === String(day) &&
      (parseInt(r[H.Version], 10) || 0) === maxV; });
  if (!rows.length) return null;
  if (rows.length === 1 && rows[0][H.Type] === 'UNPUBLISHED') return null;
  const B = function(v){ return v === true || v === 'TRUE' || v === 'true'; };
  const lineConfig = getSection_(STATE_KEYS.lineConfig) || [];
  const cfgById = {}; lineConfig.forEach(function(l){ cfgById[l.id] = l; });
  const lineState = {}, jobs = [], unplaced = [], lineSeen = {};
  function ensureLine(id) {
    if (!lineState[id]) { const c = cfgById[id] || {}; lineState[id] = { slots: [], breaks: [], totalMin: 0, totalUnits: 0, hc: c.hc || 0, startMin: 0 }; lineSeen[id] = true; }
    return lineState[id];
  }
  rows.forEach(function(r) {
    const type = r[H.Type];
    if (type === 'SKU') {
      const lss = ensureLine(r[H.Line]);
      const allerg = String(r[H.Allergens] || '').split(',').map(function(s){ return s.trim(); }).filter(function(s){ return !!s; });
      lss.slots.push({ sku: r[H.SKU], qty: Number(r[H.Qty]) || 0, pool: '', labelVersion: String(r[H.LabelVersion] || ''), startClockMin: Number(r[H.StartMin]) || 0, endClockMin: Number(r[H.EndMin]) || 0, allergenSet: allerg, isUSDA: B(r[H.USDA]), isSeed: B(r[H.Seed]), isPreProcessed: B(r[H.PreProcessed]), overridden: B(r[H.Overridden]), overrideMovedBy: r[H.OverrideBy] || '', overrideNote: r[H.Note] || '' });
      jobs.push({ sku: r[H.SKU], qty: Number(r[H.Qty]) || 0, hasAttrs: B(r[H.HasAttrs]) });
    } else if (type === 'BREAK') {
      const lsb = ensureLine(r[H.Line]);
      // v0.4.32: position comes back from SeqPos. Blank means a plan published
      // before v0.4.32 — leave it null rather than coercing to 0, or every old
      // break would render at the TOP of its line. Null keeps the old behaviour
      // (not shown) for those plans; no backfill.
      const bpos = String(r[H.SeqPos] == null ? '' : r[H.SeqPos]).trim();
      const bpn = (bpos === '' || isNaN(Number(bpos))) ? null : Number(bpos);
      lsb.breaks.push({ id: (String(r[H.SKU] || '').indexOf('30') !== -1 ? 'b30' : 'b15'), label: r[H.SKU], durationMin: Number(r[H.DurationMin]) || 0, startClockMin: Number(r[H.StartMin]) || 0, endClockMin: Number(r[H.EndMin]) || 0, blocking: B(r[H.Blocking]), position: bpn, enabled: true });
    } else if (type === 'UNPLACED') {
      unplaced.push({ sku: r[H.SKU], qty: Number(r[H.Qty]) || 0, pool: '', unplacedReason: r[H.Note] || '' });
      jobs.push({ sku: r[H.SKU], qty: Number(r[H.Qty]) || 0, hasAttrs: B(r[H.HasAttrs]) });
    }
  });
  Object.keys(lineState).forEach(function(id) {
    const lsx = lineState[id], c = cfgById[id] || {};
    const p = String(c.startTime || '06:00').split(':'); lsx.startMin = (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
    lsx.slots.sort(function(a, b){ return a.startClockMin - b.startClockMin; });
    lsx.totalUnits = lsx.slots.reduce(function(s, j){ return s + j.qty; }, 0);
    let maxEnd = lsx.startMin;
    lsx.slots.forEach(function(j){ if (j.endClockMin > maxEnd) maxEnd = j.endClockMin; });
    lsx.breaks.forEach(function(b){ if (b.endClockMin > maxEnd) maxEnd = b.endClockMin; });
    lsx.totalMin = maxEnd - lsx.startMin;
  });
  // Order follows Line Config, not the order lines happened to appear in the
  // archive rows — that was the sequencer's internal object order, which is why
  // a published plan came back shuffled while Workbench showed 1, 2, 3.
  // lineLead and caps ride along too: without them a plan reopened from the
  // archive computes lead = 0 and re-derives night from `type`, so its labor
  // numbers disagreed with the ones the same plan produced at publish time.
  function _lineOut_(id) {
    const c = cfgById[id] || {};
    return { id: id, label: c.label || id, startTime: c.startTime || '', hc: c.hc || 0,
             type: c.type || 'day', lineLead: Number(c.lineLead) || 0, caps: c.caps || null };
  }
  const lines = [];
  lineConfig.forEach(function(l){ if (lineSeen[l.id]) lines.push(_lineOut_(l.id)); });
  // Anything published on a line that has since left Line Config still belongs
  // in the plan — appended rather than dropped.
  Object.keys(lineSeen).forEach(function(id){ if (!cfgById[id]) lines.push(_lineOut_(id)); });
  const first = rows[0];
  // Round every minute value to 2dp. The sequencer produces raw floats like
  // 656.8597087378641 and the archive stored them verbatim — 17 chars where 6
  // will do, on every start/end of every slot and break on every line. That
  // bloat is what pushed the response past what google.script.run would carry.
  Object.keys(lineState).forEach(function(id) {
    const L = lineState[id];
    L.totalMin = r2_(L.totalMin); L.startMin = r2_(L.startMin);
    L.slots.forEach(function(s){ s.startClockMin = r2_(s.startClockMin); s.endClockMin = r2_(s.endClockMin); });
    L.breaks.forEach(function(b){ b.startClockMin = r2_(b.startClockMin); b.endClockMin = r2_(b.endClockMin); b.durationMin = r2_(b.durationMin); });
  });
  // Return a JSON STRING, not an object. Sheets hands back real Date objects
  // for the Date/PublishedAt columns, and a deep object graph containing them
  // has to go through the framework's own serializer to reach the browser —
  // which is where a large response can die silently (server logs Completed,
  // the client's success AND failure handlers both never fire, so the view sits
  // on "no published plan" forever). A plain string can't hit that path.
  const out = JSON.stringify({ lineState: lineState, lines: lines, jobs: jobs, unplaced: unplaced,
    publishedBy: String(first[H.PublishedBy] || ''), publishedAt: _asText_(first[H.PublishedAt]),
    scenarioName: String(first[H.Scenario] || 'Baseline'), mode: String(first[H.Mode] || ''),
    date: _asText_(first[H.Date]), finishBy: _finishByMin_(first[H.FinishBy]), version: maxV });
  // 6h TTL. Silently skipped if the payload exceeds CacheService's 100KB cap —
  // a miss just means the read above runs again, never a wrong answer.
  try { cache.put(ck, out, 21600); } catch (e) { Logger.log('plan cache skip: ' + e.message); }
  return out;
}
// ─── AUDIT LOG ────────────────────────────────────────────────────────────────
function writeAuditLog_(email, action, week, day, detail) {
  try {
    const ss    = SpreadsheetApp.openById(AUDIT_SHEET_ID);
    let sheet   = ss.getSheetByName('Sequins Audit');
    if (!sheet) {
      sheet = ss.insertSheet('Sequins Audit');
      sheet.appendRow(['Timestamp','Email','Action','Week','Day','Detail']);
      sheet.getRange(1,1,1,6).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([new Date(), email, action, week||'', day||'', detail||'']);
  } catch(e) {
    Logger.log('Audit log write failed: ' + e.message);
  }
}

/**
 * Logs a SKU move in the Workbench to its own sheet tab — richer record
 * than the general audit log since moves need to show what rules (if any)
 * were broken, and carry an optional note.
 */
function writeSkuMoveLog_(entry) {
  try {
    const ss    = SpreadsheetApp.openById(AUDIT_SHEET_ID);
    let sheet   = ss.getSheetByName('SKU Moves');
    if (!sheet) {
      sheet = ss.insertSheet('SKU Moves');
      sheet.appendRow(['Timestamp','Approved By','Week','Day','SKU','From Line','To Line','Violations','Note']);
      sheet.getRange(1,1,1,9).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([
      new Date(),
      entry.email || '',
      entry.weekLabel || '',
      entry.day || '',
      entry.sku || '',
      entry.fromLine || '',
      entry.toLine || '',
      (entry.violations || []).join('; '),
      entry.note || ''
    ]);
  } catch(e) {
    Logger.log('SKU move log write failed: ' + e.message);
  }
}

/**
 * Saves a manual SKU placement override for a given week/day, and logs it.
 * Overrides are stored separately from the base demand so the sequencer's
 * automatic placement can still run underneath, with overrides applied
 * on top (move SKU X to line Y, regardless of where auto-placement put it).
 */
function saveSkuMove(weekLabel, day, sku, fromLine, toLine, violations, note, position) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner && !user.canEditRules) throw new Error('Not authorized');

  const overrides = stateStoreGet_('overrides');
  if (!overrides[weekLabel]) overrides[weekLabel] = {};
  if (!overrides[weekLabel][day]) overrides[weekLabel][day] = {};

  overrides[weekLabel][day][sku] = {
    line: toLine,
    position: (typeof position === 'number') ? position : null,
    movedBy: user.email,
    movedAt: new Date().toISOString(),
    violations: violations || [],
    note: note || ''
  };

  stateStorePut_('overrides', weekLabel, day, overrides[weekLabel][day]);
  pruneOverridesBeforeCurrentWeek_();

  writeSkuMoveLog_({
    email: user.email, weekLabel, day, sku, fromLine, toLine, violations, note
  });

  return { ok: true };
}

function clearSkuMove(weekLabel, day, sku) {
  const user = getCurrentUser();
  if (!user.isAdmin && !user.isPlanner && !user.canEditRules) throw new Error('Not authorized');

  const overrides = stateStoreGet_('overrides');
  if (overrides?.[weekLabel]?.[day]?.[sku]) {
    delete overrides[weekLabel][day][sku];
    // An emptied day loses its row rather than keeping an empty object.
    if (Object.keys(overrides[weekLabel][day]).length) stateStorePut_('overrides', weekLabel, day, overrides[weekLabel][day]);
    else stateStoreDelete_('overrides', weekLabel, day);
    writeAuditLog_(user.email, 'clear_sku_override', weekLabel, day, sku);
  }
  return { ok: true };
}

function getCurrentUserEmail() {
  return Session.getActiveUser().getEmail();
}

function getRecentSkuMoves(limit) {
  try {
    const ss    = SpreadsheetApp.openById(AUDIT_SHEET_ID);
    const sheet = ss.getSheetByName('SKU Moves');
    if (!sheet || sheet.getLastRow() <= 1) return [];
    const lastRow = sheet.getLastRow();
    const n = Math.min(limit || 100, lastRow - 1);
    const rows = sheet.getRange(lastRow - n + 1, 1, n, 9).getValues();
    return rows.reverse().map(r => ({
      timestamp:  r[0] ? new Date(r[0]).toLocaleString('en-US', {month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true}) : '',
      approvedBy: r[1], weekLabel: r[2], day: r[3], sku: r[4],
      fromLine: r[5], toLine: r[6], violations: r[7], note: r[8]
    }));
  } catch(e) {
    Logger.log('getRecentSkuMoves failed: ' + e.message);
    return [];
  }
}
