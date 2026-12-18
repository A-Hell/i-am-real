import type { JournalEntry } from '../contracts';
import type { CaseAuthoringRecord, GenericQuestionDefinition } from '../contracts/authoring';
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

export const INITIAL_JOURNAL_ENTRIES: readonly JournalEntry[] = [
  {
    entryId: 'journal-monday',
    heading: 'Monday',
    body: 'Elizabeth says I’ve been working too much lately. She’s probably right. Promised her I’d be home before dinner.',
  },
  {
    entryId: 'journal-todo',
    heading: 'Things to do',
    body: 'Pick up groceries\nGet Elizabeth something for her birthday\nFix the kitchen light\nCollect prescription',
  },
  {
    entryId: 'journal-tuesday-night',
    heading: 'Tuesday',
    body: 'Left the empty kettle on the stove and watched it for a full minute. Elizabeth laughed when she saw me. I laughed too, though I had to think for a second about why it was funny.',
  },
  {
    entryId: 'journal-wednesday-lake',
    heading: 'Wednesday',
    body: 'Elizabeth asked if I missed the lake. I said yes right away, before I could even picture the water. I do miss it. Sometimes the words just come out before the feeling catches up.',
  },
  {
    entryId: 'journal-thursday',
    heading: 'Thursday',
    body: 'Elizabeth asked about my childhood again. Told her about Father and our fishing trips. I hated fishing, but I went because it made him happy.',
  },
  {
    entryId: 'journal-friday-commute',
    heading: 'Friday',
    body: 'The 14 tram was late in the rain. Saw a wet stray dog outside the bakery. Felt sad for it, then the feeling stopped the second I stepped on the tram. Like shutting a door.',
  },
  {
    entryId: 'journal-saturday-errands',
    heading: 'Saturday',
    body: 'Hall heater is still leaking.\nElizabeth cried on the phone with her sister. I held her for four minutes because that felt like the right time, then made tea. She thanked me, though I keep wondering if I let go too soon.',
  },
  {
    entryId: 'journal-social-pub',
    heading: 'Saturday Night',
    body: 'Met Martin and Sam from records at the pub after work. Martin talked about his old van while Sam kept losing at darts. Walked home in the cold, glad I went out.',
  },
  {
    entryId: 'journal-sunday-memory',
    heading: 'Sunday',
    body: 'Tried to remember the street I lived on before meeting Elizabeth. I know the rent was due on the first, but when I picture the front door, there is nothing behind it. Just tired.',
  },
  {
    entryId: 'journal-elizabeth-care',
    heading: 'Sunday Night',
    body: 'Elizabeth fell asleep on the sofa with her glasses on and the radio low. Put a blanket over her and washed the cups. Will salt the front steps in the morning so she does not slip.',
  },
  {
    entryId: 'journal-annex',
    heading: 'Monday (Desk)',
    body: 'Saw two androids led out of Annex B today. One kept fixing its sleeves down the hall. Felt sorry for it for a second, then remembered it was only copying a human habit.',
  },
  {
    entryId: 'journal-own-screening',
    heading: 'Next Friday',
    body: 'My own HRA check is at 9:30 in Room 2B. Bring my address slip and staff card. The line on the second floor is always slow, so get coffee first.',
  },
];

export const STANDARD_GENERIC_QUESTIONS: readonly GenericQuestionDefinition[] = [
  { questionId: 'generic.identity.residence', category: 'identity', promptText: 'Where do you live?' },
  { questionId: 'generic.identity.household', category: 'identity', promptText: 'Who do you live with?' },
  { questionId: 'generic.identity.occupation', category: 'identity', promptText: 'What do you do for a living?' },
  { questionId: 'generic.identity.reason_for_visit', category: 'identity', promptText: 'Why are you here?' },
  { questionId: 'generic.memory.childhood', category: 'memory', promptText: 'Where did you grow up?' },
  { questionId: 'generic.memory.first_day_work', category: 'memory', promptText: 'Describe your first day at work.' },
  { questionId: 'generic.memory.android_encounter', category: 'memory', promptText: 'Have you ever encountered an android?' },
  { questionId: 'generic.history.education', category: 'history', promptText: 'Where did you study?' },
  { questionId: 'generic.history.previous_occupation', category: 'history', promptText: 'What was your previous occupation?' },
  { questionId: 'generic.history.previous_residence', category: 'history', promptText: 'Where did you live before your current residence?' },
];

