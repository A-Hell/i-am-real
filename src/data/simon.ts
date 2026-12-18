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

const evRes = testimonyEv('simon', 'simon.testimony.generic.identity.residence');
const evHousehold = testimonyEv('simon', 'simon.testimony.generic.identity.household');
const evOcc = testimonyEv('simon', 'simon.testimony.generic.identity.occupation');
const evReason = testimonyEv('simon', 'simon.testimony.generic.identity.reason_for_visit');
const evAndroidEnc = testimonyEv('simon', 'simon.testimony.generic.memory.android_encounter');
const evPrevOcc = testimonyEv('simon', 'simon.testimony.generic.history.previous_occupation');
const evPrevRes = testimonyEv('simon', 'simon.testimony.generic.history.previous_residence');
const evMissingAddr = testimonyEv('simon', 'simon.testimony.ctx.hra_missing_address');
const evSupport = testimonyEv('simon', 'simon.testimony.ctx.hra_support');
const evFriend = testimonyEv('simon', 'simon.testimony.ctx.blog_friend');
const evIncident = testimonyEv('simon', 'simon.testimony.ctx.blog_incident');
const evAndroidsExist = testimonyEv('simon', 'simon.testimony.ctx.blog_androids_exist');
const evClocks = testimonyEv('simon', 'simon.testimony.ctx.blog_clocks');

/**
 * Subject 09 — Simon Crowe (Human).
 * Restored verbatim from docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md.
 * Expression notes: Catalogue "Suspicious"/"Annoyed" map to approved "confrontational".
 */
