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

const evRes = testimonyEv('nora', 'nora.testimony.generic.identity.residence');
const evHousehold = testimonyEv('nora', 'nora.testimony.generic.identity.household');
const evReason = testimonyEv('nora', 'nora.testimony.generic.identity.reason_for_visit');
const evChildhood = testimonyEv('nora', 'nora.testimony.generic.memory.childhood');
const evGenericFirstDay = testimonyEv('nora', 'nora.testimony.generic.memory.first_day_work');
const evPrevRes = testimonyEv('nora', 'nora.testimony.generic.history.previous_residence');
const evResDur = testimonyEv('nora', 'nora.testimony.ctx.hra_residence_duration');
const evBirthday = testimonyEv('nora', 'nora.testimony.ctx.hra_birthday');
const evPrevSchool = testimonyEv('nora', 'nora.testimony.ctx.student_previous_school');
const evMotherJob = testimonyEv('nora', 'nora.testimony.ctx.student_mother_job');
const evWestfieldFirstDay = testimonyEv('nora', 'nora.testimony.ctx.student_first_day');
const evDupFirstDayConf = testimonyEv('nora', 'nora.testimony.conf.generic_first_day_vs_westfield');

/**
 * Subject 04 — Nora Vale (Unaware android).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 * Expression notes: Catalogue "Distressed" maps to approved "terrified"; "Nervous" maps to "confused".
 */
