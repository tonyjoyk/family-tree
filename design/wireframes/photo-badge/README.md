# Make the photo button noticeable

Feedback items (28 Dec 2026): "Wasn't clear how to add a photo", "Mom tapped the main photo to add a photo", "The confirm tick is not obvious", "Tell apart the main photo and editing it". Today (DESIGN.md, "Avatar") the one photo control on the person page is a 28 px white badge with a 20 px ink camera and a 1 px hairline ring, on the 72 px heading avatar. Tony: make it bigger so it stands out, perhaps in the brand green, and add no "Add photo" words.

This is drawing only; no app code changed. Overview: [`png/photo-badge-overview.png`](png/photo-badge-overview.png). Rebuild with `node design/wireframes/photo-badge/build.js`, which uses the same kit as `../edit-and-sticky/round2/`. It has 13 frames at 375 px, 2x, and its checks (48 px targets, nothing too wide) pass. The photo is a drawing, not a person. Colour: deep teal `#005F59`, the brand's action colour (brand/README.md, playbook). Signature teal `#008D80` is not used for small marks on white.

## Options

| Option | Pattern it reuses (where) | Strengths | Weaknesses for elders | Build effort |
|---|---|---|---|---|
| **A · Bigger, filled deep teal** | The filled "add" badge on WhatsApp's and Instagram's own profile photo | The one coloured action on the page, so it is hard to miss. The 40 px badge sits inside a 48 px target, and the 2 px white ring keeps it apart from any photo | An empty avatar still looks like a picture, not a place to add one | Very small (the badge style) |
| **B · Bigger, white with a teal ring** | The outlined edit badge of Google Contacts | Quieter than A, closer to today, and clearer over a photo | On a pale avatar the white fill blends in; the 2 px ring does all the work | Very small |
| **C · A, and the empty avatar invites a tap** (recommended) | The empty "add photo" circle of Contacts and Instagram | Answers "Mom tapped the photo": with no photo, a dashed deep-teal ring shows the circle is where the photo goes, and a tap anywhere on it opens the sheet (the code already does this; now it is visible). With a photo the ring goes, so the photo (tap to enlarge) and the badge (tap to change) look different | Two looks for the avatar, empty and with a photo, but each is familiar | Small (the badge, plus a ring for the empty state) |

**Contrast** (WCAG 1.4.11, at least 3:1 needed):
- Deep teal on white: 7.6:1.
- Deep teal on the man and woman avatar tints: 6.8:1.
- Today's hairline ring on white: 1.25:1, which is why the badge disappears.
- The dashed ring (C) is 7.6:1 against the page.

**Targets:** the badge stays a 48 px target centred on the drawing, now 40 px instead of 28. In C, with no photo, the whole 72 px avatar is a target too. It stays hidden from screen readers, as now, so the badge is still the one named control ("Add a photo of Clara" / "Edit Clara's photo").

Frames:
- Today: `p0-no-photo`, `p0-photo`
- A: `pa-no-photo`, `pa-photo`
- B: `pb-no-photo`, `pb-photo`
- C: `pc-no-photo`, `pc-photo`, `pc-saved`
- Confirm step, the same for every option: `ps-sheet`, `ps-crop`, and the optional `ps-viewer`
- C at 200%: `pz-no-photo-200`

## The confirm step ("the tick is not obvious")

The app's own confirm is already a labelled black button, "Use this photo", with "Cancel" under it (`ps-crop`, DESIGN.md "cropper"); nothing in Veedu is a bare tick. The tick Mom missed is most likely the Android camera's own "✓" after taking a picture, which the app can't restyle. Ways to soften that, to test:

- **No change:** "Choose photo" (the gallery) avoids the camera's tick altogether, and both rows stay.
- **Optional `ps-viewer`:** if people still tap the photo itself to change it, an outlined "Change photo" under the enlarged photo opens the same sheet (WhatsApp's photo viewer has Edit). The person page itself gains no words.

## Recommendation: C

A's filled deep-teal badge (40 px, white camera, 2 px white ring) is the one coloured action on the page. With no photo yet, a dashed deep-teal ring round the avatar shows the circle is where the photo goes, and a tap anywhere on it opens the photo sheet, which is what Mom tried. Once there is a photo the ring goes: tapping the photo enlarges it, tapping the badge changes it.

At 200% text the badge and ring keep their drawn sizes, and the avatar sits above the name as now (`pz`). DESIGN.md "Avatar" would change in three places: the badge size and colours, the dashed ring on the empty state, and the contrast note.