const evIntro = testimonyEv('mara', 'mara.testimony.intro');
const evRes = testimonyEv('mara', 'mara.testimony.generic.identity.residence');
const evOcc = testimonyEv('mara', 'mara.testimony.generic.identity.occupation');
const evHousehold = testimonyEv('mara', 'mara.testimony.generic.identity.household');
const evFirstDay = testimonyEv('mara', 'mara.testimony.generic.memory.first_day_work');
const evEdu = testimonyEv('mara', 'mara.testimony.generic.history.education');
const evPrevOcc = testimonyEv('mara', 'mara.testimony.generic.history.previous_occupation');
const evPrevRes = testimonyEv('mara', 'mara.testimony.generic.history.previous_residence');
const evResDur = testimonyEv('mara', 'mara.testimony.ctx.hra_residence_duration');
const evEmpResp = testimonyEv('mara', 'mara.testimony.ctx.employment_responsibilities');

/**
 * Subject 01 — Mara Ellis (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md,
 * preserving compatible GDD §27.2 refinements.
 */
export const MARA_CASE: CaseAuthoringRecord = {
  caseId: 'case-mara',
  subjectId: 'mara',
  displayName: 'Mara Ellis',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'mara',
    fallbackAssetPath: 'characters/mara/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 215,
    pitchVarianceHz: 28,
    cadenceMs: 52,
  },
  introduction: makeDialogueSequence('mara.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'mara',
      text: "My name is Mara Ellis. I'm 43, I live on Ashford Street, and I've worked as a nurse at Central Hospital since 2016. I am real.",
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('mara'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('mara', 'generic.identity.residence', 'identity', 'Where do you live?', '24 Ashford Street.', 'Lives at 24 Ashford Street.'),
    makeGenericEntry('mara', 'generic.identity.household', 'identity', 'Who do you live with?', 'My husband and daughter.', 'Lives with her husband and daughter.'),
    makeGenericEntry('mara', 'generic.identity.occupation', 'identity', 'What do you do for a living?', "I'm a nurse in General Medicine.", 'Works as a nurse in General Medicine.'),
    makeGenericEntry('mara', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Routine screening, apparently. Nobody told me much.', 'Attending routine screening; says nobody told her much.'),
    makeGenericEntry('mara', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'North District. Spent most of my life there.', 'Grew up in North District and spent most of her life there.'),
    makeGenericEntry('mara', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', 'Nearly fainted during a procedure. Not my proudest moment.', 'Says she nearly fainted during a procedure on her first day at work.'),
    makeGenericEntry('mara', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', "Not that I'm aware of. Have you?", 'Says she has not knowingly encountered an android.'),
    makeGenericEntry('mara', 'generic.history.education', 'history', 'Where did you study?', 'North District Medical College.', 'Studied at North District Medical College.'),
    makeGenericEntry('mara', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'I worked at a small private clinic.', 'Previously worked at a small private clinic.'),
    makeGenericEntry('mara', 'generic.history.previous_residence', 'history', 'Where did you live before your current residence?', 'With my parents, before I got married.', 'Lived with her parents before getting married.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'mara',
      'mara.ctx.hra_residence_duration',
      'mara-hra',
      'How long have you lived at this address?',
      'About twelve years now.',
      'mara.testimony.ctx.hra_residence_duration',
      'Says she has lived at 24 Ashford Street for about twelve years.',
    ),
    makeContextualEntry(
      'mara',
      'mara.ctx.employment_permanent_year',
      'mara-employment',
      'When did you become a permanent employee?',
      'In 2021.',
      'mara.testimony.ctx.employment_permanent_year',
      'Became a permanent employee at Central Hospital in 2021.',
    ),
    makeContextualEntry(
      'mara',
      'mara.ctx.employment_responsibilities',
      'mara-employment',
      'What are your responsibilities?',
      'Looking after patients, giving medication. Usual nursing work.',
      'mara.testimony.ctx.employment_responsibilities',
      'Describes her responsibilities as looking after patients and giving medication.',
    ),
    makeContextualEntry(
      'mara',
      'mara.ctx.contractor_previous',
      'mara-contractor',
      'Can you explain your previous contract?',
      'I worked through an agency before the hospital hired me directly.',
      'mara.testimony.ctx.contractor_previous',
      'Worked through an agency before Central Hospital hired her directly.',
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'mara',
      'intro_vs_employment_start',
      evIntro,
      makeEvidenceId('mara-employment', 'field', 'commencement'),
      'discrepancy',
      "That's when they hired me permanently. I was working there on a contract before that. It's in the registry.",
      'irritated',
      'Explained she worked at Central Hospital on a contract before being hired permanently in 2021.',
    ),
    makeConfrontationEntry(
      'mara',
      'employment_start_vs_contractor_period',
      makeEvidenceId('mara-employment', 'field', 'commencement'),
      makeEvidenceId('mara-contractor', 'field', 'contractPeriod'),
      'consistent',
      'Yes. My contract ended when they offered me a permanent position.',
      'neutral',
      'Confirmed her 2016–2021 contract ended when she took the permanent position in 2021.',
    ),
    makeConfrontationEntry(
      'mara',
      'intro_vs_contractor_period',
      evIntro,
      makeEvidenceId('mara-contractor', 'field', 'contractPeriod'),
      'consistent',
      "That's right. I started there in 2016.",
      'neutral',
      'Confirmed she started at Central Hospital in 2016 under the contractor registry.',
    ),
    makeConfrontationEntry(
      'mara',
      'residence_testimony_vs_hra',
      evRes,
      makeEvidenceId('mara-hra', 'field', 'residence'),
      'consistent',
      "Yes, officer. That's my address.",
      'neutral',
      'Confirmed 24 Ashford Street is her residence.',
    ),
    makeConfrontationEntry(
      'mara',
      'registry_name_vs_hra_name',
      makeEvidenceId('mara-contractor', 'field', 'name'),
      makeEvidenceId('mara-hra', 'field', 'name'),
      'consistent',
      "That's me. You can check the identification numbers.",
      'neutral',
      'Confirmed M. Ellis in the contractor registry is her.',
    ),
    makeConfrontationEntry(
      'mara',
      'clinic_vs_contractor_service',
      evPrevOcc,
      makeEvidenceId('mara-contractor', 'field', 'service'),
      'consistent',
      'I left the clinic when the agency offered me work at the hospital. Better pay. Longer hours, unfortunately.',
      'neutral',
      'Explained she left the private clinic when offered agency nursing work at the hospital.',
    ),
    makeConfrontationEntry(
      'mara',
      'twelve_years_vs_parents_residence',
      evResDur,
      evPrevRes,
      'consistent',
      'We moved there after getting married. Is that important?',
      'neutral',
      'Said she moved to Ashford Street after getting married.',
    ),
    makeConfrontationEntry(
      'mara',
      'first_day_fainting_vs_occupation',
      evFirstDay,
      evOcc,
      'consistent',
      "I'm a nurse, officer. That doesn't mean I was born knowing how to be one.",
      'irritated',
      'Defended nearly fainting on her first day despite working as a nurse.',
    ),
    makeConfrontationEntry(
      'mara',
      'responsibilities_vs_department',
      evEmpResp,
      makeEvidenceId('mara-employment', 'field', 'department'),
      'consistent',
      "Yes. You'd be surprised how much paperwork we have to deal with, too.",
      'neutral',
      'Confirmed her nursing responsibilities in General Medicine.',
    ),
    // Compatible GDD §27.2 pairs preserved
    makeConfrontationEntry(
      'mara',
      'job_vs_department',
      evOcc,
      makeEvidenceId('mara-employment', 'field', 'department'),
      'consistent',
      'General Medicine. That’s where I work.',
      'neutral',
      'Confirmed she works in General Medicine.',
    ),
    makeConfrontationEntry(
      'mara',
      'residence_years_vs_family',
      evResDur,
      evHousehold,
      'consistent',
      'We moved there together. What is this about?',
      'irritated',
      'Said she moved to Ashford Street with her family.',
    ),
    makeConfrontationEntry(
      'mara',
      'college_vs_occupation',
      evEdu,
      makeEvidenceId('mara-hra', 'field', 'occupation'),
      'consistent',
      'Yes, I trained as a nurse.',
      'neutral',
      'Confirmed she trained as a nurse at North District Medical College.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('mara', [
    "I'm not sure what you're asking.",
    'What does one have to do with the other?',
    "Officer, I've been awake since five this morning. Could we please get on with this?",
  ]),
  verdictReactions: makeVerdictReactions(
    'mara',
    'Finally. Thank you.',
    'relieved',
    'What? No. There must be a mistake. You have my records right there.',
    'shocked',
  ),
};

export { MARA_CASE as MARA_FOUNDATION_CASE };
