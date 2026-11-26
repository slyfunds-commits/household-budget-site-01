// The Adeyemi household — one numbers table.
//
// Every page of the site reads from here and nowhere else, so the figures
// can never disagree with each other. Take-home is $4,500 a month; every
// dollar of it is assigned to a category before the month starts
// (zero-based: assigned adds up to exactly $4,500, nothing left unassigned).
//
// A category has:
//   assigned  — dollars given to it this month
//   rollover  — dollars left in its envelope at the end of last month,
//               carried forward (this is what makes zero-based real:
//               unspent grocery money stays grocery money)
//   spent     — dollars spent from it so far this month
// For the three saving funds, spent is 0: the money stays in the envelope
// and the balance is assigned + rollover. For the extra debt payment,
// spent is the money paid to the card.

const HOUSEHOLD = {
  name: "The Adeyemi household",
  members: "Tunde & Amara Adeyemi, with Ada (9) and Chidi (6)",
  month: "November 2026",
  takeHome: 4500,
  income: [
    { source: "Tunde — warehouse supervisor", amount: 2800 },
    { source: "Amara — care assistant", amount: 1700 }
  ],
  // 50/30/20 targets for a $4,500 take-home: needs $2,250, wants $1,350,
  // savings $900. The household runs over on needs (rent alone is 32% of
  // take-home) and covers it from wants, never from savings.
  splitTargets: { needs: 2250, wants: 1350, savings: 900 }
};

const CATEGORIES = [
  // Needs — assigned 2,825
  { id: "rent", name: "Rent", group: "needs", assigned: 1450, rollover: 0, spent: 1450, note: "Due the 1st, always on time" },
  { id: "groceries", name: "Groceries", group: "needs", assigned: 620, rollover: 34, spent: 486, note: "Corner Market + the Saturday shop" },
  { id: "utilities", name: "Utilities", group: "needs", assigned: 215, rollover: 12, spent: 198, note: "Electric $118 · Internet $65 · Water $32" },
  { id: "transport", name: "Transport", group: "needs", assigned: 195, rollover: 16, spent: 164, note: "Fuel and the bus to work" },
  { id: "insurance", name: "Insurance", group: "needs", assigned: 145, rollover: 0, spent: 145, note: "Car and home, paid in full" },
  { id: "health", name: "Health", group: "needs", assigned: 75, rollover: 28, spent: 62, note: "Pharmacy and the clinic" },
  { id: "phone", name: "Phone", group: "needs", assigned: 65, rollover: 0, spent: 65, note: "Two lines, one bill" },
  { id: "debtmin", name: "Debt minimums", group: "needs", assigned: 60, rollover: 0, spent: 60, note: "Store card $25 · Credit card $35" },
  // Wants — assigned 610
  { id: "eating", name: "Eating out", group: "wants", assigned: 235, rollover: 18, spent: 212, note: "Friday takeaway, and one lunch out" },
  { id: "streaming", name: "Streaming & fun", group: "wants", assigned: 65, rollover: 0, spent: 58, note: "Streaming $15 · Cinema · Games" },
  { id: "clothing", name: "Clothing", group: "wants", assigned: 60, rollover: 22, spent: 41, note: "Chidi outgrew his shoes again" },
  { id: "kids", name: "Kids' activities", group: "wants", assigned: 125, rollover: 0, spent: 125, note: "Swimming $45 · Football $50 · Books $30" },
  { id: "personal", name: "Personal", group: "wants", assigned: 125, rollover: 9, spent: 96, note: "Haircuts, gifts, small treats" },
  // Savings — assigned 1,065
  { id: "emergency", name: "Emergency fund", group: "savings", assigned: 500, rollover: 3780, spent: 0, note: "$500 a month until it holds 3 months of needs", goal: "emergency" },
  { id: "carfund", name: "Car insurance fund", group: "savings", assigned: 100, rollover: 700, spent: 0, note: "$100 a month — the $1,200 premium lands in March", goal: "car" },
  { id: "holiday", name: "Holiday fund", group: "savings", assigned: 245, rollover: 240, spent: 0, note: "$245 a month for the summer trip", goal: "holiday" },
  { id: "extradebt", name: "Extra debt payment", group: "savings", assigned: 220, rollover: 0, spent: 220, note: "Every spare dollar goes at the store card first" }
];

