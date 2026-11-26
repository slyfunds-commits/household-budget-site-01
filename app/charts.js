// Charts as inline SVG — no library, no network, nothing to load.
// Every chart is a pure function of numbers: give it data, get an SVG
// string back. Colours come from the site palette so a chart can never
// drift away from the design.
//
// All viewBoxes are in real pixels (600 wide), so a chart renders at
// the size it is drawn at — a 100-wide viewBox stretched across a
// 980-pixel column would blow its text up to billboard size.

const CHART = {
  green: "#1e5c3f",
  greenSoft: "#2f7a54",
  amber: "#c98a1b",
  cream: "#f6efe3",
  ink: "#22301f",
  muted: "#6b6f66",
  line: "#d9d2c2",
  red: "#a43d2a"
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// One envelope's month so far: spent against what is available
// (assigned + rollover). The bar lives in a narrow table cell, so its
// 100-wide viewBox stays small there. Over 100% turns red — the
// envelope is empty and the month is not.
function envelopeBar(cat) {
  const avail = available(cat);
  const used = avail > 0 ? Math.min(100, (cat.spent / avail) * 100) : 0;
  const over = cat.spent > avail;
  return '<svg viewBox="0 0 100 12" width="100%" role="img" aria-label="' + esc(cat.name) + ' spent ' + money(cat.spent) + ' of ' + money(avail) + '">'
    + '<rect x="0" y="3" width="100" height="6" rx="3" fill="' + CHART.line + '"/>'
    + '<rect x="0" y="3" width="' + used + '" height="6" rx="3" fill="' + (over ? CHART.red : CHART.greenSoft) + '"/>'
    + '</svg>';
}

// A horizontal bar with a target marker: the actual bar, and a black
// tick showing where the 50/30/20 target sits. Used for the
// needs/wants/savings split on the dashboard.
function splitBar(label, actualPct, targetPct, colour) {
  const W = 600, H = 64;
  const barW = Math.min(W, (actualPct / 100) * W);
  const markX = Math.min(W, (targetPct / 100) * W);
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(label) + ' ' + actualPct + ' percent, target ' + targetPct + ' percent">'
    + '<text x="0" y="15" font-size="13" font-weight="600" fill="' + CHART.ink + '">' + esc(label) + '</text>'
    + '<text x="' + W + '" y="15" text-anchor="end" font-size="13" fill="' + CHART.muted + '">' + actualPct + '% · target ' + targetPct + '%</text>'
    + '<rect x="0" y="24" width="' + W + '" height="16" rx="8" fill="' + CHART.line + '"/>'
    + '<rect x="0" y="24" width="' + barW + '" height="16" rx="8" fill="' + colour + '"/>'
    + '<rect x="' + (markX - 1) + '" y="20" width="2" height="24" fill="' + CHART.ink + '"/>'
    + '<text x="0" y="58" font-size="11" fill="' + CHART.muted + '">Black tick = target</text>'
    + '</svg>';
}

// Monthly trend: spent as bars against take-home as a line, six months.
// Bars are the story (spending stayed under income every month); the
// line is the ceiling it stayed under.
function trendChart(trend) {
  const W = 600, H = 280, padL = 10, padB = 28, padT = 24;
  const maxV = 5000;
  const y = function (v) { return padT + (H - padB - padT) * (1 - v / maxV); };
  const bw = (W - padL * 2) / trend.length;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Monthly spending against take-home, June to November">';
  s += '<line x1="' + padL + '" y1="' + y(4500) + '" x2="' + (W - padL) + '" y2="' + y(4500) + '" stroke="' + CHART.amber + '" stroke-width="2" stroke-dasharray="8 5"/>';
  s += '<text x="' + (W - padL) + '" y="' + (y(4500) - 8) + '" text-anchor="end" font-size="12" fill="' + CHART.amber + '">Take-home $4,500</text>';
  trend.forEach(function (row, i) {
    const x = padL + i * bw + bw * 0.18;
    const w = bw * 0.64;
    const barH = y(0) - y(row.spent);
    s += '<rect x="' + x.toFixed(1) + '" y="' + y(row.spent).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + barH.toFixed(1) + '" rx="3" fill="' + (i === trend.length - 1 ? CHART.green : CHART.greenSoft) + '"/>';
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y(row.spent) - 6).toFixed(1) + '" text-anchor="middle" font-size="12" fill="' + CHART.ink + '">' + money(row.spent) + '</text>';
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="' + CHART.muted + '">' + row.month + '</text>';
  });
  s += '</svg>';
  return s;
}

// A goal's progress: a thick bar with the saved amount, the target, and
// the percentage. The bar is the whole point — a goal with no visible
// progress is just a wish.
function goalBar(goal, progress) {
  const W = 600, H = 52;
  const pctDone = Math.min(100, progress.pct);
  const barW = (pctDone / 100) * W;
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(goal.name) + ' ' + progress.pct + ' percent funded">'
    + '<text x="0" y="14" font-size="13" font-weight="600" fill="' + CHART.ink + '">' + esc(goal.name) + ' — ' + money(progress.saved) + ' of ' + money(progress.target) + '</text>'
    + '<text x="' + W + '" y="14" text-anchor="end" font-size="13" font-weight="600" fill="' + CHART.green + '">' + progress.pct + '%</text>'
    + '<rect x="0" y="22" width="' + W + '" height="16" rx="8" fill="' + CHART.line + '"/>'
    + '<rect x="0" y="22" width="' + barW + '" height="16" rx="8" fill="' + CHART.green + '"/>'
    + '</svg>';
}

// The debt payoff as a shrinking staircase: total debt left after each
// month's payment, from $1,880 to zero. One bar a month, each shorter
// than the last — the shape of getting out of debt.
function debtChart(rows) {
  const W = 600, H = 240, padB = 28, padT = 24;
  const start = 1880;
  const y = function (v) { return padT + (H - padB - padT) * (1 - v / start); };
  const bw = W / rows.length;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Total debt falling from 1,880 dollars to zero over eight months">';
  s += '<text x="4" y="' + (y(start) - 8) + '" font-size="12" fill="' + CHART.ink + '">$1,880 now</text>';
  s += '<text x="' + (W - 4) + '" y="' + (y(0) - 8) + '" text-anchor="end" font-size="12" fill="' + CHART.amber + '">$0 · Jul 2027</text>';
  rows.forEach(function (row, i) {
    const x = i * bw + bw * 0.15;
    const w = bw * 0.7;
    s += '<rect x="' + x.toFixed(1) + '" y="' + y(row.left).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (y(0) - y(row.left)).toFixed(1) + '" rx="3" fill="' + (row.left === 0 ? CHART.amber : CHART.green) + '"/>';
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="' + CHART.muted + '">' + row.month.split(" ")[0] + '</text>';
  });
  s += '</svg>';
  return s;
}
