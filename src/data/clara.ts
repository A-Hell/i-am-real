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

const evRes = testimonyEv('clara', 'clara.testimony.generic.identity.residence');
const evHousehold = testimonyEv('clara', 'clara.testimony.generic.identity.household');
const evOcc = testimonyEv('clara', 'clara.testimony.generic.identity.occupation');
const evReason = testimonyEv('clara', 'clara.testimony.generic.identity.reason_for_visit');
const evChildhood = testimonyEv('clara', 'clara.testimony.generic.memory.childhood');
const evFirstDay = testimonyEv('clara', 'clara.testimony.generic.memory.first_day_work');
const evAndroidEnc = testimonyEv('clara', 'clara.testimony.generic.memory.android_encounter');
const evPrevOcc = testimonyEv('clara', 'clara.testimony.generic.history.previous_occupation');
const evResDur = testimonyEv('clara', 'clara.testimony.ctx.hra_residence_duration');
const evBrotherTell = testimonyEv('clara', 'clara.testimony.ctx.family_brother');
const evBrotherClose = testimonyEv('clara', 'clara.testimony.ctx.family_close');
const evEmpJoined = testimonyEv('clara', 'clara.testimony.ctx.employment_joined');
const evNorthBranch = testimonyEv('clara', 'clara.testimony.ctx.employment_north_branch');
const evTransferWhy = testimonyEv('clara', 'clara.testimony.ctx.employment_transfer');
const evMovedHere = testimonyEv('clara', 'clara.testimony.ctx.residence_moved');
const evOliverConf = testimonyEv('clara', 'clara.testimony.conf.childhood_vs_oliver_age');

/**
 * Subject 08 — Clara Bennett (Self-aware android).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 * Expression notes: Catalogue "Defensive" maps to approved "uneasy".
 */
