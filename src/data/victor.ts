import type { CaseAuthoringRecord } from '../contracts/authoring';
import {
  makeConfrontationEntry,
  makeContextualEntry,
  makeDialogueSequence,
  makeFallbacks,
  makeGenericEntry,
  makeVerdictReactions,
  rawDocumentsFor,
  testimonyEv,
} from './caseHelpers';
import { makeEvidenceId } from './documents';

const evRes = testimonyEv('victor', 'victor.testimony.generic.identity.residence');
const evHousehold = testimonyEv('victor', 'victor.testimony.generic.identity.household');
const evOcc = testimonyEv('victor', 'victor.testimony.generic.identity.occupation');
const evReason = testimonyEv('victor', 'victor.testimony.generic.identity.reason_for_visit');
const evChildhood = testimonyEv('victor', 'victor.testimony.generic.memory.childhood');
const evAndroidEnc = testimonyEv('victor', 'victor.testimony.generic.memory.android_encounter');
const evPrevOcc = testimonyEv('victor', 'victor.testimony.generic.history.previous_occupation');
const evPrevRes = testimonyEv('victor', 'victor.testimony.generic.history.previous_residence');
const evServiceDur = testimonyEv('victor', 'victor.testimony.ctx.service_duration');
const evInjury = testimonyEv('victor', 'victor.testimony.ctx.medical_injury');
const evAftermath = testimonyEv('victor', 'victor.testimony.ctx.medical_aftermath');

/**
 * Subject 05 — Victor Hale (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 */
