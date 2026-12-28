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
| Folded line (family page) | "Children: " + names, as the household label · screen readers: "<parent>'s children: <names>. Show all <n>." | Children: Tony, Tina and 2 more |
| Age or date of birth (form, RULES 8.7) | "Age" (placeholder "Years") · "or" · "Date of birth" (placeholder "Day, month") · no hint line · sheet "<name>'s date of birth": Day, Month, "Year (if known)", the line the person page will read, Done | Annie's date of birth / Birthday 14 August / Done |
| Open line, its button or row | "Hide <parent>'s children" (Show and Hide, never Fold or Collapse) | Hide Memachan's children |

## Sample names
Use the sample family names Parambil and Gomez in copy, wireframes and screenshots; never a real family's name (e.g. Kokkad). Veedu is a generic app (Tony, 28 Dec 2026).

## Checklist (every screen, before drawing and again in the UX audit)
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
