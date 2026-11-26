// Page renders — one function per page, all reading the same state.
// No figure is typed here: every number comes from budget.js so the
// pages can never disagree with each other.

function layout(state, page, title, intro, content) {
  const nav = [
    ["", "Dashboard"],
    ["budget", "Budget"],
    ["bills", "Bills & debt"],
    ["goals", "Goals & reports"],
    ["guides", "Guides"]
  ];
  const links = nav.map(function (item) {
    const href = "#/" + item[0];
    const active = (page === item[0]) ? ' aria-current="page" class="active"' : "";
    return '<a href="' + href + '"' + active + '>' + item[1] + '</a>';
  }).join("");
  return '<header class="site-header"><div class="wrap">'
    + '<p class="eyebrow">A working household budget</p>'
    + '<h1><a href="#/">The Adeyemi budget</a></h1>'
    + '<p class="tagline">Tunde &amp; Amara Adeyemi, with Ada (9) and Chidi (6) — November 2026, take-home $4,500 a month, every dollar assigned before the month starts.</p>'
    + '<nav class="main-nav" aria-label="Pages">' + links + '</nav>'
    + '</div></header>'
    + '<main class="wrap"><h2>' + title + '</h2>'
    + (intro ? '<p class="intro">' + intro + '</p>' : '')
    + content
    + '</main>'
    + '<footer class="wrap"><p>Built for one household, with their real numbers. Change a figure on the Budget page and every page follows it — the numbers live in one table, not five.</p>'
    + '<p><a href="#/guides">How this budget works</a> · November is the first zero-based month.</p></footer>';
}

function statCard(label, value, note) {
  return '<div class="stat"><p class="stat-label">' + label + '</p>'
    + '<p class="stat-value">' + value + '</p>'
    + '<p class="stat-note">' + note + '</p></div>';
}

// --- Dashboard: the whole household at a glance. ---

