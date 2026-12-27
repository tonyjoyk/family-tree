# Photo samples: sources and licences

Test photos for `scripts/photo-quality.js`. Only GitHub was reachable when they were collected, so every file comes from a GitHub repository. Each one is under 3 MB.

| File | Category | Source | Licence |
|---|---|---|---|
| `indoor-portrait-astronaut.png` | Indoor (studio) portrait | scikit-image, `src/_skimage2/data/astronaut.png` at commit `e880b51`: https://raw.githubusercontent.com/scikit-image/scikit-image/e880b51bfb60ce339cb3931851cd035d15133519/src/_skimage2/data/astronaut.png. Astronaut Eileen Collins, NASA portrait; scikit-image notes it came from the NASA Great Images database. | Public domain (NASA photo, US federal work). The repository itself is BSD-3-Clause. |
| `elderly-portrait-grace-hopper.jpg` | Elderly person's portrait | torchvision, `test/assets/encode_jpeg/grace_hopper_517x606.jpg` at commit `4174d08`: https://raw.githubusercontent.com/pytorch/vision/4174d08e42fb04453a373a1208bb086913347adf/test/assets/encode_jpeg/grace_hopper_517x606.jpg. Commodore Grace M. Hopper, US Navy official portrait, 1984, when she was about 77. | Public domain (US Navy photo, US federal work). The repository itself is BSD-3-Clause. |
| `group-two-children.jpg` | Group (two people) | MediaPipe samples, `examples/face_detector/ios/FaceDetector/images/duo_faces.jpg` at commit `7046a54`: https://raw.githubusercontent.com/google-ai-edge/mediapipe-samples/7046a547830ca51d9a94cee1cf712e65639737b3/examples/face_detector/ios/FaceDetector/images/duo_faces.jpg | Apache-2.0, as distributed in Google's repository. The repository does not name the photographer. |
| `shadowed-face-dark-background.jpg` | Shadowed face on a dark background (stands in for low light; it is not a true low-light photo) | MediaPipe samples, `examples/face_detector/ios/FaceDetector/images/framed_face.jpg` at commit `7046a54`: https://raw.githubusercontent.com/google-ai-edge/mediapipe-samples/7046a547830ca51d9a94cee1cf712e65639737b3/examples/face_detector/ios/FaceDetector/images/framed_face.jpg | Apache-2.0, as distributed in Google's repository. The repository does not name the photographer. |
| `exif-orientation-6-portrait.jpg` | Phone-style photo with EXIF orientation, with a face | **Derived** from MediaPipe samples `examples/face_detector/ios/FaceDetector/images/business_portrait.jpg` at commit `7046a54`: https://raw.githubusercontent.com/google-ai-edge/mediapipe-samples/7046a547830ca51d9a94cee1cf712e65639737b3/examples/face_detector/ios/FaceDetector/images/business_portrait.jpg. We stored the pixels rotated 90° anticlockwise and set EXIF Orientation = 6, the way a phone saves a portrait shot, so the pipeline has to apply the rotation to show it upright. | Apache-2.0, as distributed in Google's repository. The repository does not name the photographer. |
| `exif-orientation-6-backlit-silhouette.jpg` | Real EXIF orientation 6 file; backlit figure seen from behind (no face visible) | recurser/exif-orientation-examples, `Portrait_6.jpg` at commit `219294e`: https://raw.githubusercontent.com/recurser/exif-orientation-examples/219294e144531b0c01247913cb58b6f5531b5081/Portrait_6.jpg. The repository's generator takes random photos from Unsplash. The "top/left/right/6" labels are part of the test image. | MIT (repository, © 2010 Dave Perrett). The underlying photo is under the Unsplash Licence; the photographer is not recorded. |

## Missing categories

- **Low light:** no permissively licensed low-light photo of a person was found on GitHub. `shadowed-face-dark-background.jpg` is a partial stand-in: a dark scene, but the face is well exposed and there is little sensor noise.
- **Backlit face:** no backlit portrait with a visible face was found. `exif-orientation-6-backlit-silhouette.jpg` is backlit, but the person faces away.
- **Real phone photos:** none of these are full-resolution phone photos (12 MP and up, with phone noise and sharpening). Most are small, already JPEG-compressed portraits.

To test your own photos, put them in any folder (keep family photos out of git) and run
`node scripts/photo-quality.js --in <folder> --out <folder>`.
