# Veedu success metrics and basic analytics

29 Dec 2026. John (product manager), BMAD `bmad-agent-pm`, headless. **Status: for the owner to review. Nothing is built.**

**Assumptions** (no questions were asked):
- "Which one is you?" and the search with close spellings are live when this is built. If not, metrics 3 and 7 start later.
- The beta is 2 trees, then the wider family. With 2 trees, read the counts and watch the sessions; the percentage targets only mean something from about 10 trees.
- Winston (architect) checks section 4 before the build.

## 1. North star

**Shared trees alive this week: the number of trees opened on 2 or more phones in the last 7 days.**

Why: Veedu's promise is one tree the whole family opens. A tree on one phone is a notebook; a tree on two or more is the product working.

Beta target: both beta trees count by the end of week 2. Wider family: 6 of every 10 trees older than 14 days.

## 2. Key metrics

"Phone" means one browser on one phone. Veedu has no accounts, so a phone is counted by a mark it keeps for itself (section 3), never by an id sent to us.

| # | Metric | Exact definition | Why it matters | Target | Events |
|---|---|---|---|---|---|
| 1 | **Tree takes root** (activation) | Trees with 10 or more people added within 7 days of being started ÷ trees started in that period | A tree of 3 people is not worth sharing. Ten is about three generations of one household | 60% | `tree_created`, `tree_changed` |
| 2 | **Join works** (activation) | `join_succeeded` ÷ searches that showed a result, per week | A relative over 70 gets one try at the name and code. If it fails they stop | 80% | `search_done`, `join_succeeded` |
| 3 | **"Which one is you?" answered** (activation) | Answers that pick a person or add a name ÷ times the question is shown, per week | The two-family tabs and "You" depend on it. A high "Not now" share means the question is unclear | 70% | `who_asked`, `who_answered` |
| 4 | **Phones per tree** (spread) | Middle value (median) of phones that have opened each tree, 14 days after it was started | The plainest measure of how far a tree travels in a family | 3 or more | `tree_opened` (first on phone) |
| 5 | **Share lands** (spread) | Trees with a `share_tapped` in a week that gain a new phone within 7 days ÷ trees with a `share_tapped` that week | Tells apart "people don't share" from "the link doesn't get opened" | 50% | `share_tapped`, `tree_opened` |
| 6 | **More than one hand** (engagement) | Trees with a change from a phone that did not start the tree ÷ trees opened on 2 or more phones, all time | If only the starter ever adds, the family is an audience and the tree stops growing when the starter tires | 40% | `tree_changed` |
| 7 | **Comes back** (engagement) | Trees opened this week that were also opened last week ÷ trees opened last week | Family trees are used in bursts (weddings, funerals, visits), so judge this over a month, not one week | 50% | `tree_opened` |
| 8 | **Trouble rate** (quality) | (a) searches with no result ÷ all searches; (b) `save_failed` ÷ (`tree_changed` + `save_failed`) | (a) is already the measure in `fuzzy-family-search.md`. (b): a lost edit costs an older user's trust at once | (a) under 20%, (b) under 1% | `search_done`, `tree_changed`, `save_failed` |

## 3. The minimal event list

Nine events. Every event carries only: its **name**, the **day** (date only, no time of day), and where it says so a **tree number**.

The tree number is 12 characters made on the server from the tree's key and a server secret (the way folder names are made today), with its own label. It cannot be turned back into the key or the link, and it is never sent to the phone.

| Event | Sent when | Carries, beyond name and day |
|---|---|---|
| `tree_created` | A tree is started | tree number |
| `tree_opened` | A tree opens, once per visit | tree number; `first_on_phone` yes/no; `first_this_week` yes/no; `via` link / code / home |
| `search_done` | A family search finishes | `result` exact / close / none. **No tree number, no text typed** |
| `join_succeeded` | Name and code are accepted | tree number; `after` exact / close |
| `who_asked` | "Which one is you?" is shown | tree number |
| `who_answered` | It is answered | tree number; `answer` picked / added_name / not_now |
| `tree_changed` | A save succeeds | tree number; `kind` add / edit / photo / remove / merge; `by_starter_phone` yes/no |
| `share_tapped` | Share is tapped | tree number; `from` home / person |
| `save_failed` | A save fails after its retries | tree number |

**How phones are counted with no phone id.** The phone already keeps a note per tree. It adds two marks there: "I have reported opening this tree" and "the last week I reported". It sends `first_on_phone: yes` once ever and `first_this_week: yes` once a week. We add up the yeses. Nothing that names the phone leaves it. The cost: clearing the browser, or opening the link inside WhatsApp and again in Chrome, counts as two phones, so "phones" runs a little high.