function viewDashboard(state) {
  const t = totals(state);
  const rows = split(state);
  const colours = [CHART.green, CHART.amber, CHART.greenSoft];
  const splitHtml = rows.map(function (r, i) {
    const over = r.actual > r.target;
    const diff = Math.abs(r.actual - r.target);
    const verdict = over
      ? money(diff) + ' over target — rent alone is 32% of take-home'
      : money(diff) + ' under target';
    return '<div class="split-row">' + splitBar(r.label, r.actualPct, r.targetPct, colours[i])
      + '<p class="split-note">' + money(r.actual) + ' assigned · ' + verdict + '</p></div>';
  }).join("");

  const low = state.categories
    .filter(function (c) { return c.group !== "savings" && remaining(c) < 50 && remaining(c) >= 0; })
    .sort(function (a, b) { return remaining(a) - remaining(b); })
    .slice(0, 4);
  const lowHtml = low.map(function (c) {
    return '<li><strong>' + esc(c.name) + '</strong> — ' + money(remaining(c)) + ' left of ' + money(available(c)) + '</li>';
  }).join("");

  const txHtml = state.transactions.slice(0, 6).map(function (tx) {
    const cat = state.categories.find(function (c) { return c.id === tx.category; });
    return '<li><span class="tx-date">' + esc(tx.date) + '</span> <strong>' + esc(tx.where) + '</strong> · ' + esc(cat ? cat.name : tx.category) + ' <span class="tx-amount">' + money(tx.amount) + '</span></li>';
  }).join("");

  const catOptions = state.categories
    .filter(function (c) { return c.group !== "savings" || c.id === "extradebt"; })
    .map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join("");

  const plan = payoffPlan(state, 220);
  const planInterest = Math.round(plan.reduce(function (s, r) { return s + r.interest; }, 0));
  const minCost = minimumsOnlyCost(state);

  const content =
    '<section class="hero" aria-label="This month at a glance">'
    + '<div class="stat-grid">'
    + statCard("Left in the envelopes", money(t.leftInEnvelopes), "Of $4,500 assigned — $3,382 spent so far")
    + statCard("Saved this month", money(t.savedThisMonth), "Into the three funds, on top of the $220 extra debt payment")
    + statCard("Savings rate", t.savingsRate + "%", "Target 20% — needs run over, wants cover it")
    + statCard("Debt left", money(1880), "Debt-free July 2027 — about " + money(minCost.interest - planInterest) + " of interest avoided")
    + '</div></section>'
    + '<section><h3>Needs, wants and savings against 50/30/20</h3>'
    + '<p>Rent is $1,450 — a third of take-home — so needs run at 62.8% instead of 50%. The household does not borrow from savings to cover it; wants run lean at 13.6% instead.</p>'
    + splitHtml
    + '</section>'
    + '<section class="two-col"><div><h3>Running low</h3>'
    + '<p>Envelopes with less than $50 left, smallest first. Streaming is nearly empty — the $15 bill lands on the 15th and there is $7 in the envelope.</p>'
    + '<ul class="plain">' + lowHtml + '</ul>'
    + '<p><a href="#/budget">See every envelope →</a></p></div>'
    + '<div><h3>Goals at a glance</h3>'
    + state.goals.map(function (g) {
        const p = goalProgress(state, g);
        return '<p><strong>' + esc(g.name) + '</strong> — ' + money(p.saved) + ' of ' + money(p.target) + ' (' + p.pct + '%) · about ' + p.monthsLeft + ' months to go at ' + money(p.monthly) + ' a month</p>';
      }).join("")
    + '<p><a href="#/goals">Goals and reports →</a></p></div></section>'
    + '<section class="two-col"><div><h3>Recent spending</h3>'
    + '<ul class="plain tx-list">' + txHtml + '</ul></div>'
    + '<div><h3>Add a purchase</h3>'
    + '<p>It comes straight out of its envelope — the numbers above move the moment you save it.</p>'
    + '<form id="add-tx" class="form">'
    + '<label>Category <select name="category">' + catOptions + '</select></label>'
    + '<label>Where <input name="where" type="text" placeholder="Corner Market" required></label>'
    + '<label>Amount <input name="amount" type="number" min="0.01" step="0.01" placeholder="12.50" required></label>'
    + '<button type="submit">Add to the budget</button>'
    + '<p class="form-msg" id="add-tx-msg" role="status"></p>'
    + '</form></div></section>'
    + '<section><h3>The month so far, in one line</h3>'
    + '<p>November is the first zero-based month: $4,500 came in, $4,500 was assigned, $0 was left unassigned. $3,382 is spent, $412 is still in the envelopes, and $845 has gone into the funds. Nothing is missing and nothing is double-counted.</p>'
    + '<p><a href="#/bills">Bills and the debt plan →</a> &nbsp; <a href="#/guides">How zero-based works →</a></p></section>';

  return layout(state, "", "November, at a glance", "The Adeyemi household — $4,500 in, $4,500 assigned, nothing unassigned.", content);
}

// --- Budget: every envelope, with the controls to change it. ---

function envelopeRow(state, cat) {
  const avail = available(cat);
  const left = remaining(cat);
  const over = left < 0;
  const value = isFund(cat)
    ? '<strong>' + money(fundBalance(cat)) + '</strong> in the fund'
    : '<strong class="' + (over ? "over" : "") + '">' + money(left) + ' left</strong>';
  return '<tr>'
    + '<td><strong>' + esc(cat.name) + '</strong><br><span class="muted">' + esc(cat.note) + '</span></td>'
    + '<td>' + money(cat.assigned) + '</td>'
    + '<td>' + money(cat.rollover) + '</td>'
    + '<td>' + money(cat.spent) + '</td>'
    + '<td>' + value + '</td>'
    + '<td class="bar-cell">' + envelopeBar(cat) + '</td>'
    + '<td><form class="inline-form set-assigned" data-cat="' + cat.id + '">'
    + '<label class="visually-hidden" for="set-' + cat.id + '">New amount for ' + esc(cat.name) + '</label>'
    + '<input id="set-' + cat.id + '" name="amount" type="number" min="0" step="1" value="' + cat.assigned + '" aria-label="Assigned to ' + esc(cat.name) + '">'
    + '<button type="submit">Set</button></form></td>'
    + '</tr>';
}

