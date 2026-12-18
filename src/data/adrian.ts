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

const evIntro = testimonyEv('adrian', 'adrian.testimony.intro');
const evRes = testimonyEv('adrian', 'adrian.testimony.generic.identity.residence');
const evOcc = testimonyEv('adrian', 'adrian.testimony.generic.identity.occupation');
const evReason = testimonyEv('adrian', 'adrian.testimony.generic.identity.reason_for_visit');
const evChildhood = testimonyEv('adrian', 'adrian.testimony.generic.memory.childhood');
const evFirstDay = testimonyEv('adrian', 'adrian.testimony.generic.memory.first_day_work');
const evPrevOcc = testimonyEv('adrian', 'adrian.testimony.generic.history.previous_occupation');
const evServiceStarted = testimonyEv('adrian', 'adrian.testimony.ctx.service_started');
const evServiceTransfer = testimonyEv('adrian', 'adrian.testimony.ctx.service_transfer');
const evFracture = testimonyEv('adrian', 'adrian.testimony.ctx.medical_fracture');
const evMemoryConcern = testimonyEv('adrian', 'adrian.testimony.ctx.medical_memory');
const evFatherPassed = testimonyEv('adrian', 'adrian.testimony.ctx.hra_father_passed');

/**
 * Subject 07 — Adrian Voss (Unaware android).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 * Expression notes: Catalogue "Uneasy" maps to approved "confused".
 */
