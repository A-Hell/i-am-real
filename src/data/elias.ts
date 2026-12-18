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

const evResidence = testimonyEv('elias', 'elias.testimony.generic.identity.residence');
const evHousehold = testimonyEv('elias', 'elias.testimony.generic.identity.household');
const evOccupation = testimonyEv('elias', 'elias.testimony.generic.identity.occupation');
const evEdu = testimonyEv('elias', 'elias.testimony.generic.history.education');
const evPrevOcc = testimonyEv('elias', 'elias.testimony.generic.history.previous_occupation');
const evResDur = testimonyEv('elias', 'elias.testimony.ctx.hra_residence_duration');
const evCtxGrad = testimonyEv('elias', 'elias.testimony.ctx.education_graduation');
const evDescribeSchool = testimonyEv('elias', 'elias.testimony.ctx.education_describe');
const evLastVisit = testimonyEv('elias', 'elias.testimony.ctx.municipal_last_visit');
const evCtxJoined = testimonyEv('elias', 'elias.testimony.ctx.employment_joined');
const evCtxEnjoy = testimonyEv('elias', 'elias.testimony.ctx.employment_enjoy');
const evClosureConfTestimony = testimonyEv(
  'elias',
  'elias.testimony.conf.claimed_graduation_vs_closure',
);

const evEastbrookStatus = makeEvidenceId('elias-municipal', 'row.1', 'status');
const evEastbrookInst = makeEvidenceId('elias-municipal', 'row.1', 'institution');
const evGradCert = makeEvidenceId('elias-education', 'field', 'graduation');
const evInstCert = makeEvidenceId('elias-education', 'field', 'institution');

/**
 * Subject 02 — Elias Ward (Self-aware android).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md,
 * preserving compatible GDD §27.2 refinements.
 */