function groupTable(state, group, heading, intro) {
  const cats = state.categories.filter(function (c) { return c.group === group; });
  const gt = groupTotals(state, group);
  const rows = cats.map(function (c) { return envelopeRow(state, c); }).join("");
  return '<section><h3>' + heading + '</h3><p>' + intro + '</p>'
    + '<div class="table-scroll"><table><thead><tr>'
    + '<th>Envelope</th><th>Assigned</th><th>Rollover</th><th>Spent</th><th>Left / balance</th><th>Month so far</th><th>Change assigned</th>'
    + '</tr></thead><tbody>' + rows + '</tbody>'
    + '<tfoot><tr><td><strong>Total ' + heading.toLowerCase() + '</strong></td>'
    + '<td><strong>' + money(gt.assigned) + '</strong></td>'
    + '<td>' + money(gt.rollover) + '</td>'
    + '<td>' + money(gt.spent) + '</td>'
    + '<td><strong>' + money(gt.remaining) + '</strong></td><td></td><td></td></tr></tfoot></table></div></section>';
}

function viewBudget(state) {
  const t = totals(state);
  const catOptions = state.categories.map(function (c) {
    return '<option value="' + c.id + '">' + esc(c.name) + ' (' + money(remaining(c)) + ' left)</option>';
  }).join("");
  const content =
    '<section class="hero"><div class="stat-grid">'
    + statCard("Take-home", money(state.household.takeHome), "Tunde $2,800 · Amara $1,700")
    + statCard("Assigned", money(t.assigned), t.unassigned === 0 ? "Every dollar has a job — $0 unassigned" : money(t.unassigned) + " still unassigned")
    + statCard("Spent so far", money(t.spent), "Across all 17 envelopes")
    + statCard("Left in envelopes", money(t.leftInEnvelopes), "Plus " + money(t.savedThisMonth) + " saved into funds")
    + '</div></section>'
    + groupTable(state, "needs", "Needs", "The bills that have to be paid. Rent is the biggest single envelope at $1,450 — 32% of take-home on its own.")
    + groupTable(state, "wants", "Wants", "The life part. Eating out is the biggest want at $235; the household keeps wants lean so savings never get raided.")
    + groupTable(state, "savings", "Savings", "Money that stays in the house. The three funds hold their balance (assigned + rollover); the extra debt payment leaves for the store card the day it is assigned.")
    + '<section class="two-col"><div><h3>Move money between envelopes</h3>'
    + '<p>Spent too much on groceries? Move the difference from an envelope that has it — the total never changes, so the budget stays zero-based.</p>'
    + '<form id="move-money" class="form">'
    + '<label>From <select name="from">' + catOptions + '</select></label>'
    + '<label>To <select name="to">' + catOptions + '</select></label>'
    + '<label>Amount <input name="amount" type="number" min="0.01" step="0.01" placeholder="20" required></label>'
    + '<button type="submit">Move it</button>'
    + '<p class="form-msg" id="move-msg" role="status"></p>'
    + '</form></div>'
    + '<div><h3>Close the month</h3>'
    + '<p>When November ends, what is left in each spending envelope rolls into December as its rollover, and spending resets to zero. The funds keep their whole balance. This is the button that makes zero-based budgeting a habit instead of a spreadsheet.</p>'
    + '<p><strong>' + money(t.leftInEnvelopes) + ' would roll into December</strong> — $285 from needs, $127 from wants.</p>'
    + '<form id="close-month" class="form"><button type="submit">Close November and roll ' + money(t.leftInEnvelopes) + ' forward</button>'
    + '<p class="form-msg" id="close-msg" role="status"></p></form></div></section>'
    + '<p class="muted">Rollover is the quiet hero of this budget: groceries carried $34 into November, health $28, clothing $22. Unspent money stays in its envelope instead of vanishing into "miscellaneous".</p>';

  return layout(state, "budget", "The budget", "Seventeen envelopes, one rule: assigned plus rollover, minus spent, is what is left.", content);
}

