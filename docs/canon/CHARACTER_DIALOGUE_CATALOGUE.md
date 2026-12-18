# I am real. — Locked Character & Dialogue Catalogue

**Revision:** restored original character scripts (11 subjects)  
**Status:** Creative Director-directed narrative lock; implementation reconciliation required where specifically noted below  
**Source:** original character responses supplied by the Creative Director in `char.md`; final names, records, rules and approved artwork reconciled against `GDD_v1.8_text_reference.md` and locked contract v1.0.  
**Repository destination:** `docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md`  
**Classification:** internal team reference — contains all character identities and ending spoilers. Never expose the entire catalogue or internal case authoring data in the player projection.

## Authority and implementation rules

1. **All dialogue and authored evidence-pair rows below are required narrative content.** Use this recovered original script as the authority for exact authored wording, including introductions, ten generic questions, contextual questions, meaningful non-contradictory confrontations, significant confrontations, unrelated-pair responses, verdict reactions, speaker order, pauses and special exchanges. The shortened/reconstructed drafts in the earlier recovery audit and GDD §27.2 are not substitutes.
2. Preserve GDD v1.8's subsequently approved gameplay rules, order of all 11 subjects, stable document IDs/fields/rows, dates, identities, canonical document data, locked contract, final approved sprite assets and ending lifecycle. This catalogue does not independently authorize changing a record, game mechanic, sprite, contract or solution.
3. For an **identical logical pair**, use the restored authored response rather than a shortened or generic draft. Preserve distinct, compatible, already-approved GDD pairs as additional entries (including pairs not listed here); do not silently delete them. If a genuinely later approved version conflicts with restored wording, flag it rather than automatically overriding that intentional revision.
4. Map every human-readable trigger to real pinnable evidence IDs. In particular, distinguish contextual and generic responses with similar wording, full introduction testimony, repeatable table cells and generated confrontation testimony. Two clues embedded in a single field may not be distinct selectable evidence IDs. If two authored rows collapse to the same unordered pair, or an indicated field/testimony does not exist, report the conflict and propose the smallest valid resolution for approval. Do not fabricate evidence, silently alias different dialogues, add duplicate inaccessible pins, or alter the contract.
5. Keep the five supplementary inquiry allowance and the contract's free replay/zero-cost confrontation behavior; all lines in a normal multi-line special inquiry cost one inquiry total, not one per line. Daniel's optional recognition, Victor's android encounter and Simon's missing-friend exchange cost one; Walter's special exchange uses its normal question's cost. Hayes's Project Continuity question is free even at zero balance and is the sole hidden-ending trigger. No additional forced ending trigger.
6. The ten generic slots remain the existing stable IDs, with case-specific prompt text. In particular, Nora and Hayes have authored per-subject wording. Case-specific contextual options remain distinct where appropriate. Report mapping issues rather than renaming locked IDs.
7. Use authored expression metadata where available. Map descriptions such as *serious*, *nervous*, or *respectful nod* to approved available frames/presentation cues. Do not create or replace assets in a dialogue-only patch; the approved sprite manifest and registered scene govern visual production.
8. Keep irrelevant fallback dialogue separate from meaningful authored pair rules. Rotate fallback lines according to the existing rules. No hinting which evidence pair is significant, no forced confession, no new identity tell, and no inference that lying justifies a verdict.
9. Every authored pair must have a deterministic automated test for equivalent orders, the desired dialogue sequence rather than fallback, relevant question/testimony prerequisites, correct inquiry cost and existing completion/replay behavior. Check special branches and exact critical repeated fishing-memory wording against the journal and records.
10. Maintain an implementation crosswalk per subject between every catalogue row, GDD/canon source, question/sequence ID or unordered evidence pair, exact reply, and test/status. Unresolved rows remain explicit blockers, not omitted content. The authoring layer owns hidden identity; presentation reads only public projections.

## Editorial reconciliation

- Removed the exact duplicate Victor Hale section and conversational transitions/review chatter. Preserved original narrative tables and authored lines, including all fallback lists, special exchanges and verdict variants.
- Applied already-approved final names: **Daniel Park** (formerly Daniel Mercer) and **Rajiv Sharma** (formerly Peter Collins). Older visual descriptions are superseded by approved sprite references; Daniel is Korean-descended and Rajiv is Indian with a warm brown complexion. Adrian's final approved sparse/balding crown supersedes the earlier hair suggestion.
- Hayes's later **consolidated five-officer observation report** supersedes the earlier HR-012-only preview. Use the fully authored canonical document records, not the abbreviated directive/register previews in this file. Preserve the intended concealment of HR-012 among other units. Do not silently change a canonical field if a preview disagrees.
- This text's original replies intentionally differ in places from the more abbreviated GDD/source versions. That is the purpose of restoring this catalogue; wording changes must not be conflated with changes to records or rule mechanics.

## Implementation index

01 Mara Ellis · 02 Elias Ward · 03 Walter Finch · 04 Nora Vale · 05 Victor Hale · 06 Daniel Park · 07 Adrian Voss · 08 Clara Bennett · 09 Simon Crowe · 10 Rajiv Sharma · 11 Commissioner Arthur Hayes.

---

## Subject 01 — Mara Ellis

Human

Easy

43 years old

**Occupation:** Nurse at Central Hospital.

### Personality

Mara is exhausted, practical and mildly impatient. She's probably had a long shift and wants to go home to her family. She's neither particularly friendly nor hostile.

She has nothing to hide, but she doesn't appreciate being treated as a criminal.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 43, 24 Ashford Street, nurse|
|Employment Record|Permanent employee since 2021|
|Contractor Registry|Contracted nursing services from 2016–2021|

### Introduction

**Officer:** Introduce yourself.

**Mara:** My name is Mara Ellis. I'm 43, I live on Ashford Street, and I've worked as a nurse at Central Hospital since 2016. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|24 Ashford Street.|
|Identity|Who do you live with?|My husband and daughter.|
|Identity|What do you do for a living?|I'm a nurse in General Medicine.|
|Identity|Why are you here?|Routine screening, apparently. Nobody told me much.|
|Memory|Where did you grow up?|North District. Spent most of my life there.|
|Memory|Describe your first day at work.|Nearly fainted during a procedure. Not my proudest moment.|
|Memory|Have you ever encountered an android?|Not that I'm aware of. Have you?|
|History|Where did you study?|North District Medical College.|
|History|What was your previous occupation?|I worked at a small private clinic.|
|History|Where did you live previously?|With my parents, before I got married.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived at this address?|About twelve years now.|
|Employment|When did you become a permanent employee?|In 2021.|
|Employment|What are your responsibilities?|Looking after patients, giving medication. Usual nursing work.|
|Registry|Can you explain your previous contract?|I worked through an agency before the hospital hired me directly.|

### Confrontation bank

Players should occasionally be rewarded with interesting dialogue even when there isn't a contradiction.

