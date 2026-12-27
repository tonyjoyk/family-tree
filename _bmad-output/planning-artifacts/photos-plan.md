# Photos: plan (agreed with Tony, 27 Dec 2026)

Status: agreed in principle. It starts after the married-in flow ships. It follows the usual path: Winston writes a short architecture note, Sally designs the screens, Tony approves the wireframes, then the build.

## Goal
Profile photos as light as WhatsApp's. A face must stay easy to recognise at a tiny file size, so the free Vercel plan and slow mobile data are not a problem.

## Approach
1. **Shrink on the phone before upload.** The person crops the photo to a circle. The app then makes two files:
   - **Profile:** 512 × 512 WebP at about 70% quality, about 25–50 KB.
   - **List:** 128 × 128 WebP, about 3–5 KB.

   The original is never uploaded or stored.
2. **Strip hidden details.** Re-encoding removes GPS location and device information and fixes rotation.
3. **Blur preview in the person record.** About 30 bytes of text lets lists show a soft colour straight away, and the photo fades in when it loads.
4. **Permanent file names, cached for good.** Changing a photo writes a new file and deletes the old one. The server refuses files over about 200 KB and anything that is not really an image.
5. **Budget.** 500 people at about 50 KB each is about 25 MB in total. The real limits are the plan's monthly operations and data transfer:
   - each upload uses operations, so count photo uploads separately and show a friendly limit;
   - long caching keeps downloads low.
6. **Screens.**
   - "Add photo", then crop to a circle, then "Use this photo", with a spinner on the avatar while it uploads (built as a spinner on `scrim`; there is no progress to show for one small request).
   - "Change photo" and "Remove photo" on the person's page.
   - Uploads wait while the phone is offline.
   - Initials stay as the fallback.
7. **Storage for the beta:** the existing public Blob store with unguessable paths. Tony said this is fine for the beta. Moving to private storage is on the production list (`production-readiness.md`).

## Libraries to reuse (open source, maintained, checked on npm 27 Dec 2026)
| Job | Library | Why |
|---|---|---|
| Crop to a circle | `react-easy-crop` (MIT, v6.3, Dec 2026) | The standard React cropper, with pinch zoom and touch support. It works in our web build. |
| Encode WebP | `@jsquash/webp` (Apache-2.0, v1.5) | Google's own libwebp encoder, compiled to WebAssembly, the same codec as Squoosh. It gives better quality per byte than the browser's built-in encoder, and the same result on every browser, including iPhones whose browser can't save WebP itself. |
| Resize | `pica` (MIT, v10, Aug 2026) or `@jsquash/resize` | Sharp, high-quality downscaling, so small photos don't look blurry or jagged. |
| Blur preview | `thumbhash` (MIT), by the author of esbuild | It keeps more detail and colour than BlurHash in about 25 bytes, and stores the shape too. |
| Native apps, later | `expo-image-manipulator` (Expo) | The same steps if Veedu becomes an iPhone or Android app. |

**Considered and not picked:**
- **`browser-image-compression`:** popular, but its last release was in 2023, and it relies on the browser's own encoder.
- **`compressorjs`:** maintained, but it also relies on the browser's own encoder, which can't save WebP on every phone.

**Before building:** test with a handful of real phone photos (indoor, low light, group, an elder's portrait). Compare them side by side with WhatsApp's versions, then tune the quality setting.
