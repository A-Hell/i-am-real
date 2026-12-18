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

const evIntro = testimonyEv('daniel', 'daniel.testimony.intro');
const evRes = testimonyEv('daniel', 'daniel.testimony.generic.identity.residence');
const evHousehold = testimonyEv('daniel', 'daniel.testimony.generic.identity.household');
const evOcc = testimonyEv('daniel', 'daniel.testimony.generic.identity.occupation');
const evReason = testimonyEv('daniel', 'daniel.testimony.generic.identity.reason_for_visit');
const evFirstDay = testimonyEv('daniel', 'daniel.testimony.generic.memory.first_day_work');
const evPrevOcc = testimonyEv('daniel', 'daniel.testimony.generic.history.previous_occupation');
const evResDur = testimonyEv('daniel', 'daniel.testimony.ctx.hra_residence_duration');
const evJoined = testimonyEv('daniel', 'daniel.testimony.ctx.employment_joined');
const evScreenedWhen = testimonyEv('daniel', 'daniel.testimony.ctx.screening_when');
const evHaveWeMet = testimonyEv('daniel', 'daniel.testimony.ctx.have_we_met');

/**
 * Subject 06 — Daniel Park (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md;
 * canonical name/appearance reconciled with GDD v1.8.
 */
export const DANIEL_CASE: CaseAuthoringRecord = {
  caseId: 'case-daniel',
  subjectId: 'daniel',
  displayName: 'Daniel Park',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'daniel',
    fallbackAssetPath: 'characters/daniel/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 168,
    pitchVarianceHz: 24,
    cadenceMs: 50,
  },
  introduction: makeDialogueSequence('daniel.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'daniel',
      text: 'Daniel Park. Thirty-six, electrician. I live on 14 Cedar Street.',
      expression: 'neutral',
    },
    {
      speaker: 'daniel',
      text: "Wait… it's you again! Well, anyway. I am real.",
      expression: 'relieved',
      pauseMs: 500,
    },
  ]),
  documents: rawDocumentsFor('daniel'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('daniel', 'generic.identity.residence', 'identity', 'Where do you live?', 'Fourteen Cedar Street. Not far from here, actually.', 'Lives at 14 Cedar Street.'),
    makeGenericEntry('daniel', 'generic.identity.household', 'identity', 'Who do you live with?', "My partner. We've been together for six years.", 'Lives with his partner of six years.'),
    makeGenericEntry('daniel', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'Electrical work. Mostly houses and small businesses.', 'Works as an electrician on houses and small businesses.'),
    makeGenericEntry('daniel', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', "My approval expires next month. Thought I'd get this out of the way.", 'Here because his approval expires next month.'),
    makeGenericEntry('daniel', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'South District. My parents still live there.', 'Grew up in South District.'),
    makeGenericEntry('daniel', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', "Spent most of it looking for tools I'd never heard of.", 'Recalls looking for unfamiliar tools on his first day.'),
    makeGenericEntry('daniel', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', "Not that I know of. Bit hard to tell, isn't it?", 'Does not think he has encountered an android.'),
    makeGenericEntry('daniel', 'generic.history.education', 'history', 'Where did you study?', 'South District Public School. Then I trained as an electrician.', 'Studied at South District Public School and trained as an electrician.'),
    makeGenericEntry('daniel', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'Worked as an apprentice for a few years.', 'Previously worked as an apprentice for a few years.'),
    makeGenericEntry('daniel', 'generic.history.previous_residence', 'history', 'Where did you live before your current residence?', 'With my parents. Saved up enough to move out eventually.', 'Lived with his parents before moving out.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'daniel',
      'daniel.ctx.have_we_met',
      'daniel-hra',
      'Have we met before?',
      [
        { speaker: 'officer', text: 'Have we met before?' },
        { speaker: 'daniel', text: 'Last time I was here. We had quite a conversation, actually.', expression: 'neutral' },
        { speaker: 'officer', text: "I don't remember you." },
        {
          speaker: 'daniel',
          text: 'You had a different officer number back then, though. Did you get promoted or something?',
          expression: 'neutral',
        },
        { speaker: 'officer', text: "You're mistaken." },
        {
          speaker: 'daniel',
          text: 'No, I’m quite sure. You told me about your father. How he used to take you fishing on Sundays.',
          expression: 'neutral',
        },
        {
          speaker: 'daniel',
          text: 'You said, “I hated fishing, but I went because it made him happy.”',
          expression: 'neutral',
          pauseMs: 500,
        },
        {
          speaker: 'officer',
          text: 'Impersonators are known to use personal information to manipulate officers. Choose your next words carefully.',
        },
        { speaker: 'daniel', text: 'Right. Sorry, officer.', expression: 'uncomfortable' },
      ],
      'daniel.testimony.ctx.have_we_met',
      'Claims the officer had a different number last time and once told him: "I hated fishing, but I went because it made him happy."',
      { revealDelayMs: 600, inquiryCost: 1, allowsZeroBalance: false, narrativeEventId: 'daniel.recognition' },
    ),
    makeContextualEntry(
      'daniel',
      'daniel.ctx.hra_residence_duration',
      'daniel-hra',
      'How long have you lived there?',
      'Since 2015.',
      'daniel.testimony.ctx.hra_residence_duration',
      'Has lived at 14 Cedar Street since 2015.',
    ),
    makeContextualEntry(
      'daniel',
      'daniel.ctx.employment_joined',
      'daniel-employment',
      'When did you join the company?',
      '2018. Been there ever since.',
      'daniel.testimony.ctx.employment_joined',
      'Joined Cedar Electrical Services in 2018.',
    ),
    makeContextualEntry(
      'daniel',
      'daniel.ctx.employment_enjoy',
      'daniel-employment',
      'Do you enjoy your work?',
      "Most days. Depends on whose wiring I'm fixing.",
      'daniel.testimony.ctx.employment_enjoy',
      'Enjoys his work most days depending on the wiring.',
    ),
    makeContextualEntry(
      'daniel',
      'daniel.ctx.screening_when',
      'daniel-previousScreening',
      'When were you last screened?',
      "Eleven months ago. Time flies, doesn't it?",
      'daniel.testimony.ctx.screening_when',
      'Says he was last screened eleven months ago.',
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'daniel',
      'employment_vs_record',
      evJoined,
      makeEvidenceId('daniel-employment', 'field', 'commencement'),
      'consistent',
      'Yep. Seven or eight years now. Lost count.',
      'neutral',
      'Confirmed working at Cedar Electrical Services since 2018.',
    ),
    makeConfrontationEntry(
      'daniel',
      'residence_vs_hra',
      evRes,
      makeEvidenceId('daniel-hra', 'field', 'residence'),
      'consistent',
      "That's correct.",
      'neutral',
      'Confirmed 14 Cedar Street is his address.',
    ),
    makeConfrontationEntry(
      'daniel',
      'prev_screening_vs_certificate',
      evScreenedWhen,
      makeEvidenceId('daniel-previousScreening', 'field', 'screeningDate'),
      'consistent',
      "That's the one. Went through all this last year too.",
      'neutral',
      'Confirmed his previous screening certificate from eleven months ago.',
    ),
    makeConfrontationEntry(
      'daniel',
      'expiration_vs_reason',
      makeEvidenceId('daniel-previousScreening', 'field', 'validity'),
      evReason,
      'consistent',
      "Didn't want to leave it until the last minute.",
      'neutral',
      'Explained he came in early before his approval expires.',
    ),
    makeConfrontationEntry(
      'daniel',
      'apprenticeship_vs_occupation',
      evPrevOcc,
      makeEvidenceId('daniel-hra', 'field', 'occupation'),
      'consistent',
      'My old supervisor taught me everything I know.',
      'neutral',
      'Credited his old supervisor from his apprenticeship.',
    ),
    makeConfrontationEntry(
      'daniel',
      'residence_dur_vs_partner',
      evResDur,
      evHousehold,
      'consistent',
      'She moved in with me a few years after I bought the place.',
      'neutral',
      'Said his partner moved in a few years after he bought 14 Cedar Street.',
    ),
    makeConfrontationEntry(
      'daniel',
      'recognition_vs_prev_certificate',
      evIntro,
      makeEvidenceId('daniel-previousScreening', 'meta', 'determination'),
      'consistent',
      "That's when I remember meeting you. Maybe I've got the wrong person.",
      'uncomfortable',
      'Connected his recognition of the officer to his previous approved screening.',
    ),
    makeConfrontationEntry(
      'daniel',
      'officer_number_vs_recognition',
      evHaveWeMet,
      evIntro,
      'consistent',
      "Same face, different number. That's all I remember.",
      'uncomfortable',
      'Reiterated that the officer had the same face and a different number.',
    ),
    makeConfrontationEntry(
      'daniel',
      'first_day_vs_occupation',
      evFirstDay,
      evOcc,
      'consistent',
      'Everyone has to start somewhere, right?',
      'neutral',
      'Joked that everyone has to start somewhere.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('daniel', [
    "I'm not sure what you're getting at.",
    'Sorry, is something wrong?',
    "I don't really see how those are related.",
  ], 'uncomfortable'),
  verdictReactions: makeVerdictReactions(
    'daniel',
    'Cheers, officer. See you next year, I suppose.',
    'relieved',
    "Wait, what? You approved me before. What's changed?",
    'afraid',
  ),
};