|Selected information|Mara's response|Expression|
|---|---|---|
|Claimed employment since 2016 + employment record 2021|That's when they hired me permanently. I was working there on a contract before that. It's in the registry.|Irritated|
|Employment start date + contract period|Yes. My contract ended when they offered me a permanent position.|Neutral|
|Claimed employment since 2016 + contractor registry|That's right. I started there in 2016.|Neutral|
|Claimed residence + HRA residence|Yes, officer. That's my address.|Neutral|
|M. Ellis in registry + Mara Ellis in HRA|That's me. You can check the identification numbers.|Neutral|
|Private clinic employment + hospital contractor record|I left the clinic when the agency offered me work at the hospital. Better pay. Longer hours, unfortunately.|Neutral|
|Twelve years at current address + previous residence with parents|We moved there after getting married. Is that important?|Neutral|
|First-day fainting + nursing occupation|I'm a nurse, officer. That doesn't mean I was born knowing how to be one.|Irritated|
|Nursing responsibilities + General Medicine department|Yes. You'd be surprised how much paperwork we have to deal with, too.|Neutral|

### Unrelated confrontation responses

If the player connects two unrelated pieces of information:

- “I'm not sure what you're asking.”
- “What does one have to do with the other?”
- “Officer, I've been awake since five this morning. Could we please get on with this?”

The last one particularly helps establish her personality.

### Verdict reactions

APPROVED

Relieved

“Finally. Thank you.”

TERMINATED

Shocked

“What? No. There must be a mistake. You have my records right there.”

### Required character assets

- Neutral
- Blinking
- Irritated
- Relieved
- Shocked
- Entrance
- Departure

**Design constraint:** Don't make Mara's case any harder. Her purpose is to teach the player that a contradiction isn't necessarily a lie, and that a lie isn't necessarily evidence of being an android.

She establishes the player's expectations before Elias starts challenging them.

---

## Subject 02 — Elias Ward

Self-aware android

Easy–Medium

34 years old (claimed)

**Occupation:** Accountant at Mercer Financial Services.

### Personality

Elias is articulate, polite and composed. He knows exactly what he is and understands the consequences of being discovered.

He isn't malicious. He simply wants to survive. His current life and employment are genuine, but his earlier history is fabricated.

Even when confronted, he tries to remain professional. Only when sentenced does his composure completely break.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 34, 18 Birch Avenue, accountant|
|Education Certificate|Eastbrook Secondary School, graduated in 2010|
|Municipal Archive|Eastbrook Secondary closed in 1998 and demolished in 2000|
|Employment Record|Mercer Financial Services, employed since 2022|

### Introduction

**Officer:** Introduce yourself.

**Elias:** Certainly. Elias Ward, 34 years old. I live on Birch Avenue and work as an accountant at Mercer Financial Services. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|18 Birch Avenue.|
|Identity|Who do you live with?|I live alone. I prefer the quiet.|
|Identity|What do you do for a living?|Accounting. Mostly financial reports and audits.|
|Identity|Why are you here?|To comply with the Human Recognition Act, naturally.|
|Memory|Where did you grow up?|Eastbrook. Rather pleasant place, actually.|
|Memory|Describe your first day at work.|A considerable amount of paperwork. Not unlike this, I suppose.|
|Memory|Have you ever encountered an android?|Not knowingly, officer.|
|History|Where did you study?|Eastbrook Secondary. I graduated in 2010.|
|History|What was your previous occupation?|Freelance bookkeeping. Nothing particularly interesting.|
|History|Where did you live previously?|A rented apartment near the city centre.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived at this address?|Since 2022.|
|Education|When did you graduate?|2010, if I remember correctly.|
|Education|Describe your school.|An old brick building. There was a courtyard where we spent our lunch breaks.|
|Municipal Archive|When did you last visit your school?|At graduation. I haven't returned since.|
|Employment|When did you join the company?|In 2022.|
|Employment|Do you enjoy your work?|Numbers are predictable. People, considerably less so.|

### Confrontation bank

### Contradictions

|Selected information|Elias's response|Expression|
|---|---|---|
|Education certificate 2010 + school closure 1998|That's peculiar. Perhaps there's an error in the records. I can hardly be held responsible for that, officer.|Uneasy|
|Courtyard memory + demolition in 2000|I remember the building quite clearly. I… perhaps I'm mistaken about the dates.|Uneasy|
|Claimed graduation + school closure|Perhaps I'm remembering the name incorrectly.|Uneasy|
|Claimed graduation + demolition|I don't have an explanation for that, officer.|Uneasy|
|Last school visit at graduation + demolition|Are you suggesting I've been remembering a building that didn't exist? That's… rather difficult to believe.|Uneasy|
|Claimed uncertainty about school name + education certificate|Yes, I see that. I'm afraid I don't know what else to tell you.|Uneasy|

### Consistent and interesting confrontations

|Selected information|Elias's response|
|---|---|
|Employment testimony + employment record|Correct. I've been there since 2022.|
|Residence testimony + HRA address|Yes. That's correct.|
|Employment start date + residence start date|I moved closer to the office when I accepted the job.|
|Previous bookkeeping work + current occupation|A fairly natural career progression, wouldn't you agree?|
|Living alone + preference for predictable numbers|I enjoy my own company. I wouldn't consider that a crime.|
|Graduation testimony + education certificate|Yes, officer. That's what I remember.|
|Job responsibilities + enjoyment of work|It's honest work. I earn my living just like anybody else.|

The last response carries a little extra weight once the player knows what Elias is.

### Irrelevant confrontation responses

- “I'm afraid I don't follow.”
- “Could you explain how those are related?”
- “I believe we're getting sidetracked, officer.”

### Verdict reactions

APPROVED

Restrained relief

“Thank you, officer. I appreciate your discretion.”

TERMINATED

Afraid, composure broken

“You're making a mistake, officer. I have done nothing wrong.”

### Required assets

- Neutral
- Blinking
- Uneasy
- Relieved
- Afraid
- Entrance
- Departure

### Design assessment

Mara teaches the player to question contradictions. Elias teaches them to recognize an unresolved one.

But there's a deeper distinction I really like: **catching Elias lying doesn't establish that he deserves to die.**

I wouldn't introduce any additional major contradictions here. His school history is already a satisfying puzzle, as demonstrated by our playtesters. The extra confrontations should enrich his character rather than make the solution more obvious.

---

## Subject 03 — Walter Finch

Human

Medium

57 years old

**Occupation:** Unemployed, formerly a maintenance worker.

### Personality

Walter is eccentric, sarcastic, stubborn and deeply distrustful of authority. He uses humour to hide his vulnerability and refuses to give the officer the respect they expect.

Unlike Mara, Walter deliberately lies. Unlike Elias, he is human.

He isn't particularly interested in proving his innocence. He's more interested in wasting the officer's time.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 57, no fixed address, formerly a maintenance worker|
|Criminal Record|Convicted of petty theft in 2018, served six months|
|Medical Record|Fractured left forearm in a bicycle accident in 1981|

### Introduction

**Officer:** Introduce yourself.

**Walter:** Walter Finch. Fifty-seven. Currently between mansions. Never been in trouble with the law, either. Fine upstanding citizen, me.

_Brief pause._

**Walter:** Oh, right. I am real. Happy now?

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Wherever it isn't raining.|
|Identity|Who do you live with?|The rats. Decent company, actually.|
|Identity|What do you do for a living?|Survive. You hiring?|
|Identity|Why are you here?|Your lovely colleagues dragged me off a bench.|
|Memory|Where did you grow up?|South District. Before they covered the whole place in concrete.|
|Memory|Describe your first day at work.|Broke a pipe. Flooded an entire basement. Brilliant start.|
|Memory|Have you ever encountered an android?|How would I know? You could be one for all I know.|
|History|Where did you study?|South District Public School. Hated every bloody minute.|
|History|What was your previous occupation?|Maintenance. Fixed things people couldn't be bothered to fix themselves.|
|History|Where did you live previously?|Had a flat once. Had a wife, too. Things happen.|

