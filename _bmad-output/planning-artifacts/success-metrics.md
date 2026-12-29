# Veedu success metrics (final)

29 Dec 2026. Party round, headless: John (PM), Sally (UX), Winston (architect), Mary (analyst). Replaces John's draft. **Status: final. Nothing is built. The owner decides one thing: the privacy line in section 5** (it goes live with the events, not before). Number 11 counts from the day "Which one is you?" is live. A sample of the page: `metrics-dashboard-mock.html`, beside this file.

## 1. The party round: what was argued and how it ended
- **Growth counts.** **Winston:** "The backup already opens every tree each night. Count there. Exact, no events, no phone code." **John:** "Then `tree_created` and `tree_changed` go." Settled: growth, and "which trees changed", come from the backup.
- **"Tree takes root" (10 people in 7 days).** **Mary:** "With 2 trees a 60% target is theatre. What would the owner do differently at 50%?" **Sally:** "People per family says it without a made-up bar." Settled: cut; family size sits on the People row.
- **Where people drop out.** **Sally:** "Opened → done isn't enough. I need the step they left at." **Winston:** "Only steps the app already has as screens: Find then the form; name then code; search then code. Nothing typed." Settled: each flow counts its screens. No finer steps inside the form: that would mean logging fields.
- **Active use.** **Mary:** "Growth can rise while nobody comes back." **John:** "My 'comes back' metric, then." **Winston:** "Per phone, not per tree, and with no phone id: the phone says 'also here last week' itself." Settled: an Activity section of 4 numbers.
- **John held out for "More than one hand"** (someone other than the starter adds). **Winston:** "The phone would have to say who started the tree. Not for 2 testers." Not settled: parked until 10 trees. "Share lands" was cut: number 12 beside number 1 says the same.
- **Percentages.** **Mary:** "Show '7 of 9'. A percentage only once a flow has 20 or more starts in the week." Settled.
- **Storage.** **Winston:** "Not the public bucket under a secret name. The backup bucket is private already." Settled.
- **Privacy line.** **Sally:** "Still needed. One short line, or the note stops being read." Settled, wording in section 5.

## 2. The owner's page
Read once a week. Weeks run Monday to Sunday (UTC days). The figures are made up to show the layout.

| | This week | Last week | Total |
|---|---|---|---|
| **Activity** | | | |
| 1. Shared trees alive (north star) | 2 of 3 trees | 1 of 2 trees | n/a |
| 2. Active trees | 3 opened · 2 changed | 2 opened · 2 changed | n/a |
| 3. Active phones | 6 · 4 also here last week | 5 · 2 | n/a |
| 4. People added or edited per changed tree | 9 | 14 | n/a |
| **Growth** | | | |
| 5. Trees | +1 | +0 | 3 |
| 6. Families | +2 | +1 | 7 |
| 7. People (per family: middle · largest) | +14 (11 · 31) | +23 (9 · 28) | 96 |
| **Key flows** | | | |
| 8. Add a family member | opened 17 · done 14 (11 new, 3 linked) · failed 1 · left 2 (1 at Find, 1 at the form) | … | … |
| 9. Start a family tree | opened 3 · created 1 · refused 1 · left 1 (0 at name, 1 at code) | … | … |
| 10. Join a tree | opened 4 · joined 2 · left 2 (1 no result, 0 before the code, 1 at the code) · wrong codes 3 | … | … |
| 11. "Which one is you?" | shown 3 · answered 2 · not now 1 · closed 0 | … | … |
| 12. Share | opened 5 · sent 3 (2 WhatsApp, 1 copy) · left 2 | … | … |
| **Health** | | | |
| 13. Saves that failed | 1 | 0 | 2 |
| 14. Daily backups complete | 7 of 7 | 7 of 7 | n/a |

One warning line appears under the table only when true: "1 tree is near its monthly limit." Counts only; a percentage appears beside a flow only when it had 20 or more starts that week.

## 3. Exact definitions, sources and the decision each one drives
**backup** = counted from the tree files in the nightly backup. **event** = a count sent by the phone (section 4).

