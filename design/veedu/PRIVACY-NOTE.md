# Veedu privacy note (beta): the words on the page

29 Dec 2026. Draft for the owner. **Status: copy approved in principle (owner asked for a privacy note for the beta); the contact line needs the owner's choice before it ships.** Written to `UX-COPY.md` (the four tests: clear, concise, useful, on voice). Shown as one plain page in the app at `/privacy`, linked from the Start page, the Share sheet and the beta notice. One heading per question; each answer short.

---

## Who can see your family tree

Anyone who has your tree's link, or its name and family code, can see it and change it. There is no password or account. Share the link only with family.

## What Veedu keeps

- The people you add: names, how they are related, ages or dates of birth, the day they passed, and photos.
- The name of the person who started the tree. Anyone who searches for the family can see it.
- The mobile number of the person who started the tree. It is locked, kept apart from the tree, and never shown to anyone.
- Which person you are, if you tell us. This stays on your phone only.

Veedu does not show ads, does not sell anything, and does not share your tree with anyone.

## Where it is kept

On secure storage that Veedu rents (Supabase). A copy of every tree is saved each day and kept for 30 days, so a mistake can be undone.

## Children and people who have passed

Add only what the family is happy for everyone in the tree to see. You can leave out a date or a photo.

## To change or remove something

- A person or a detail: open them and tap Edit.
- A whole tree, or the starter's number: {CONTACT}.

## This is a beta

Veedu is new. Things may change. We will say here when they do.

---

## Notes for the build (not shown)

- **{CONTACT}** must be filled in by the owner before this ships. The owner's personal email or number is never published without their explicit OK. Options: a dedicated Veedu email; "the Veedu WhatsApp number" once one exists; or, for the first beta testers only, "ask Tony". Until it is filled, the build shows "Ask the person who started your tree" and nothing else.
- The words "Supabase" and "30 days" must match what is actually built (the daily backup, 29 Dec 2026). Change them here if the backup changes.
- Links: Start page footer "How Veedu keeps your tree private"; Share sheet, a quiet line under the warning, "Privacy"; the beta notice, "Read more". Each is one tap, 48 px.
- India's DPDP Act 2023 asks for a plain notice of what is collected and why, and a way to ask for removal. This page is that notice for the beta; a fuller policy comes before Veedu leaves beta.