### Special dialogue

Triggered by asking whether he's ever encountered an android.

**Walter:** How would I know? You could be one for all I know.

**Officer:** We're assessing you, not me.

**Walter:** Convenient, isn't it?

_He smirks._

A small moment of foreshadowing that can easily be dismissed as Walter being Walter.

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you been homeless?|Four years. Five, maybe. Stopped counting.|
|Criminal Record|Have you ever been arrested?|Absolutely not. Model citizen.|
|Criminal Record|Where were you in 2018?|Working. Same as everyone else.|
|Medical Record|Have you ever broken a bone?|Left arm. Fell off my brother's bicycle when I was a kid.|
|Medical Record|Do you remember the accident?|My brother dared me to ride downhill without brakes. Mum nearly killed us both.|

### Confrontation bank

### Contradictions

|Selected information|Walter's response|Expression|
|---|---|---|
|Introduction denying criminal history + conviction|Fine. I stole some food. Did six months for it. You catching criminals now, or machines?|Annoyed|
|Denial of arrest + criminal record|Alright, alright. You got me. I'm a thief, not a bloody machine.|Annoyed|
|Claimed employment in 2018 + prison sentence|Spent six months inside. Didn't exactly put that on my résumé.|Annoyed|

### Consistent and interesting confrontations

|Selected information|Walter's response|Expression|
|---|---|---|
|Childhood injury + medical record|Still aches when it rains. Want to interrogate my elbow next?|Amused|
|Residence testimony + HRA address|That's what homeless means, officer.|Annoyed|
|Maintenance work + flooded basement memory|They kept me on, believe it or not.|Amused|
|Previous residence + current homelessness|Lost the job. Lost the flat. Wife left. Not much of a mystery there.|Somber|
|Survival + theft conviction|You ever gone three days without eating, officer?|Serious|
|Rats as companions + no fixed address|What? You want their identification numbers too?|Amused|
|Childhood accident memory + age|Fifty-seven years of bad decisions. That was one of the first.|Amused|
|Confrontation admitting theft + earlier denial|Of course I lied. Look at what happens to people in this room.|Serious|

That final confrontation is especially important. It establishes that the screening process itself gives innocent people a reason to lie.

### Irrelevant confrontation responses

- “What's that got to do with anything?”
- “You bored or something?”
- “They actually pay you for this?”
- “Take your time, officer. I've got nowhere to be.”

### Verdict reactions

APPROVED

Smug, relieved

“Well, look at that. Officially human. Can I have my bench back now?”

TERMINATED

Angry and defiant

“Oh, piss off. You know I'm human.”

### Visual design

- Messy grey hair and unkempt beard.
- Weathered, expressive face.
- Oversized, worn brown coat.
- Slouched, asymmetrical sitting posture.

**Required sprites:** Neutral, blinking, amused, annoyed, somber, furious, entrance and departure.

### Design assessment

Our first three subjects establish three very different lessons:

|Subject|Lesson|
|---|---|
|Mara|Contradictions can have legitimate explanations.|
|Elias|Some contradictions expose fabricated histories.|
|Walter|Humans lie too.|

Walter is also our first substantial bit of comic relief. His humour should make players enjoy questioning him, making a termination verdict particularly uncomfortable.

---

## Subject 04 — Nora Vale

Unaware android

Hard

15 years old (claimed)

**Occupation:** Student at Westfield Academy.

### Personality

Nora is nervous, polite and easily overwhelmed. Unlike Elias, she isn't deliberately hiding anything. She genuinely believes she's a fifteen-year-old girl.

She occasionally struggles to recall specific details but becomes increasingly distressed when she cannot explain why.

The player should feel uncomfortable interrogating her, regardless of their verdict.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 15, 12 Willow Lane, student|
|Student Registration|Westfield Academy, enrolled this academic year, previous school unlisted, emergency contact Helen Vale (mother)|

The lack of documentation is intentional.

### Introduction

**Officer:** Introduce yourself.

**Nora:** Um… Nora. Nora Vale. I'm fifteen. I go to Westfield Academy.

_Brief pause._

**Nora:** Sorry, was there something else? Oh… I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Twelve Willow Lane.|
|Identity|Who do you live with?|My mum. Just my mum.|
|Identity|What do you do for a living?|Nothing yet. I'm still in school.|
|Identity|Why are you here?|They said everyone had to do this. I'm not in trouble, am I?|
|Memory|Where did you grow up?|Here, I think. We've moved around a bit.|
|Memory|Describe your first day at school.|Mum walked me there. I remember holding her hand. I was really little.|
|Memory|Have you ever encountered an android?|No… at least, I don't think so.|
|History|Where did you study?|Westfield Academy. I only started recently.|
|History|Have you ever had a job?|No. Mum says I should focus on school.|
|History|Where did you live previously?|I can't remember the address. Sorry.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived at this address?|A few months, I think.|
|HRA|When is your birthday?|October 14th.|
|School Record|Where did you study before Westfield?|I remember going to school, but I can't remember its name.|
|School Record|What does your mother do?|She works. I'm not really sure where.|
|School Record|Describe your first day at Westfield.|Mum walked me there. I remember holding her hand. I was really little.|

Notice how the two first-day responses are identical. This is intentional. She's accessing the same implanted memory for two different experiences.

### Confrontation bank

### Suspicious connections

|Selected information|Nora's response|Expression|
|---|---|---|
|Westfield first-day memory + recent enrolment|Wait… no. That doesn't make sense. I remember it happening, though. Maybe I'm thinking of somewhere else.|Confused|
|Generic first-day memory + identical Westfield memory|That's strange. I… I don't know why I said that.|Confused|
|Previous school testimony + missing school record|I know I went somewhere. Why can't I remember?|Distressed|
|Moving frequently + inability to recall previous address|Mum usually handles all that stuff. I never really had to remember.|Nervous|

### Consistent and interesting connections

|Selected information|Nora's response|
|---|---|
|Mother's identity + emergency contact|Yes. That's my mum. Can you call her?|
|Residence testimony + HRA address|Yes. That's where we live.|
|Age + student registration|I'm in secondary school. I don't really like maths.|
|Recent residence + recent enrolment|We moved here and Mum found me a new school.|
|Birthday + age|Mum made me a chocolate cake last year.|
|Fear of being in trouble + reason for screening|Everyone says it's just a formality. But it doesn't feel like one.|
|Confused school memory + mother's testimony|Mum would remember. She always remembers these things.|

### Irrelevant confrontation responses

- “Sorry, I don't understand.”
- “Did I say something wrong?”
- “I don't know what you want me to say.”

### Verdict reactions

APPROVED

Overwhelming relief

“I can go home? Thank you. Thank you so much.”

TERMINATED

Terrified, near tears

“No… please. Can you call my mum? She'll tell you. Please.”

### Visual direction

- Round, youthful face with noticeable freckles.
- Messy shoulder-length brown hair.
- Oversized, faded blue-grey hoodie.
- Slightly hunched shoulders and nervous hands.
- Ordinary teenage appearance, not overly stylized or conventionally pretty.

Required sprites: Neutral, blink, confused, distressed, relieved, terrified, entrance and departure.

**Design assessment:** There is no conclusive proof that Nora is an android. Approving her must remain a defensible decision, even in hindsight. Her case deliberately exposes the limitations of the screening process.

