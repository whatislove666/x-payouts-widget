// road to X payouts, drawn as a post: verified impressions of the last 90 days and verified followers against the
// X Original Content Rewards thresholds (500K verified impressions in 90 days, 500 verified followers), read from a Google Sheet.
// Setup and the sheet's columns: README.md of https://github.com/whatislove666/x-payouts-widget
// Tab "verified": one row a day from the Original Content Rewards page (captured_at | period | verified impressions (last 90 days) |
// verified followers | all impressions | ok | note): the newest ok row is taken as is. Tab "X stats" (Grok, every night): its first date
// is day 1, its "post views gained today" make the 7 bars, its counts fill the week in extra large.
const SHEET = "YOUR_SHEET_ID", DAILY = "'X stats'!", VER = "'verified'!";   // the id is the long part of the sheet's link, between /d/ and /edit
const GOAL = 500000, GOAL_F = 500, SPAN = 90, HANDLE = "your_handle";         // the X handle, without @
// the week's counts in extra large, found by the heads of the "X stats" columns (the column's place if the head is gone; -1: only if the sheet has it)
const ENG = [["posts", /^posts/i, 6], ["replies + quotes", /repl/i, 7], ["bookmarks", /bookmark/i, 8], ["likes", /\blikes?\b/i, -1], ["reposts", /repost|retweet/i, -1], ["new followers", /followers gained|new followers/i, 4]];
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
// black and white: the ink at lower strengths, so the order holds on a tinted Home Screen too
const BLACK = "#000000", INK = "#FFFFFF", GRAY = "#FFFFFF8F", PAST = "#FFFFFF3B", LINE = "#FFFFFF2E";
// the avatar as 40 x 40 squares, row by row: 64 colors, then 1 letter for each square. tools/avatar_grid.py writes these 2 lines
// from a picture. Left empty, the avatar is the first letter of the handle in a circle
const PAL = "";
const PIX = "";
const ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/";
const FACE = PIX.length === 1600 ? Array.from(PIX, ch => { const k = ABC.indexOf(ch) * 6; return "#" + PAL.slice(k, k + 6); }) : null;