export const ADRIAN_CASE: CaseAuthoringRecord = {
  caseId: 'case-adrian',
  subjectId: 'adrian',
  displayName: 'Adrian Voss',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'adrian',
    fallbackAssetPath: 'characters/adrian/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 132,
    pitchVarianceHz: 16,
    cadenceMs: 60,
  },
  introduction: makeDialogueSequence('adrian.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'adrian',
      text: "Adrian Voss, sixty-two. I've worked for the Department of Human Recognition for twenty-three years.",
      expression: 'neutral',
    },
    {
      speaker: 'adrian',
      text: 'I understand the importance of your work, officer. Please, take your time. I am real.',
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('adrian'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('adrian', 'generic.identity.residence', 'identity', 'Where do you live?', 'Eight Westbury Avenue.', 'Lives at 8 Westbury Avenue.'),
    makeGenericEntry('adrian', 'generic.identity.household', 'identity', 'Who do you live with?', 'My wife. Our children moved out years ago.', 'Lives with his wife; says their children moved out years ago.'),
    makeGenericEntry('adrian', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'Government administration. Personnel records, mostly.', 'Works in government administration handling personnel records.'),
    makeGenericEntry('adrian', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', "Government employees aren't exempt from screening. Nor should we be.", 'Believes government employees should not be exempt from screening.'),
    makeGenericEntry('adrian', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'North District. My father owned a small shop there.', 'Grew up in North District where his father owned a small shop.'),
    makeGenericEntry('adrian', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', "I remember being quite nervous. Though I couldn't tell you much about it now.", 'Remembers being nervous on his first day, though few details remain.', { expression: 'confused' }),
    makeGenericEntry('adrian', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', 'I deal with their records occasionally. Never met one knowingly.', 'Deals with android records occasionally; has never knowingly met one.'),
    makeGenericEntry('adrian', 'generic.history.education', 'history', 'Where did you study?', 'North District Public School.', 'Studied at North District Public School.'),
    makeGenericEntry('adrian', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'I worked in another government department before transferring here.', 'Says he worked in another government department before transferring.'),
    makeGenericEntry('adrian', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'A little house near the city centre. The street name escapes me.', 'Previously lived near the city centre; cannot recall the street name.', { expression: 'confused' }),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'adrian',
      'adrian.ctx.hra_residence_duration',
      'adrian-hra',
      'How long have you lived there?',
      'Nearly eighteen years.',
      'adrian.testimony.ctx.hra_residence_duration',
      'Has lived at 8 Westbury Avenue for nearly eighteen years.',
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.hra_father_passed',
      'adrian-hra',
      'When did your father pass away?',
      "Many years ago. I remember the funeral, but… I couldn't tell you where he's buried.",
      'adrian.testimony.ctx.hra_father_passed',
      'Remembers his father’s funeral, though not where he is buried.',
      { expression: 'confused' },
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.govid_responsibilities',
      'adrian-governmentId',
      'What are your responsibilities?',
      'Maintaining employee records and processing administrative requests.',
      'adrian.testimony.ctx.govid_responsibilities',
      'Maintains employee records and processes administrative requests.',
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.service_started',
      'adrian-service',
      'When did you begin working here?',
      'Twenty-three years ago. In 2003, I believe.',
      'adrian.testimony.ctx.service_started',
      'Believes he began working at the department twenty-three years ago in 2003.',
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.service_transfer',
      'adrian-service',
      'Do you remember your transfer?',
      'Vaguely. It was a long time ago.',
      'adrian.testimony.ctx.service_transfer',
      'Remembers his transfer only vaguely.',
      { expression: 'confused' },
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.medical_fracture',
      'adrian-medical',
      'Have you ever broken a bone?',
      'My left arm, when I was a boy. Fell out of a tree.',
      'adrian.testimony.ctx.medical_fracture',
      'Believes he broke his left arm falling out of a tree as a boy.',
    ),
    makeContextualEntry(
      'adrian',
      'adrian.ctx.medical_memory',
      'adrian-medical',
      'Do you have any concerns about your memory?',
      'Nothing unusual for a man my age, I suppose.',
      'adrian.testimony.ctx.medical_memory',
      'Considers his memory lapses normal for his age.',
    ),
  ],
  authoredConfrontations: [
    // Special confrontation dialogue (23 years claimed vs 12 documented)
    makeConfrontationEntry(
      'adrian',
      'claimed_23_years_vs_12_documented',
      evIntro,
      makeEvidenceId('adrian-service', 'field', 'duration'),
      'discrepancy',
      [
        {
          speaker: 'adrian',
          text: 'I understand. But these are government-issued records, officer. Surely you trust those.',
          expression: 'confused',
        },
        { speaker: 'officer', text: "That doesn't explain the inconsistencies." },
        { speaker: 'adrian', text: "No… I suppose it doesn't.", expression: 'confused', pauseMs: 500 },
        {
          speaker: 'adrian',
          text: "It's strange. I remember these things happening. I just can't remember much about them.",
          expression: 'fearful',
        },
      ],
      'confused',
      'Could not explain the 23-year vs 12-year service discrepancy; remarked that he remembers things happening without remembering much about them.',
    ),
    makeConfrontationEntry(
      'adrian',
      'claimed_2003_vs_service_2014',
      evServiceStarted,
      makeEvidenceId('adrian-service', 'field', 'commencement'),
      'discrepancy',
      "They may have lost some of the earlier records during a transfer. I can't say for certain.",
      'confused',
      'Suggested earlier records might have been lost during a transfer.',
    ),
    makeConfrontationEntry(
      'adrian',
      'fracture_vs_medical_record',
      evFracture,
      makeEvidenceId('adrian-medical', 'field', 'diagnosis'),
      'discrepancy',
      'Perhaps it was the other arm. It was nearly fifty years ago, officer.',
      'confused',
      'Suggested the childhood fracture may have been the other arm.',
    ),
    makeConfrontationEntry(
      'adrian',
      'first_day_vs_uncertain_transfer',
      evFirstDay,
      evServiceTransfer,
      'discrepancy',
      "I remember being there. It's the details I struggle with.",
      'confused',
      'Said he remembers being there on his first day, but struggles with the details.',
    ),
    // Consistent & interesting
    makeConfrontationEntry(
      'adrian',
      'occupation_vs_govid',
      evOcc,
      makeEvidenceId('adrian-governmentId', 'field', 'designation'),
      'consistent',
      "Yes. We're colleagues, in a sense.",
      'neutral',
      'Noted they are colleagues in the department.',
    ),
    makeConfrontationEntry(
      'adrian',
      'residence_vs_hra',
      evRes,
      makeEvidenceId('adrian-hra', 'field', 'residence'),
      'consistent',
      "That's correct.",
      'neutral',
      'Confirmed 8 Westbury Avenue is his address.',
    ),
    makeConfrontationEntry(
      'adrian',
      'memory_concern_vs_age',
      evMemoryConcern,
      makeEvidenceId('adrian-hra', 'field', 'age'),
      'consistent',
      "Getting older isn't particularly enjoyable, officer.",
      'neutral',
      'Remarked that getting older is not particularly enjoyable.',
    ),
    makeConfrontationEntry(
      'adrian',
      'gov_emp_vs_screening_support',
      makeEvidenceId('adrian-governmentId', 'field', 'department'),
      evReason,
      'consistent',
      'We cannot expect citizens to follow rules that we refuse to follow ourselves.',
      'neutral',
      'Maintained that department staff must follow screening rules too.',
    ),
    makeConfrontationEntry(
      'adrian',
      'gov_service_vs_prev_occ',
      evServiceStarted,
      evPrevOcc,
      'consistent',
      "I've spent most of my working life in government offices.",
      'neutral',
      'Said he has spent most of his working life in government offices.',
    ),
    makeConfrontationEntry(
      'adrian',
      'emp_id_vs_service_record',
      makeEvidenceId('adrian-governmentId', 'field', 'designation'),
      makeEvidenceId('adrian-service', 'field', 'position'),
      'consistent',
      "Both were issued by the department. I'd be surprised if there was an error.",
      'neutral',
      'Noted both records were issued by the department.',
    ),
    makeConfrontationEntry(
      'adrian',
      'father_funeral_vs_childhood',
      evFatherPassed,
      evChildhood,
      'consistent',
      "Funny how you remember someone's face, but forget all the little things.",
      'confused',
      'Reflected on remembering faces while forgetting small details.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('adrian', [
    "I'm sorry, I don't quite understand.",
    'Could you explain the connection?',
    "Of course. You're simply doing your job.",
  ], 'confused'),
  verdictReactions: makeVerdictReactions(
    'adrian',
    'Thank you, officer. I appreciate your diligence.',
    'relieved',
    'There must be some misunderstanding. I work for the department. Please, check my records again.',
    'fearful',
  ),
};
