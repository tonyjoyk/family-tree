---
title: "Usability scenarios: Round 2 walkthrough"
status: accepted
created: "2026-12-06"
---

# Usability scenarios for the Round 2 walkthrough

These scenarios drive the cognitive walkthrough of the Round 2 wireframes and, later, the elder usability test.

Scenarios 1 to 6 are reused from the Round 1 board ("Personas and scenarios") and updated for the Round 2 design. Scenarios 7 to 12 are new: they cover flows that Round 2 added, or gaps the kickoff exposed.

**Screen IDs updated 6 Dec 2026** to the 38-screen set in `ux-audit-round2.md`. The strip is removed, so the shortest route to S1 is A2 then A4.

**Product-owner feedback that applies to every scenario (6 Dec 2026):**
- The horizontal household strip (the "carousel" of mini cards under a person's name) adds cognitive overload.
- Remove it. If users want to see a person's family, they tap through to that person.

## Personas

| Persona | Who | Context of use | Needs | Pain points |
|---|---|---|---|---|
| **Tony, 27** | Grandson, family organiser (Round 1 said 38; the sample data has Tony born 1999). | Phone in one hand at a wedding, noisy, poor signal. Also edits data at home. | Speed. Never lost. Fix data fast. | Fiddly tree tools. Forgets the names of cousins' children. |
| **Mariakutty, 82** | Grandmother (Valiyammachi). Uses a shared phone with text at 200%. | Sitting at home or at a function, reading glasses, slow and careful. | Big text, faces, Malayalam terms, one thing at a time. | Small taps, hidden menus, getting lost, being rushed, unfamiliar words. |
| **Ponnu, 15** | Younger cousin (Kochachan's daughter). Phone native. | Quick lookups before greeting elders. | Speed, search, nicknames. | Forgets elders' names and what to call them. Round 1 called this persona "Annu, 16"; renamed to avoid a clash with Annu Chechi in the data. |
| **Bibin, 36** | Married in (Annu Chechi's husband, Puthenpurakkal family). | Learning his wife's side before a family event. | Understand who's who without knowing the Kokkad family words. | Every label assumes he already knows the family. |

## Scenarios

Each scenario lists: goal, starting point, what success looks like, a target, and the Round 2 screens it exercises.

### S1. The wedding question: cousin's son (priority)
- **Updates:** Round 1 S1, "Wedding cousin". This is Tony's own example.
- **Persona:** Tony.
- **Goal:** At a wedding, a small boy runs past with Annu Chechi. Tony can't remember the boy's name.
- **Route Tony describes:** Me > Appachan (Dad's dad) > Achachan (Appachan's son) > Annu Chechi (his daughter) > her sons. Read the name.
- **Start:** app closed, phone locked.
- **Success:** Tony reads "Kunjoottan", sees that he is the elder son (age 8), and knows what to call him.
- **Target:**
  - Answer readable within 4 taps along Tony's route, or 2 taps via the shortest route.
  - Under 30 seconds.
  - Never unsure where he is.
- **Screens:** A1, A3, A4, A5, A6 or A7. (Shortcut: A2, A4.)

### S2. "What do I call him?"
- **Updates:** Round 1 S2.
- **Persona:** Ponnu.
- **Goal:** An elderly man is coming over. Ponnu knows he is Dad's eldest brother, but not what to call him.
- **Success:** She reads "You call him Achachan".
- **Target:** visible on the first card she finds, with 0 extra taps.
- **Screens:** A1 or A2, B1 to B3.

### S3. Ormma coming up
- **Updates:** Round 1 S3.
- **Persona:** Mariakutty.
- **Goal:** Check when the next ormma (death anniversary) is, and whose it is.
- **Success:** She finds "12 January, Joymon (Appa)" and understands it is next.
- **Target:** 1 tap from Home. No reading of fine print.
- **Screens:** E3, E2, G2 (the same at 200% text).

### S4. New son-in-law learns the family
- **Updates:** Round 1 S4, "New daughter-in-law". It is now Bibin, so it also tests the married-in views from the other side.
- **Persona:** Bibin.
- **Goal:** Before Christmas lunch, learn who Annu's father's siblings are and what Annu calls them.
- **Success:** He can name Annu's aunts and uncles and see how each relates to Annu.
- **Target:** browse freely, never lost, and understand labels without knowing Malayalam kinship terms.
- **Screens:** A10, A11. Labels are viewer-relative (D10, D11).

### S5. Grandmother adds a photo
- **Updates:** Round 1 S5.
- **Persona:** Mariakutty.
- **Goal:** Add a photo of her late son-in-law Joymon (Tony's Appa, in memory) to his profile.
- **Success:** The photo is saved, and she sees it on his card.
- **Fixed after walkthrough:** the earlier draft said "her late husband", but Varkeychan is alive in the data.
- **Target:** 3 steps, no typing, no hidden controls.
- **Screens:** D8, D11.

### S6. Nickname search
- **Updates:** Round 1 S6.
- **Persona:** Ponnu.
- **Goal:** Type "Chinnu" and find Riya Thomas.
- **Success:** The first result shows Chinnu (the called name leads, with the legal name Riya Thomas as the matched line), plus face and "You call her".
- **Target:** one search, first result.
- **Screens:** B1, B5.

### S7. Name on the wedding card (new)
- **Persona:** Tony.
- **Goal:** The invitation says "Ann Mary Jose". Tony wants to know who that is to him.
- **Success:** Search by legal name finds Annu Chechi. The result shows the matched legal name.
- **Target:** one search.
- **Screens:** B6 (the "Full name:" line, bold when it matched).

### S8. Grandmother adds a great-grandchild (new)
- **Persona:** Mariakutty.
- **Goal:** Her grandson Unni (Ammachan's son) has a new baby boy. Add him to Unni's family with only a name.
- **Success:** The baby appears in Unni's family with a "New" tag.
- **Fixed after walkthrough:** Annu is not in Mariakutty's line. Flow D shows the same pattern with Tony adding Chikku.
- **Target:**
  - 3 screens.
  - Only one field typed.
  - No error she can't recover from.
  - No duplicate created.
- **Screens:** D1, D2, D3, D4, D5, G4 (the form at 200% text).

### S9. Fix a wrong age (new)
- **Persona:** Tony.
- **Goal:** Chikku's age is wrong. Change it to his date of birth.
- **Success:** The new value shows. Tony never sees a form with every field.
- **Target:** Details, then EDIT, then a one-fact sheet, then Save. That is 3 taps plus typing.
- **Screens:** D6, D7, D10.

### S10. Where am I, how do I get back (new)
- **Persona:** Mariakutty.
- **Goal:** After tapping through 3 people, get back to her own family.
- **Success:** She returns Home without guessing.
- **Target:** 1 tap, using a visible, labelled control.
- **Screens:** A9, A5, A8, the nav, G1, G3. A9 and G1 to G4 are the 200% set. Tests the D8 bet that the sticky "Back to me" bar can go.

### S11. Married-in relative's own family (new)
- **Persona:** Tony.
- **Goal:** At the wedding Tony meets Shaju and is told he is "Valiyamma's brother". Tony wants to confirm it and see Valiyamma's side.
- **Success:** Tony reaches the Chiramel birth family and understands how Shaju connects.
- **Target:** within 3 taps of Valiyamma. The birth family is never mistaken for the Kokkad family.
- **Screens:** C1, C2, C3.

### S12. Unknown person (new)
- **Persona:** Ponnu.
- **Goal:** Ponnu sees "Name not added" for Dad's mother and wants to know what that means and whether she can fix it.
- **Success:** She understands the name is missing, not that the person is unknown or hidden. She can add the name if she knows it.
- **Target:** no confusion, 1 tap to "Add her name".
- **Screens:** E1, E4, A1.

## How to walk through (method)

For each scenario:
1. **Act as the persona**, screen by screen, using only what is visible on the rendered wireframes. Do not use knowledge from the spec or the data table that the persona would not have.
2. **At each step, record:**
   - what the persona is looking for;
   - what they see first;
   - what they must read, remember or decide;
   - what they tap;
   - whether the next screen confirms they are on track.
3. **Flag every cognitive-load touchpoint:**
   - more than one decision at once;
   - holding something in memory across screens;
   - an unfamiliar word;
   - an ambiguous label;
   - dense or competing visual groups;
   - a horizontal scan;
   - an icon without a word;
   - a missing confirmation.
4. **Score each scenario** as pass, pass with friction, or fail, against its target.
5. **Grade each gap** as critical, major or minor, and suggest a fix that uses a recognised pattern.
