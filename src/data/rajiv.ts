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

const evRes = testimonyEv('rajiv', 'rajiv.testimony.generic.identity.residence');
const evHousehold = testimonyEv('rajiv', 'rajiv.testimony.generic.identity.household');
const evReason = testimonyEv('rajiv', 'rajiv.testimony.generic.identity.reason_for_visit');
const evFirstDay = testimonyEv('rajiv', 'rajiv.testimony.generic.memory.first_day_work');
const evPrevOcc = testimonyEv('rajiv', 'rajiv.testimony.generic.history.previous_occupation');
const evPrevRes = testimonyEv('rajiv', 'rajiv.testimony.generic.history.previous_residence');
const evChildren = testimonyEv('rajiv', 'rajiv.testimony.ctx.hra_children');
const evJoined = testimonyEv('rajiv', 'rajiv.testimony.ctx.employment_joined');
const evPromoted = testimonyEv('rajiv', 'rajiv.testimony.ctx.employment_promoted');
const evEnjoy = testimonyEv('rajiv', 'rajiv.testimony.ctx.employment_enjoy');

/**
 * Subject 10 — Rajiv Sharma (Self-aware android).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md;
 * canonical name/appearance reconciled with GDD v1.8.
 * Expression notes: Catalogue "Shocked" maps to approved "indignant".
 */
