# Veedu UX copy: how to write it

Every word on a Veedu screen follows this file and `RULES.md` section 6. Readers include people over 70 on small phones, reading slowly. **Short, plain and certain beats complete.** Check every new screen's copy against the checklist at the end before it is drawn, built or audited.

## The mistake this file exists to stop (28 Dec 2026)
A confirm sheet said:
> **Remove the link to Varghese's father?**
> His name isn't added yet. He is also Ouseph's father, so Varghese will no longer be Ouseph's brother.
> [Keep Varghese linked to his father] [Remove the link to his father]

Tony: "this long description copy is confusing." It explained the data model (an unnamed father) instead of the result the person cares about, used three sentences where none were needed, and made the buttons long sentences. Rewritten:
> **Remove Varghese as Ouseph's brother?**
> No one is deleted.
> [Keep as brother] [Remove as brother]

## The four tests
Every line passes four tests, in this order. They come from Google's UX writing practice ([UX Writing: How to do it like Google](https://uxplanet.org/ux-writing-how-to-do-it-like-google-with-this-powerful-checklist-e263cc37f5f1), Guy Ligertwood's notes on a Google I/O 2017 talk) and the brand playbook's voice. The examples are Veedu's own.

| Test | What it means here | Before | After |
|---|---|---|---|
| **Clear** | The person's words, not the software's. Name the person and what they will see. The verb is the action she takes or the change she sees | The Parambil tree keeps everyone. | Nothing is removed from the Parambil tree. |
| **Concise** | Every word has a job. Short is good, but the aim is no wasted words. Front-load: the name and the change first, because people scan the first words of each line | Are you sure you want to remove the link to Joy's father? | Remove Joy as father? |
| **Useful** | Says what to do next, and gives a way out when something goes wrong. A dead end is not useful, however short | Wrong code. | That code doesn't match. Check the numbers or ask your family. · [Try again] [I don't have the code] |
| **On voice** | Plain. Warm. Respectful (brand playbook p.5). Familiar words, sentence case, active verbs. Never cute or clever, never stiff | Make the Gomez family official | Start the Gomez family tree |

**Content first, then the box.** Write the words, then draw the screen to fit them. Never fill a slot because the layout has one: a sheet that is clear from its question needs no title, and a confirm that is clear from its buttons needs no body line. Google's example: a "Sign-in error" heading above "You entered an incorrect password" repeats itself, so drop it ("Wrong password", with [Try again] [Recover password]).

**When the tests pull apart.** Clear often makes a line longer; concise can make it vague; useful adds a second button. Choose by the moment: what is she trying to do, and what might she be feeling? For a first-time or worried moment (her first open, a remove, a privacy question), clear wins over short. For a step she repeats every day (adding a person), short wins. If cutting a word would leave a 70-year-old unsure, keep the word (principle 10).

**Voice stays; tone moves.** The voice is the same everywhere. The tone shifts with the moment:

| Moment | Tone | Example |
|---|---|---|
| First open, welcome | Warm, short | Parambil family tree · 11 people · [Open the Parambil tree] |
| Adding, editing | Quick, neutral | Added Annie. · Undo |
| Sharing, privacy | Plain, reassuring, exact | Only names are shared with the Gomez tree. Photos and birthdays stay in the Parambil tree. |
| Remove or delete | Calm, serious, names the result | Remove Joy from the tree? / This can't be undone. |
| Something went wrong | Calm, no blame, next step | Couldn't save. Check your connection and try again. |
| Asking someone (a request, a code) | Polite, from her voice | This is Elsa. Please send me the Gomez family tree link on Veedu. |

**Writing finds product gaps.** If a screen can't be written usefully (no way out, a missing "I don't have the code"), the gap is in the product, not the copy: raise it, don't paper over it with words.

## Principles
1. **Say the result, not the mechanism.** Describe what the person will see change ("Varghese is no longer Ouseph's brother"), never how the tree stores it ("the link to his unnamed father").
2. **One idea per element.** Title = the question. Body = at most one short line. Buttons = the two answers. Nothing repeats across them.
3. **Front-load.** The most important words come first: the name and the change. "Remove Joy as father?" not "Are you sure you want to remove…".
4. **Plain words a grandmother uses** (RULES 6.1). No "link", "unlink", "record", "sync", "placeholder" unless it is the only clear word.
5. **Name people, not roles of the data.** "Keep Joy", not "Keep the link". Use names already on screen.
6. **Buttons say exactly what they do, in 1 to 3 words where possible:** verb + object. "Keep Joy" / "Remove as father". Never "OK", "Yes", "Confirm", "Continue".
7. **Reassure once, in the same words every time.** For any remove that keeps people: "No one is deleted." Don't invent a new reassurance per sheet.
8. **Count instead of listing** when more than two people are affected: "Tony and 4 others", not five names.
9. **Status lines say what changed, in one sentence, then Undo** (RULES 6.3, 6.8): "Joy is no longer Tony's father." Not what was attempted, not what else might follow.
10. **Short, but never at the cost of clear** (RULES 6.10). If cutting a word leaves a 70-year-old unsure who it is about or what will happen, keep the word and cut something else.
11. **One line at 375 px** for labels, rows and status lines (RULES 6.7); titles may take two lines.
12. **Sentence case, no exclamation marks, no blame** ("Couldn't save", not "You failed to…"); errors say what to do next.