export const VICTOR_CASE: CaseAuthoringRecord = {
  caseId: 'case-victor',
  subjectId: 'victor',
  displayName: 'Victor Hale',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'victor',
    fallbackAssetPath: 'characters/victor/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 112,
    pitchVarianceHz: 18,
    cadenceMs: 54,
  },
  introduction: makeDialogueSequence('victor.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'victor',
      text: 'Victor Hale. Forty-six. Railway security. Been serving this country for over twenty years.',
      expression: 'neutral',
    },
    {
      speaker: 'victor',
      text: "Glad someone's finally doing something about those things. I am real.",
      expression: 'stern',
    },
  ]),
  documents: rawDocumentsFor('victor'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('victor', 'generic.identity.residence', 'identity', 'Where do you live?', '36 Hawthorne Road.', 'Lives at 36 Hawthorne Road.'),
    makeGenericEntry('victor', 'generic.identity.household', 'identity', 'Who do you live with?', 'My wife and son.', 'Lives with his wife and son.'),
    makeGenericEntry('victor', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'Railway security. Someone has to keep people safe.', 'Works in railway security.'),
    makeGenericEntry('victor', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Same reason as everyone else. Though I actually support what you’re doing.', 'Says he supports the screening process.', { expression: 'approving' }),
    makeGenericEntry('victor', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'West District. My father worked on the railways too.', 'Grew up in West District; his father worked on the railways too.'),
    makeGenericEntry('victor', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', "My uniform was two sizes too big. My father wouldn't stop laughing.", 'Recalls his first uniform being two sizes too big.'),
    makeGenericEntry(
      'victor',
      'generic.memory.android_encounter',
      'memory',
      'Have you ever encountered an android?',
      [
        { speaker: 'officer', text: 'Have you ever encountered an android?' },
        {
          speaker: 'victor',
          text: 'Yes. Got the scar to prove it. Worked alongside him for months. Shared lunches. Talked about our families. Never suspected a thing.',
          expression: 'stern',
        },
        { speaker: 'victor', text: 'Then one night, he attacked me. Just like that.', expression: 'stern' },
        { speaker: 'officer', text: 'They can be remarkably convincing.' },
        {
          speaker: 'victor',
          text: "Exactly. That's what people don't understand. Some of them probably don't even know what they are.",
          expression: 'stern',
        },
        { speaker: 'officer', text: "That doesn't make them any less dangerous." },
        { speaker: 'victor', text: "Glad we agree, officer. Makes you wonder, though.", expression: 'approving' },
        { speaker: 'victor', text: 'How would you even know?', expression: 'stern', pauseMs: 500 },
      ],
      'Described being attacked by a colleague later identified as an android, and asked how the officer would even know.',
      { narrativeEventId: 'victor.doubt' },
    ),
    makeGenericEntry('victor', 'generic.history.education', 'history', 'Where did you study?', 'Westfield Academy.', 'Studied at Westfield Academy.'),
    makeGenericEntry('victor', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'Railway security guard. Worked my way up.', 'Previously worked as a railway security guard before promotion.'),
    makeGenericEntry('victor', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'A small flat near the station. Moved when my son was born.', 'Previously lived in a small flat near the station.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'victor',
      'victor.ctx.hra_residence_duration',
      'victor-hra',
      'How long have you lived at this address?',
      'About fourteen years.',
      'victor.testimony.ctx.hra_residence_duration',
      'Has lived at 36 Hawthorne Road for about fourteen years.',
    ),
    makeContextualEntry(
      'victor',
      'victor.ctx.service_duration',
      'victor-service',
      'How long have you served?',
      'Since 2004. Never missed a day unless I had to.',
      'victor.testimony.ctx.service_duration',
      'Has served in railway security since 2004.',
    ),
    makeContextualEntry(
      'victor',
      'victor.ctx.service_enjoy',
      'victor-service',
      'Do you enjoy your work?',
      "It's not about enjoyment. It's about responsibility.",
      'victor.testimony.ctx.service_enjoy',
      'Views his work as responsibility rather than enjoyment.',
    ),
    makeContextualEntry(
      'victor',
      'victor.ctx.medical_injury',
      'victor-medical',
      'How did you sustain this injury?',
      'An android attacked me at work. Looked just like any other man.',
      'victor.testimony.ctx.medical_injury',
      'Says an android attacked him at work.',
      { expression: 'stern' },
    ),
    makeContextualEntry(
      'victor',
      'victor.ctx.medical_aftermath',
      'victor-medical',
      'What happened after the assault?',
      'Government officials took over. Told me not to discuss the details.',
      'victor.testimony.ctx.medical_aftermath',
      'Says government officials took over after the assault and told him not to discuss details.',
      { expression: 'stern' },
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'victor',
      'assault_vs_medical',
      evInjury,
      makeEvidenceId('victor-medical', 'field', 'diagnosis'),
      'consistent',
      "That's the one. Shoulder still gives me trouble.",
      'stern',
      'Confirmed his right shoulder injury still gives him trouble.',
    ),
    makeConfrontationEntry(
      'victor',
      'employment_vs_service_record',
      evOcc,
      makeEvidenceId('victor-service', 'field', 'position'),
      'consistent',
      'Twenty years of service. All accounted for.',
      'neutral',
      'Confirmed twenty years of service.',
    ),
    makeConfrontationEntry(
      'victor',
      'residence_vs_hra',
      evRes,
      makeEvidenceId('victor-hra', 'field', 'residence'),
      'consistent',
      'Correct.',
      'neutral',
      'Confirmed 36 Hawthorne Road is his address.',
    ),
    makeConfrontationEntry(
      'victor',
      'android_encounter_vs_assault',
      evAndroidEnc,
      makeEvidenceId('victor-medical', 'field', 'circumstances'),
      'consistent',
      'They confirmed what he was afterwards. Until then, none of us knew.',
      'stern',
      'Said officials confirmed the attacker was an android only afterwards.',
    ),
    makeConfrontationEntry(
      'victor',
      'prev_occ_vs_promotion',
      evPrevOcc,
      makeEvidenceId('victor-service', 'field', 'appointment'),
      'consistent',
      'Took thirteen years to earn that position. Nobody handed it to me.',
      'stern',
      'Noted it took thirteen years to earn his 2017 promotion.',
    ),
    makeConfrontationEntry(
      'victor',
      'father_railway_vs_service',
      evChildhood,
      makeEvidenceId('victor-service', 'field', 'commencement'),
      'consistent',
      "He was proud when I joined. Wouldn't admit it, though.",
      'approving',
      'Said his father was quietly proud when he joined the railways in 2004.',
    ),
    makeConfrontationEntry(
      'victor',
      'prev_residence_vs_current',
      evPrevRes,
      makeEvidenceId('victor-hra', 'field', 'residence'),
      'consistent',
      "My son needed a proper home. Couldn't raise him in that little flat.",
      'neutral',
      'Explained he moved to Hawthorne Road so his son had a proper home.',
    ),
    makeConfrontationEntry(
      'victor',
      'service_attendance_vs_admission',
      evServiceDur,
      makeEvidenceId('victor-medical', 'field', 'admission'),
      'consistent',
      "I was off for six weeks after that. Couldn't even lift my arm.",
      'stern',
      'Explained he missed six weeks of work after the 2019 assault.',
    ),
    makeConfrontationEntry(
      'victor',
      'govt_investigation_vs_android_encounter',
      evAftermath,
      evAndroidEnc,
      'consistent',
      "Never heard what happened to him afterwards. I didn't exactly want to find out.",
      'stern',
      'Said he never heard what happened to the attacker afterwards.',
    ),
    makeConfrontationEntry(
      'victor',
      'support_hra_vs_family',
      evReason,
      evHousehold,
      'consistent',
      "I've got a family to protect. Wouldn't you do the same?",
      'approving',
      'Said he supports screening to protect his family.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('victor', [
    "I don't see the connection.",
    'Surely my records speak for themselves.',
    "You're thorough. I'll give you that.",
  ]),
  verdictReactions: makeVerdictReactions(
    'victor',
    "Keep up the good work, officer. We're counting on you.",
    'approving',
    "What? I'm on your side! For God's sake, I'm on your side!",
    'panicked',
  ),
};