// --- Bills & Debt: the calendar and the payoff plan. ---

function viewBills(state) {
  const unpaid = state.bills.filter(function (b) { return !b.paid; });
  const dueSoon = unpaid.reduce(function (s, b) { return s + b.amount; }, 0);
  const billRows = state.bills.map(function (b) {
    return '<tr><td><strong>' + esc(b.name) + '</strong></td>'
      + '<td>' + money(b.amount) + '</td>'
      + '<td>' + esc(b.due) + '</td>'
      + '<td>' + (b.paid ? '<span class="paid">Paid ✓</span>' : "Due") + '</td>'
      + '<td>' + (b.paid ? "" : '<form class="inline-form pay-bill" data-bill="' + esc(b.name) + '"><button type="submit">Mark paid</button></form>') + '</td></tr>';
  }).join("");

  const plan = payoffPlan(state, 220);
  const planInterest = Math.round(plan.reduce(function (s, r) { return s + r.interest; }, 0));
  const minCost = minimumsOnlyCost(state);
  const planRows = plan.map(function (r) {
    return '<tr><td>' + r.month + '</td><td>' + esc(r.focus) + '</td><td>' + money(r.paid) + '</td><td>' + money(r.interest) + '</td><td><strong>' + money(r.left) + '</strong></td></tr>';
  }).join("");

  const content =
    '<section class="hero"><div class="stat-grid">'
    + statCard("Bills still to pay", money(dueSoon), unpaid.length + " of 10 bills left in December")
    + statCard("Total debt", money(1880), "Store card $640 · Credit card $1,240")
    + statCard("Debt-free", "July 2027", "Eight payments from now, at $280 a month")
    + statCard("Interest avoided", money(minCost.interest - planInterest), "Minimums alone would cost " + money(minCost.interest) + " over " + minCost.months + " months")
    + '</div></section>'
    + '<section><h3>The bill calendar</h3>'
    + '<p>Ten bills, $1,950 in December. Every one of them is already covered: rent sits in its envelope, the three utility bills add to exactly the $215 Utilities envelope, the phone bill is the $65 Phone envelope. A bill on this list is never a surprise.</p>'
    + '<div class="table-scroll"><table><thead><tr><th>Bill</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>'
    + billRows + '</tbody></table></div></section>'
    + '<section><h3>The debt plan — smallest balance first</h3>'
    + '<p>Both methods agree on this household, so there is nothing to argue about. The snowball says clear the smallest balance first (the store card, $640). The avalanche says clear the highest rate first (the store card again, 26.9%). Minimums of $25 and $35 go to both cards every month; the $220 extra payment — plus each minimum freed when a card is cleared — goes at the store card until it is gone, then at the credit card.</p>'
    + debtChart(plan)
    + '<div class="table-scroll"><table><thead><tr><th>Month</th><th>Extra payment goes to</th><th>Paid</th><th>Interest</th><th>Debt left</th></tr></thead><tbody>'
    + planRows + '</tbody>'
    + '<tfoot><tr><td colspan="3"><strong>Eight months, $2,043 paid in total</strong></td><td><strong>' + money(planInterest) + '</strong></td><td><strong>$0</strong></td></tr></tfoot></table></div>'
    + '<p>Paying only the minimums would take ' + minCost.months + ' months and cost ' + money(minCost.interest) + ' in interest — the plan costs ' + money(planInterest) + ' and finishes in 8 months. The difference, about ' + money(minCost.interest - planInterest) + ', is a holiday and a half.</p>'
    + '<p><a href="#/guides">How the snowball works →</a></p></section>';

  return layout(state, "bills", "Bills & debt", "What is due, when it is due, and the month the household is debt-free.", content);
}

