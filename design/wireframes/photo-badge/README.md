# Make the photo button noticeable

Feedback items (28 Dec 2026): "Wasn't clear how to add a photo", "Mom tapped the main photo to add a photo", "The confirm tick is not obvious", "Tell apart the main photo and editing it". Today (DESIGN.md, "Avatar") the one photo control on the person page is a 28 px white badge with a 20 px ink camera and a 1 px hairline ring, on the 72 px heading avatar. Tony: make it bigger so it stands out, perhaps in the brand green, and add no "Add photo" words.

This is drawing only; no app code changed. Overview: [`png/photo-badge-overview.png`](png/photo-badge-overview.png). Rebuild with `node design/wireframes/photo-badge/build.js`, which uses the same kit as `../edit-and-sticky/round2/`. It has 13 frames at 375 px, 2x, and its checks (48 px targets, nothing too wide) pass. For a person without a photo, the frames show the app's real default avatar (the avatar v2 figure and tint, as in `app/src/beta/ui/avatar.ts`). For a person with one, they show the app's own e2e test portrait (`app/e2e/fixtures/synthetic-portrait.jpg`, synthetic, not a person), cropped to the circle as the app does. Colour: deep teal `#005F59`, the brand's action colour (brand/README.md, playbook). Signature teal `#008D80` is not used for small marks on white.

## Options

| Option | Pattern it reuses (where) | Strengths | Weaknesses for elders | Build effort |
|---|---|---|---|---|
| **A · Bigger, filled deep teal** | The filled "add" badge on WhatsApp's and Instagram's own profile photo | The one coloured action on the page, so it is hard to miss. The 40 px badge sits inside a 48 px target, and the 2 px white ring keeps it apart from any photo | An empty avatar still looks like a picture, not a place to add one | Very small (the badge style) |
| **B · Bigger, white with a teal ring** | The outlined edit badge of Google Contacts | Quieter than A, closer to today, and clearer over a photo | On a pale avatar the white fill blends in; the 2 px ring does all the work | Very small |
| **C · A, and the empty avatar invites a tap** (chosen) | The empty "add photo" circle of Contacts and Instagram | Answers "Mom tapped the photo": with no photo, a dashed deep-teal ring shows the circle is where the photo goes, and a tap anywhere on it opens the sheet (the code already does this; now it is visible). With a photo the ring goes, so the photo (tap to enlarge) and the badge (tap to change) look different | Two looks for the avatar, empty and with a photo, but each is familiar | Small (the badge, plus a ring for the empty state) |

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

## C chosen (Tony, 28 Dec 2026); final badge: F1 at 32 px (see below)

After seeing C, Tony asked for the dashed ring to go, and for two badge styles side by side (see "Final two" below). The text that follows describes C as first drawn.


A's filled deep-teal badge (40 px, white camera, 2 px white ring) is the one coloured action on the page. With no photo yet, a dashed deep-teal ring round the avatar shows the circle is where the photo goes, and a tap anywhere on it opens the photo sheet, which is what Mom tried. Once there is a photo the ring goes: tapping the photo enlarges it, tapping the badge changes it.

At 200% text the badge and ring keep their drawn sizes, and the avatar sits above the name as now (`pz`). DESIGN.md "Avatar" would change in three places: the badge size and colours, the dashed ring on the empty state, and the contrast note.

## After the shutter: the tick seniors can't see (`cam-` frames)

Overview: [`png/cam-overview.png`](png/cam-overview.png). Rebuild with `node design/wireframes/photo-badge/cam.js`, which writes only `png/cam-*`. It has 11 frames and no warnings.

### Audit
- **The phone's own camera (`cam0-system`).** "Take photo" uses `<input type=file capture="environment">` (`app/src/beta/photo/PhotoFlow.tsx`), so the screen right after the shutter is the phone's own camera app, not Veedu. Its confirm is a small unlabelled ✓ (about 26 px, white on black, in a corner), next to an equally small ✗. Its look varies by phone (a tick, a tick in a circle, "OK", "Use photo"). The app can't restyle it, and this is where she got stuck.
- **Our cropper (`cam0-crop`).** It is already a full-width, labelled black "Use this photo" (56 px), not a tick. There is no way to take the photo again, and "Cancel" doesn't say what it cancels.

