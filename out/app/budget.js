// Envelope math, the debt payoff plan, and persistence.
//
// Everything here is arithmetic on the one numbers table in data.js.
// Nothing is hard-coded twice: if a figure changes in data.js, every
// page follows it.

const STORE_KEY = "adeyemi-budget-v1";

// Dollars with cents only where they exist: whole dollars print plain,
// cents print with two decimals.
function money(n) {
  const v = Math.round(n * 100) / 100;
  if (Number.isInteger(v)) return "$" + v.toLocaleString("en-US");
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

// A spending envelope: what is left is assigned plus last month's
// rollover, minus what has been spent.
function available(cat) {
  return cat.assigned + cat.rollover;
}

function remaining(cat) {
  return available(cat) - cat.spent;
}

// A saving fund's balance is what sits in its envelope. The extra debt
// payment is not a fund: its money leaves the household to the card.
function isFund(cat) {
  return cat.group === "savings" && cat.goal;
}

function fundBalance(cat) {
  return cat.assigned + cat.rollover;
}

function groupTotals(state, group) {
  const cats = state.categories.filter(function (c) { return c.group === group; });
  let assigned = 0, rollover = 0, spent = 0;
  for (const c of cats) {
    assigned += c.assigned;
    rollover += c.rollover;
    spent += c.spent;
  }
  return { assigned, rollover, spent, remaining: assigned + rollover - spent, count: cats.length };
}

function totals(state) {
  const needs = groupTotals(state, "needs");
  const wants = groupTotals(state, "wants");
  const savings = groupTotals(state, "savings");
  const assigned = needs.assigned + wants.assigned + savings.assigned;
  const spent = needs.spent + wants.spent + savings.spent;
  const leftInEnvelopes = needs.remaining + wants.remaining;
  const savedThisMonth = state.categories
    .filter(isFund)
    .reduce(function (s, c) { return s + c.assigned; }, 0);
  return {
    needs, wants, savings,
    assigned,
    unassigned: state.household.takeHome - assigned,
    spent,
    leftInEnvelopes,
    savedThisMonth,
    savingsRate: pct(savings.assigned, state.household.takeHome)
  };
}

// The 50/30/20 split, actual against target, for the dashboard bars.
function split(state) {
  const t = totals(state);
  const takeHome = state.household.takeHome;
  const target = state.household.splitTargets;
  return [
    { label: "Needs", actual: t.needs.assigned, actualPct: pct(t.needs.assigned, takeHome), target: target.needs, targetPct: pct(target.needs, takeHome) },
    { label: "Wants", actual: t.wants.assigned, actualPct: pct(t.wants.assigned, takeHome), target: target.wants, targetPct: pct(target.wants, takeHome) },
    { label: "Savings", actual: t.savings.assigned, actualPct: pct(t.savings.assigned, takeHome), target: target.savings, targetPct: pct(target.savings, takeHome) }
  ];
}

// A goal's progress: saved is its envelope balance, monthsLeft counts
// from this month's contribution onward.
function goalProgress(state, goal) {
  const cat = state.categories.find(function (c) { return c.goal === goal.id; });
  const saved = cat ? fundBalance(cat) : 0;
  const left = Math.max(0, goal.target - saved);
  const monthsLeft = left === 0 ? 0 : Math.ceil(left / goal.monthly);
  return { saved, target: goal.target, pct: pct(saved, goal.target), left, monthsLeft, monthly: goal.monthly };
}

// The snowball, month by month. Pay the minimums on every debt, throw
// the extra payment (and every freed minimum) at the smallest balance
// first. Returns one row a month: balance after payment, interest paid,
// and which debt the extra went to.
function payoffPlan(state, extraPerMonth) {
  const debts = state.debts.map(function (d) {
    return { id: d.id, name: d.name, balance: d.balance, apr: d.apr, minimum: d.minimum };
  });
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const rows = [];
  let monthIndex = 0;
  let guard = 0;
  while (debts.some(function (d) { return d.balance > 0; }) && guard < 60) {
    guard += 1;
    // The plan starts in December 2026: month 11 of 2026, counting up.
    const total = 11 + monthIndex;
    const month = months[total % 12] + " " + (2026 + Math.floor(total / 12));
    monthIndex += 1;
    // Smallest balance first; ties go to the higher rate. The focus debt
    // gets its minimum plus the extra payment plus every minimum freed
    // by a debt already paid off; every other live debt gets its minimum.
    const alive = debts.filter(function (d) { return d.balance > 0; });
    const focus = alive.slice().sort(function (a, b) {
      return a.balance - b.balance || b.apr - a.apr;
    })[0];
    const freed = debts
      .filter(function (d) { return d.balance <= 0; })
      .reduce(function (s, d) { return s + d.minimum; }, 0);
    const pool = extraPerMonth + freed;
    let interestThisMonth = 0;
    let paidThisMonth = 0;
    for (const d of debts) {
      if (d.balance <= 0) continue;
      const interest = (d.balance * d.apr) / 100 / 12;
      interestThisMonth += interest;
      let pay = d.minimum + (focus && d.id === focus.id ? pool : 0);
      pay = Math.min(pay, d.balance + interest);
      d.balance = Math.max(0, d.balance + interest - pay);
      paidThisMonth += pay;
    }
    rows.push({
      month,
      focus: focus ? focus.name : "—",
      paid: Math.round(paidThisMonth * 100) / 100,
      interest: Math.round(interestThisMonth * 100) / 100,
      left: Math.round(debts.reduce(function (s, d) { return s + d.balance; }, 0) * 100) / 100,
      storeLeft: Math.round(debts[0].balance * 100) / 100,
      creditLeft: Math.round(debts[1].balance * 100) / 100
    });
  }
  return rows;
}

// The same plan with minimums only, for the "what the minimums cost"
// comparison on the Bills & Debt page.
function minimumsOnlyCost(state) {
  let totalInterest = 0;
  const debts = state.debts.map(function (d) {
    return { balance: d.balance, apr: d.apr, minimum: d.minimum };
  });
  let guard = 0;
  while (debts.some(function (d) { return d.balance > 0; }) && guard < 120) {
    guard += 1;
    for (const d of debts) {
      if (d.balance <= 0) continue;
      const interest = (d.balance * d.apr) / 100 / 12;
      totalInterest += interest;
      d.balance = Math.max(0, d.balance + interest - Math.min(d.minimum, d.balance + interest));
    }
  }
  return { interest: Math.round(totalInterest), months: guard };
}

// --- State: the seeded table, plus whatever the household changed. ---
// Edits live in localStorage under one key; a fresh browser sees the
// seeded numbers exactly as data.js holds them.

function freshState() {
  return {
    household: JSON.parse(JSON.stringify(HOUSEHOLD)),
    categories: JSON.parse(JSON.stringify(CATEGORIES)),
    goals: JSON.parse(JSON.stringify(GOALS)),
    debts: JSON.parse(JSON.stringify(DEBTS)),
    bills: JSON.parse(JSON.stringify(BILLS)),
    trend: JSON.parse(JSON.stringify(TREND)),
    transactions: JSON.parse(JSON.stringify(TRANSACTIONS))
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    const state = freshState();
    // Only the parts the site lets the household change are restored;
    // the method's numbers always come from the seeded table.
    if (Array.isArray(saved.categories)) state.categories = saved.categories;
    if (Array.isArray(saved.bills)) state.bills = saved.bills;
    if (Array.isArray(saved.transactions)) state.transactions = saved.transactions;
    return state;
  } catch (err) {
    return freshState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      categories: state.categories,
      bills: state.bills,
      transactions: state.transactions
    }));
  } catch (err) {
    // A browser that refuses storage still shows the site; edits just
    // do not survive a reload.
  }
}