export const RAJIV_CASE: CaseAuthoringRecord = {
  caseId: 'case-rajiv',
  subjectId: 'rajiv',
  displayName: 'Rajiv Sharma',
  groundTruth: 'android',
  portrait: {
    portraitKey: 'rajiv',
    fallbackAssetPath: 'characters/rajiv/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 140,
    pitchVarianceHz: 18,
    cadenceMs: 55,
  },
  introduction: makeDialogueSequence('rajiv.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'rajiv',
      text: 'Rajiv Sharma. Forty-one. I manage a grocery store on Mill Street. Married, two kids. I am real.',
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('rajiv'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('rajiv', 'generic.identity.residence', 'identity', 'Where do you live?', 'Twenty-three Maple Road.', 'Lives at 23 Maple Road.'),
    makeGenericEntry('rajiv', 'generic.identity.household', 'identity', 'Who do you live with?', 'My wife and our two children.', 'Lives with his wife and two children.'),
    makeGenericEntry('rajiv', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'I manage a grocery store. Nothing particularly exciting.', 'Manages a grocery store.'),
    makeGenericEntry('rajiv', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Routine screening. Took the afternoon off for it.', 'Here for routine screening; took the afternoon off.'),
    makeGenericEntry('rajiv', 'generic.memory.childhood', 'memory', 'Where did you grow up?', "West District. Used to play football with the neighbours' kids.", 'Grew up in West District playing football with neighbours’ kids.'),
    makeGenericEntry('rajiv', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', 'Someone dropped an entire box of eggs. That was fun to clean up.', 'Recalls cleaning up a dropped box of eggs on his first day.'),
    makeGenericEntry('rajiv', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', "Not that I know of. I don't really think about it much.", 'Says he does not think about androids much.'),
    makeGenericEntry('rajiv', 'generic.history.education', 'history', 'Where did you study?', "Westfield Academy. Wasn't much of a student, honestly.", 'Studied at Westfield Academy.'),
    makeGenericEntry('rajiv', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', 'Worked at the same store as a cashier before becoming manager.', 'Worked as a cashier at Mill Street Grocery before becoming manager.'),
    makeGenericEntry('rajiv', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'A rented flat. My wife and I bought our house in 2016.', 'Previously lived in a rented flat before buying a house in 2016.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.hra_children',
      'rajiv-hra',
      'Tell me about your children.',
      "Both adopted. My wife and I tried for years, but things didn't work out. Wouldn't change a thing, though.",
      'rajiv.testimony.ctx.hra_children',
      'Says both children are adopted after he and his wife tried for years.',
    ),
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.hra_married',
      'rajiv-hra',
      'How long have you been married?',
      'Twelve years now.',
      'rajiv.testimony.ctx.hra_married',
      'Has been married for twelve years.',
    ),
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.employment_joined',
      'rajiv-employment',
      'When did you join the store?',
      'In 2013.',
      'rajiv.testimony.ctx.employment_joined',
      'Joined Mill Street Grocery in 2013.',
    ),
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.employment_promoted',
      'rajiv-employment',
      'When were you promoted?',
      '2019. More responsibility, not nearly enough extra pay.',
      'rajiv.testimony.ctx.employment_promoted',
      'Was promoted to store manager in 2019.',
    ),
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.employment_enjoy',
      'rajiv-employment',
      'Do you enjoy your work?',
      "It's alright. Pays the bills.",
      'rajiv.testimony.ctx.employment_enjoy',
      'Says his work is alright and pays the bills.',
      { expression: 'bored' },
    ),
    makeContextualEntry(
      'rajiv',
      'rajiv.ctx.residence_moved',
      'rajiv-residence',
      'When did you move?',
      'In 2016. We wanted somewhere with a garden.',
      'rajiv.testimony.ctx.residence_moved',
      'Moved to 23 Maple Road in 2016 for a garden.',
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'rajiv',
      'employment_vs_record',
      evJoined,
      makeEvidenceId('rajiv-employment', 'field', 'commencement'),
      'consistent',
      'Yep. Started behind the till in 2013.',
      'neutral',
      'Confirmed starting behind the till in 2013.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'promotion_vs_record',
      evPromoted,
      makeEvidenceId('rajiv-employment', 'field', 'history'),
      'consistent',
      "That's right. Been managing the place ever since.",
      'neutral',
      'Confirmed being promoted to manager in 2019.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'residence_vs_record',
      evRes,
      makeEvidenceId('rajiv-residence', 'field', 'address'),
      'consistent',
      'Correct.',
      'neutral',
      'Confirmed 23 Maple Road is his address.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'prev_residence_vs_since',
      evPrevRes,
      makeEvidenceId('rajiv-residence', 'field', 'since'),
      'consistent',
      'We saved for quite a while before buying that house.',
      'neutral',
      'Said they saved for a while before buying the house in 2016.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'cashier_vs_manager_role',
      evPrevOcc,
      makeEvidenceId('rajiv-hra', 'field', 'occupation'),
      'consistent',
      'Someone had to take over when the old manager retired.',
      'neutral',
      'Explained he took over as manager when the old manager retired.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'first_day_vs_employer',
      evFirstDay,
      makeEvidenceId('rajiv-hra', 'field', 'employer'),
      'consistent',
      'Worst part was the smell. Took ages to get rid of it.',
      'bored',
      'Recalled the smell of the broken eggs at Mill Street Grocery.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'family_vs_residence_record',
      evHousehold,
      makeEvidenceId('rajiv-residence', 'field', 'address'),
      'consistent',
      "It's a nice neighbourhood. The kids like it there.",
      'relieved',
      'Said his kids like the Maple Road neighbourhood.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'adoption_vs_family',
      evChildren,
      evHousehold,
      'consistent',
      "They're my children, officer. That's all that matters to me.",
      'neutral',
      'Stated his adopted children are his children and that is all that matters.',
    ),
    makeConfrontationEntry(
      'rajiv',
      'reason_vs_employment_enjoy',
      evReason,
      evEnjoy,
      'consistent',
      "My assistant's looking after the shop until I get back.",
      'neutral',
      'Mentioned his assistant is watching the store during his screening.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('rajiv', [
    "I'm not following.",
    'What about it?',
    "I'm sorry, is there a problem?",
  ], 'bored'),
  verdictReactions: makeVerdictReactions(
    'rajiv',
    'Thanks, officer. Enjoy the rest of your day.',
    'relieved',
    'Wait, seriously? On what grounds?',
    'indignant',
  ),
};