## Patterns
| Moment | Pattern | Example |
|---|---|---|
| Confirm a remove that keeps people | Title: "Remove <name> as <relation>?" · Body: "No one is deleted." · Black: "Keep <name>" · Red: "Remove as <relation>" | Remove Rosamma as Tony's wife? / No one is deleted. / Keep Rosamma / Remove as wife |
| Same, several people affected | Body: "<He/She>'ll be removed from <name> and <n> others. No one is deleted." | He'll be removed from Tony and 4 others. No one is deleted. |
| Confirm a remove that deletes | Title names the person and the place: "Remove <name> from the tree?" · Body: who stays · "This can't be undone." last | Remove Joy from the tree? / Mini, Tony and Tina stay in the tree. This can't be undone. |
| Same, a father or mother whose children would have none (audit L1) | Body: what the children lose, in place of who stays | Remove Rosa from the tree? / Annie and 9 others will have no mother. Removing Rosa can't be undone. |
| Same, no name (built UX audit B1) | Body: what the children lose, then "This can't be undone." | Remove this person from the tree? / Annie and 7 others will have no mother. This can't be undone. |
| Result | "<What changed>." + Undo | Joy is no longer father to Tony and 4 others. · Undo |
| Link made | "Linked <name> as <name>'s <relation>." + Undo | Linked Jojy as Joy's brother. |
| Add row | "Add <relation> of <one name>" | Add a child of Joy |
| Error | What happened, then what to do | Couldn't save. Check your connection and try again. |
| Fold row (family page; owner, 29 Dec 2026) | "Show"/"Hide" + who is behind it, with digits: a head's children "Show <n> children"; a married son or daughter "Show wife and <n> children", "Show husband and 1 child", "Show wife" · no names on screen · screen readers: the words, then "<parent>'s: <names>." | Show wife and 2 children / Hide 4 children |
| Age or date of birth (form, RULES 8.7) | "Age" (placeholder "Years") · "or" · "Date of birth" (placeholder "Day, month") · no hint line · sheet "<name>'s date of birth": Day, Month, "Year (if known)", the line the person page will read, Done | Annie's date of birth / Birthday 14 August / Done |
| Asking who she is (your-families step 1) | Title "Which one is you?" · field "Type your name" · top bar "Not now" · pinned "Not here? Add your name" · nothing found: `No one called "<typed>" in this tree yet.` and the pinned button reads "Add yourself as <typed>" | Which one is you? / Not here? Add your name / Not now |
| Adding yourself (your-families step 1) | Title "Add yourself" · "Family you were born in" · the typed name carried into Name · after Save "Added <name>." on her own page | Add yourself / Family you were born in / Added Maria. |
| Privacy note (`PRIVACY-NOTE.md`) | Title "Your family tree is for your family" + five lines, read in one screen; no "Accept" · links to it: "Who can see your family tree" (Start), "Privacy" (Share sheet); "Read more" (beta notice) is hidden for now | Anyone with the link or the family code can see and change your tree. Share it only with family. |
| Home, your families first (owner, 29 Dec 2026) | Header "Your families" · one row "Related families" + the first two names and "and <n> more", counting families only ("No family yet" is not named or counted, unless it is all there is) · its page: title "Related families" + "Families added to this tree by your relatives.", then last "People not in a family yet." above the "No family yet" card | Related families · Thomas, Chiramel and 2 more |
| Greeting (your-families step 1) | "Hello <name>." + "I'm not <name>" where Undo sits | Hello Elsa. · I'm not Elsa |
| A link for one person (your-families step 1) | Above the title "For <name>" · under it who she is, two phrases at most · link "I'm not <name>" · on the sheet that sends it "This link is for <name> only." | For Rosa / Parambil family tree / George's wife · Annie's mother / I'm not Rosa |
| Open line, its row | The same row with "Hide" (Show and Hide, never Fold or Collapse) | Hide wife and 2 children |

## Sample names
Use the sample family names Parambil and Gomez in copy, wireframes and screenshots; never a real family's name (e.g. Kokkad). Veedu is a generic app (Tony, 28 Dec 2026).

## Checklist (every screen, before drawing and again in the UX audit)
- [ ] **Clear:** no software words; the person and the result are named; every line makes sense read alone?
- [ ] **Concise:** does every word, heading and line have a job? Would the screen be just as clear without it?
- [ ] **Useful:** does every screen say the next step, and give a way out when something can go wrong?
- [ ] **On voice:** plain, warm, respectful; the tone fits the moment (table above)?
- [ ] Can a 70-year-old say, after one read, what will happen and to whom?
- [ ] Does the title alone carry the decision?
- [ ] Is the body one short line or empty? Does it avoid explaining how the data works?
- [ ] Do the buttons say exactly what they do, without "OK/Yes/Confirm"?
- [ ] Are names used instead of "the link", "this person", "the record"?
- [ ] Is nothing said twice across title, body and buttons?
- [ ] One line at 375 px for labels, rows and status lines?
- [ ] Sample names are Parambil and Gomez, never a real family?
- [ ] Fixed words used (RULES 6.5): "No family yet", "Not linked yet", "In memory"…?
- [ ] For longer text (help, notices): BMAD editorial review (`.claude/skills/bmad-review/references/editorial-common.md`).
