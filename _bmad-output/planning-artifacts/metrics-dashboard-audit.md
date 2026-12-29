# Metrics dashboard: UX audit of v1 and the v2 direction

29 Dec 2026. Sally (UX), headless: ux-audit, then design-direction, with the `dataviz` skill's rules. Audited: `metrics-dashboard-mock.html` (v1). Built: `metrics-dashboard-mock-v2.html`. Metric definitions are unchanged: `success-metrics.md`. No app code touched.

**The owner's feedback:** "It's a little complicated for me to understand." He asked for line charts used the way HEARTS360 uses them.

**Research limits.** Web search worked; opening pages was blocked (hearts360.org, simple.org, docs.plausible.io). The principles below come from search results and from what is widely known of these products. I did not see the HEARTS360 charts in this session; that part rests on the owner's description and should be checked against the live page.

## 1. What makes the good ones easy (8 principles)
| # | Principle | Seen in |
|---|---|---|
| 1 | **One question, one card.** Each card shows one indicator, not a table of many | HEARTS360 (pre-set WHO indicators; "simple dashboards focused only on key indicators") [1][2]; Stripe home [5] |
| 2 | **A line over time, not a single week.** The trend says more than this week's number | HEARTS360 (owner); Plausible's one main graph [3]; sparklines, Few [4] |
| 3 | **One big number, and the same comparison every time** (against last week) | Stripe "compare to previous period" [5]; Plausible top stats [3] |
| 4 | **Say it in a sentence.** The page tells you whether things went up or down | Apple Screen Time weekly report [6] |
| 5 | **Read at a glance.** The answer fits the first screen; the rest is proof | Few's definition of a dashboard [4] |
| 6 | **One page, no menus, no training** | Plausible [3] |
| 7 | **It leads to an action.** A dashboard exists to show what to do next | Simple/HEARTS360: officials "determine which actions are needed" [1][2] |
| 8 | **One unit a chart, the plain definition beside it.** Never two scales on one chart | HEARTS360 (numerator and denominator in words); `dataviz` anti-patterns; Few [4] |

Sources: [1] simple.org/blog/hearts360-dashboard · [2] resolvetosavelives.org/digital-platforms and the RTSL Digital Tools Playbook · [3] docs.plausible.io/guided-tour, plausible.io/simple-web-analytics · [4] Stephen Few, *Information Dashboard Design* (review: uxmatters.com/mt/archives/2007/04/book-review-information-dashboard-design.php) · [5] support.stripe.com/questions/dashboard-home-page-charts-for-business-insights · [6] support.apple.com/guide/iphone/iph53eb0d0e3 and vickiboykis.com/2019/04/29/breaking-down-apples-ios-screen-time-report

## 2. Audit of v1
| Dimension | Score | Why |
|---|---|---|
| Task clarity ("is it growing and working?") | 2/5 | No answer anywhere. The reader adds it up from 14 rows |
| Visual hierarchy | 2/5 | About 90 numbers on the page, most the same size |
| Trend | 1/5 | 70 × 24 px bar sparklines with no axis, no dates, no words |
| Words | 2/5 | "North star", "alive", "active", "flows", "health", "middle · largest" |
| States and accessibility | 4/5 | Good: the attention list, counts before percentages, labelled charts |
| Responsive | 4/5 | Works at 390 px, but runs to about 9 phone screens |

What makes it complicated, by principle:
1. **Too many numbers (1, 5).** Each row carries this week, last week, a total and a chart; each flow card carries 10 to 14 numbers.
2. **Two numbers in one cell, in mixed units (8).** "3 opened · 2 changed", "6 · 4 back", "+14 (11 · 31)".
3. **Funnels drawn as bars (1).** Three bars a flow, 13 in all; the reader subtracts one bar from the next to find who left. The words under the bars already say it.
4. **No sense of the trend (2, 4).** The sparklines can't be read, and nothing says up or down.
5. **Growth shows "+1", not the total (3).** "How many trees are there?" is the first question and the total is the small number.
6. **Analyst words (4).** Section names are categories, not questions.
7. **A ratio nobody can act on.** "People added or edited per changed tree" needs two definitions to read.
What v1 got right, kept in v2: the attention list, "7 of 9" before percentages, the privacy footer, the same rules behind every warning.

## 3. v2 decisions
- **Lead sentence**, written by the same rules as the list: "Veedu is growing. Three things need fixing." or "Veedu is growing and working well." One line of facts under it.
- **"Fix this"** sits beside the lead: three at most, breakages first, each with what to do. On a phone the lead and the list fill the first screen.
- **Six cards in two questions.** Each: a question as its title, one big number with its unit in words, an arrow and a plain line against last week, one note, one line chart of 12 weeks.
- **Line charts:** one line, one colour, zero-based, three gridlines, first week and "This week" on the axis. The end dot is the big number. Touch or point to read any week; every value is also in "See every week's numbers".
- **Growth is drawn as the running total**, because that is the question asked. The weekly gain is the trend line under the number.
- **"Do people come back?"** is now "12 of last week's 26 phones came back" (v1: "31 · 12 back", which compared against this week's phones).
- **Flows are rows, not funnels:** "43 of 61 finished (70%)", one thin bar, last week, and one line on where people stopped, largest first. A red "Fix this" tag only where the rule fires.
- **"Is anything broken?"** is three lines with a tick or a warning, no charts.
- **Colour:** line `#008D80` (the illustration teal; passes 3:1 on white, where the accent `#14B8A6` does not), wash at 10%. Red only for a problem, always with an icon and words. Text stays ink.
- **Words:** no "north star", "active", "alive", "flow", "health", "retention". Checked against UX-COPY's four tests.
- **Sample switch:** "A week with things to fix" and "A good week", to show how the lead and the list change.

## 4. Metric mapping, v1 → v2
| v1 | v2 | Change |
|---|---|---|
| 1 Shared trees alive (north star) | Card "Are families sharing their tree?" | Renamed; line chart |
| 2 Active trees: opened · changed | Card "How many trees were opened?" | "Changed" becomes the note line |
| 3 Active phones · back | Card "Do people come back?" | Leads with those who came back; total phones in the facts line; new phones in the note |
| 4 People added or edited per changed tree | none | **Cut from the page.** Still collected; new people a week and trees with changes say the same |
| 5 Trees, 6 Families, 7 People | Three cards under "Is Veedu growing?" | Total first, weekly gain as the trend line |
| 7 Per family: middle · largest | Note "About 19 people a family" | **Merged** into the People card as one average; largest dropped |
| 8, 9, 10, 11, 12 Flows | Five rows under "Can people finish what they start?" | Bars and totals removed; "new / linked" split dropped; wrong codes and WhatsApp / copy kept in the drop-out line |
| 13 Saves failed, 14 Backups, limit warning | "Is anything broken?" | **Merged** into one three-line check; no sparkline |
| Totals column for flows | none | **Cut.** A running total of a flow drives no decision |
| "What needs attention" | "Fix this" | Moved beside the lead; "came back" rule now uses last week's phones |

## 5. Open points for the owner and the build
1. The API in `success-metrics.md` section 7 returns 63 days (9 weeks). Twelve weeks needs 84. Small change; decide before the build.
2. "About 19 people a family" is an average, not the middle value in the definitions. Pick one.
3. With 2 or 3 real trees the lines will be flat for weeks. That is honest; the lead sentence and "Fix this" carry the page until there is more to draw.
4. Not built: keyboard reading of chart points (the table covers it), and a dark version.