**Stage note:** Position Nora slightly lower than adult subjects to reflect her smaller stature.

---

## Subject 05 — Victor Hale

Human

Easy

46 years old

**Occupation:** Security supervisor at the National Railway Authority.

### Personality

Victor is patriotic, disciplined and openly hostile towards androids. Unlike people who fear them because of government propaganda, Victor has a personal reason for his hatred.

He sees the officer as someone on his side and treats the screening process with genuine respect.

His case gives players a chance to relax after Nora's emotionally difficult encounter, while quietly advancing the main story.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 46, 36 Hawthorne Road, security supervisor|
|Service Record|Joined in 2004, promoted to supervisor in 2017|
|Medical Record|Admitted in 2019 with a severe right shoulder injury following a workplace assault|

### Introduction

**Officer:** Introduce yourself.

**Victor:** Victor Hale. Forty-six. Railway security. Been serving this country for over twenty years.

**Victor:** Glad someone's finally doing something about those things. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|36 Hawthorne Road.|
|Identity|Who do you live with?|My wife and son.|
|Identity|What do you do for a living?|Railway security. Someone has to keep people safe.|
|Identity|Why are you here?|Same reason as everyone else. Though I actually support what you're doing.|
|Memory|Where did you grow up?|West District. My father worked on the railways too.|
|Memory|Describe your first day at work.|My uniform was two sizes too big. My father wouldn't stop laughing.|
|Memory|Have you ever encountered an android?|Triggers special dialogue.|
|History|Where did you study?|Westfield Academy.|
|History|What was your previous occupation?|Railway security guard. Worked my way up.|
|History|Where did you live previously?|A small flat near the station. Moved when my son was born.|

### Special dialogue

**Officer:** Have you ever encountered an android?

**Victor:** Yes. Got the scar to prove it. Worked alongside him for months. Shared lunches. Talked about our families. Never suspected a thing.

**Victor:** Then one night, he attacked me. Just like that.

**Officer:** They can be remarkably convincing.

**Victor:** Exactly. That's what people don't understand. Some of them probably don't even know what they are.

**Officer:** That doesn't make them any less dangerous.

**Victor:** Glad we agree, officer. Makes you wonder, though.

**Victor:** How would you even know?

_Brief silence. Investigation resumes._

The entire exchange costs one question. No explicit plot revelation, just an uncomfortable thought that stays with the player.

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived at this address?|About fourteen years.|
|Service|How long have you served?|Since 2004. Never missed a day unless I had to.|
|Service|Do you enjoy your work?|It's not about enjoyment. It's about responsibility.|
|Medical|How did you sustain this injury?|An android attacked me at work. Looked just like any other man.|
|Medical|What happened after the assault?|Government officials took over. Told me not to discuss the details.|

### Confrontation bank

Victor has no significant contradictions. His responses instead reward thorough investigation and provide additional worldbuilding.

|Selected information|Victor's response|
|---|---|
|Assault testimony + medical record|That's the one. Shoulder still gives me trouble.|
|Employment claim + service record|Twenty years of service. All accounted for.|
|Residence testimony + HRA address|Correct.|
|Android encounter + workplace assault|They confirmed what he was afterwards. Until then, none of us knew.|
|Previous occupation + promotion record|Took thirteen years to earn that position. Nobody handed it to me.|
|Father working on railways + service record|He was proud when I joined. Wouldn't admit it, though.|
|Previous residence + current address|My son needed a proper home. Couldn't raise him in that little flat.|
|Service attendance + hospital admission|I was off for six weeks after that. Couldn't even lift my arm.|
|Government investigation + android encounter|Never heard what happened to him afterwards. I didn't exactly want to find out.|
|Supporting the HRA + family testimony|I've got a family to protect. Wouldn't you do the same?|

The final line is another subtle connection to the officer's personal journal and supposed family.

### Irrelevant confrontation responses

- “I don't see the connection.”
- “Surely my records speak for themselves.”
- “You're thorough. I'll give you that.”

### Verdict reactions

APPROVED

Respectful nod

“Keep up the good work, officer. We're counting on you.”

TERMINATED

Disbelief and panic

“What? I'm on your side! For God's sake, I'm on your side!”

### Visual direction

- Broad, stocky build with a rigid sitting posture.
- Short, greying military-style haircut.
- Broad face, heavy eyebrows and a thick neck.
- Slightly ruddy complexion and ordinary middle-aged facial features.
- Muted navy railway security uniform.

Required sprites: Neutral, blink, stern, approving, panicked, entrance and departure.

**Design assessment:** Victor is a sincere human expressing a biased worldview. His injury is documented, but the government's identification of his attacker remains unverified by the player. We should never present his prejudice as objective truth.

---

## Subject 06 — Daniel Park

Human

Easy

36 years old

**Occupation:** Electrician.

### Personality

Daniel is friendly, casual and slightly talkative. He treats the screening as another boring government appointment.

He's completely unaware of the significance of recognizing the officer. He isn't trying to intimidate or manipulate anyone, which makes his encounter considerably more unsettling.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 36, 14 Cedar Street, electrician|
|Employment Record|Cedar Electrical Services, employed since 2018|
|Previous Screening Certificate|Approved, issued eleven months ago, still valid|

The previous certificate deliberately does not identify the screening officer.

### Introduction

**Officer:** Introduce yourself.

**Daniel:** Daniel Park. Thirty-six, electrician. I live on 14 Cedar Street.

_Brief pause. He recognizes the officer._

**Daniel:** Wait… it's you again! Well, anyway. I am real.

The player can then choose an additional question: **“Have we met before?”**

### Special dialogue

**Officer:** Have we met before?

**Daniel:** Last time I was here. We had quite a conversation, actually.

**Officer:** I don't remember you.

**Daniel:** You had a different officer number back then, though. Did you get promoted or something?

**Officer:** You're mistaken.

**Daniel:** No, I'm quite sure. You told me about your father. How he used to take you fishing on Sundays.

**Daniel:** You said, “I hated fishing, but I went because it made him happy.”

_Brief silence._

**Officer:** Impersonators are known to use personal information to manipulate officers. Choose your next words carefully.

**Daniel:** Right. Sorry, officer.

_He looks uncomfortable. Ordinary investigation resumes._

This costs one supplementary inquiry. The player can completely miss it if they choose not to pursue his comment.

The fishing memory must appear word for word in the officer's personal journal from the beginning.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Fourteen Cedar Street. Not far from here, actually.|
|Identity|Who do you live with?|My partner. We've been together for six years.|
|Identity|What do you do for a living?|Electrical work. Mostly houses and small businesses.|
|Identity|Why are you here?|My approval expires next month. Thought I'd get this out of the way.|
|Memory|Where did you grow up?|South District. My parents still live there.|
|Memory|Describe your first day at work.|Spent most of it looking for tools I'd never heard of.|
|Memory|Have you ever encountered an android?|Not that I know of. Bit hard to tell, isn't it?|
|History|Where did you study?|South District Public School. Then I trained as an electrician.|
|History|What was your previous occupation?|Worked as an apprentice for a few years.|
|History|Where did you live previously?|With my parents. Saved up enough to move out eventually.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived there?|Since 2015.|
|Employment|When did you join the company?|2018. Been there ever since.|
|Employment|Do you enjoy your work?|Most days. Depends on whose wiring I'm fixing.|
|Screening Certificate|When were you last screened?|Eleven months ago. Time flies, doesn't it?|

