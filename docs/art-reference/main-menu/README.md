# I am real. — hallway/menu art handoff
Creative preview. No gameplay files were changed. Master hallway composition and two new hand sprite states are included. Both hand states retain transparent alpha and the same 1254×1254 canvas. Artwork is spoiler-safe. The deliberate charcoal jacket and cream cuff are a proposed officer clothing detail, not a new story fact.

## Files to integrate
- hallway-master-v1.png — approved-reference-based 1672×941 environment plate, door stays closed.
- hand-reach.png — hand without knob.
- hand-grip.png — grip including knob face; contact-state overlay only.
- logo.svg / logo.png — existing transparent approved lockup.
- placement.json — art-space registration and proposed timeline; calibrate in implementation.

## Animation
Render the same master plate throughout. No separate close-up reconstruction or door-opening sprite is necessary. Use a 105% idle transform, smooth pointer tracking, then smoothly approach camera target. Interpolate scale and position together so the knob lands at the scripted position. The hand translates from bottom-left just before contact; swap from reach to grip at contact. Rotate grip a few degrees around the shared knob pivot, synchronized to latch audio; hard cut to black at the end of the turn. Fade into existing gameplay. Never show door opening. Use a CSS light overlay rather than new background generations. Keep menu HTML text registered to the door and keyboard accessible. Respect reduced motion. These are art-space calibration values, not live browser verification.

The close-up is a crop of the same raster master, so fine detail is slightly softer. Composite previews verify placement visually but do not prove runtime animation. The grip includes a matching painted knob, so check overlap when rotating; original plate stays fixed. Audio and live menu integration remain outstanding. Do not change canon or engine contracts for this asset handoff.