export const CLARA_CASE: CaseAuthoringRecord = {
  caseId: 'case-clara',
  subjectId: 'clara',
  displayName: 'Clara Bennett',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'clara',
    fallbackAssetPath: 'characters/clara/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 235,
    pitchVarianceHz: 26,
    cadenceMs: 48,
  },
  introduction: makeDialogueSequence('clara.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'clara',
      text: 'Clara Bennett, thirty-two. I work as a receptionist at the Belmont Hotel. I live with my younger brother.',
      expression: 'neutral',
    },
    {
      speaker: 'clara',
      text: 'Is there anything else you need? Oh, right. I am real.',
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('clara'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('clara', 'generic.identity.residence', 'identity', 'Where do you live?', 'Seven Linden Court.', 'Lives at Seven Linden Court.'),
    makeGenericEntry('clara', 'generic.identity.household', 'identity', 'Who do you live with?', 'My younger brother, Oliver.', 'Lives with her younger brother, Oliver.'),
    makeGenericEntry('clara', 'generic.identity.occupation', 'identity', 'What do you do for a living?', "I'm a hotel receptionist. Bookings, guests, complaints. A bit of everything.", 'Works as a hotel receptionist.'),
    makeGenericEntry('clara', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Just renewing my approval. My manager reminded me earlier this week.', 'Here to renew her approval after a reminder from her manager.'),
    makeGenericEntry('clara', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'North District. My brother Oliver used to walk me to school every morning. I was six when I started going.', 'Claims her brother Oliver walked her to school every morning when she was six.'),
    makeGenericEntry('clara', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', "I remember being terrified. The Central Branch was so busy. I've worked there ever since.", 'Claims her first day at work was at the Central Branch and she worked there ever since.'),
    makeGenericEntry('clara', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', "With the number of guests we get, probably. I wouldn't know, though.", 'Thinks she has probably encountered an android among hotel guests without knowing.'),
    makeGenericEntry('clara', 'generic.history.education', 'history', 'Where did you study?', 'North District Public School.', 'Studied at North District Public School.'),
    makeGenericEntry('clara', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'I worked at a bakery before joining the hotel.', 'Previously worked at a bakery before joining the hotel.'),
    makeGenericEntry('clara', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'A small apartment in North District.', 'Previously lived in a small apartment in North District.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'clara',
      'clara.ctx.hra_residence_duration',
      'clara-hra',
      'How long have you lived at this address?',
      'Since 2022.',
      'clara.testimony.ctx.hra_residence_duration',
      'Has lived at 7 Linden Court since 2022.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.family_brother',
      'clara-family',
      'Tell me about your brother.',
      "Oliver? He's twenty-two. Still figuring out what he wants to do with his life.",
      'clara.testimony.ctx.family_brother',
      'Says her brother Oliver is twenty-two.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.family_close',
      'clara-family',
      'Are you close to your brother?',
      'Very. We look after each other.',
      'clara.testimony.ctx.family_close',
      'Says she and her brother look after each other.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.employment_joined',
      'clara-employment',
      'When did you join the hotel?',
      'In 2018.',
      'clara.testimony.ctx.employment_joined',
      'Joined the Belmont Hotel in 2018.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.employment_north_branch',
      'clara-employment',
      'What do you remember about working at the North Branch?',
      'Not much, honestly. I was only there for a few weeks.',
      'clara.testimony.ctx.employment_north_branch',
      'Claims she only worked at the North Branch for a few weeks.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.employment_transfer',
      'clara-employment',
      'Why did you transfer branches?',
      'The Central Branch offered me better hours.',
      'clara.testimony.ctx.employment_transfer',
      'Says she transferred to Central Branch for better hours.',
    ),
    makeContextualEntry(
      'clara',
      'clara.ctx.residence_moved',
      'clara-residence',
      'Why did you move here?',
      'It was closer to work. Made things easier for both of us.',
      'clara.testimony.ctx.residence_moved',
      'Moved to 7 Linden Court to be closer to work.',
    ),
  ],
  authoredConfrontations: [
    // Significant contradictions
    makeConfrontationEntry(
      'clara',
      'childhood_vs_oliver_age',
      evChildhood,
      makeEvidenceId('clara-family', 'row.0', 'age'),
      'discrepancy',
      "Oh… my father. I meant my father. Sorry, I don't know why I said Oliver.",
      'uneasy',
      'Corrected herself to say her father walked her to school at age six, not her 22-year-old brother Oliver.',
    ),
    makeConfrontationEntry(
      'clara',
      'first_day_central_vs_commencement',
      evFirstDay,
      makeEvidenceId('clara-employment', 'field', 'commencement'),
      'discrepancy',
      'I must be mixing up my first day at the company with my first day at that branch.',
      'uneasy',
      'Claimed she mixed up her first day at the company with her first day at Central Branch.',
    ),
    makeConfrontationEntry(
      'clara',
      'north_branch_weeks_vs_history',
      evNorthBranch,
      makeEvidenceId('clara-employment', 'field', 'history'),
      'discrepancy',
      "Four years? Right. Of course. I haven't had to think about those days in a while.",
      'uneasy',
      'Struggled to explain claiming "a few weeks" at North Branch despite four recorded years there.',
    ),
    makeConfrontationEntry(
      'clara',
      'first_day_vs_north_branch',
      evFirstDay,
      evNorthBranch,
      'discrepancy',
      "I'm sorry. I seem to have mixed up those memories.",
      'uneasy',
      'Apologized for mixing up her Central Branch and North Branch memories.',
    ),
    makeConfrontationEntry(
      'clara',
      'childhood_vs_father_correction',
      evChildhood,
      evOliverConf,
      'discrepancy',
      "It was my father. I'm sure of it now.",
      'uneasy',
      'Insisted she was sure it was her father who walked her to school.',
    ),
    // Consistent & interesting
    makeConfrontationEntry(
      'clara',
      'residence_vs_record',
      evRes,
      makeEvidenceId('clara-residence', 'field', 'address'),
      'consistent',
      "Yes, that's right.",
      'neutral',
      'Confirmed 7 Linden Court is her address.',
    ),
    makeConfrontationEntry(
      'clara',
      'employment_joined_vs_record',
      evEmpJoined,
      makeEvidenceId('clara-employment', 'field', 'commencement'),
      'consistent',
      "Eight years already. Doesn't feel that long.",
      'neutral',
      'Confirmed joining the Belmont Hotel in 2018.',
    ),
    makeConfrontationEntry(
      'clara',
      'brother_vs_family_record',
      evBrotherTell,
      makeEvidenceId('clara-family', 'row.0', 'relative'),
      'consistent',
      "That's Oliver. He's ten years younger than me.",
      'neutral',
      'Confirmed Oliver is ten years younger than her.',
    ),
    makeConfrontationEntry(
      'clara',
      'branch_transfer_vs_residence_start',
      evTransferWhy,
      evResDur,
      'consistent',
      'I moved shortly after transferring. The commute was getting ridiculous.',
      'neutral',
      'Explained she moved to 7 Linden Court shortly after transferring in 2022.',
    ),
    makeConfrontationEntry(
      'clara',
      'bakery_vs_receptionist',
      evPrevOcc,
      evOcc,
      'consistent',
      'Both involved dealing with customers. The hotel just pays better.',
      'neutral',
      'Compared working at the bakery to her receptionist role.',
    ),
    makeConfrontationEntry(
      'clara',
      'brother_close_vs_shared_residence',
      evBrotherClose,
      evMovedHere,
      'consistent',
      'Neither of us likes coming home to an empty apartment.',
      'neutral',
      'Said neither she nor Oliver likes coming home to an empty apartment.',
    ),
    makeConfrontationEntry(
      'clara',
      'hotel_guests_vs_android_encounter',
      evHousehold,
      evAndroidEnc,
      'consistent',
      "I wouldn't ask a guest whether they're human. That's not my job.",
      'neutral',
      'Said asking guests whether they are human is not her job.',
    ),
    makeConfrontationEntry(
      'clara',
      'reason_vs_employment_record',
      evReason,
      makeEvidenceId('clara-employment', 'meta', 'issuer'),
      'consistent',
      'Hard to keep a job without a valid approval these days.',
      'neutral',
      'Noted it is hard to keep a job without valid approval.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('clara', [
    "I'm sorry, I don't see the connection.",
    "Is there something you'd like me to explain?",
    "I believe I've already told you everything I know.",
  ], 'uneasy'),
  verdictReactions: makeVerdictReactions(
    'clara',
    'Thank you, officer. Have a lovely evening.',
    'relieved',
    "Please. I have a life here. I'm not hurting anybody.",
    'desperate',
  ),
};
