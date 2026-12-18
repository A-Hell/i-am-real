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

const evIntro = testimonyEv('walter', 'walter.testimony.intro');
const evRes = testimonyEv('walter', 'walter.testimony.generic.identity.residence');
const evHousehold = testimonyEv('walter', 'walter.testimony.generic.identity.household');
const evOcc = testimonyEv('walter', 'walter.testimony.generic.identity.occupation');
const evFirstDay = testimonyEv('walter', 'walter.testimony.generic.memory.first_day_work');
const evPrevOcc = testimonyEv('walter', 'walter.testimony.generic.history.previous_occupation');
const evPrevRes = testimonyEv('walter', 'walter.testimony.generic.history.previous_residence');
const evHomelessDur = testimonyEv('walter', 'walter.testimony.ctx.hra_homeless');
const evArrested = testimonyEv('walter', 'walter.testimony.ctx.offence_arrested');
const evIn2018 = testimonyEv('walter', 'walter.testimony.ctx.offence_2018');
const evBrokenBone = testimonyEv('walter', 'walter.testimony.ctx.medical_broken_bone');
const evAccident = testimonyEv('walter', 'walter.testimony.ctx.medical_accident');
const evAdmittedTheft = testimonyEv('walter', 'walter.testimony.conf.intro_vs_offence');

/**
 * Subject 03 — Walter Finch (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 * Expression notes: Catalogue "Somber"/"Serious" map to approved sprite "annoyed".
 */