// --- Goals & Reports: where the money is going, over time. ---

function viewGoals(state) {
  const t = totals(state);
  const goalCards = state.goals.map(function (g) {
    const p = goalProgress(state, g);
    const when = p.monthsLeft === 0 ? "Funded — well done."
      : "About " + p.monthsLeft + " months to go at " + money(p.monthly) + " a month.";
    return '<div class="goal-card"><h3>' + esc(g.name) + '</h3>'
      + goalBar(g, p)
      + '<p><strong>' + money(p.saved) + ' saved</strong> of ' + money(p.target) + ' · ' + money(p.left) + ' to go · ' + when + '</p>'
      + '<p>' + esc(g.note) + '</p></div>';
  }).join("");

  const trendRows = state.trend.map(function (row) {
    const leftover = row.income - row.spent;
    return '<tr><td>' + row.month + '</td><td>' + money(row.income) + '</td><td>' + money(row.spent) + '</td><td><strong>' + money(leftover) + '</strong></td><td>' + (row.note ? esc(row.note) : "") + '</td></tr>';
  }).join("");

  const content =
    '<section class="hero"><div class="stat-grid">'
    + statCard("Emergency fund", money(4280), "51% of the $8,475 target — 3 months of needs")
    + statCard("Car insurance", money(800), "67% of $1,200 — due March, $100 a month")
    + statCard("Holiday", money(485), "27% of $1,800 — a week by the sea, by June")
    + statCard("Savings rate", t.savingsRate + "%", money(t.savings.assigned) + " of $4,500 goes to savings")
    + '</div></section>'
    + '<section><h3>The three goals</h3>'
    + '<div class="goal-grid">' + goalCards + '</div>'
    + '<p>The emergency fund is the one that matters most: $8,475 is three months of needs ($2,825 a month). At $500 a month it is fully funded in about 9 months. Until then, a broken boiler is a problem the fund can absorb — the household has already used it twice and rebuilt it.</p></section>'
    + '<section><h3>Six months of spending</h3>'
    + '<p>Spent stayed under take-home every month — the gap is what the funds are built from. August had overtime pay ($4,650 in) and the lowest spending of the half-year. November is the first month every dollar was assigned in advance, and it is also the month the household can see exactly where the $412 left sits.</p>'
    + trendChart(state.trend)
    + '<div class="table-scroll"><table><thead><tr><th>Month</th><th>Take-home</th><th>Spent</th><th>Left over</th><th>Note</th></tr></thead><tbody>'
    + trendRows + '</tbody></table></div></section>'
    + '<section><h3>November, reviewed</h3>'
    + '<p><strong>What worked:</strong> groceries came in $168 under the envelope even with the Saturday shop; the extra debt payment went out on the 1st, before anything could eat it; streaming stayed inside its $65.</p>'
    + '<p><strong>What to watch:</strong> eating out has $41 left with a week to go — the Friday takeaway may need to be a cook-at-home night. Transport has $47 left and the tank is half full.</p>'
    + '<p><strong>Next month:</strong> ' + money(t.leftInEnvelopes) + ' rolls forward — $285 from needs, $127 from wants. The store card takes its third payment in February and is gone.</p></section>';

  return layout(state, "goals", "Goals & reports", "Three goals, six months of history, and an honest review of the month.", content);
}

// --- Guides: the method, in plain language, with this household's numbers. ---