export const SIMON_CASE: CaseAuthoringRecord = {
  caseId: 'case-simon',
  subjectId: 'simon',
  displayName: 'Simon Crowe',
  groundTruth: 'human',
  portrait: {
    portraitKey: 'simon',
    fallbackAssetPath: 'characters/simon/neutral.png',
  },
  chatterProfile: {
    basePitchHz: 185,
    pitchVarianceHz: 42,
    cadenceMs: 42,
  },
  introduction: makeDialogueSequence('simon.intro', [
    { speaker: 'officer', text: 'Introduce yourself.' },
    {
      speaker: 'simon',
      text: 'Simon Crowe. Independent journalist. Although the government prefers the term unemployed.',
      expression: 'amused',
    },
    { speaker: 'officer', text: 'Your place of residence?' },
    { speaker: 'simon', text: "I'd rather not advertise that.", expression: 'confrontational' },
    {
      speaker: 'simon',
      text: 'So this is where they decide whether people exist. Lovely. I am real. Whatever that means nowadays.',
      expression: 'neutral',
    },
  ]),
  documents: rawDocumentsFor('simon'),
  genericResponses: Object.fromEntries([
    makeGenericEntry('simon', 'generic.identity.residence', 'identity', 'Where do you live?', "Somewhere with a roof. That's all you need to know.", 'Refused to give his address, saying somewhere with a roof is enough.', { expression: 'confrontational' }),
    makeGenericEntry('simon', 'generic.identity.household', 'identity', 'Who do you live with?', 'Nobody. People tend to find me exhausting.', 'Lives alone; says people find him exhausting.'),
    makeGenericEntry('simon', 'generic.identity.occupation', 'identity', 'What do you do for a living?', 'I write about things the newspapers conveniently forget to mention.', 'Writes independent articles about things newspapers omit.'),
    makeGenericEntry('simon', 'generic.identity.reason_for_visit', 'identity', 'Why are you here?', 'Because apparently buying groceries requires proof that I exist now.', 'Says he attended because buying groceries requires proof he exists.'),
    makeGenericEntry('simon', 'generic.memory.childhood', 'memory', 'Where did you grow up?', 'East District. I remember when nobody needed permission to be human.', 'Grew up in East District.'),
    makeGenericEntry('simon', 'generic.memory.first_day_work', 'memory', 'Describe your first day at work.', 'Published an article about corruption at the local council. Got seventeen readers. One of them was my mother.', 'Recalls publishing his first council corruption article to seventeen readers.', { expression: 'amused' }),
    makeGenericEntry('simon', 'generic.memory.android_encounter', 'memory', 'Have you ever encountered an android?', 'How would I know? Have you ever seen one that actually looked like a machine?', 'Questions how anyone could recognize an android.', { expression: 'confrontational' }),
    makeGenericEntry('simon', 'generic.history.education', 'history', 'Where did you study?', 'North District Public School. Never went to university.', 'Studied at North District Public School; never attended university.'),
    makeGenericEntry('simon', 'generic.history.previous_occupation', 'history', 'What was your previous occupation?', "Worked for a local newspaper. They told me I wasn't a good fit.", 'Previously worked for a local newspaper.'),
    makeGenericEntry('simon', 'generic.history.previous_residence', 'history', 'Where did you live previously?', 'A registered apartment. Then I decided the government knew enough about me.', 'Left his registered apartment to keep his privacy.'),
  ]) as unknown as CaseAuthoringRecord['genericResponses'],
  contextualInquiries: [
    makeContextualEntry(
      'simon',
      'simon.ctx.hra_missing_address',
      'simon-hra',
      'Why is your address missing?',
      'Because I prefer knowing where I live without everyone else knowing too.',
      'simon.testimony.ctx.hra_missing_address',
      'Says his address is missing because he values privacy.',
      { expression: 'confrontational' },
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.hra_support',
      'simon-hra',
      'How do you support yourself?',
      'Freelance articles, donations, occasional odd jobs. Not very successfully, admittedly.',
      'simon.testimony.ctx.hra_support',
      'Supports himself through freelance articles, donations, and odd jobs.',
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.blog_friend',
      'simon-blog',
      'What happened to your friend?',
      [
        { speaker: 'officer', text: 'What happened to your friend?' },
        {
          speaker: 'simon',
          text: 'He went in for his screening. Never came home. His family never got an explanation.',
          expression: 'confrontational',
        },
        { speaker: 'officer', text: 'He may have been an android.' },
        { speaker: 'simon', text: 'And how would you know? How would anyone know?', expression: 'confrontational' },
        { speaker: 'officer', text: "That's what we're trained to determine." },
        {
          speaker: 'simon',
          text: "Right. And who determined that you're human? Have you ever been screened yourself?",
          expression: 'confrontational',
        },
        { speaker: 'officer', text: "We're assessing you, not me. I am real." },
        {
          speaker: 'simon',
          text: "Tsk. That's what everyone says, officer. That's what everyone says.",
          expression: 'confrontational',
          pauseMs: 500,
        },
      ],
      'simon.testimony.ctx.blog_friend',
      'Said his friend never returned from screening, and challenged who determined the officer is human.',
      { inquiryCost: 1, allowsZeroBalance: false, narrativeEventId: 'simon.deflection' },
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.blog_incident',
      'simon-blog',
      'What do you know about the incident?',
      "As much as you do, probably. Except I'm willing to admit I know nothing.",
      'simon.testimony.ctx.blog_incident',
      'Admits knowing nothing certain about the classified incident.',
      { expression: 'confrontational' },
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.blog_androids_exist',
      'simon-blog',
      'Do you believe androids exist?',
      'Maybe. But believing they exist and believing everything the government says about them are two very different things.',
      'simon.testimony.ctx.blog_androids_exist',
      'Says believing androids exist is different from trusting government claims.',
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.blog_clocks',
      'simon-blog',
      'Why are you investigating the clocks?',
      "Three minutes. Every single one. You think that's a coincidence?",
      'simon.testimony.ctx.blog_clocks',
      'Claims public clocks are all three minutes behind.',
      { expression: 'confrontational' },
    ),
    makeContextualEntry(
      'simon',
      'simon.ctx.blog_silenced',
      'simon-blog',
      'Has anyone tried to silence you?',
      'My landlord threatened to evict me once. Not sure if he was part of the conspiracy, though.',
      'simon.testimony.ctx.blog_silenced',
      'Says his landlord once threatened to evict him.',
      { expression: 'amused' },
    ),
  ],
  authoredConfrontations: [
    makeConfrontationEntry(
      'simon',
      'unregistered_address_vs_residence',
      makeEvidenceId('simon-hra', 'field', 'residence'),
      evRes,
      'consistent',
      "Yes, it's deliberate. Being difficult to find doesn't make me a machine.",
      'confrontational',
      'Maintained his unregistered address is deliberate and does not make him a machine.',
    ),
    makeConfrontationEntry(
      'simon',
      'journalist_vs_blog',
      evOcc,
      makeEvidenceId('simon-blog', 'field', 'headline'),
      'consistent',
      "You're holding my work. What more do you want, a press badge?",
      'confrontational',
      'Pointed to his printed blog entry as proof of his journalism.',
    ),
    makeConfrontationEntry(
      'simon',
      'prev_newspaper_vs_independent',
      evPrevOcc,
      makeEvidenceId('simon-hra', 'field', 'occupation'),
      'consistent',
      "They wanted stories that wouldn't upset anyone. I wasn't very good at those.",
      'amused',
      'Explained he left the local newspaper because they wanted inoffensive stories.',
    ),
    makeConfrontationEntry(
      'simon',
      'missing_docs_vs_distrust',
      evMissingAddr,
      evPrevRes,
      'consistent',
      'The less information I give them, the less information they can use against me.',
      'confrontational',
      'Stated he withholds personal information so it cannot be used against him.',
    ),
    makeConfrontationEntry(
      'simon',
      'incident_vs_android_doubts',
      evIncident,
      evAndroidsExist,
      'consistent',
      "I'm not saying nothing happened. I'm saying nobody's shown us what happened.",
      'confrontational',
      'Pointed out that nobody has shown public evidence of the classified incident.',
    ),
    makeConfrontationEntry(
      'simon',
      'missing_friend_vs_android_encounter',
      evFriend,
      evAndroidEnc,
      'consistent',
      'Would you accept that explanation if it were someone you loved?',
      'confrontational',
      'Asked if the officer would accept the screening system if someone they loved vanished.',
    ),
    makeConfrontationEntry(
      'simon',
      'clock_theory_vs_journalism',
      evClocks,
      makeEvidenceId('simon-blog', 'field', 'paragraph3'),
      'consistent',
      'You laugh now. They laughed at my council article too.',
      'amused',
      'Defended his clock theory against skepticism.',
    ),
    makeConfrontationEntry(
      'simon',
      'living_alone_vs_unregistered',
      evHousehold,
      makeEvidenceId('simon-hra', 'field', 'residence'),
      'consistent',
      "I like my privacy. Apparently that's suspicious nowadays.",
      'confrontational',
      'Remarked that liking privacy is treated as suspicious.',
    ),
    makeConfrontationEntry(
      'simon',
      'financial_struggles_vs_blogging',
      evSupport,
      makeEvidenceId('simon-blog', 'field', 'author'),
      'consistent',
      "Believe me, officer, if I were doing this for money, I'd have chosen something else.",
      'amused',
      'Joked he would not blog if he were motivated by money.',
    ),
    makeConfrontationEntry(
      'simon',
      'reason_vs_missing_friend_blog',
      evReason,
      makeEvidenceId('simon-blog', 'field', 'paragraph2'),
      'consistent',
      "I came because refusing would've given them an excuse.",
      'resigned',
      'Said he attended screening because refusing would have given authorities an excuse.',
    ),
  ],
  fallbackConfrontations: makeFallbacks('simon', [
    'Interesting. Completely irrelevant, but interesting.',
    'Is this what passes for an investigation?',
    "You're starting to sound like one of my readers.",
    'What exactly are you trying to prove here?',
  ], 'confrontational'),
  verdictReactions: makeVerdictReactions(
    'simon',
    "Huh. Guess I'll have something to write about tonight.",
    'amused',
    "You're not even going to explain why, are you? Of course not.",
    'resigned',
  ),
};