export const ELIAS_CASE: CaseAuthoringRecord = {
  caseId: 'case-elias',
  subjectId: 'elias',
  displayName: 'Elias Ward',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'elias',
    fallbackAssetPath: 'characters/elias/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 145,
    pitchVarianceHz: 18,
    cadenceMs: 58,
  },
  introduction: makeDialogueSequence('elias.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'elias',
      text: 'Certainly. Elias Ward, 34 years old. I live on Birch Avenue and work as an accountant at Mercer Financial Services. I am real.',
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('elias'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('elias', 'generic.identity.residence', 'identity', 'Where do you live?', '18 Birch Avenue.', 'Lives at 18 Birch Avenue.'),
    makeGenericEntry('elias', 'generic.identity.household', 'identity', 'Who do you live with?', 'I live alone. I prefer the quiet.', 'Lives alone; says he prefers the quiet.'),
    makeGenericEntry('elias', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'Accounting. Mostly financial reports and audits.', 'Works in accounting doing financial reports and audits.'),
    makeGenericEntry('elias', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'To comply with the Human Recognition Act, naturally.', 'Says he is here to comply with the Human Recognition Act.'),
    makeGenericEntry('elias', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'Eastbrook. Rather pleasant place, actually.', 'Claims he grew up in Eastbrook.'),
    makeGenericEntry('elias', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', 'A considerable amount of paperwork. Not unlike this, I suppose.', 'Recalls considerable paperwork on his first day at work.'),
    makeGenericEntry('elias', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', 'Not knowingly, officer.', 'Says he has not knowingly encountered an android.'),
    makeGenericEntry('elias', 'generic.history.education', 'history', 'Where did you study?', 'Eastbrook Secondary. I graduated in 2010.', 'Claims he studied at Eastbrook Secondary and graduated in 2010.'),
    makeGenericEntry('elias', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'Freelance bookkeeping. Nothing particularly interesting.', 'Previously worked in freelance bookkeeping.'),
    makeGenericEntry('elias', 'generic.history.previous_residence', 'history', 'Where did you live before your current residence?', 'A rented apartment near the city centre.', 'Previously lived in a rented apartment near the city centre.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'elias',
      'elias.ctx.hra_residence_duration',
      'elias-hra',
      'How long have you lived at this address?',
      'Since 2022.',
      'elias.testimony.ctx.hra_residence_duration',
      'Says he has lived at 18 Birch Avenue since 2022.',
    ),
    makeContextualEntry(
      'elias',
      'elias.ctx.education_graduation',
      'elias-education',
      'When did you graduate?',
      '2010, if I remember correctly.',
      'elias.testimony.ctx.education_graduation',
      'Says he graduated in 2010, if he remembers correctly.',
    ),
    makeContextualEntry(
      'elias',
      'elias.ctx.education_describe',
      'elias-education',
      'Describe your school.',
      'An old brick building. There was a courtyard where we spent our lunch breaks.',
      'elias.testimony.ctx.education_describe',
      'Describes his school as an old brick building with a courtyard for lunch breaks.',
    ),
    makeContextualEntry(
      'elias',
      'elias.ctx.municipal_last_visit',
      'elias-municipal',
      'When did you last visit your school?',
      "At graduation. I haven't returned since.",
      'elias.testimony.ctx.municipal_last_visit',
      'Claims he last visited his school at graduation and has not returned since.',
    ),
    makeContextualEntry(
      'elias',
      'elias.ctx.employment_joined',
      'elias-employment',
      'When did you join the company?',
      'In 2022.',
      'elias.testimony.ctx.employment_joined',
      'Joined Mercer Financial Services in 2022.',
    ),
    makeContextualEntry(
      'elias',
      'elias.ctx.employment_enjoy',
      'elias-employment',
      'Do you enjoy your work?',
      'Numbers are predictable. People, considerably less so.',
      'elias.testimony.ctx.employment_enjoy',
      'Says numbers are predictable, while people are considerably less so.',
    ),
  ],
  authoredConfrontations: [
    // Contradictions (Catalogue)
    makeConfrontationEntry(
      'elias',
      'cert_graduation_vs_registry_status',
      evGradCert,
      evEastbrookStatus,
      'discrepancy',
      "That's peculiar. Perhaps there's an error in the records. I can hardly be held responsible for that, officer.",
      'uneasy',
      'Suggested an error in the records when confronted with Eastbrook Secondary closing in 1998.',
    ),
    makeConfrontationEntry(
      'elias',
      'cert_institution_vs_registry_status',
      evInstCert,
      evEastbrookStatus,
      'discrepancy',
      "That's peculiar. Perhaps there's an error in the records. I can hardly be held responsible for that, officer.",
      'uneasy',
      'Suggested an error in the records regarding Eastbrook Secondary School.',
    ),
    makeConfrontationEntry(
      'elias',
      'school_memory_vs_registry_status',
      evDescribeSchool,
      evEastbrookStatus,
      'discrepancy',
      "I remember the building quite clearly. I… perhaps I'm mistaken about the dates.",
      'uneasy',
      'Maintained he remembers the brick building and courtyard clearly, suggesting he mistook the dates.',
    ),
    makeConfrontationEntry(
      'elias',
      'school_memory_vs_registry_institution',
      evDescribeSchool,
      evEastbrookInst,
      'discrepancy',
      "I remember the building quite clearly. I… perhaps I'm mistaken about the dates.",
      'uneasy',
      'Maintained he remembers the school building clearly despite the municipal registry entry.',
    ),
    makeConfrontationEntry(
      'elias',
      'claimed_graduation_vs_closure',
      evEdu,
      evEastbrookStatus,
      'deflection',
      "Perhaps I'm remembering the name incorrectly.",
      'uneasy',
      'Suggested he might be remembering the name of the school incorrectly.',
    ),
    makeConfrontationEntry(
      'elias',
      'ctx_graduation_vs_demolition',
      evCtxGrad,
      evEastbrookStatus,
      'discrepancy',
      "I don't have an explanation for that, officer.",
      'uneasy',
      'Admitted he has no explanation for claiming a 2010 graduation after the 1998 closure and 2000 demolition.',
    ),
    makeConfrontationEntry(
      'elias',
      'last_visit_vs_demolition',
      evLastVisit,
      evEastbrookStatus,
      'discrepancy',
      "Are you suggesting I've been remembering a building that didn't exist? That's… rather difficult to believe.",
      'uneasy',
      'Questioned the implication that he remembered visiting a building demolished in 2000.',
    ),
    makeConfrontationEntry(
      'elias',
      'school_uncertainty_vs_certificate',
      evClosureConfTestimony,
      evInstCert,
      'discrepancy',
      "Yes, I see that. I'm afraid I don't know what else to tell you.",
      'uneasy',
      'Had no further explanation when his uncertainty about the school name was compared with the Education Certificate.',
    ),
    // Consistent & character-building (Catalogue)
    makeConfrontationEntry(
      'elias',
      'employment_testimony_vs_record',
      evCtxJoined,
      makeEvidenceId('elias-employment', 'field', 'commencement'),
      'consistent',
      "Correct. I've been there since 2022.",
      'neutral',
      'Confirmed he joined Mercer Financial Services in 2022.',
    ),
    makeConfrontationEntry(
      'elias',
      'residence_testimony_vs_hra',
      evResidence,
      makeEvidenceId('elias-hra', 'field', 'residence'),
      'consistent',
      "Yes. That's correct.",
      'neutral',
      'Confirmed 18 Birch Avenue is his residence.',
    ),
    makeConfrontationEntry(
      'elias',
      'employment_start_vs_residence_start',
      makeEvidenceId('elias-employment', 'field', 'commencement'),
      evResDur,
      'consistent',
      'I moved closer to the office when I accepted the job.',
      'neutral',
      'Explained he moved to Birch Avenue in 2022 to be closer to Mercer Financial Services.',
    ),
    makeConfrontationEntry(
      'elias',
      'previous_bookkeeping_vs_occupation',
      evPrevOcc,
      makeEvidenceId('elias-hra', 'field', 'occupation'),
      'consistent',
      "A fairly natural career progression, wouldn't you agree?",
      'neutral',
      'Described moving from freelance bookkeeping to accounting as a natural career progression.',
    ),
    makeConfrontationEntry(
      'elias',
      'living_alone_vs_enjoy_work',
      evHousehold,
      evCtxEnjoy,
      'consistent',
      "I enjoy my own company. I wouldn't consider that a crime.",
      'neutral',
      'Stated he enjoys his own company and prefers predictable numbers.',
    ),
    makeConfrontationEntry(
      'elias',
      'graduation_testimony_vs_certificate',
      evEdu,
      evGradCert,
      'consistent',
      "Yes, officer. That's what I remember.",
      'neutral',
      'Confirmed his 2010 graduation testimony aligns with the Education Certificate.',
    ),
    makeConfrontationEntry(
      'elias',
      'occupation_vs_enjoy_work',
      evOccupation,
      evCtxEnjoy,
      'consistent',
      "It's honest work. I earn my living just like anybody else.",
      'neutral',
      'Described his accounting work as honest work.',
    ),
    // Compatible GDD §27.2 pairs preserved
    makeConfrontationEntry(
      'elias',
      'claimed_address_vs_duration',
      evResidence,
      evResDur,
      'consistent',
      'As I said, since 2022.',
      'neutral',
      'Confirmed he has lived at 18 Birch Avenue since 2022.',
    ),
    makeConfrontationEntry(
      'elias',
      'previous_freelance_vs_employment',
      evPrevOcc,
      makeEvidenceId('elias-employment', 'field', 'commencement'),
      'consistent',
      'I took a permanent position in 2022.',
      'neutral',
      'Confirmed he moved from freelance bookkeeping to a permanent position in 2022.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('elias', [
    "I'm afraid I don't follow.",
    'Could you explain how those are related?',
    "I believe we're getting sidetracked, officer.",
  ]),
  verdictReactions: makeVerdictReactions(
    'elias',
    'Thank you, officer. I appreciate your discretion.',
    'relieved',
    "You're making a mistake, officer. I have done nothing wrong.",
    'afraid',
  ),
};
