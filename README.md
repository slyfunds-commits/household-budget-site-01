[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/slyfunds-commits/household-budget-site-01/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/slyfunds-commits/household-budget-site-01/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# The Adeyemi budget — a working household budget site

A complete household money system for one fictional household: the Adeyemis (Tunde & Amara, with Ada, 9, and Chidi, 6) bring home **$4,500 a month** and assign **every dollar of it before the month starts** — zero-based, $0 unassigned.

## What it is

Five pages, each reached by a link, all reading one numbers table so the figures can never disagree:

- **Dashboard** — $412 left in the envelopes, $3,382 spent, $845 saved this month, savings rate 23.7%; needs/wants/savings against 50/30/20; envelopes running low; recent spending; add a purchase.
- **Budget** — all 17 envelopes (needs $2,825, wants $610, savings $1,065) with assigned, rollover, spent and what's left; change any assigned figure, move money between envelopes, close the month and roll the leftover forward.
- **Bills & debt** — a 10-bill calendar ($1,950 in December, every bill already covered by its envelope) and the snowball payoff plan: $1,880 of debt, gone by July 2027, $163 of interest instead of $1,169 on minimums alone.
- **Goals & reports** — emergency fund $4,280 of $8,475 (51%), car insurance $800 of $1,200 (67%), holiday $485 of $1,800 (27%); six months of spending against take-home; an honest review of November.
- **Guides** — zero-based in five steps, 50/30/20 honestly applied, sinking funds, snowball vs avalanche, and what to do when the month goes wrong — all with the household's own numbers as the examples.

## The numbers, reconciled

Assigned: needs $2,825 + wants $610 + savings $1,065 = **$4,500 = take-home**. Spent so far: $3,382. Still in the envelopes: $412. Saved into the funds this month: $845. Split: needs 62.8% (rent alone is 32% of take-home), wants 13.6%, savings 23.7%. Fund balances: emergency $4,280 of $8,475, car $800 of $1,200, holiday $485 of $1,800. Debts: store card $640 at 26.9% + credit card $1,240 at 22.9% = $1,880, both gone by July 2027.

## How it works

Vanilla JavaScript, no framework, no network — every file is local, charts are inline SVG, and edits persist in `localStorage`. One numbers table (`app/data.js`); the maths lives in `app/budget.js`, the charts in `app/charts.js`, the pages in `app/views.js`, the router in `app/main.js`.

## Run it

```sh
node serve.ts          # app/ on http://localhost:8080
```

Hand it in (what the grader runs):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Bounty

[Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457) on make.fun — $50 pool, top 10 win $5 each. Built with Muse; referral code `t2zg4r38`.
