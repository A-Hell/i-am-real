# Asset inventory and environment correction

These are the existing approved runtime art assets, copied from the master archive, excluding obsolete variants and development media. Source manifests live in docs/art-reference/.

| Runtime directory | Current contents |
|---|---|
| public/assets/characters | 78 PNGs across 11 character folders. |
| public/assets/objects | Eight individually transparent desk props. |
| public/assets/overlays | Open handbook and notebook textures. |
| public/assets/ink | Original separate transparent desk stamp impressions (reference variant). |
| public/assets/documents | Aged paper and the approved institutional seal and rectangular verdict mark PNGs. |
| public/assets/fonts | Oswald Bold and DM Mono, bundled with license texts. |
| public/assets/environment | Reserved for the corrected layered environment. |
| public/assets/portraits, audio, effects | Reserved for remaining assets. |

Original character and desk manifests use paths relative to public/assets/. Preserve the published filenames and stable keys. Document branding and stamps under documents/seals/ are the preferred current verdict design; desk ink variants are retained for reference.

## Environment correction (mandatory)
The existing combined room artwork under docs/art-reference/ is **composition reference only**, not the final render stack. Do not represent the desk/room/chair as one generated background in production.

Create independently registered assets using the same 1672×941 master stage: room background (without furniture), separate chair, separate desk/foreground; optionally door-state overlay when required. Keep subject, desk props, document stack and all UI independently controllable. Use a shared stage coordinate system and consistent lighting/perspective. Correct layer order: room → chair → subject → desk foreground → desk objects → inspection interface. If hands need to occlude the desk, coordinate a dedicated foreground hand treatment without changing the approved character identity. Confirm final asset names/geometry in a revised manifest before integration. Preserve the reference room composition.

For document text, use native HTML/CSS and the supplied template schema. The actual previously generated document renderer and raster previews are kept in the local master archive; the production implementation will be newly authored. The document layout JSON is a static-PNG reference only, not the live browser layout contract.