export const NORA_CASE: CaseAuthoringRecord = {
  caseId: 'case-nora',
  subjectId: 'nora',
  displayName: 'Nora Vale',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'nora',
    fallbackAssetPath: 'characters/nora/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 265,
    pitchVarianceHz: 35,
    cadenceMs: 46,
  },
  introduction: makeDialogueSequence('nora.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'nora',
      text: "Um… Nora. Nora Vale. I'm fifteen. I go to Westfield Academy.",
      expression: 'confused',
    },
    {
      speaker: 'nora',
      text: 'Sorry, was there something else? Oh… I am real.',
      expression: 'neutral',
      pauseMs: 500,
    },
  ]),
  documents: rawDocumentsFor('nora'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('nora', 'generic.identity.residence', 'identity', 'Where do you live?', 'Twelve Willow Lane.', 'Lives at Twelve Willow Lane.'),
    makeGenericEntry('nora', 'generic.identity.household', 'identity', 'Who do you live with?', 'My mum. Just my mum.', 'Lives with her mum.'),
    makeGenericEntry('nora', 'generic.identity.occupation', 'identity', 'What do you do for a living?', "Nothing yet. I'm still in school.", 'Still in school; does not work yet.'),
    makeGenericEntry('nora', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', "They said everyone had to do this. I'm not in trouble, am I?", 'Says everyone had to do screening and asks if she is in trouble.', { expression: 'confused' }),
    makeGenericEntry('nora', 'generic.memory.childhood', 'memory', 'Where did you grow up?', "Here, I think. We've moved around a bit.", 'Thinks she grew up here after moving around a bit.', { expression: 'confused' }),
    makeGenericEntry('nora', 'generic.memory.first_day_work', 'memory', 'Describe your first day at school.', 'Mum walked me there. I remember holding her hand. I was really little.', 'Remembers holding her mum’s hand on her first day at school when she was really little.'),
    makeGenericEntry('nora', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', "No… at least, I don't think so.", 'Does not think she has ever encountered an android.', { expression: 'confused' }),
    makeGenericEntry('nora', 'generic.history.education', 'history', 'Where did you study?', 'Westfield Academy. I only started recently.', 'Studies at Westfield Academy; started recently.'),
    makeGenericEntry('nora', 'generic.history.previous_occupation', 'history', 'Have you ever had a job?', 'No. Mum says I should focus on school.', 'Has never had a job; focuses on school.'),
    makeGenericEntry('nora', 'generic.history.previous_residence', 'history', 'Where did you live before your current residence?', "I can't remember the address. Sorry.", 'Cannot remember her previous address.', { expression: 'confused' }),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'nora',
      'nora.ctx.hra_residence_duration',
      'nora-hra',
      'How long have you lived at this address?',
      'A few months, I think.',
      'nora.testimony.ctx.hra_residence_duration',
      'Thinks she has lived at 12 Willow Lane for a few months.',
    ),
    makeContextualEntry(
      'nora',
      'nora.ctx.hra_birthday',
      'nora-hra',
      'When is your birthday?',
      'October 14th.',
      'nora.testimony.ctx.hra_birthday',
      'Says her birthday is October 14th.',
    ),
    makeContextualEntry(
      'nora',
      'nora.ctx.student_previous_school',
      'nora-student',
      'Where did you study before Westfield?',
      "I remember going to school, but I can't remember its name.",
      'nora.testimony.ctx.student_previous_school',
      'Remembers attending a previous school but cannot remember its name.',
      { expression: 'confused' },
    ),
    makeContextualEntry(
      'nora',
      'nora.ctx.student_mother_job',
      'nora-student',
      'What does your mother do?',
      "She works. I'm not really sure where.",
      'nora.testimony.ctx.student_mother_job',
      'Says her mother works but is not sure where.',
      { expression: 'confused' },
    ),
    makeContextualEntry(
      'nora',
      'nora.ctx.student_first_day',
      'nora-student',
      'Describe your first day at Westfield.',
      'Mum walked me there. I remember holding her hand. I was really little.',
      'nora.testimony.ctx.student_first_day',
      'Described her first day at Westfield as holding her mum’s hand when she was really little.',
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'nora',
      'westfield_first_day_vs_enrolment',
      evWestfieldFirstDay,
      makeEvidenceId('nora-student', 'field', 'enrolment'),
      'discrepancy',
      "Wait… no. That doesn't make sense. I remember it happening, though. Maybe I'm thinking of somewhere else.",
      'confused',
      'Became confused when her "really little" Westfield memory conflicted with current-year enrolment.',
    ),
    makeConfrontationEntry(
      'nora',
      'generic_first_day_vs_westfield',
      evGenericFirstDay,
      evWestfieldFirstDay,
      'discrepancy',
      "That's strange. I… I don't know why I said that.",
      'confused',
      'Could not explain giving the exact same memory for early childhood school and Westfield Academy.',
    ),
    makeConfrontationEntry(
      'nora',
      'previous_school_vs_missing_record',
      evPrevSchool,
      makeEvidenceId('nora-student', 'field', 'previousInstitution'),
      'discrepancy',
      "I know I went somewhere. Why can't I remember?",
      'terrified',
      'Became distressed when unable to recall her previous school.',
    ),
    makeConfrontationEntry(
      'nora',
      'moving_vs_previous_address',
      evChildhood,
      evPrevRes,
      'deflection',
      'Mum usually handles all that stuff. I never really had to remember.',
      'confused',
      'Said her mum usually handled addresses so she never had to remember.',
    ),
    makeConfrontationEntry(
      'nora',
      'mother_vs_emergency_contact',
      evHousehold,
      makeEvidenceId('nora-student', 'field', 'emergencyContact'),
      'consistent',
      "Yes. That's my mum. Can you call her?",
      'confused',
      'Confirmed Helen Vale is her mum and asked if the officer can call her.',
    ),
    makeConfrontationEntry(
      'nora',
      'residence_vs_hra',
      evRes,
      makeEvidenceId('nora-hra', 'field', 'residence'),
      'consistent',
      "Yes. That's where we live.",
      'neutral',
      'Confirmed 12 Willow Lane is where they live.',
    ),
    makeConfrontationEntry(
      'nora',
      'age_vs_student_reg',
      makeEvidenceId('nora-hra', 'field', 'age'),
      makeEvidenceId('nora-student', 'field', 'status'),
      'consistent',
      "I'm in secondary school. I don't really like maths.",
      'neutral',
      'Confirmed she is in secondary school and dislikes maths.',
    ),
    makeConfrontationEntry(
      'nora',
      'recent_residence_vs_recent_enrolment',
      evResDur,
      makeEvidenceId('nora-student', 'field', 'enrolment'),
      'consistent',
      'We moved here and Mum found me a new school.',
      'neutral',
      'Explained her mum found Westfield Academy after they moved.',
    ),
    makeConfrontationEntry(
      'nora',
      'birthday_vs_age',
      evBirthday,
      makeEvidenceId('nora-hra', 'field', 'age'),
      'consistent',
      'Mum made me a chocolate cake last year.',
      'relieved',
      'Remembered her mum making a chocolate cake for her birthday.',
    ),
    makeConfrontationEntry(
      'nora',
      'trouble_vs_screening_status',
      evReason,
      makeEvidenceId('nora-student', 'field', 'status'),
      'consistent',
      "Everyone says it's just a formality. But it doesn't feel like one.",
      'confused',
      'Said screening does not feel like a mere formality.',
    ),
    makeConfrontationEntry(
      'nora',
      'confused_school_vs_mother_job',
      evDupFirstDayConf,
      evMotherJob,
      'consistent',
      'Mum would remember. She always remembers these things.',
      'confused',
      'Insisted her mum would remember the school details.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('nora', [
    "Sorry, I don't understand.",
    'Did I say something wrong?',
    "I don't know what you want me to say.",
  ], 'confused'),
  verdictReactions: makeVerdictReactions(
    'nora',
    'I can go home? Thank you. Thank you so much.',
    'relieved',
    "No… please. Can you call my mum? She'll tell you. Please.",
    'terrified',
  ),
};