### Confrontation bank

Daniel has no genuine contradictions.

|Selected information|Daniel's response|
|---|---|
|Employment testimony + employment record|Yep. Seven or eight years now. Lost count.|
|Residence testimony + HRA address|That's correct.|
|Previous screening testimony + certificate|That's the one. Went through all this last year too.|
|Screening expiration + reason for attending|Didn't want to leave it until the last minute.|
|Apprenticeship + current occupation|My old supervisor taught me everything I know.|
|Current address + partner testimony|She moved in with me a few years after I bought the place.|
|Recognition of officer + previous certificate|That's when I remember meeting you. Maybe I've got the wrong person.|
|Previous officer number + recognition testimony|Same face, different number. That's all I remember.|
|First-day memory + occupation|Everyone has to start somewhere, right?|

The last two recognition-related confrontations only become available if the special dialogue has been discovered. They shouldn't reveal new plot-critical information.

### Irrelevant confrontation responses

- “I'm not sure what you're getting at.”
- “Sorry, is something wrong?”
- “I don't really see how those are related.”

### Verdict reactions

APPROVED

Friendly relief

“Cheers, officer. See you next year, I suppose.”

TERMINATED

Confused, increasingly afraid

“Wait, what? You approved me before. What's changed?”

That termination reaction is particularly fitting for his role in the story.

### Visual direction

- Korean-descended; use the final approved Daniel Park artwork.
- Short, slightly untidy dark brown hair.
- Light stubble, ordinary facial features, slightly prominent nose.
- Faded casual green jacket and plain shirt.
- Relaxed posture and an approachable expression.

Required sprites: Neutral, surprised, uncomfortable, relieved, afraid, blink, entrance and departure.

**Design assessment:** Daniel should be an entirely ordinary person. His appearance, records and behaviour shouldn't be suspicious. The unsettling element is that he knows something about the officer that he shouldn't.

---

## Subject 07 — Adrian Voss

Unaware android

Medium–Hard

62 years old (claimed)

**Occupation:** Administrative officer at the Department of Human Recognition.

### Personality

Adrian is elderly, courteous and professional. He respects the institution and genuinely believes in its purpose.

Unlike Elias, his inconsistencies aren't deliberate lies. He sincerely remembers a life that his records don't fully support.

The player should initially trust him because he's a government official. That trust is exactly what we want to challenge.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 62, 8 Westbury Avenue, administrative officer|
|Government Employee ID|Department of Human Recognition, active employee|
|Government Service Record|Employment documented since 2014|
|Medical Record|Previous examination; no recorded history of fractures|

All four documents are authentic government-issued records.

### Introduction

**Officer:** Introduce yourself.

**Adrian:** Adrian Voss, sixty-two. I've worked for the Department of Human Recognition for twenty-three years.

**Adrian:** I understand the importance of your work, officer. Please, take your time. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Eight Westbury Avenue.|
|Identity|Who do you live with?|My wife. Our children moved out years ago.|
|Identity|What do you do for a living?|Government administration. Personnel records, mostly.|
|Identity|Why are you here?|Government employees aren't exempt from screening. Nor should we be.|
|Memory|Where did you grow up?|North District. My father owned a small shop there.|
|Memory|Describe your first day at work.|I remember being quite nervous. Though I couldn't tell you much about it now.|
|Memory|Have you ever encountered an android?|I deal with their records occasionally. Never met one knowingly.|
|History|Where did you study?|North District Public School.|
|History|What was your previous occupation?|I worked in another government department before transferring here.|
|History|Where did you live previously?|A little house near the city centre. The street name escapes me.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived there?|Nearly eighteen years.|
|Employee ID|What are your responsibilities?|Maintaining employee records and processing administrative requests.|
|Service Record|When did you begin working here?|Twenty-three years ago. In 2003, I believe.|
|Service Record|Do you remember your transfer?|Vaguely. It was a long time ago.|
|Medical Record|Have you ever broken a bone?|My left arm, when I was a boy. Fell out of a tree.|
|Medical Record|Do you have any concerns about your memory?|Nothing unusual for a man my age, I suppose.|
|HRA|When did your father pass away?|Many years ago. I remember the funeral, but… I couldn't tell you where he's buried.|

### Confrontation bank

### Significant discrepancies

|Selected information|Adrian's response|Expression|
|---|---|---|
|Claimed 23 years of service + 12 documented years|Triggers special dialogue below.|Confused|
|Claimed 2003 commencement + service record 2014|They may have lost some of the earlier records during a transfer. I can't say for certain.|Confused|
|Childhood fracture + medical record|Perhaps it was the other arm. It was nearly fifty years ago, officer.|Uneasy|
|First-day memory + uncertain transfer history|I remember being there. It's the details I struggle with.|Confused|

The employment discrepancy is the primary investigative lead. The other two are intentionally weak and should not automatically establish his identity.

### Special confrontation dialogue

**Adrian:** I understand. But these are government-issued records, officer. Surely you trust those.

**Officer:** That doesn't explain the inconsistencies.

**Adrian:** No… I suppose it doesn't.

_Brief pause._

**Adrian:** It's strange. I remember these things happening. I just can't remember much about them.

That last line is important. Adrian's experience quietly mirrors the protagonist's own.

### Consistent and interesting confrontations

|Selected information|Adrian's response|
|---|---|
|Occupation + government employee ID|Yes. We're colleagues, in a sense.|
|Residence testimony + HRA address|That's correct.|
|Memory concern + age|Getting older isn't particularly enjoyable, officer.|
|Government employment + support for screening|We cannot expect citizens to follow rules that we refuse to follow ourselves.|
|Government service + previous occupation|I've spent most of my working life in government offices.|
|Employee ID + service record|Both were issued by the department. I'd be surprised if there was an error.|
|Father's funeral + childhood testimony|Funny how you remember someone's face, but forget all the little things.|

### Irrelevant confrontation responses

- “I'm sorry, I don't quite understand.”
- “Could you explain the connection?”
- “Of course. You're simply doing your job.”

### Verdict reactions

APPROVED

Grateful, professional

“Thank you, officer. I appreciate your diligence.”

TERMINATED

Confused and frightened

“There must be some misunderstanding. I work for the department. Please, check my records again.”

### Visual direction

- Mostly bald crown with sparse hair on top and fuller grey hair at the sides; visibly aged face.
- Large, old-fashioned prescription glasses.
- Slightly stooped posture and narrow shoulders.
- Worn charcoal suit, muted tie and government employee badge.
- A gentle, professional resting expression.

Required sprites: Neutral, blink, confused, uneasy, relieved, afraid, entrance and departure.

**Design assessment:** Adrian is essentially Nora's situation from an entirely different perspective. He trusts the same institution that created him, and he may be condemned by it without ever understanding why.

---

## Subject 08 — Clara Bennett

Self-aware android

Hard

32 years old (claimed)

**Occupation:** Receptionist at Belmont Hotel.

### Personality

Clara is friendly, sociable and accustomed to dealing with strangers. Her job has made her particularly good at maintaining a pleasant expression in uncomfortable situations.

She's aware of her artificial identity and has carefully studied her fabricated history. Unfortunately, some of her invented memories don't fit together.