| # | Definition | Source | What I would fix |
|---|---|---|---|
| 1 | Trees with `tree_opened` from 2 or more phones in the week, of all trees | event | Low: sharing and joining come before any new feature (see 10, 12) |
| 2 | Opened: trees with any `tree_opened` in the week. Changed: trees with a person or family whose `updatedAt` is in the week | event; backup | Opened but not changed: people look and don't add; make adding more obvious |
| 3 | Phones that opened Veedu in the week (`phone_active`); of those, phones also active the week before | event | Few return: there is no reason to come back; consider birthdays and "new in your tree" |
| 4 | People whose `updatedAt` is in the week ÷ changed trees. Runs a little high: linking two people touches both | backup | Low: trees are filled once and left; prompt the next relative |
| 5 | Trees in storage. This week = `createdAt` in the week | backup | None for weeks: invite families, or look at 9 |
| 6 | Sum of `families`. This week = change in the total | backup | Trees stuck at one family: make "add a family" easier to find |
| 7 | People who are not placeholders. This week = change in the total (removals subtract). Per family by `familyId`: middle value and largest | backup | Middle under 5: trees are too thin to share |
| 8 | Opened: Find screen opened from an add row. Done: a new person saved, or a person already in the tree linked. Failed: the save failed after retries. Left at Find = opened − linked − forms opened. Left at the form = forms opened − saved − failed | event | Left at Find: guesses or search confuse. Left at the form: shorten it. Failed: fix saving first |
| 9 | Opened: "Start" tapped (the name step shows), once a visit. Left at name = opened − reached the code step (a refusal at the name step counts here). Left at code = reached code − created − refused. Refused: the server said no at the code step, once a visit | event | Left at code: the code step asks too much. Refused: fix the rule or its message |
| 10 | Opened: join page opened. No result: visits whose searches found nothing. Before the code: found, picked none. At the code: picked a tree, not joined. Wrong codes: every wrong try | event | No result: fix close-spelling search. At the code: fix how the code reaches relatives |
| 11 | Shown; answered (picked a person or added a name); "Not now"; closed = the rest | event | Many "Not now": reword it or ask later |
| 12 | Opened: share sheet or page opened by choice (the page that opens by itself after starting a tree is not counted). Sent: WhatsApp or Copy tapped | event | Low: the sheet is unclear. High while 1 is low: links are sent but not opened |
| 13 | Any save (add, edit, photo, remove) that failed after its retries | event | Above zero: find the cause that week |
| 14 | Days whose backup manifest says `complete` | backup | Under 7: fix before the next release |
| Warning | Trees at 1,200 or more of the 1,500 monthly writes (`stats.writes`) | backup | Raise the limit before the tree goes read-only |

## 4. The minimal event list
Twenty-one flow names. Each is a **name and a count for the day**; nothing typed, ever.

| Flow | Events (in order) |
|---|---|
| Add a family member | `add_find_open`, `add_linked`, `add_form_open`, `add_saved`, `add_failed` |
| Start a tree | `start_open`, `start_code_step`, `start_done`, `start_refused` |
| Join a tree | `join_open`, `join_noresult` (once per visit with no result), `join_pick`, `join_wrongcode`, `join_done` |
| "Which one is you?" | `who_shown`, `who_answered`, `who_notnow` |
| Share | `share_open`, `share_whatsapp`, `share_copy` |
| Health | `save_failed` |

Two more are sent on their own, at most once a week by each phone:
- **`phone_active`** with `back: true/false`. The phone keeps a note of the last two weeks it reported, and says for itself whether it was here last week. No phone id leaves the phone.
- **`tree_opened`** with a **tree number**, once per phone, per tree, per week. The tree number is 12 characters made on the server from the tree's key and a server secret, with its own label; it can't be turned back into the key.
- Clearing the browser, or opening in WhatsApp and then Chrome, counts as two phones, so phone numbers run a little high.

## 5. Privacy
Kept from John's draft: no names, typed text, keys, person ids, phone numbers or IP addresses; daily totals only; our own storage; no third-party analytics, because Veedu's addresses contain tree keys.

**The line is still needed**: counting use is new, and a relative should read it in the note first. With 2 beta trees the owner will know whose counts are whose, so never call them "anonymous" on screen. Add as the third bullet of `design/veedu/PRIVACY-NOTE.md` (17 words; check the note still fits one screen at 375 px):

> - We count how Veedu is used, like trees opened and people added. Never names or who you are.

