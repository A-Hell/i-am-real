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

const evOcc = testimonyEv('hayes', 'hayes.testimony.generic.identity.occupation');
const evExempt = testimonyEv('hayes', 'hayes.testimony.generic.identity.household');
const evAndroidEnc = testimonyEv('hayes', 'hayes.testimony.generic.memory.android_encounter');

/**
 * Subject 11 — Commissioner Arthur Hayes (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md;
 * canonical 6-document records (including 5-unit observations) preserved from case-documents.json.
 */
export const HAYES_CASE: CaseAuthoringRecord = {
  caseId: 'case-hayes',
  subjectId: 'hayes',
  displayName: 'Arthur Hayes',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'hayes',
    fallbackAssetPath: 'characters/hayes/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 105,
    pitchVarianceHz: 14,
    cadenceMs: 58,
  },
  introduction: makeDialogueSequence('hayes.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'hayes',
      text: "Arthur Hayes. Commissioner of the Human Recognition Authority. I assume you're familiar with our procedures. Let's not make this any longer than necessary. I am real.",
      expression: 'stern',
    },
  ]),
  documents: rawDocumentsFor('hayes'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('hayes', 'generic.identity.residence', 'identity', 'What is your current address?', '18 Wellington Avenue.', 'Resides at 18 Wellington Avenue.'),
    makeGenericEntry('hayes', 'generic.identity.household', 'identity', 'Are you exempt from screening?', 'Nobody is exempt, officer.', 'Stated nobody is exempt from screening.', { expression: 'stern' }),
    makeGenericEntry('hayes', 'generic.identity.occupation', 'identity', 'What is your occupation?', 'Commissioner. I oversee the authority you work for.', 'Oversees the Human Recognition Authority as Commissioner.', { expression: 'stern' }),
    makeGenericEntry('hayes', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'My recognition expires shortly. I happened to be in the building.', 'Attending because his recognition expires shortly.'),
    makeGenericEntry('hayes', 'generic.memory.childhood', 'memory', 'Describe your childhood.', 'Unremarkable. My father was a civil servant. I suppose I followed his example.', 'Describes an unremarkable childhood following his civil-servant father.'),
    makeGenericEntry('hayes', 'generic.memory.first_day_work', 'memory', 'What did you do this morning?', 'Attended two meetings and reviewed departmental reports.', 'Attended two meetings and reviewed departmental reports this morning.'),
    makeGenericEntry('hayes', 'generic.memory.android_encounter', 'memory', 'Have you encountered an android?', 'More than I care to remember.', 'Says he has encountered more androids than he cares to remember.', { expression: 'stern' }),
    makeGenericEntry('hayes', 'generic.history.education', 'history', 'When did you enter government service?', '1995.', 'Entered government service in 1995.'),
    makeGenericEntry('hayes', 'generic.history.previous_occupation', 'history', 'When did you become Commissioner?', '2018.', 'Became HRA Commissioner in 2018.'),
    makeGenericEntry('hayes', 'generic.history.previous_residence', 'history', 'What happened during the classified incident?', 'That information is restricted. I suggest you focus on your duties.', 'Refused to discuss the classified incident, calling it restricted.', { expression: 'impatient' }),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'hayes',
      'hayes.ctx.hra_residence_duration',
      'hayes-hra',
      'How long have you lived at this address?',
      'Nearly twenty years.',
      'hayes.testimony.ctx.hra_residence_duration',
      'Has lived at 18 Wellington Avenue for nearly twenty years.',
    ),
    makeContextualEntry(
      'hayes',
      'hayes.ctx.govid_responsibilities',
      'hayes-governmentId',
      'What are your responsibilities?',
      'Overseeing screening operations and maintaining public security.',
      'hayes.testimony.ctx.govid_responsibilities',
      'Oversees screening operations and maintains public security.',
    ),
    makeContextualEntry(
      'hayes',
      'hayes.ctx.service_why_joined',
      'hayes-service',
      'Why did you join the government?',
      'I believed public service was important. I still do.',
      'hayes.testimony.ctx.service_why_joined',
      'Joined government service because he believed public service was important.',
    ),
    makeContextualEntry(
      'hayes',
      'hayes.ctx.project_continuity',
      'hayes-continuity',
      'What is Project Continuity?',
      [
        { speaker: 'officer', text: 'Commissioner, what is Project Continuity?' },
        { speaker: 'hayes', text: 'Where did you get that?', expression: 'alarmed' },
        { speaker: 'officer', text: 'It was among your documents.' },
        { speaker: 'hayes', text: "You weren't supposed to see that.", expression: 'stern', pauseMs: 600 },
        { speaker: 'hayes', text: 'Give me the documents.', expression: 'stern' },
        { speaker: 'officer', text: 'Sir, I—' },
        { speaker: 'hayes', text: 'Now.', expression: 'alarmed' },
      ],
      'hayes.testimony.ctx.project_continuity',
      'Demanded the classified Project Continuity documents immediately.',
      {
        revealDelayMs: 1000,
        inquiryCost: 0,
        allowsZeroBalance: true,
        narrativeEventId: 'hayes.project_continuity_trigger',
        triggersEnding: 'project_continuity',
      },
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'hayes',
      'occupation_vs_govid',
      evOcc,
      makeEvidenceId('hayes-governmentId', 'field', 'designation'),
      'consistent',
      'Yes. That is my identification.',
      'stern',
      'Confirmed his Government ID designation as HRA Commissioner.',
    ),
    makeConfrontationEntry(
      'hayes',
      'service_commencement_vs_appointment',
      makeEvidenceId('hayes-service', 'field', 'commencement'),
      makeEvidenceId('hayes-service', 'field', 'appointment'),
      'consistent',
      'I believe the dates are quite clear.',
      'impatient',
      'Said his 1995 commencement and 2018 appointment dates are clear.',
    ),
    makeConfrontationEntry(
      'hayes',
      'position_vs_mandatory_screening',
      makeEvidenceId('hayes-hra', 'field', 'occupation'),
      evExempt,
      'consistent',
      'The authority is subject to its own regulations.',
      'stern',
      'Confirmed the authority is subject to its own screening regulations.',
    ),
    makeConfrontationEntry(
      'hayes',
      'android_encounter_vs_service_position',
      evAndroidEnc,
      makeEvidenceId('hayes-service', 'field', 'position'),
      'consistent',
      'It comes with the position, officer.',
      'stern',
      'Said encountering androids comes with the position of Commissioner.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('hayes', [
    'Is there a discrepancy you would like to explain?',
  ], 'impatient'),
  verdictReactions: makeVerdictReactions(
    'hayes',
    'Good. Carry on, officer.',
    'stern',
    "Officer. I strongly suggest you reconsider what you've just done.",
    'alarmed',
  ),
};