// Three goals. A goal's saved amount is its envelope's balance
// (assigned + rollover); the monthly figure is what the envelope
// receives each month.
const GOALS = [
  { id: "emergency", name: "Emergency fund", target: 8475, monthly: 500, note: "Three months of needs ($2,825 a month) — the cushion that lets a broken boiler be an annoyance, not a crisis." },
  { id: "car", name: "Car insurance", target: 1200, monthly: 100, note: "The $1,200 annual premium is due in March. $100 a month, every month, so March never hurts." },
  { id: "holiday", name: "Summer holiday", target: 1800, monthly: 245, note: "A week by the sea for four. $245 a month puts it in reach by June." }
];

// Two debts, smallest balance first (the snowball). The store card goes
// first either way — it is both the smallest balance and the highest rate.
const DEBTS = [
  { id: "store", name: "Store card", balance: 640, apr: 26.9, minimum: 25, note: "Smallest balance and highest rate — it goes first." },
  { id: "credit", name: "Credit card", balance: 1240, apr: 22.9, minimum: 35, note: "Next in line once the store card is gone." }
];

// Ten upcoming bills. The three utility figures add to the Utilities
// envelope ($118 + $65 + $32 = $215); the phone bill is the Phone
// envelope; rent is the Rent envelope — the calendar and the budget
// are the same money.
const BILLS = [
  { name: "Rent", amount: 1450, due: "Dec 1", category: "rent", paid: false },
  { name: "Electric", amount: 118, due: "Dec 3", category: "utilities", paid: false },
  { name: "Internet", amount: 65, due: "Dec 5", category: "utilities", paid: false },
  { name: "Water", amount: 32, due: "Dec 7", category: "utilities", paid: false },
  { name: "Phone", amount: 65, due: "Dec 8", category: "phone", paid: false },
  { name: "Car insurance", amount: 100, due: "Dec 10", category: "carfund", paid: false },
  { name: "Credit card minimum", amount: 35, due: "Dec 12", category: "debtmin", paid: false },
  { name: "Store card minimum", amount: 25, due: "Dec 12", category: "debtmin", paid: false },
  { name: "Kids' swimming", amount: 45, due: "Dec 14", category: "kids", paid: false },
  { name: "Streaming", amount: 15, due: "Dec 15", category: "streaming", paid: false }
];

// Six months of money out against take-home. November is the first
// zero-based month: every dollar assigned before the month starts.
const TREND = [
  { month: "Jun", income: 4500, spent: 4380 },
  { month: "Jul", income: 4500, spent: 4410 },
  { month: "Aug", income: 4650, spent: 4290, note: "Overtime" },
  { month: "Sep", income: 4500, spent: 4470 },
  { month: "Oct", income: 4500, spent: 4360 },
  { month: "Nov", income: 4500, spent: 3382, note: "So far" }
];

// Reconciliation (checked by hand, 26 Nov 2026):
//   assigned: needs 2,825 + wants 610 + savings 1,065 = 4,500 = take-home
//   spent so far: 2,630 + 532 + 220 = 3,382
//   still in envelopes: 285 + 127 = 412
//   saved into funds this month: 500 + 100 + 245 = 845
//   50/30/20: needs 62.8% · wants 13.6% · savings 23.7%
//   fund balances: emergency 4,280 of 8,475 · car 800 of 1,200 · holiday 485 of 1,800
//   debts: store card 640 + credit card 1,240 = 1,880, both gone by July 2027

// Recent transactions, newest first. Adding one through the form updates
// the category it belongs to — the list and the envelopes are the same data.
const TRANSACTIONS = [
  { date: "Nov 24", category: "groceries", where: "Corner Market", amount: 86.40 },
  { date: "Nov 23", category: "eating", where: "Mama's Kitchen", amount: 34.50 },
  { date: "Nov 22", category: "transport", where: "Fuel", amount: 42.00 },
  { date: "Nov 21", category: "health", where: "Pharmacy", amount: 18.75 },
  { date: "Nov 20", category: "kids", where: "Swimming lessons", amount: 45.00 },
  { date: "Nov 19", category: "groceries", where: "Corner Market", amount: 52.30 }
];