export const WALTER_CASE: CaseAuthoringRecord = {
  caseId: 'case-walter',
  subjectId: 'walter',
  displayName: 'Walter Finch',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'walter',
    fallbackAssetPath: 'characters/walter/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 120,
    pitchVarianceHz: 32,
    cadenceMs: 56,
  },
  introduction: makeDialogueSequence('walter.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'walter',
      text: 'Walter Finch. Fifty-seven. Currently between mansions. Never been in trouble with the law, either. Fine upstanding citizen, me.',
      expression: 'amused',
    },
    {
      speaker: 'walter',
      text: 'Oh, right. I am real. Happy now?',
      expression: 'neutral',
      pauseMs: 500,
    },
  ]),
  documents: rawDocumentsFor('walter'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('walter', 'generic.identity.residence', 'identity', 'Where do you live?', "Wherever it isn't raining.", 'Says he lives wherever it is not raining.', { expression: 'amused' }),
    makeGenericEntry('walter', 'generic.identity.household', 'identity', 'Who do you live with?', 'The rats. Decent company, actually.', 'Jokes that he lives with the rats.', { expression: 'amused' }),
    makeGenericEntry('walter', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'Survive. You hiring?', 'Says he survives for a living.', { expression: 'amused' }),
    makeGenericEntry('walter', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Your lovely colleagues dragged me off a bench.', 'Says officers dragged him off a bench for screening.', { expression: 'annoyed' }),
    makeGenericEntry('walter', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'South District. Before they covered the whole place in concrete.', 'Grew up in South District.'),
    makeGenericEntry('walter', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', 'Broke a pipe. Flooded an entire basement. Brilliant start.', 'Recalls breaking a pipe and flooding a basement on his first day.', { expression: 'amused' }),
    makeGenericEntry(
      'walter',
      'generic.memory.android_encounter',
      'memory',
      'Have you ever encountered an android?',
      [
        { speaker: 'officer', text: 'Have you ever encountered an android?' },
        { speaker: 'walter', text: 'How would I know? You could be one for all I know.', expression: 'amused' },
        { speaker: 'officer', text: "We're assessing you, not me." },
        { speaker: 'walter', text: 'Convenient, isn’t it?', expression: 'amused' },
      ],
      'Suggested the officer could be an android for all he knows.',
    ),
    makeGenericEntry('walter', 'generic.history.education', 'history', 'Where did you study?', 'South District Public School. Hated every bloody minute.', 'Studied at South District Public School.'),
    makeGenericEntry('walter', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', "Maintenance. Fixed things people couldn't be bothered to fix themselves.", 'Previously worked in maintenance.'),
    makeGenericEntry('walter', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'Had a flat once. Had a wife, too. Things happen.', 'Previously had a flat and a wife.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'walter',
      'walter.ctx.hra_homeless',
      'walter-hra',
      'How long have you been homeless?',
      'Four years. Five, maybe. Stopped counting.',
      'walter.testimony.ctx.hra_homeless',
      'Says he has been homeless for four or five years.',
    ),
    makeContextualEntry(
      'walter',
      'walter.ctx.offence_arrested',
      'walter-offence',
      'Have you ever been arrested?',
      'Absolutely not. Model citizen.',
      'walter.testimony.ctx.offence_arrested',
      'Denied ever having been arrested.',
    ),
    makeContextualEntry(
      'walter',
      'walter.ctx.offence_2018',
      'walter-offence',
      'Where were you in 2018?',
      'Working. Same as everyone else.',
      'walter.testimony.ctx.offence_2018',
      'Claimed he was working in 2018.',
    ),
    makeContextualEntry(
      'walter',
      'walter.ctx.medical_broken_bone',
      'walter-medical',
      'Have you ever broken a bone?',
      "Left arm. Fell off my brother's bicycle when I was a kid.",
      'walter.testimony.ctx.medical_broken_bone',
      'Says he broke his left arm falling off his brother’s bicycle as a kid.',
    ),
    makeContextualEntry(
      'walter',
      'walter.ctx.medical_accident',
      'walter-medical',
      'Do you remember the accident?',
      'My brother dared me to ride downhill without brakes. Mum nearly killed us both.',
      'walter.testimony.ctx.medical_accident',
      'Recalls his brother daring him to ride downhill without brakes.',
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'walter',
      'intro_vs_offence',
      evIntro,
      makeEvidenceId('walter-offence', 'field', 'offence'),
      'discrepancy',
      'Fine. I stole some food. Did six months for it. You catching criminals now, or machines?',
      'annoyed',
      'Admitted stealing food and serving six months despite his opening denial.',
    ),
    makeConfrontationEntry(
      'walter',
      'arrest_denial_vs_offence',
      evArrested,
      makeEvidenceId('walter-offence', 'field', 'conviction'),
      'discrepancy',
      "Alright, alright. You got me. I'm a thief, not a bloody machine.",
      'annoyed',
      'Admitted his theft conviction when confronted with his denial of arrest.',
    ),
    makeConfrontationEntry(
      'walter',
      'claimed_2018_vs_sentence',
      evIn2018,
      makeEvidenceId('walter-offence', 'field', 'sentence'),
      'discrepancy',
      "Spent six months inside. Didn't exactly put that on my résumé.",
      'annoyed',
      'Admitted spending six months in prison in 2018.',
    ),
    makeConfrontationEntry(
      'walter',
      'injury_vs_medical',
      evBrokenBone,
      makeEvidenceId('walter-medical', 'field', 'diagnosis'),
      'consistent',
      'Still aches when it rains. Want to interrogate my elbow next?',
      'amused',
      'Confirmed his left forearm fracture still aches when it rains.',
    ),
    makeConfrontationEntry(
      'walter',
      'residence_vs_hra',
      evRes,
      makeEvidenceId('walter-hra', 'field', 'residence'),
      'consistent',
      "That's what homeless means, officer.",
      'annoyed',
      'Confirmed he has no fixed address.',
    ),
    makeConfrontationEntry(
      'walter',
      'maintenance_vs_flooded_basement',
      evPrevOcc,
      evFirstDay,
      'consistent',
      'They kept me on, believe it or not.',
      'amused',
      'Said his maintenance employer kept him on after the flooded basement.',
    ),
    makeConfrontationEntry(
      'walter',
      'prev_residence_vs_homelessness',
      evPrevRes,
      evHomelessDur,
      'consistent',
      'Lost the job. Lost the flat. Wife left. Not much of a mystery there.',
      'annoyed',
      'Explained he became homeless after losing his job, flat, and marriage.',
    ),
    makeConfrontationEntry(
      'walter',
      'survival_vs_theft',
      evOcc,
      makeEvidenceId('walter-offence', 'field', 'offence'),
      'consistent',
      'You ever gone three days without eating, officer?',
      'annoyed',
      'Asked whether the officer had ever gone three days without eating.',
    ),
    makeConfrontationEntry(
      'walter',
      'rats_vs_no_fixed_address',
      evHousehold,
      makeEvidenceId('walter-hra', 'field', 'residence'),
      'consistent',
      'What? You want their identification numbers too?',
      'amused',
      'Joked about the officer wanting identification numbers for the rats.',
    ),
    makeConfrontationEntry(
      'walter',
      'accident_vs_age',
      evAccident,
      makeEvidenceId('walter-hra', 'field', 'age'),
      'consistent',
      'Fifty-seven years of bad decisions. That was one of the first.',
      'amused',
      'Called the childhood bicycle crash one of his first bad decisions.',
    ),
    makeConfrontationEntry(
      'walter',
      'admitted_theft_vs_arrest_denial',
      evAdmittedTheft,
      evArrested,
      'consistent',
      'Of course I lied. Look at what happens to people in this room.',
      'annoyed',
      'Explained he lied about his record because of what happens to people in the screening room.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('walter', [
    "What's that got to do with anything?",
    'You bored or something?',
    'They actually pay you for this?',
    "Take your time, officer. I've got nowhere to be.",
  ], 'amused'),
  verdictReactions: makeVerdictReactions(
    'walter',
    'Well, look at that. Officially human. Can I have my bench back now?',
    'amused',
    "Oh, piss off. You know I'm human.",
    'furious',
  ),
};