// from start.js, as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// "1 202", "12,400", "5.2k", "+3", "−2" -> a number. "", "n/a", "—" -> null
const num = x => {
  if (typeof x === "number") return isFinite(x) ? x : null;
  const m = String(x ?? "").replace(/[\s,']/g, "").replace("−", "-").match(/^([+-]?)(\d+(?:\.\d+)?)([kKmM]?)$/);
  return m ? (m[1] === "-" ? -1 : 1) * +m[2] * ({ k: 1e3, m: 1e6 }[m[3].toLowerCase()] ?? 1) : null;
};
// 27600 -> "27.6k", 312400 -> "312k". Rounded down, so 500k shows only when it is reached
const short = n => n < 1000 ? String(Math.floor(n)) : n < 1e5 ? Math.floor(n / 100) / 10 + "k" : n < 1e6 ? Math.floor(n / 1000) + "k" : Math.floor(n / 1e5) / 10 + "M";
const need = n => short(n < 1000 ? Math.ceil(n) : Math.ceil(n / 100) * 100);   // what is needed rounds up
const pct = v => v < 9.95 ? (v < 0.05 ? "0" : v.toFixed(1)) + "%" : Math.round(v) + "%";

async function get(tab, range) {
  const r = await connector.call("get_values", { spreadsheetId: SHEET, range: tab + range });
  const d = r.data && typeof r.data === "object" ? (r.data.content ?? r.data) : null;
  if (!d || typeof d !== "object") throw new Error("Google Sheets: no reply for " + range);
  if (d.values === undefined) return [];   // Google leaves an empty range out
  if (!Array.isArray(d.values)) throw new Error("Google Sheets: odd reply for " + range);
  return d.values;
}

function calc(ctx) {
  const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone), first = dayOf(s.first, "UTC");
  const day = isNaN(first) ? null : Math.max(1, today - first + 1);
  const checks = (s.ver ?? []).map(([at, imp, fol, ok]) => ({ day: dayOf(String(at).slice(0, 10), "UTC"), at: String(at), imp, fol, ok })).filter(r => !isNaN(r.day));
  const good = checks.filter(r => r.ok && r.imp != null), byDay = new Map();
  for (const r of good) byDay.set(r.day, r);   // the last good check of each day
  const pts = [...byDay.values()].sort((a, b) => a.day - b.day), last = pts[pts.length - 1], lastAny = checks[checks.length - 1];
  const imp = last ? last.imp : null, fr = [...checks].reverse().find(r => r.ok && r.fol != null);
  // verified followers: the newer of the page's count and Grok's "total verified followers"
  const gf = (s.days ?? []).filter(r => r[2] != null).pop(), gDay = gf ? dayOf(gf[0], "UTC") : NaN;
  const fol = gf && !isNaN(gDay) && (!fr || gDay > fr.day) ? gf[2] : fr ? fr.fol : null;
  // pace: how much the 90-day total grew a day over the last week (the window rolls, so this is an estimate)
  const base = last ? pts.filter(p => p.day <= last.day - 7).pop() ?? (pts.length >= 2 && last.day - pts[0].day >= 2 ? pts[0] : null) : null;
  const rate = base ? Math.max(0, (last.imp - base.imp) / (last.day - base.day)) : null;
  let pace;   // the post's first line
  if (s.ver == null) pace = ["waiting", " for the sheet."];
  else if (imp == null) pace = ["waiting", " for numbers."];
  else if (imp >= GOAL) pace = ["500k reached.", ""];
  else if (day != null && day <= SPAN) {
    const hit = rate > 0 ? day + Math.ceil((GOAL - imp) / rate) : Infinity;
    pace = hit <= SPAN ? ["on pace", " for 500k by day " + hit + "."] : ["need " + need((GOAL - imp) / Math.max(1, SPAN - day)) + "/day", " to make it."];
  } else pace = ["need " + need((GOAL - imp) / SPAN) + "/day", " to make it."];
  // the growth of the verified 90-day total since the check a week ago (it can fall: old days leave the window)
  const span = base ? last.day - base.day : 0, grow = base && base.imp > 0 ? (last.imp - base.imp) / base.imp * 100 : null;
  // post views: 7 days that end with Grok's newest day, yesterday at the earliest (Grok writes late in the evening)
  const views = new Map((s.days ?? []).map(([d, v]) => [dayOf(d, "UTC"), v]).filter(([d, v]) => !isNaN(d) && d <= today && v != null));
  const end = Math.max(today - 1, ...views.keys()), when = d => sayDay(d, "en-US", { month: "short", day: "numeric" });
  const tm = last ? last.at.slice(11, 16) : "", p = imp == null ? null : imp / GOAL * 100;
  // the week's counts: the same 7 days as the bars, and the 7 before them
  const E = s.eng, sum = (j, a, b) => { let t = null; for (const r of E?.rows ?? []) { const d = dayOf(r[0], "UTC"); if (d >= a && d <= b && r[j + 1] != null) t = (t ?? 0) + r[j + 1]; } return t; };
  const top = (E?.best ?? []).filter(b => { const d = dayOf(b[0], "UTC"); return d >= end - 6 && d <= end; }).sort((a, b) => b[2] - a[2])[0];
  return {
    stats: ENG.map(([name, , fix], j) => ({ name, j, on: E ? E.has?.[j] : fix >= 0 })).filter(x => x.on).map(({ name, j }) => ({ name, now: sum(j, end - 6, end), prev: sum(j, end - 13, end - 7) })),
    hasPrev: !isNaN(first) && first <= end - 13, since: isNaN(first) || first <= end - 6 ? "last 7 days" : "since " + when(first),
    best: top ? { id: top[1], v: top[2] } : null,
    today, day, imp, fol, pace,
    grow: grow == null ? "weekly change after 2 checks" : (grow < 0 ? "−" : "+") + pct(Math.abs(grow)) + " verified " + (span >= 7 ? "this week" : "in " + span + " days"),
    down: grow != null && grow < 0,
    week: Array.from({ length: 7 }, (_, i) => ({ letter: sayDay(end - 6 + i, "en-US", { weekday: "narrow" }), v: views.get(end - 6 + i) ?? null })),
    views: views.has(end) ? short(views.get(end)) : "—", viewsDay: end === today ? "today" : end === today - 1 ? "yesterday" : when(end),
    pct: p == null ? "—" : imp >= GOAL ? "100%" : p < 9.95 ? pct(p) : Math.min(99, Math.round(p)) + "%",
    left: day == null ? "" : day < SPAN ? SPAN - day + " days left" : day === SPAN ? "last day" : "rolling 90 days",
    dayText: day == null ? "" : day <= SPAN ? "day " + day + " of 90" : "last 90 days",
    meta: lastAny && !lastAny.ok ? "check failed · " + when(lastAny.day) : last ? "verified " + (tm ? tm + " · " : "") + when(last.day) : "no verified numbers yet",
  };
}

widget = {
  layout: 2,
  initialState: { days: null, ver: null, first: null, at: null, eng: null },
  refreshMinutes: 60,
  async load(ctx) {
    const s = ctx.state, dated = v => /^\d{4}-\d{2}-\d{2}/.test(v);
    const col = await get(DAILY, "A:A"), n = col.length, vcol = await get(VER, "A:A"), m = vcol.length;
    const head = n > 0 ? (await get(DAILY, "A1:N1"))[0] ?? [] : [], at = (re, fix) => { const i = head.findIndex(h => re.test(String(h ?? ""))); return i >= 0 ? i : fix; };
    const daily = n > 1 ? await get(DAILY, "A" + Math.max(2, n - 13) + ":N" + n) : [];   // Grok's 14 newest days: this week and the one before
    const ver = m > 1 ? await get(VER, "A" + Math.max(2, m - 99) + ":F" + m) : [];   // the 99 newest checks
    const rows = daily.filter(r => Array.isArray(r) && dated(String(r[0] ?? ""))), day = r => String(r[0]).slice(0, 10);
    const views = at(/post views/i, 5), vfol = at(/verified followers/i, 2), best = at(/best post/i, 9), cols = ENG.map(([, re, fix]) => at(re, fix));
    s.days = rows.map(r => [day(r), num(r[views]), num(r[vfol])]);
    // 1 number for each count of ENG a day (null where the sheet has no such column); has: which columns the sheet has.
    // The best post of a day: "https://x.com/i/status/<id> (views)". Only its id is kept: the link is built from it
    s.eng = { has: cols.map(i => i >= 0), rows: rows.map(r => [day(r), ...cols.map(i => i >= 0 ? num(r[i]) : null)]),
      best: rows.map(r => { const x = String(r[best] ?? "").match(/x\.com\/\w+\/status\/(\d{5,25})\D*?\((\d[\d\s,.]*[kK]?)\)/); return x ? [day(r), x[1], num(x[2])] : null; }).filter(b => b && b[2] != null) };
    s.ver = ver.filter(r => Array.isArray(r) && dated(String(r[0] ?? ""))).map(r => [String(r[0]).slice(0, 16), num(r[2]), num(r[3]), String(r[5] ?? "").trim().toUpperCase() === "TRUE"]);
    s.first = col.slice(1).map(r => String(r?.[0] ?? "")).find(dated)?.slice(0, 10) ?? null;
    s.at = ctx.now;
  },
  timeline(ctx) { return midnights(ctx.now); },   // the days left change at midnight
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"], medium: ["refresh"] },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, H = ctx.height - 40, c = calc(ctx), share = Math.min(1, (c.imp ?? 0) / GOAL);
    const impN = c.imp == null ? "—" : short(c.imp), folN = c.fol == null ? "—" : String(Math.round(c.fol));
    const root = { containerBackground: { linear: [BLACK, BLACK] }, tint: INK, color: INK, lineGap: 3, padding: 4, ...FULL };
    const T = (s, font, o = {}) => Text(String(s), { font, color: INK, lineLimit: 1, ...o });
    const G = (s, font = 13, o = {}) => T(s, font, { color: GRAY, ...o });
    const avatar = d => FACE ? Dots({ data: FACE, columns: 40, gap: 0, shape: "square", width: d, height: d, clip: "circle", label: "avatar" })
      : ZStack({ width: d, height: d, label: "avatar" }, Circle({ fill: LINE }), T(HANDLE.slice(0, 1).toUpperCase(), d >= 40 ? 20 : d >= 28 ? 15 : 13, { weight: "bold" }));
    const lead = font => T(c.pace.join(""), font, { weight: "semibold", ...LEFT });   // the post's first line, in bold
    const act = (icon, s, o = {}) => HStack({ spacing: 3 }, Icon(icon, { font: 17, color: GRAY }), G(s, 13, o));
    // the 7 bars: the newest day in the ink, the others fainter; a day with no number is a flat mark on the base line
    const bars = (h, letters) => {
      const max = Math.max(1, ...c.week.map(d => d.v ?? 0)), top = h - (letters ? 20 : 0);
      return HStack({ align: "bottom", spacing: letters ? 8 : 5, maxWidth: "infinity", height: h, label: "post views, 7 days" },
        c.week.map((d, i) => VStack({ spacing: 4, maxWidth: "infinity" },
          RoundedRectangle({ radius: 3, fill: i === 6 ? INK : PAST, height: d.v > 0 ? Math.max(4, Math.round(d.v / max * top)) : 3, maxWidth: "infinity", privacy: true, accentable: i === 6 }),
          letters ? T(d.letter, 13, { color: i === 6 ? INK : GRAY, weight: i === 6 ? "semibold" : "regular" }) : null)));
    };
    // the media box of the post: a thin line around the bars
    const media = (pad, o, ...kids) => ZStack(o, RoundedRectangle({ radius: 12, stroke: LINE, lineWidth: 1 }), VStack({ align: "leading", spacing: 6, padding: pad, ...FULL }, kids));

    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      HStack({ spacing: 6, height: 20, ...LEFT }, avatar(20), T(HANDLE, 13, { weight: "semibold" })),
      Spacer({ minLength: 6 }),
      HStack({ align: "baseline", spacing: 3, ...LEFT }, T(impN, 28, { weight: "bold", minScale: 0.7, contentTransition: "numericText", accentable: true }), G("/500k", 13, { fixedSize: true })),
      G("verified", 13, LEFT),
      Spacer({ minLength: 6 }),
      media(8, { height: 40, maxWidth: "infinity", margin: { leading: -4, trailing: -4, bottom: -4 } }, bars(24, false)));

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 8 },
      avatar(28),
      VStack({ align: "leading", spacing: 0, ...FULL },
        HStack({ align: "baseline", spacing: 4, ...LEFT }, T(HANDLE, 13, { weight: "semibold", fixedSize: true }), c.left ? G("· " + c.left, 13) : null),
        VStack({ align: "leading", spacing: 6, padding: { top: 2 }, ...LEFT }, lead(15), T(impN + " of 500k verified.", 15, LEFT)),
        Spacer({ minLength: 6 }),
        media(7, { height: 30, maxWidth: "infinity", margin: { trailing: -4 } }, bars(16, false)),
        Spacer({ minLength: 6 }),
        HStack({ spacing: 10, ...LEFT }, act("users", folN + "/500 followers", { fixedSize: true }), act("chart-bar", c.views + (c.views === "1" ? " view" : " views"), { minScale: 0.7 }))));

    // large, extraLarge, extraWide: the post. boxH is what is left for the media box
    const refresh = Button({ action: "refresh", margin: { top: -4, trailing: -4 } }, Icon("arrow-clockwise", { font: 17, color: GRAY, width: 32, height: 32, frameAlign: "topTrailing", label: "Refresh" }));
    const ring = d => ZStack({ width: d, height: d },
      Circle({ stroke: LINE, lineWidth: 4 }),
      Circle({ stroke: INK, lineWidth: 4, lineCap: "round", trim: [0, Math.max(0.01, share)], rotation: -90, hidden: !(share > 0), privacy: true, accentable: true }),
      T(c.pct, 13, { weight: "semibold" }));
    const post = (w, withRefresh, boxH, xl) => [
      ZStack({ align: "topTrailing", width: w },
        HStack({ spacing: 10, padding: { trailing: withRefresh ? 36 : 0 }, ...LEFT }, avatar(40),
          VStack({ align: "leading", spacing: 6 }, T("road to payouts", 15, { weight: "semibold" }), G("@" + HANDLE + (c.left ? " · " + c.left : ""), 13, { minScale: 0.85 }))),
        withRefresh ? refresh : null),
      VStack({ align: "leading", spacing: 6, padding: { top: 12, bottom: 12 }, width: w },
        lead(15), T(impN + "/500k verified impressions", 15, LEFT), T(folN + "/500 verified followers", 15, LEFT)),
      media(12, { width: w + 8, height: boxH, margin: { leading: -4, trailing: -4 } },
        HStack({ maxWidth: "infinity" }, G("post views · 7 days"), Spacer(), T(c.views + " " + c.viewsDay, 13, { weight: "semibold" })),
        bars(boxH - 24 - 22, true)),
      ...(xl   // extra large: the time and the week's growth beside the ring, so the bars keep their room over the week's counts
        ? [HStack({ width: w, spacing: 8, padding: { top: 10 } }, VStack({ align: "leading", spacing: 4, ...LEFT }, G(c.meta, 13),
            HStack({ spacing: 4 }, G(c.grow, 13), Icon(c.down ? "trend-down" : "trend-up", { font: 17, color: GRAY }))), ring(46))]
        : [G(c.meta, 13, { padding: { top: 10 }, width: w, frameAlign: "leading" }),
          Divider({ padding: { top: 8, bottom: 8 }, width: w }),
          HStack({ width: w, spacing: 4 }, G(c.grow, 13), Icon(c.down ? "trend-down" : "trend-up", { font: 17, color: GRAY }), Spacer(), ring(46))]),
    ];
    const FIXED = 221, FIXED_XL = 188;   // header 42, text 90, then meta 26, divider 17, the ring's row 46; in extra large the ring's row 56
    // the week's counts beside the week before, and the week's best post as a link to it. pitch: the height of a row
    const fmt = v => v == null ? "—" : v < 0 ? "−" + short(-v) : short(v);
    const recent = (w, line, pitch) => VStack({ align: "leading", spacing: 0, width: w }, line ? Divider({ padding: { top: 12, bottom: 10 }, width: w }) : null,
      HStack({ spacing: 8, height: 20, width: w }, T(c.since, 13, { weight: "semibold", ...LEFT }), G("prev week", 13, { width: 72, frameAlign: "trailing", hidden: !c.hasPrev })),
      c.stats.map(x => HStack({ spacing: 8, height: pitch, width: w }, G(x.name, 13, LEFT),
        T(fmt(x.now), 13, { weight: "semibold", width: 64, frameAlign: "trailing", monospacedDigit: true }),
        G(fmt(x.prev), 13, { width: 72, frameAlign: "trailing", monospacedDigit: true, hidden: !c.hasPrev }))),
      c.best ? Link("https://x.com/i/status/" + c.best.id, HStack({ spacing: 4, height: 32, width: w }, G("best post · " + short(c.best.v) + " views", 13), Icon("arrow-up-right", { font: 17, color: GRAY }), Spacer({ minLength: 0 })))
        : G("best post · —", 13, { height: 32, width: w, frameAlign: "leading" }));

    if (f === "extraWide") {   // the iPad's wide size: the post at the left, the week at the right
      const col = (W - 32) / 2, pitch = Math.min(36, Math.floor((H - 32 - 20 - 32) / c.stats.length));
      return HStack({ ...root, align: "top", spacing: 32 },
        VStack({ align: "leading", spacing: 0, width: col, maxHeight: "infinity" }, ...post(col, false, H - FIXED)),
        VStack({ align: "trailing", spacing: 0, width: col, maxHeight: "infinity" }, refresh, recent(col, false, pitch), Spacer({ minLength: 0 })));
    }
    if (f === "extraLarge") return VStack({ ...root, align: "leading", spacing: 0 }, ...post(W, true, H - FIXED_XL - (23 + 20 + 24 * c.stats.length + 32), true), recent(W, true, 24));
    return VStack({ ...root, align: "leading", spacing: 0 }, ...post(W, true, H - FIXED));
  },
  lockScreen: {
    circular: ctx => { const c = calc(ctx); return Gauge({ value: Math.min(c.imp ?? 0, GOAL), min: 0, max: GOAL, label: "x payouts", valueLabel: c.imp == null ? "—" : short(c.imp), style: "circularCapacity" }); },
    rectangular: ctx => {
      const c = calc(ctx);
      return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
        Text("x payouts" + (c.dayText ? " · " + c.dayText : ""), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text((c.imp == null ? "—" : short(c.imp)) + " / 500k impressions", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: Math.min(c.imp ?? 0, GOAL), total: GOAL }));
    },
    inline: ctx => { const c = calc(ctx); return Text("x payouts " + (c.imp == null ? "—" : short(c.imp)) + " / 500k"); },
  },
};