**As built (usage-counting code review, fix round, 29 Dec 2026):**
- **Tree numbers are pseudonymous, not anonymous.** Without the server secret (`TREE_KEY_SECRET`) a tree number can't be turned back into a key. Anyone holding that secret can match every tree number to its tree, and so to its names. `stats/` keeps the `changed` and `opened` lists by tree number for 13 months.
- **A tree opened is sent in a call of its own,** never with counts or the phone's note, so no stored record ties a tree to what a visit did. The server refuses a call that mixes them.
- **Raw event files are deleted as soon as their day's summary is written.** Storage stamps each file with its write time, so no raw file outlives its day's roll-up. A day whose roll-up fails keeps its files until a later run sums it, but no longer than 7 days: then they are deleted unsummed. So raw files, each stamped with its write time, can exist for up to about 1 day normally and 7 days at most.
- **A refused family code** counts as a stop only when that visit never started the tree: the phone holds the count and sends it only if Start is left (or the page closed) without finishing.
- **Caps:** at most 2,000 event files a day. No event name counts more than 500 a day: above that it is held to 500 and the day is marked `capped`. In a week with a capped day the lead says "Some counts may be incomplete", "Fix this" names the day, and no flow-based "Fix this" item fires from that week. Each server instance counts again from storage every 100 writes. A day whose stored files reached the cap is marked `capped` at roll-up, and the page says "Counts were capped on <day>; some may be missing." The per-address limit is loose (600 in 10 minutes), because many phones share one mobile carrier address. Any single count over 50 is held to 50.
- **One week on the page (dashboard review, 29 Dec 2026):** everything judges the last complete Monday-to-Sunday week: the header ("Week of …"), the lead, the facts line, "Fix this", every card, the flow rows and "Is anything broken?". The charts end on that week. Each phone and tree reports once per calendar week, so a whole week never counts one phone twice. "Came back" is that week's returning phones out of the week before's phones. The unfinished current week shows only in one small line ("This week so far: …"). Backups are judged from each day's manifest. In the first week of numbers, a total shows "First week" in place of a gain.
- **Counts that don't add up** (a step below zero after going back and forward, or a late save) show as 0 and set the flow's `inconsistent` flag. The page then says "Some of these counts don't add up this week."
- **Undercount, accepted:** the weekly notes (`phone_active`, `tree_opened`) are kept on the phone before they are sent, so a report lost offline is not sent again that week.
- **Platform logs:** Vercel's own request logs keep the address, browser and time of every call, as they do for every route. The app logs nothing itself. The fuller DPDP policy covers this.

## 6. What is NOT tracked
- Names, dates, photos, relationships, or anything typed in a field or a search box.
- Tree keys, links, family codes, person ids, the starter's number. IP address, phone or browser model, location, language, time of day. A phone id, a cookie, or anything that follows one person across trees.
- Which person or family page was opened; which field of a form was reached; screen recordings; time spent.
- Cut from the draft: "tree takes root", "share lands", "more than one hand" (parked), the edit flow, the counter-metric flags.

## 7. Winston's build notes
1. **Call:** `POST /api/m`, JSON of 1 KB at most: `{ "c": { "<event>": n }, "phone": { "back": bool }?, "opened": "<tree key>"? }`. Only the 21 names; each `n` a whole number from 1 to 50; anything else answers 400. The key travels in the body, never the address, and is turned into the tree number at once (HMAC-SHA256 of the key with the server secret and the label `metrics-tree`, first 12 characters). Nothing is logged. Answers 204.
2. **Storage:** the **private** backup bucket (`veedu-backups`). Raw: `events/<YYYY-MM-DD>/<uuid>.json` holding `{ c, phone?, tree? }`, the day being the server's UTC date. No more than 2,000 files a day. No secret-named folder is needed in a private bucket; never write these to the live bucket.
3. **Phone:** a small `track(name)` that adds to counts in memory and sends them with `sendBeacon` when a flow ends or the page is hidden. The weekly notes ("reported this week", "last two weeks", per tree) sit beside what the phone already keeps per tree. It never blocks a screen and fails silently.
4. **Growth in the backup** (`app/api/_lib/backup.ts`): as each tree is copied, work out its row: tree number, families, people, people per family, `createdAt` day, people touched yesterday (UTC), changed yesterday yes/no, `stats.writes`, has starter, has code. Keep the rows in `<day>/tree-stats.json`, merged across runs, because a second run the same day skips trees already copied.
5. **Roll-up**, at the end of a complete backup run: add up the event files of earlier days and the tree rows into `stats/<YYYY-MM-DD>.json`: `{ v: 1, day, backupComplete, growth: { trees, newTrees, families, people, perFamilyMiddle, perFamilyLargest, nearLimit, withStarter, withCode }, changed: [tree numbers], peopleTouched, events: { name: n }, phones: { active, back }, opened: { <tree number>: phones } }`. Then delete those event files. It works inside the backup's time budget; what is left waits for the next run. `stats/` is outside the dated folders, so the 30-day clean-up never deletes it. Keep 13 months.
6. **Admin page:** `GET /api/stats` needs the header `Authorization: Bearer <STATS_SECRET>`: a new secret of 32 or more characters, not the cron's, compared as `cronAuthorized` does. Without it: 401 and nothing else. It answers the last 63 daily files (8 full weeks and this one, for the trend), `no-store`; weeks are added up on the page (a tree counts once a week, by joining the tree-number lists). `/admin` is an empty shell that asks for the token once, keeps it on that phone, sends it only in the header, and draws section 2 with the "What needs attention" lines worked out from section 3's last column. The token is never in an address.
7. **Cost and order:** two new functions (9 in all). About one small write per visit. Build 4, 5 and 6 first, since Growth and Health need no phone code; then 1 to 3.