// --- Actions: every control on the site goes through one of these. ---

function addTransaction(state, categoryId, where, amount) {
  const cat = state.categories.find(function (c) { return c.id === categoryId; });
  if (!cat || !(amount > 0)) return false;
  cat.spent = Math.round((cat.spent + amount) * 100) / 100;
  state.transactions.unshift({
    date: "Nov 26",
    category: categoryId,
    where: where || "Added just now",
    amount: Math.round(amount * 100) / 100
  });
  saveState(state);
  return true;
}

function moveMoney(state, fromId, toId, amount) {
  const from = state.categories.find(function (c) { return c.id === fromId; });
  const to = state.categories.find(function (c) { return c.id === toId; });
  if (!from || !to || fromId === toId || !(amount > 0)) return false;
  if (remaining(from) < amount) return false;
  from.assigned = Math.round((from.assigned - amount) * 100) / 100;
  to.assigned = Math.round((to.assigned + amount) * 100) / 100;
  saveState(state);
  return true;
}

function setAssigned(state, categoryId, amount) {
  const cat = state.categories.find(function (c) { return c.id === categoryId; });
  if (!cat || !(amount >= 0)) return false;
  cat.assigned = Math.round(amount * 100) / 100;
  saveState(state);
  return true;
}

function markBillPaid(state, billName) {
  const bill = state.bills.find(function (b) { return b.name === billName; });
  if (!bill || bill.paid) return false;
  // Marking a bill paid only flips its status. The spent figures are
  // the month-to-date reality and already include the bills that have
  // gone out — touching them here would count the same money twice.
  bill.paid = true;
  saveState(state);
  return true;
}

function resetMonth(state) {
  // Month close: what is left in each spending envelope rolls forward
  // as next month's rollover, and spending resets to zero. Saving
  // funds keep their balance: their rollover becomes the whole balance.
  for (const cat of state.categories) {
    if (isFund(cat)) {
      cat.rollover = fundBalance(cat);
    } else {
      cat.rollover = Math.max(0, remaining(cat));
    }
    cat.spent = 0;
  }
  saveState(state);
}
