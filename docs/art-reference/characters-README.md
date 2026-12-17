# I am real. — character sprites

11 character folders; 78 RGBA PNGs.
- 11 approved neutral sprites, unchanged from the revised neutral pack.
- 11 blink sprites, 33 case-specific dialogue/verdict expressions.
- 11 entrance and 11 departure full-body stills.
- 1 additional Hayes standing pose for the finale.

Place the characters/ directory under the production game public/assets/ directory, subject to the competition asset policy. Use manifest.json for paths, frame names, dimensions, source crop dimensions and checksums.

Seated variants have a 1254 x 1254 canvas with their silhouette fit proportionally to the neutral sprite's bounding box, centered and bottom anchored. Walking and standing have a 1024 x 1536 canvas. Entrance/departure are still poses for CSS movement, not frame-by-frame walk cycles. Mirror a walking frame if required by doorway orientation. Hayes's standing pose is isolated and front facing.

The expressions were sliced from generated sprite sheets; their effective source detail is about 400-500 pixels before resampling. Slight changes in outline, lighting and hands may remain versus neutral. Do not treat these as identity clues. Visually verify alignment in the game and adjust stage anchors per character.

For blinking, preload the blink image and keep neutral mounted. Use a narrow eye-only overlay; tune its position/scale and clip separately per character. Do not directly swap the full body PNG for a blink: lighting/pose differences could cause the same flash the prototype exhibited. These art files have not been tested inside the production game. For face changes in general consider preloading and stable desk occlusion. No code, case data, or spoiler labels included.
