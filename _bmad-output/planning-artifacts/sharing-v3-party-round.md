# Privacy and sharing v3 (beta): party round on the final map

29 Dec 2026. BMAD `bmad-party-mode`, one round, headless (`--non-interactive`, session mode: one mind voices every persona). In the room: John (PM), Sally (UX), Winston (architect), Amelia (dev).
On the table: the final map of 24 screens (J1 to J4), the owner's decisions 1 to 11 and his four answers before the build. Sample names only.
What came out of it is in [`sharing-v3-architecture.md`](sharing-v3-architecture.md) and [`sharing-v3-stories.md`](sharing-v3-stories.md).

## The round

**John:** The map is four journeys that all start from a WhatsApp link. Nobody drew the person who arrives with no link. Today's Start page has two doors, "Start" and "Join". If "Start" still goes straight to a form, we get a second Gomez tree in week one, and we only have 50 trees.

**Sally:** Then there is one door. She types her family name either way. Found: the card. Not found: "No Gomez family tree yet." and the black button. That is the screen we already drew; it just needs to be where both doors lead.

**Amelia:** One screen, two entry points, fine. What I can't build from the map is Home. The drawing has the Parambil card and the "Related families" row and nothing else. Today Home also has "Add a family", "Other family trees", the beta notice, and the "No family yet" card. Where do they go?

**Sally:** They stay. The row replaces the list of other family cards, nothing more. "Add a family" stays outlined under it, as RULES 1.1 says. I'm not moving it into the Related page until I've watched someone look for it.

**Winston:** Which family is "the home family"? The code sorts cards by size. In a tree where the in-laws outnumber the family, size picks the wrong one. Use the family made with the tree: the one whose name is the tree's name, else the first.

**Amelia:** And if someone deleted it, stay on Home. Next: "lands on the family page". `/t/<key>` is Home today and every old WhatsApp link points there. I'm not changing the address. Home pushes the family page the first time a tree is opened in a visit, so Back goes to Home. One pure function decides: welcome, family page or Home.

**Sally:** Share beside the name: on the home family's page only. On the Gomez page inside the Parambil tree, a Share that sends the Parambil tree is a lie by placement.

**John:** Agreed, and Home keeps Share in its top bar, opening the same sheet. One sheet, one message.

**Winston:** Now the part that worries me. Our bucket is public by path. A phone number in it, even under a secret folder name, is one leaked listing away from being a list of numbers. I want it encrypted with a key derived from the server secret, in a file of its own. The name is different: the owner wants "Started by Jacob Gomez" on the search card, so the name is public to anyone who types 4 letters. Say that out loud.

**John:** He decided it. But it means the name field is an open text box that strangers read. Someone will type a phone number or a link into it.

**Winston:** Letters, spaces, dots, hyphens and apostrophes only. No digits. That closes it.

**Sally:** Trees made before this have no starter. The owner's own tree is one. "Ask Jacob Gomez for the link" has no Jacob. I need fallback words: "Ask your family for the link".

**Amelia:** Copy-in. "Everything" is clear; "who" is not. I need a rule I can test. Proposal: everyone on the Gomez family page in the Parambil tree, plus the people named in its Children rows. That gives the 9 in the drawing: 6 on the page, 3 children.

**Winston:** Good, because she can check it with her eyes. Links to anyone outside that set are dropped, not copied half. One request when it fits in 200 edits, which is atomic. Each copy carries the source person's id, so a second run finds what is already there.

**Amelia:** Photos are the slow part. Up to 3 saves each, and the phone has to download before it can upload. She should land on her family page at once and the photos fill in behind, through the queue we already have.

**John:** And the old line for Joseph's page, "Only Joseph's name is in this tree", is dead. Everything is copied now. Take it out of the build so nobody ships it.

**Sally:** One I won't concede: the number field. No country guess. Our families are in Kochi, Dubai and New Jersey. Whatever she types, with or without +91, is kept as typed.

**Winston:** Which makes the later OTP harder.

**Sally:** Then the OTP screen asks for the country. Later. Not her problem on the day she starts a tree.

## Gaps found (all folded into the spec)

| # | Gap | Where it is settled |
|---|---|---|
| 1 | No journey for someone who arrives without a link | Spec 3.5; owner decision D1 |
| 2 | Home: "Add a family", "Other family trees", the notice and "No family yet" are not on the drawing | Spec 3.3; owner decision D2 |
| 3 | "Home family" is not defined | Spec 3.2 |
| 4 | Share on a related family's page would share the wrong thing | Spec 3.1 |
| 5 | The starter's name is public in search and is free text | Spec 1.2, 4.1 |
| 6 | Trees made before have no starter | Spec 3.7; owner decision D3 |
| 7 | Who is copied is not defined | Spec 2.3 |
| 8 | The names-only line for Joseph's page is superseded | Spec 5 |
| 9 | The number: no country is assumed | Spec 1.1; owner decision D4 |
| 10 | The welcome page must not show to people who already use the tree | Spec 3.4 |

Not agreed: Winston would rather keep the number in a private bucket than encrypt it in the public one. It needs a second bucket and a new setting, so it is noted as a later hardening step, not built now.
