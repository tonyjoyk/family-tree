# Privacy and sharing v3 (beta): adversarial review of the spec

29 Dec 2026. BMAD `bmad-review`, adversarial lens only, headless. Content: [`sharing-v3-architecture.md`](sharing-v3-architecture.md), first draft, read against the code in `app/api/_lib` and `app/src/beta`.
Run by the same session that wrote the spec, one lens after the other (no helper agents were available), so it is not a fresh pair of eyes. A build-tier code review of story 5 and story 9 should repeat it.
**All 18 findings are folded into the spec and the stories.**

| # | Where | The problem | The fix | If it shipped as it was |
|---|---|---|---|---|
| 1 | 2.3 Copy-in, "one save" | The draft said the server applies a request whole. It does not: it saves the rest and lists refused edits in `rejected` (`applyEdits.ts`) | The job is done only when a save comes back with no `rejected`; a refused person is tried once more | People missing from the new tree with the job marked done |
| 2 | 3.2 Landing | "Entered this visit" was kept in memory, so a reload on Home bounced to the family page | Kept in `sessionStorage` per tree | Home could not be reloaded; Back felt broken |
| 3 | 3.4 Welcome | "Read the list when the page loads" races with `useTree`, which notes the tree as soon as it is ready | `noteMyTree` reports whether the tree was new; no second read | People already in a tree would sometimes see the welcome page, or newcomers would miss it |
| 4 | 2.3 Who is copied | Defined by what the family page shows, which changes with folded lines | Defined from the data: the page's people, the children who belong to another family, and unnamed parents | A different set copied depending on what she had folded |
| 5 | 2.3, 3.5, 3.6 Source family | Matched by name only, and two sections named different source trees. "Gomes" in one tree and "Gomez" typed would copy nobody without saying so; a loose match could copy the wrong family | The family's id is carried from the row she tapped; else an exact name under `normaliseName`; one rule for the source tree | The wrong family copied, or none |
| 6 | 1.1 Keeper file | Nothing tied the encrypted file to its tree | The tree key is the extra checked data; a fresh random `iv` | A file copied over another tree's would open as that tree's number |
| 7 | 3.6 Start | Nothing recorded which phone started a tree, so the later OTP could not ask "the next time they open their tree" | `veedu/started`, keys only | The OTP step would have to ask everyone |
| 8 | 3.2 Landing | People who use Veedu today were moved from Home to a family page with no decision recorded | Owner decision D6 | A surprise for the families already using it |
| 9 | 4.3 Budget | Each married-in person can start a tree, and copied photos are stored twice. The 50-tree limit was sized before this | Owner decision D7 and a risk line; watch the log | New families refused in the middle of the beta |
| 10 | 3.5 Find | Dropping results by `findId` needs the phone to have noted it; trees not opened since the release have none | Said so; the doubled card still opens the same tree | A confusing second card, harmless |
| 11 | 2.3 Photos | A photo still waiting to upload in the source tree, or since removed, has no file to download | Skipped | The photo queue stuck on one person |
| 12 | 2.3 Extra fields | The server keeps 20 extra fields a person; two markers could push a person over and get the whole person refused | Markers first, surplus left out | One person silently not copied |
| 13 | 3.6 Start | No words for a wrong name or number | Three messages, to be checked against `UX-COPY.md` | Builder invents copy |
| 14 | 2.1 Create | No way to tell whether the copy-in is ever used | `copyIn: true`, counted in the log only | No evidence for the next decision |
| 15 | 1.2, 7 Name | Anyone can start a tree as "Jacob Gomez" | Named as a risk, with what limits it: she asks through her own contacts, and "Start a new … tree" is always offered | The risk taken without being seen |
| 16 | 2.1 Create | A starter with no code was not defined | `400 bad-request` | A number stored for a tree nobody can find |
| 17 | 3.1 Share | `/t/<key>/share` in a tree with no home family had nowhere to go | Home, with the sheet open | A blank page from an old bookmark |
| 18 | 2.3 Markers | `copiedFromTree` was added with no reason given | Reason stated: it cannot be worked out later, and a search id opens nothing without the code | A field nobody can defend, or one cut and missed later |

## Not changed, and why

- **Encrypting in the public bucket, not a private bucket.** A private bucket is the cleaner wall. It needs a new bucket and setting on the live project, which this work must not touch. Kept as a later step.
- **The starter's name in search.** It lets anyone who types 4 letters read a person's full name beside a family name. That is the owner's decision 5; the spec limits it to letters and 60 characters.
- **No check that the photo download works from the phone** (another origin). It can only be checked by running it; story 10 starts with that check and has a fallback.