Unlike the previous few encounters, Clara has no connection to the main storyline. This is a proper detective-work case where the player must use their five questions wisely.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 32, 7 Linden Court, hotel receptionist|
|Family Record|Younger brother, Oliver Bennett, age 22|
|Employment Record|Joined North Branch in 2018; transferred to Central Branch in 2022|
|Residence Record|Residing at 7 Linden Court since 2022|

Every document is internally consistent. The contradictions only emerge through questioning.

### Introduction

**Officer:** Introduce yourself.

**Clara:** Clara Bennett, thirty-two. I work as a receptionist at the Belmont Hotel. I live with my younger brother.

**Clara:** Is there anything else you need? Oh, right. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Seven Linden Court.|
|Identity|Who do you live with?|My younger brother, Oliver.|
|Identity|What do you do for a living?|I'm a hotel receptionist. Bookings, guests, complaints. A bit of everything.|
|Identity|Why are you here?|Just renewing my approval. My manager reminded me earlier this week.|
|Memory|Where did you grow up?|North District. My brother Oliver used to walk me to school every morning. I was six when I started going.|
|Memory|Describe your first day at work.|I remember being terrified. The Central Branch was so busy. I've worked there ever since.|
|Memory|Have you ever encountered an android?|With the number of guests we get, probably. I wouldn't know, though.|
|History|Where did you study?|North District Public School.|
|History|What was your previous occupation?|I worked at a bakery before joining the hotel.|
|History|Where did you live previously?|A small apartment in North District.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|How long have you lived at this address?|Since 2022.|
|Family Record|Tell me about your brother.|Oliver? He's twenty-two. Still figuring out what he wants to do with his life.|
|Family Record|Are you close to your brother?|Very. We look after each other.|
|Employment|When did you join the hotel?|In 2018.|
|Employment|What do you remember about working at the North Branch?|Not much, honestly. I was only there for a few weeks.|
|Employment|Why did you transfer branches?|The Central Branch offered me better hours.|
|Residence|Why did you move here?|It was closer to work. Made things easier for both of us.|

### Confrontation bank

### Significant contradictions

|Selected information|Clara's response|Expression|
|---|---|---|
|Childhood memory involving Oliver + Oliver's age|Oh… my father. I meant my father. Sorry, I don't know why I said Oliver.|Uneasy|
|First day at Central Branch + North Branch commencement|I must be mixing up my first day at the company with my first day at that branch.|Uneasy|
|Only worked at North Branch for weeks + four years of employment there|Four years? Right. Of course. I haven't had to think about those days in a while.|Uneasy|
|First-day testimony + North Branch testimony|I'm sorry. I seem to have mixed up those memories.|Uneasy|
|Childhood testimony + correction about her father|It was my father. I'm sure of it now.|Defensive|

### Consistent and interesting confrontations

|Selected information|Clara's response|
|---|---|
|Residence testimony + residence record|Yes, that's right.|
|Employment commencement testimony + employment record|Eight years already. Doesn't feel that long.|
|Brother's testimony + family record|That's Oliver. He's ten years younger than me.|
|Branch transfer + residence commencement|I moved shortly after transferring. The commute was getting ridiculous.|
|Bakery employment + receptionist job|Both involved dealing with customers. The hotel just pays better.|
|Brother relationship + shared residence|Neither of us likes coming home to an empty apartment.|
|Hotel guests + android encounter testimony|I wouldn't ask a guest whether they're human. That's not my job.|
|Reason for screening + employment record|Hard to keep a job without a valid approval these days.|

### Irrelevant confrontation responses

- “I'm sorry, I don't see the connection.”
- “Is there something you'd like me to explain?”
- “I believe I've already told you everything I know.”

### Verdict reactions

APPROVED

Restrained relief

“Thank you, officer. Have a lovely evening.”

TERMINATED

Desperate, composure breaking

“Please. I have a life here. I'm not hurting anybody.”

### Visual direction

- Woman of South Asian and European heritage.
- Fuller, rounder face and broader build.
- Shoulder-length dark hair, neatly brushed.
- Muted burgundy cardigan and cream blouse.
- Professional, practiced smile rather than a genuinely cheerful expression.

Required sprites: Neutral, blink, uneasy, defensive, relieved, desperate, entrance and departure.

### Design assessment

Clara is probably our most mechanically satisfying case so far.

Elias's contradiction can be discovered through documents alone. Clara requires the player to actively choose relevant questions and pay attention to her answers. There are multiple discovery paths, but none should be highlighted automatically.

---

## Subject 09 — Simon Crowe

Human

Medium–Hard

39 years old

**Occupation:** Independent blogger and self-proclaimed journalist.

### Personality

Simon is eccentric, restless, argumentative and intensely suspicious of government institutions.

Unlike Walter, who mocks authority for his own amusement, Simon genuinely wants answers. Some of his observations are disturbingly reasonable, while others are completely ridiculous.

He should be interesting enough that the player regrets having only five questions.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 39, no registered address, independent journalist|
|Printed Blog Entry|Submitted as proof of occupation|

### Blog entry

THE UNFILTERED TRUTH — ENTRY 047

**They want you asking the wrong questions.**

By Simon Crowe

We are told that androids threaten national security. What incident? Where did it happen? Has anyone actually seen the evidence?

A friend of mine disappeared after a routine screening. Perfectly normal man. Or maybe he wasn't.

That's the wonderful thing about this system. Nobody has to explain anything.

Also, has anyone noticed that the public clocks are always three minutes behind? I'm looking into that.

### Introduction

**Officer:** Introduce yourself.

**Simon:** Simon Crowe. Independent journalist. Although the government prefers the term unemployed.

**Officer:** Your place of residence?

**Simon:** I'd rather not advertise that.

_He looks around the room._

**Simon:** So this is where they decide whether people exist. Lovely. I am real. Whatever that means nowadays.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Somewhere with a roof. That's all you need to know.|
|Identity|Who do you live with?|Nobody. People tend to find me exhausting.|
|Identity|What do you do for a living?|I write about things the newspapers conveniently forget to mention.|
|Identity|Why are you here?|Because apparently buying groceries requires proof that I exist now.|
|Memory|Where did you grow up?|East District. I remember when nobody needed permission to be human.|
|Memory|Describe your first day at work.|Published an article about corruption at the local council. Got seventeen readers. One of them was my mother.|
|Memory|Have you ever encountered an android?|How would I know? Have you ever seen one that actually looked like a machine?|
|History|Where did you study?|North District Public School. Never went to university.|
|History|What was your previous occupation?|Worked for a local newspaper. They told me I wasn't a good fit.|
|History|Where did you live previously?|A registered apartment. Then I decided the government knew enough about me.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|Why is your address missing?|Because I prefer knowing where I live without everyone else knowing too.|
|HRA|How do you support yourself?|Freelance articles, donations, occasional odd jobs. Not very successfully, admittedly.|
|Blog|What happened to your friend?|Triggers special dialogue.|
|Blog|What do you know about the incident?|As much as you do, probably. Except I'm willing to admit I know nothing.|
|Blog|Do you believe androids exist?|Maybe. But believing they exist and believing everything the government says about them are two very different things.|
|Blog|Why are you investigating the clocks?|Three minutes. Every single one. You think that's a coincidence?|
|Blog|Has anyone tried to silence you?|My landlord threatened to evict me once. Not sure if he was part of the conspiracy, though.|

### Special dialogue

Triggered by asking about his missing friend.

**Officer:** What happened to your friend?

**Simon:** He went in for his screening. Never came home. His family never got an explanation.

