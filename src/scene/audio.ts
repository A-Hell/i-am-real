/**
 * Audio playback integration points.
 * Note: public/assets/audio/ currently contains no prerecorded stamp impact file;
 * this module preserves the exact contact-frame call site and fails gracefully
 * so missing audio never blocks gameplay progression.
 */

let stampAudioMissing = true;

export function playStampImpactSound(): void {
  if (stampAudioMissing || typeof Audio === 'undefined') {
    return;
  }
  try {
    const audio = new Audio(`${import.meta.env.BASE_URL}assets/audio/stamp-impact.ogg`);
    void audio.play().catch(() => {});
  } catch {
    stampAudioMissing = true;
  }
}