`by_starter_phone` comes from the phone's own list of trees it started. `tree_created`, `search_done`, `join_succeeded`, `tree_changed` and `save_failed` can be counted by the API as it handles the call, with no new message from the phone.

## 4. How to collect it

| Option | Verdict |
|---|---|
| **Our own counters:** the API counts events and keeps daily totals in our own Supabase storage | **Recommended.** Nothing goes to another company, so the privacy note stays true. No new service and no cost. We choose exactly what is kept |
| **Vercel Web Analytics** (no cookies) | No. It records page addresses, and Veedu's addresses contain the tree's key (`/t/<key>`), which is the only lock on a tree. Custom events are also limited on the free plan (check before relying on this) |
| **Plausible or Umami** | No, for now. The same address problem, plus a paid plan (Plausible) or a database to run (Umami). Worth a second look only if Veedu outgrows its own counters |
| **Google Analytics** | Ruled out. Cookies, a consent banner, and data sent to an advertising company. It breaks the spirit of "never share it, and there are no ads" |

**Our own counters, daily totals only:**
- Keep `metrics/<day>.json`: for each tree number, a count of each event and its values. Search counts have no tree number.
- Put the folder under a secret name, like every other folder; the bucket is public by path.
- Do not store the visitor's address (IP), browser name, or the time of day.
- Storage has no safe "add one", so two phones at once could lose a count. For Winston to settle: write one tiny file per event and let the daily backup job add them up and delete them. A count that is off by one or two is acceptable.
- One small new call from the phone, for the four phone-only events (`tree_opened`, `who_asked`, `who_answered`, `share_tapped`). It must never block or slow the screen, and it fails silently. Keep daily totals for 13 months, then delete.

**The privacy note.** The current words stay true: counts are not "what you add". Still, add one line, because the note promises plain dealing and a relative who later hears "Veedu counts things" should have read it there first.

Draft line (20 words; check the note still fits one screen at 375 px):

> - We count how Veedu is used, like trees opened and people added. Never names, and never who you are.

Place it third, after "What you add is used only for your family tree". For the build: in the beta there are 2 trees, so the owner will know which count is whose. The line above is still true (no names, no person), but do not describe the counts as "anonymous" on screen.

## 5. What not to track, and what to watch

**Never collect:**
- Names, dates, photos, relationships, or anything typed into a field or a search box.
- Person ids, tree keys, links, family codes, the starter's number.
- IP addresses, browser or phone model, location, language, time of day.
- A phone id, a cookie, or anything that follows one person across trees or across days.
- Which person or family page was opened. Who looked at whom is nobody's business but the family's.
- Screen recordings or tap maps.

**Counter-metrics** (each one checks that a key metric is not being won the wrong way):

| Watch | Because |
|---|---|
| A tree opened on far more phones than it has people (flag at 30 phones, or 2 times its people) | The link has left the family. More spread is not better if it is the wrong spread |
| `share_tapped` going up while metric 5 goes down | We are nudging people to share and nobody opens it. Stop nudging |
| `remove` and `merge` as a share of `add` in a tree's first week (flag above 20%) | People are adding the wrong person or the same person twice. Metric 1 would look good while the tree gets worse |
| "Not now" share on "Which one is you?" | Pushing an answer to lift metric 3 produces wrong answers, which are worse than none |
| Requests to delete a tree, and emails to support | The honest measure of regret. Count by hand |
| New trees whose name is a close match of an older one (from `fuzzy-family-search.md`) | A family that could not find its tree started a second one |

No target for time spent in the app. A grandmother who finds her cousin in 20 seconds and closes Veedu is a success.

## 6. How the owner reads it

One page, opened with the admin token, showing this week beside last week. No charts in the beta.

| # | Number | Made from |
|---|---|---|
| 1 | **Shared trees alive** (north star), and of how many trees | `tree_opened` with `first_this_week` |
| 2 | **New trees, and how many reached 10 people** | `tree_created`, `tree_changed` add |
| 3 | **New phones joined, and join success** | `tree_opened` with `first_on_phone`; metric 2 |
| 4 | **People added, and the share from someone other than the starter** | `tree_changed` add, `by_starter_phone` |
| 5 | **Trouble:** searches with no result, and saves that failed | metric 8 |

Under the five numbers, one line for each counter-metric flag, shown only when it is raised. Read it once a week. In the beta, pair it with a call to each tester: the numbers say what happened, the call says why.

## 7. Open points for the owner

1. Approve the added privacy line, or keep the note as it is (the counts do not break it either way).
2. Winston confirms the one-file-per-event roll-up fits the free plans. Is 10 people the right bar for "takes root"? It can change later without losing data.