**Officer:** He may have been an android.

**Simon:** And how would you know? How would anyone know?

**Officer:** That's what we're trained to determine.

**Simon:** Right. And who determined that you're human? Have you ever been screened yourself?

**Officer:** We're assessing you, not me. I am real.

_Simon looks annoyed._

**Simon:** Tsk. That's what everyone says, officer. That's what everyone says.

_Brief silence. Normal investigation resumes._

This is the exchange from our trailer. By this point, players who discovered Daniel's memories and Adrian's inconsistencies should find it particularly uncomfortable.

### Confrontation bank

|Selected information|Simon's response|
|---|---|
|Unregistered address + residence testimony|Yes, it's deliberate. Being difficult to find doesn't make me a machine.|
|Journalist occupation + blog entry|You're holding my work. What more do you want, a press badge?|
|Previous newspaper employment + independent journalism|They wanted stories that wouldn't upset anyone. I wasn't very good at those.|
|Missing documentation + distrust of government|The less information I give them, the less information they can use against me.|
|Classified incident + doubts about androids|I'm not saying nothing happened. I'm saying nobody's shown us what happened.|
|Missing friend + support for government screening|Would you accept that explanation if it were someone you loved?|
|Clock theory + investigative journalism|You laugh now. They laughed at my council article too.|
|Living alone + lack of registered address|I like my privacy. Apparently that's suspicious nowadays.|
|Financial struggles + blogging occupation|Believe me, officer, if I were doing this for money, I'd have chosen something else.|
|Previous screening testimony + missing friend|I came because refusing would've given them an excuse.|

Simon has no genuine contradiction proving him artificial. His evasiveness is deliberate, but his intentions are human.

### Irrelevant confrontation responses

- “Interesting. Completely irrelevant, but interesting.”
- “Is this what passes for an investigation?”
- “You're starting to sound like one of my readers.”
- “What exactly are you trying to prove here?”

### Verdict reactions

APPROVED

Amused, dismissive

“Huh. Guess I'll have something to write about tonight.”

TERMINATED

Resigned, bitter

“You're not even going to explain why, are you? Of course not.”

### Visual direction

- Thin, lanky build with restless, slightly hunched posture.
- Messy reddish-brown hair with a receding hairline.
- Patchy beard, prominent forehead and expressive eyebrows.
- Round, thick-framed glasses.
- Old charcoal jacket over a faded mustard shirt.
- Suspicious, inquisitive resting expression.

Required sprites: Neutral, blink, amused, suspicious, confrontational, resigned, entrance and departure.

**Design assessment:** The important distinction is that Simon isn't secretly right about everything. He asks legitimate questions alongside absurd ones. The player must decide which of his ideas are worth taking seriously.

**Character distinction:** Walter laughs at authority; Simon wants to dismantle its arguments.

---

## Subject 10 — Rajiv Sharma

Self-aware android

Indeterminate

41 years old (claimed)

**Occupation:** Grocery store manager.

### Personality

Rajiv is pleasant, slightly bored and entirely unremarkable. He has a stable job, a wife, two children and a normal life.

He knows he's an android, but unlike Elias and Clara, he's exceptionally good at maintaining his identity. There are no detectable contradictions in his history.

His case deliberately challenges the player's confidence in the screening system.

### Documents

|Document|Important information|
|---|---|
|HRA Form|Age 41, 23 Maple Road, grocery store manager|
|Employment Record|Employed since 2013, promoted to manager in 2019, Mill Street Grocery|
|Residence Record|Residing at 23 Maple Road since 2016|

All three documents are authentic and consistent.

### Introduction

**Officer:** Introduce yourself.

**Rajiv:** Rajiv Sharma. Forty-one. I manage a grocery store on Mill Street. Married, two kids. I am real.

### Generic questions

|Category|Question|Response|
|---|---|---|
|Identity|Where do you live?|Twenty-three Maple Road.|
|Identity|Who do you live with?|My wife and our two children.|
|Identity|What do you do for a living?|I manage a grocery store. Nothing particularly exciting.|
|Identity|Why are you here?|Routine screening. Took the afternoon off for it.|
|Memory|Where did you grow up?|West District. Used to play football with the neighbours' kids.|
|Memory|Describe your first day at work.|Someone dropped an entire box of eggs. That was fun to clean up.|
|Memory|Have you ever encountered an android?|Not that I know of. I don't really think about it much.|
|History|Where did you study?|Westfield Academy. Wasn't much of a student, honestly.|
|History|What was your previous occupation?|Worked at the same store as a cashier before becoming manager.|
|History|Where did you live previously?|A rented flat. My wife and I bought our house in 2016.|

### Document-specific questions

|Document|Question|Response|
|---|---|---|
|HRA|Tell me about your children.|Both adopted. My wife and I tried for years, but things didn't work out. Wouldn't change a thing, though.|
|HRA|How long have you been married?|Twelve years now.|
|Employment|When did you join the store?|In 2013.|
|Employment|When were you promoted?|2019. More responsibility, not nearly enough extra pay.|
|Employment|Do you enjoy your work?|It's alright. Pays the bills.|
|Residence|When did you move?|In 2016. We wanted somewhere with a garden.|

That adoption dialogue is our previously agreed subtle piece of lore, not an identifying clue.

### Confrontation bank

|Selected information|Rajiv's response|
|---|---|
|Employment testimony + employment record|Yep. Started behind the till in 2013.|
|Promotion testimony + employment record|That's right. Been managing the place ever since.|
|Residence testimony + residence record|Correct.|
|Previous residence + residence commencement|We saved for quite a while before buying that house.|
|Cashier employment + manager role|Someone had to take over when the old manager retired.|
|First-day memory + grocery store employment|Worst part was the smell. Took ages to get rid of it.|
|Family testimony + residence record|It's a nice neighbourhood. The kids like it there.|
|Adoption testimony + family testimony|They're my children, officer. That's all that matters to me.|
|Reason for screening + employment testimony|My assistant's looking after the shop until I get back.|

### Irrelevant confrontation responses

- “I'm not following.”
- “What about it?”
- “I'm sorry, is there a problem?”

### Verdict reactions

APPROVED

Casual

“Thanks, officer. Enjoy the rest of your day.”

TERMINATED

Genuinely shocked

“Wait, seriously? On what grounds?”

### Visual direction

- Slightly overweight, ordinary middle-aged man.
- Indian appearance and warm brown complexion; use the final approved Rajiv Sharma artwork.
- Thick moustache and rounded facial features.
- Plain muted blue knitted sweater over a collared shirt.
- Relaxed posture and a mildly bored resting expression.

Required sprites: Neutral, blink, relieved, shocked, entrance and departure.

### Design assessment

**Rajiv is not a puzzle the player can solve.**

If the player approves him, they have made a reasonable decision based on all available evidence. Our end-of-shift statistics should reveal his true identity without implying that the player overlooked a clue.

That distinction reinforces the entire point of the game: the verification system is fundamentally limited.

---

## Subject 11 — Commissioner Arthur Hayes

_The final subject._

58 years old · Commissioner of the HRA

True identity **Human**

Difficulty Easy

Documents 6

Personality Authoritative, composed, impatient

Narrative importance Critical

Unlike previous subjects, the mystery here is not whether **he** is human.

It's whether **you** are.

Hayes doesn't enter the room intending to expose anything. He's simply in the building doing administrative work and decides to renew his expiring human recognition certificate. Three classified documents accidentally end up among his screening records.