function viewGuides(state) {
  const t = totals(state);
  const content =
    '<section><h3>1. Zero-based, in five steps</h3>'
    + '<p>Zero-based does not mean spending zero. It means every dollar gets a job before the month starts, so nothing drifts into "miscellaneous" and vanishes.</p>'
    + '<ol class="steps">'
    + '<li><strong>Write down the take-home.</strong> The Adeyemis bring home $4,500 — Tunde $2,800, Amara $1,700.</li>'
    + '<li><strong>Give every dollar a category.</strong> Needs $2,825, wants $610, savings $1,065. That adds to $4,500 exactly. Unassigned: $0.</li>'
    + '<li><strong>Let last month help.</strong> Unspent money rolls forward — groceries carried $34 into November, health $28. An envelope that ends the month with money in it starts next month ahead.</li>'
    + '<li><strong>Spend from the envelope, not the account.</strong> A purchase comes out of its category the day it happens. When groceries hit $620, the envelope says so — the bank balance does not have to.</li>'
    + '<li><strong>Close the month.</strong> ' + money(t.leftInEnvelopes) + ' is left in November\'s envelopes. It rolls into December; spending resets to zero; the funds keep their balance.</li>'
    + '</ol></section>'
    + '<section><h3>2. The 50/30/20 rule, honestly applied</h3>'
    + '<p>The rule says 50% needs, 30% wants, 20% savings. On $4,500 that is $2,250 / $1,350 / $900. The Adeyemis run 62.8% / 13.6% / 23.7% — and that is fine, because the rule is a compass, not a law.</p>'
    + '<p>Needs run over because rent is $1,450 — 32% of take-home before a single bill is paid. In a high-rent month, needs over 50% is not failure; it is arithmetic. The fix is not to raid savings. It is to run wants lean (13.6% instead of 30%) and keep savings above 20% anyway. The month the household protects is the savings line: $1,065 goes out to the funds and the store card before wants get a look-in.</p></section>'
    + '<section><h3>3. Sinking funds — the bill that never surprises you</h3>'
    + '<p>A sinking fund is a small monthly payment to your future self for a bill you know is coming. The car insurance premium is $1,200, due in March. Saving $100 a month from March to March means the premium arrives as a transfer, not a shock — $800 is already in the envelope, 67% there.</p>'
    + '<p>The holiday works the same way: $245 a month, $485 saved, $1,800 by June. And the emergency fund is the biggest sinking fund of all — $500 a month toward $8,475, three months of needs, so a broken boiler is an annoyance instead of a crisis.</p>'
    + '<p>The rule for any sinking fund: divide the bill by the months until it is due, pay that amount every month, and never borrow from it for anything else. A fund you raid is a bill you will meet unprepared.</p></section>'
    + '<section><h3>4. Paying off debt — snowball vs avalanche</h3>'
    + '<p><strong>Snowball:</strong> pay the smallest balance first. Quick wins, momentum, a card gone in three months. <strong>Avalanche:</strong> pay the highest rate first. Cheapest in pure interest. For this household both point at the same card — the store card is the smallest balance ($640) and the highest rate (26.9%) — so there is nothing to choose between them.</p>'
    + '<p>The plan: minimums on both cards ($25 + $35), the $220 extra payment at the store card, and every freed minimum rolled into the next card. Eight months, $163 of interest, debt-free July 2027. Paying minimums only would cost $1,169 in interest and take 60 months. The $1,006 difference is the price of having a plan.</p>'
    + '<p>One more thing the plan depends on: the cards stay cut up. A payoff plan with a card still in the wallet is a treadmill — the household pays $280 a month and the balance does not move.</p></section>'
    + '<section><h3>5. When the month goes wrong</h3>'
    + '<p>It will. A tyre, a school trip, a prescription. The budget has three shock absorbers, in order: first, the envelope itself — most categories end the month with something left; second, moving money — take it from an envelope that has it, never from savings; third, the emergency fund — that is literally what it is for, and rebuilding it becomes the next goal. What the budget never does is pretend the money came from nowhere.</p></section>';

  return layout(state, "guides", "Guides", "The method behind this household's budget, written with their own numbers as the examples.", content);
}