### Options
| Option | Pattern it reuses | Strengths | Weaknesses for elders | Effort |
|---|---|---|---|---|
| **1 · Keep the phone's camera, prepare her first** (`cam1-*`) | A coach step before a system screen (banking and ID-check apps) | One line, "After the photo, tap ✓ to use it.", with a large drawing of where the ✓ is, then a 64 px "Open the camera". Shown the first two times, then remembered on this phone | One more screen. The drawing is generic and can't match every phone. The ✓ itself is still small | S |
| **2 · Our own camera in the app** (`cam2-*`) | An in-app camera (WhatsApp; cheque capture in banking apps), using `getUserMedia` | No phone camera screen at all: a big live view with the circle guide and 64 px "Take photo", then "Use this photo" and "Take again" | The browser asks for camera permission (its own wording) and a refusal needs a fallback. There are quirks on old phones, and an iOS home-screen app may ask again. Supported in iOS Safari 11+ and Chrome on Android, over HTTPS (which we have) | L (camera, permission, errors, tests on real phones) |
| **3 · "Choose photo" first, and a clearer cropper** (`cam3-*`, recommended) | Gallery first (WhatsApp's profile photo offers Gallery and Camera) | Most family photos are already on the phone, and the gallery has no shutter and no tick. In the cropper, "Use this photo" stays the one black button, now 64 px with a tick icon, with an outlined "Take again" under it ("Choose another" after the gallery) and "Cancel" last | The camera path still meets the phone's ✓ | S (row order, plus cropper buttons) |

**Recommendation: 3 now, with 1 for the camera path.** Put "Choose photo" first and enlarge our cropper's buttons (`cam3-crop`; at 200% the crop area shrinks so the buttons stay in reach, `cam3-crop-200`). For people who do take a photo, show 1's short step the first two times. Build 2 only if testing shows people still get stuck: it removes the phone's screen entirely, but it costs the most and adds a permission prompt.

The 64 px buttons on the cropper would be an exception to the 56 px button height in DESIGN.md. It is only for this screen, where a senior is holding the phone at arm's length after the shutter, and needs Tony's sign-off (RULES 9.3).

## Final two: F1 or F2 (`f-` frames, pending Tony's choice)

This is C without the dashed ring. In both styles, a tap anywhere on an avatar with no photo still opens the photo sheet; there is just no ring to show it. Overview: [`png/f-overview.png`](png/f-overview.png). Rebuild with `node design/wireframes/photo-badge/f.js`, which writes only `png/f-*`. The frames use the real default avatar and the e2e test portrait.

| | F1 · Filled deep teal | F2 · Inverted: white with a teal ring |
|---|---|---|
| Badge | 40 px (48 px target), `#005F59` fill, white camera, 2 px white ring | 40 px (48 px target), white fill, 2 px `#005F59` ring, `#005F59` camera |
| Contrast (3:1 needed) | Fill against the page 7.6:1, the pink tint 6.8:1, the blue tint 6.8:1 | Ring against the page 7.6:1, the pink tint 6.8:1, the blue tint 6.8:1; camera against the white fill 7.6:1 |
| Noticed | The one filled colour on the page, so the hardest to miss | Clear, but quieter |
| Frames | `f-f1-no-photo`, `f-f1-photo`, `f-f1-200` | `f-f2-no-photo`, `f-f2-photo`, `f-f2-200` |

## Decisions so far (Tony, 28 Dec 2026)
- **Badge: chosen F1, 32 px.** This is C without the dashed ring, filled deep teal, but smaller than first drawn (see "Chosen: F1, 32 px" below).
- **Camera flow:** option 3, "Choose photo" first and a clearer cropper (a 64 px "Use this photo", an outlined "Take again", "Cancel" last). On the camera path, add option 1's short step before the camera opens: "After the photo, tap ✓ to use it." Tony found this useful. The rest of the photo flow stays as drawn.

## Chosen: F1, 32 px (Tony, 28 Dec 2026)

Tony chose F1, the filled deep teal, but at 40 px it got in the way of seeing the photo once one was added. It is now smaller and placed to cover less of the photo:
- **Drawing:** a 32 px circle in `#005F59` with a 2 px white ring and a 20 px white camera (2 px stroke), which stays clear at that size.
- **Placement:** its centre is on the avatar's lower-right diagonal, 6 px outside the edge, so only about a quarter of the badge lies over the photo. That leaves a 7 px gap before the text column.
- **Target:** still 48 px, as invisible padding centred on the drawing. It doesn't overlap any other target.
- **Contrast:** 7.6:1 against the white page and 6.8:1 against the pink and blue avatar tints. The white ring separates it from any photo.
- **Behaviour:** unchanged. With no photo, a tap on the avatar or the badge opens the photo sheet. With a photo, the badge changes it and a tap on the photo enlarges it.

Frames: `f-f1s-no-photo`, `f-f1s-photo` and `f-f1s-200`, shown in [`png/f-overview.png`](png/f-overview.png) with the 40 px F1 and F2 kept underneath for reference. DESIGN.md "Avatar" then changes from the 28 px white badge to this one.