### 1. Introduction

**Officer:** "Introduce yourself."

**Hayes:** "Arthur Hayes. Commissioner of the Human Recognition Authority. I assume you're familiar with our procedures. Let's not make this any longer than necessary. I am real."

He doesn't smile. He expects competence, not special treatment.

### 2. Documents

|Document|Information|
|---|---|
|HRA General Information|Arthur Hayes, 58, residing at 18 Wellington Avenue|
|Government ID|Confirms his identity and position|
|Service Record|Entered government service in 1995; appointed HRA Commissioner in 2018|
|Project Continuity Directive|Classified government android deployment programme|
|Active Handler Assignments|List of deployed units and their human handlers|
|Consolidated Personnel Observation Reports|Five monitored officers, including HR-012 among the other units|

The first three documents are completely consistent. The last three are the classified records we already authored in the GDD.

### 3. Direct question bank

### Identity

|Question|Response|
|---|---|
|What is your current address?|"18 Wellington Avenue."|
|What is your occupation?|"Commissioner. I oversee the authority you work for."|
|Why are you here?|"My recognition expires shortly. I happened to be in the building."|
|Are you exempt from screening?|"Nobody is exempt, officer."|

### Memory

|Question|Response|
|---|---|
|What did you do this morning?|"Attended two meetings and reviewed departmental reports."|
|Describe your childhood.|"Unremarkable. My father was a civil servant. I suppose I followed his example."|
|Have you encountered an android?|"More than I care to remember."|

### History

|Question|Response|
|---|---|
|When did you enter government service?|"1995."|
|When did you become Commissioner?|"2018."|
|What happened during the classified incident?|"That information is restricted. I suggest you focus on your duties."|

That last response should be stern but shouldn't trigger the ending.

### 4. Contextual questions

|Document|Question|Response|
|---|---|---|
|HRA form|How long have you lived at this address?|"Nearly twenty years."|
|Government ID|What are your responsibilities?|"Overseeing screening operations and maintaining public security."|
|Service record|Why did you join the government?|"I believed public service was important. I still do."|
|Project Continuity|What is Project Continuity?|**Triggers hidden ending.**|

The final question is free, including at zero remaining supplementary inquiries.

### 5. Custom confrontations

|Evidence combination|Response|
|---|---|
|His occupation × Government ID|"Yes. That is my identification."|
|Service record × Date of appointment|"I believe the dates are quite clear."|
|His position × Mandatory screening|"The authority is subject to its own regulations."|
|His encounter with androids × His occupation|"It comes with the position, officer."|
|Irrelevant evidence|"Is there a discrepancy you would like to explain?"|

The classified documents remain readable, but the special contextual question is the only ending trigger. No additional puzzle system or forced confrontation.

### 6. The revelation

The beautiful thing about our three classified documents is that each reveals a different part of the truth.

CLASSIFIED — INTERNAL ACCESS ONLY

**PROJECT CONTINUITY**

Artificial personnel are to be deployed within government institutions.

Personnel must remain unaware of their artificial origins. Fabricated childhood memories, family histories and personal relationships are to establish a stable human identity.

Personnel who become aware of their origins must be withdrawn from service immediately.

RESTRICTED PERSONNEL REGISTER

**Active handler assignments**

|Unit|Handler|Cover identity|
|---|---|---|
|HR-004|Thomas Reed|Brother|
|HR-009|Margaret Shaw|Mother|
|HR-012|Elizabeth|Spouse|
|HR-018|Robert Mills|Colleague|
|HR-021|Catherine Wells|Spouse|

**Consolidated personnel observation report:** The full five-unit report below supersedes the single HR-012 preview. The directive and active handler register above are abbreviated narrative references; use the full approved canon record text at runtime.

The player can now connect the journal entries, Elizabeth, Daniel's recognition of the officer, the different ID number and the fishing memory.

We never need to explicitly explain the twist through dialogue.

### 7. The final exchange

**Officer:** "Commissioner, what is Project Continuity?"

**Hayes:** "Where did you get that?"

**Officer:** "It was among your documents."

_His expression changes._

**Hayes:** "You weren't supposed to see that."

_A brief silence._

**Hayes:** "Give me the documents."

**Officer:** "Sir, I—"

**Hayes:** "Now."

He stands.

The chair scrapes against the floor. The room's ambient sound cuts out.

Two seconds of silence.

**I am real.**

Your claim is under review.

Credits.

No guards. No explanation. No confirmation of what happens afterward.

### 8. Alternative ending

If the player doesn't enquire about Project Continuity:

- **Approved:** "Good. Carry on, officer."
- **Terminated:** "Officer. I strongly suggest you reconsider what you've just done."

Hayes leaves, and the shift concludes normally. The stamp remains irreversible.

The post-credits statistics screen covers completed verdicts only, without revealing the protagonist's identity.

### 9. Visual direction

- Older man with neatly combed grey hair.
- Formal charcoal-grey suit and institutional insignia.
- Deep facial lines and a naturally stern resting expression.
- Upright posture, hands resting neatly on the desk.
- Not cartoonishly sinister. He should look like a career bureaucrat rather than a villain.

Required expressions: neutral, blink, impatient, alarmed, stern, alongside entrance, departure and a standing sprite for the finale.

### 10. Consolidated personnel observation report

The consolidated personnel observation report contains multiple monitored officers. HR-012 is among the other entries, without special highlighting.

CLASSIFIED — INTERNAL ACCESS ONLY

### Project Continuity

**Routine Personnel Observation Reports**

**HR-004 — Thomas Reed (Brother)**

STATUS: STABLE

Subject has adjusted well to civilian life outside working hours. Recently expressed interest in purchasing a vehicle. No inconsistencies detected in implanted family memories.

Recommendation: Continue deployment.

**HR-009 — Margaret Shaw (Mother)**

STATUS: UNDER OBSERVATION

Subject has repeatedly questioned the absence of childhood photographs. Handler has provided supporting materials. No further intervention required at present.

Recommendation: Increase observation frequency.

**HR-012 — Elizabeth (Spouse)**

STATUS: STABLE

During our conversation on Thursday, the subject recalled the following implanted childhood memory:

"I hated fishing, but I went because it made him happy."

Subject continues to express hostility towards unauthorized artificial personnel.

Previous designation: HR-007.

Following the previous memory reset, the subject's implanted personal history was successfully restored.

Recommendation: Continue deployment.

**HR-018 — Robert Mills (Colleague)**

STATUS: WITHDRAWN

Subject began questioning memories of previous employment after encountering a former colleague.

Identity awareness suspected. Subject withdrawn from active duty.

Recommendation: Pending reassignment.

**HR-021 — Catherine Wells (Spouse)**

STATUS: STABLE

Subject recently requested annual leave to celebrate their wedding anniversary. Emotional attachment to the assigned handler remains strong.

Handler reports no unusual behaviour.

Recommendation: Continue deployment.

UNAUTHORIZED ACCESS CONSTITUTES A SECURITY BREACH.

This also adds some unsettling implications:

- **HR-009** shows that implanted memories aren't flawless.
- **HR-018** establishes what might happen to our protagonist after the ending.
- **HR-021** establishes that fabricated marriages aren't unique to our officer.

Most importantly, the player has to recognize their own designation, wife and memories among seemingly unrelated reports. The game doesn't announce the revelation.
