# PH04-A03 — Narrative Coverage Manifest

Authoritative baseline: `docs/canon/I_am_real_Living_Game_Design_Document_v1.8.docx` + `docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md`.
Cases 01–02 (`mara`, `elias`) are active in `CAMPAIGN_CASES` and verified via both `tests/logic/run.mjs` and `tests/visual/run-ph04-a02.mjs`.
Cases 03–11 are authored and verified deterministically via `ALL_CANONICAL_CASES` in `tests/logic/catalogue-coverage.test.ts`; visual activation awaits PH05/PH06.

## Mara Ellis (`mara`)

- **Active status:** Active in `CAMPAIGN_CASES` (visually playable)
- **Counts:** 1 intro (2 lines), 10 generic, 4 contextual, 12 authored confrontations, 3 fallbacks, 2 verdict reactions

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `mara.intro` | [officer] Introduce yourself. / [mara] My name is Mara Ellis. I'm 43, I live on Ashford Street, and I've worked as a nurse at Central Hospital since 2016. I am real. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [mara] 24 Ashford Street. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [mara] My husband and daughter. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [mara] I'm a nurse in General Medicine. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [mara] Routine screening, apparently. Nobody told me much. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [mara] North District. Spent most of my life there. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [mara] Nearly fainted during a procedure. Not my proudest moment. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [mara] Not that I'm aware of. Have you? | Implemented | Pass (logic + browser) |
| Generic | `generic.history.education` | [officer] Where did you study? / [mara] North District Medical College. | Implemented | Pass (logic + browser) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [mara] I worked at a small private clinic. | Implemented | Pass (logic + browser) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live before your current residence? / [mara] With my parents, before I got married. | Implemented | Pass (logic + browser) |
| Contextual | `mara.ctx.hra_residence_duration` (`mara-hra`) | [officer] How long have you lived at this address? / [mara] About twelve years now. | Implemented | Pass (logic + browser) |
| Contextual | `mara.ctx.employment_permanent_year` (`mara-employment`) | [officer] When did you become a permanent employee? / [mara] In 2021. | Implemented | Pass (logic + browser) |
| Contextual | `mara.ctx.employment_responsibilities` (`mara-employment`) | [officer] What are your responsibilities? / [mara] Looking after patients, giving medication. Usual nursing work. | Implemented | Pass (logic + browser) |
| Contextual | `mara.ctx.contractor_previous` (`mara-contractor`) | [officer] Can you explain your previous contract? / [mara] I worked through an agency before the hospital hired me directly. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-employment.field.commencement::ev.mara.testimony.mara.testimony.intro` (`mara.conf.intro_vs_employment_start`) | [mara] That's when they hired me permanently. I was working there on a contract before that. It's in the registry. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-contractor.field.contractperiod::ev.mara-employment.field.commencement` (`mara.conf.employment_start_vs_contractor_period`) | [mara] Yes. My contract ended when they offered me a permanent position. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-contractor.field.contractperiod::ev.mara.testimony.mara.testimony.intro` (`mara.conf.intro_vs_contractor_period`) | [mara] That's right. I started there in 2016. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-hra.field.residence::ev.mara.testimony.mara.testimony.generic.identity.residence` (`mara.conf.residence_testimony_vs_hra`) | [mara] Yes, officer. That's my address. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-contractor.field.name::ev.mara-hra.field.name` (`mara.conf.registry_name_vs_hra_name`) | [mara] That's me. You can check the identification numbers. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-contractor.field.service::ev.mara.testimony.mara.testimony.generic.history.previous_occupation` (`mara.conf.clinic_vs_contractor_service`) | [mara] I left the clinic when the agency offered me work at the hospital. Better pay. Longer hours, unfortunately. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara.testimony.mara.testimony.ctx.hra_residence_duration::ev.mara.testimony.mara.testimony.generic.history.previous_residence` (`mara.conf.twelve_years_vs_parents_residence`) | [mara] We moved there after getting married. Is that important? | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara.testimony.mara.testimony.generic.identity.occupation::ev.mara.testimony.mara.testimony.generic.memory.first_day_work` (`mara.conf.first_day_fainting_vs_occupation`) | [mara] I'm a nurse, officer. That doesn't mean I was born knowing how to be one. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-employment.field.department::ev.mara.testimony.mara.testimony.ctx.employment_responsibilities` (`mara.conf.responsibilities_vs_department`) | [mara] Yes. You'd be surprised how much paperwork we have to deal with, too. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-employment.field.department::ev.mara.testimony.mara.testimony.generic.identity.occupation` (`mara.conf.job_vs_department`) | [mara] General Medicine. That’s where I work. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara.testimony.mara.testimony.ctx.hra_residence_duration::ev.mara.testimony.mara.testimony.generic.identity.household` (`mara.conf.residence_years_vs_family`) | [mara] We moved there together. What is this about? | Implemented | Pass (logic + browser) |
| Confrontation | `ev.mara-hra.field.occupation::ev.mara.testimony.mara.testimony.generic.history.education` (`mara.conf.college_vs_occupation`) | [mara] Yes, I trained as a nurse. | Implemented | Pass (logic + browser) |
| Verdict (Approved) | `mara.verdict.approved` | [mara] Finally. Thank you. | Implemented | Pass (logic + browser) |
| Verdict (Terminated) | `mara.verdict.terminated` | [mara] What? No. There must be a mistake. You have my records right there. | Implemented | Pass (logic + browser) |
| Fallbacks (3) | `mara.fallback` | I'm not sure what you're asking. \| What does one have to do with the other? \| Officer, I've been awake since five this morning. Could we please get on with this? | Implemented | Pass (logic) |

## Elias Ward (`elias`)

- **Active status:** Active in `CAMPAIGN_CASES` (visually playable)
- **Counts:** 1 intro (2 lines), 10 generic, 6 contextual, 17 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Catalogue "Claimed graduation + school closure" and "Claimed graduation + demolition" target the same municipal table cell (`ev.elias-municipal.row.1.status`: `"Closed 1998; demolished 2000"`). Mapped `generic.history.education` to the closure deflection and `elias.ctx.education_graduation` to the demolition discrepancy so both authored replies remain reachable without modifying `case-documents.json`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `elias.intro` | [officer] Introduce yourself. / [elias] Certainly. Elias Ward, 34 years old. I live on Birch Avenue and work as an accountant at Mercer Financial Services. I am real. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [elias] 18 Birch Avenue. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [elias] I live alone. I prefer the quiet. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [elias] Accounting. Mostly financial reports and audits. | Implemented | Pass (logic + browser) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [elias] To comply with the Human Recognition Act, naturally. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [elias] Eastbrook. Rather pleasant place, actually. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [elias] A considerable amount of paperwork. Not unlike this, I suppose. | Implemented | Pass (logic + browser) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [elias] Not knowingly, officer. | Implemented | Pass (logic + browser) |
| Generic | `generic.history.education` | [officer] Where did you study? / [elias] Eastbrook Secondary. I graduated in 2010. | Implemented | Pass (logic + browser) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [elias] Freelance bookkeeping. Nothing particularly interesting. | Implemented | Pass (logic + browser) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live before your current residence? / [elias] A rented apartment near the city centre. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.hra_residence_duration` (`elias-hra`) | [officer] How long have you lived at this address? / [elias] Since 2022. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.education_graduation` (`elias-education`) | [officer] When did you graduate? / [elias] 2010, if I remember correctly. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.education_describe` (`elias-education`) | [officer] Describe your school. / [elias] An old brick building. There was a courtyard where we spent our lunch breaks. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.municipal_last_visit` (`elias-municipal`) | [officer] When did you last visit your school? / [elias] At graduation. I haven't returned since. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.employment_joined` (`elias-employment`) | [officer] When did you join the company? / [elias] In 2022. | Implemented | Pass (logic + browser) |
| Contextual | `elias.ctx.employment_enjoy` (`elias-employment`) | [officer] Do you enjoy your work? / [elias] Numbers are predictable. People, considerably less so. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-education.field.graduation::ev.elias-municipal.row.1.status` (`elias.conf.cert_graduation_vs_registry_status`) | [elias] That's peculiar. Perhaps there's an error in the records. I can hardly be held responsible for that, officer. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-education.field.institution::ev.elias-municipal.row.1.status` (`elias.conf.cert_institution_vs_registry_status`) | [elias] That's peculiar. Perhaps there's an error in the records. I can hardly be held responsible for that, officer. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-municipal.row.1.status::ev.elias.testimony.elias.testimony.ctx.education_describe` (`elias.conf.school_memory_vs_registry_status`) | [elias] I remember the building quite clearly. I… perhaps I'm mistaken about the dates. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-municipal.row.1.institution::ev.elias.testimony.elias.testimony.ctx.education_describe` (`elias.conf.school_memory_vs_registry_institution`) | [elias] I remember the building quite clearly. I… perhaps I'm mistaken about the dates. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-municipal.row.1.status::ev.elias.testimony.elias.testimony.generic.history.education` (`elias.conf.claimed_graduation_vs_closure`) | [elias] Perhaps I'm remembering the name incorrectly. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-municipal.row.1.status::ev.elias.testimony.elias.testimony.ctx.education_graduation` (`elias.conf.ctx_graduation_vs_demolition`) | [elias] I don't have an explanation for that, officer. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-municipal.row.1.status::ev.elias.testimony.elias.testimony.ctx.municipal_last_visit` (`elias.conf.last_visit_vs_demolition`) | [elias] Are you suggesting I've been remembering a building that didn't exist? That's… rather difficult to believe. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-education.field.institution::ev.elias.testimony.elias.testimony.conf.claimed_graduation_vs_closure` (`elias.conf.school_uncertainty_vs_certificate`) | [elias] Yes, I see that. I'm afraid I don't know what else to tell you. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-employment.field.commencement::ev.elias.testimony.elias.testimony.ctx.employment_joined` (`elias.conf.employment_testimony_vs_record`) | [elias] Correct. I've been there since 2022. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-hra.field.residence::ev.elias.testimony.elias.testimony.generic.identity.residence` (`elias.conf.residence_testimony_vs_hra`) | [elias] Yes. That's correct. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-employment.field.commencement::ev.elias.testimony.elias.testimony.ctx.hra_residence_duration` (`elias.conf.employment_start_vs_residence_start`) | [elias] I moved closer to the office when I accepted the job. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-hra.field.occupation::ev.elias.testimony.elias.testimony.generic.history.previous_occupation` (`elias.conf.previous_bookkeeping_vs_occupation`) | [elias] A fairly natural career progression, wouldn't you agree? | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias.testimony.elias.testimony.ctx.employment_enjoy::ev.elias.testimony.elias.testimony.generic.identity.household` (`elias.conf.living_alone_vs_enjoy_work`) | [elias] I enjoy my own company. I wouldn't consider that a crime. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-education.field.graduation::ev.elias.testimony.elias.testimony.generic.history.education` (`elias.conf.graduation_testimony_vs_certificate`) | [elias] Yes, officer. That's what I remember. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias.testimony.elias.testimony.ctx.employment_enjoy::ev.elias.testimony.elias.testimony.generic.identity.occupation` (`elias.conf.occupation_vs_enjoy_work`) | [elias] It's honest work. I earn my living just like anybody else. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias.testimony.elias.testimony.ctx.hra_residence_duration::ev.elias.testimony.elias.testimony.generic.identity.residence` (`elias.conf.claimed_address_vs_duration`) | [elias] As I said, since 2022. | Implemented | Pass (logic + browser) |
| Confrontation | `ev.elias-employment.field.commencement::ev.elias.testimony.elias.testimony.generic.history.previous_occupation` (`elias.conf.previous_freelance_vs_employment`) | [elias] I took a permanent position in 2022. | Implemented | Pass (logic + browser) |
| Verdict (Approved) | `elias.verdict.approved` | [elias] Thank you, officer. I appreciate your discretion. | Implemented | Pass (logic + browser) |
| Verdict (Terminated) | `elias.verdict.terminated` | [elias] You're making a mistake, officer. I have done nothing wrong. | Implemented | Pass (logic + browser) |
| Fallbacks (3) | `elias.fallback` | I'm afraid I don't follow. \| Could you explain how those are related? \| I believe we're getting sidetracked, officer. | Implemented | Pass (logic) |

## Walter Finch (`walter`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 5 contextual, 11 authored confrontations, 4 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Catalogue expressions `Somber` and `Serious` mapped to the locked `CharacterExpression` `annoyed`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `walter.intro` | [officer] Introduce yourself. / [walter] Walter Finch. Fifty-seven. Currently between mansions. Never been in trouble with the law, either. Fine upstanding citizen, me. / [walter] Oh, right. I am real. Happy now? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [walter] Wherever it isn't raining. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [walter] The rats. Decent company, actually. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [walter] Survive. You hiring? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [walter] Your lovely colleagues dragged me off a bench. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [walter] South District. Before they covered the whole place in concrete. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [walter] Broke a pipe. Flooded an entire basement. Brilliant start. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [walter] How would I know? You could be one for all I know. / [officer] We're assessing you, not me. / [walter] Convenient, isn’t it? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [walter] South District Public School. Hated every bloody minute. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [walter] Maintenance. Fixed things people couldn't be bothered to fix themselves. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [walter] Had a flat once. Had a wife, too. Things happen. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `walter.ctx.hra_homeless` (`walter-hra`) | [officer] How long have you been homeless? / [walter] Four years. Five, maybe. Stopped counting. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `walter.ctx.offence_arrested` (`walter-offence`) | [officer] Have you ever been arrested? / [walter] Absolutely not. Model citizen. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `walter.ctx.offence_2018` (`walter-offence`) | [officer] Where were you in 2018? / [walter] Working. Same as everyone else. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `walter.ctx.medical_broken_bone` (`walter-medical`) | [officer] Have you ever broken a bone? / [walter] Left arm. Fell off my brother's bicycle when I was a kid. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `walter.ctx.medical_accident` (`walter-medical`) | [officer] Do you remember the accident? / [walter] My brother dared me to ride downhill without brakes. Mum nearly killed us both. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-offence.field.offence::ev.walter.testimony.walter.testimony.intro` (`walter.conf.intro_vs_offence`) | [walter] Fine. I stole some food. Did six months for it. You catching criminals now, or machines? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-offence.field.conviction::ev.walter.testimony.walter.testimony.ctx.offence_arrested` (`walter.conf.arrest_denial_vs_offence`) | [walter] Alright, alright. You got me. I'm a thief, not a bloody machine. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-offence.field.sentence::ev.walter.testimony.walter.testimony.ctx.offence_2018` (`walter.conf.claimed_2018_vs_sentence`) | [walter] Spent six months inside. Didn't exactly put that on my résumé. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-medical.field.diagnosis::ev.walter.testimony.walter.testimony.ctx.medical_broken_bone` (`walter.conf.injury_vs_medical`) | [walter] Still aches when it rains. Want to interrogate my elbow next? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-hra.field.residence::ev.walter.testimony.walter.testimony.generic.identity.residence` (`walter.conf.residence_vs_hra`) | [walter] That's what homeless means, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter.testimony.walter.testimony.generic.history.previous_occupation::ev.walter.testimony.walter.testimony.generic.memory.first_day_work` (`walter.conf.maintenance_vs_flooded_basement`) | [walter] They kept me on, believe it or not. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter.testimony.walter.testimony.ctx.hra_homeless::ev.walter.testimony.walter.testimony.generic.history.previous_residence` (`walter.conf.prev_residence_vs_homelessness`) | [walter] Lost the job. Lost the flat. Wife left. Not much of a mystery there. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-offence.field.offence::ev.walter.testimony.walter.testimony.generic.identity.occupation` (`walter.conf.survival_vs_theft`) | [walter] You ever gone three days without eating, officer? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-hra.field.residence::ev.walter.testimony.walter.testimony.generic.identity.household` (`walter.conf.rats_vs_no_fixed_address`) | [walter] What? You want their identification numbers too? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter-hra.field.age::ev.walter.testimony.walter.testimony.ctx.medical_accident` (`walter.conf.accident_vs_age`) | [walter] Fifty-seven years of bad decisions. That was one of the first. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.walter.testimony.walter.testimony.conf.intro_vs_offence::ev.walter.testimony.walter.testimony.ctx.offence_arrested` (`walter.conf.admitted_theft_vs_arrest_denial`) | [walter] Of course I lied. Look at what happens to people in this room. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `walter.verdict.approved` | [walter] Well, look at that. Officially human. Can I have my bench back now? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `walter.verdict.terminated` | [walter] Oh, piss off. You know I'm human. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (4) | `walter.fallback` | What's that got to do with anything? \| You bored or something? \| They actually pay you for this? \| Take your time, officer. I've got nowhere to be. | Implemented | Pass (logic) |

## Nora Vale (`nora`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 5 contextual, 11 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Catalogue "Fear of being in trouble + reason for screening" combines two thoughts from one testimony (`generic.identity.reason_for_visit`); mapped to `generic.identity.reason_for_visit` x `nora-student.field.status` so both pins are distinct.
  - Subject-specific generic prompts preserved for `generic.memory.first_day_work` ("Describe your first day at school.") and `generic.history.previous_occupation` ("Have you ever had a job?").
  - `nora-hra` omits a birthday field; October 14th is surfaced via `nora.ctx.hra_birthday`.
  - Catalogue expressions `Distressed` -> `terrified` and `Nervous` -> `confused` mapped to the locked `CharacterExpression` union.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `nora.intro` | [officer] Introduce yourself. / [nora] Um… Nora. Nora Vale. I'm fifteen. I go to Westfield Academy. / [nora] Sorry, was there something else? Oh… I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [nora] Twelve Willow Lane. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [nora] My mum. Just my mum. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [nora] Nothing yet. I'm still in school. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [nora] They said everyone had to do this. I'm not in trouble, am I? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [nora] Here, I think. We've moved around a bit. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at school. / [nora] Mum walked me there. I remember holding her hand. I was really little. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [nora] No… at least, I don't think so. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [nora] Westfield Academy. I only started recently. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] Have you ever had a job? / [nora] No. Mum says I should focus on school. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live before your current residence? / [nora] I can't remember the address. Sorry. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `nora.ctx.hra_residence_duration` (`nora-hra`) | [officer] How long have you lived at this address? / [nora] A few months, I think. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `nora.ctx.hra_birthday` (`nora-hra`) | [officer] When is your birthday? / [nora] October 14th. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `nora.ctx.student_previous_school` (`nora-student`) | [officer] Where did you study before Westfield? / [nora] I remember going to school, but I can't remember its name. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `nora.ctx.student_mother_job` (`nora-student`) | [officer] What does your mother do? / [nora] She works. I'm not really sure where. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `nora.ctx.student_first_day` (`nora-student`) | [officer] Describe your first day at Westfield. / [nora] Mum walked me there. I remember holding her hand. I was really little. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-student.field.enrolment::ev.nora.testimony.nora.testimony.ctx.student_first_day` (`nora.conf.westfield_first_day_vs_enrolment`) | [nora] Wait… no. That doesn't make sense. I remember it happening, though. Maybe I'm thinking of somewhere else. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora.testimony.nora.testimony.ctx.student_first_day::ev.nora.testimony.nora.testimony.generic.memory.first_day_work` (`nora.conf.generic_first_day_vs_westfield`) | [nora] That's strange. I… I don't know why I said that. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-student.field.previousinstitution::ev.nora.testimony.nora.testimony.ctx.student_previous_school` (`nora.conf.previous_school_vs_missing_record`) | [nora] I know I went somewhere. Why can't I remember? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora.testimony.nora.testimony.generic.history.previous_residence::ev.nora.testimony.nora.testimony.generic.memory.childhood` (`nora.conf.moving_vs_previous_address`) | [nora] Mum usually handles all that stuff. I never really had to remember. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-student.field.emergencycontact::ev.nora.testimony.nora.testimony.generic.identity.household` (`nora.conf.mother_vs_emergency_contact`) | [nora] Yes. That's my mum. Can you call her? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-hra.field.residence::ev.nora.testimony.nora.testimony.generic.identity.residence` (`nora.conf.residence_vs_hra`) | [nora] Yes. That's where we live. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-hra.field.age::ev.nora-student.field.status` (`nora.conf.age_vs_student_reg`) | [nora] I'm in secondary school. I don't really like maths. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-student.field.enrolment::ev.nora.testimony.nora.testimony.ctx.hra_residence_duration` (`nora.conf.recent_residence_vs_recent_enrolment`) | [nora] We moved here and Mum found me a new school. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-hra.field.age::ev.nora.testimony.nora.testimony.ctx.hra_birthday` (`nora.conf.birthday_vs_age`) | [nora] Mum made me a chocolate cake last year. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora-student.field.status::ev.nora.testimony.nora.testimony.generic.identity.reason_for_visit` (`nora.conf.trouble_vs_screening_status`) | [nora] Everyone says it's just a formality. But it doesn't feel like one. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.nora.testimony.nora.testimony.conf.generic_first_day_vs_westfield::ev.nora.testimony.nora.testimony.ctx.student_mother_job` (`nora.conf.confused_school_vs_mother_job`) | [nora] Mum would remember. She always remembers these things. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `nora.verdict.approved` | [nora] I can go home? Thank you. Thank you so much. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `nora.verdict.terminated` | [nora] No… please. Can you call my mum? She'll tell you. Please. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `nora.fallback` | Sorry, I don't understand. \| Did I say something wrong? \| I don't know what you want me to say. | Implemented | Pass (logic) |

## Victor Hale (`victor`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 5 contextual, 10 authored confrontations, 3 fallbacks, 2 verdict reactions

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `victor.intro` | [officer] Introduce yourself. / [victor] Victor Hale. Forty-six. Railway security. Been serving this country for over twenty years. / [victor] Glad someone's finally doing something about those things. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [victor] 36 Hawthorne Road. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [victor] My wife and son. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [victor] Railway security. Someone has to keep people safe. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [victor] Same reason as everyone else. Though I actually support what you’re doing. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [victor] West District. My father worked on the railways too. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [victor] My uniform was two sizes too big. My father wouldn't stop laughing. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [victor] Yes. Got the scar to prove it. Worked alongside him for months. Shared lunches. Talked about our families. Never suspected a thing. / [victor] Then one night, he attacked me. Just like that. / [officer] They can be remarkably convincing. / [victor] Exactly. That's what people don't understand. Some of them probably don't even know what they are. / [officer] That doesn't make them any less dangerous. / [victor] Glad we agree, officer. Makes you wonder, though. / [victor] How would you even know? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [victor] Westfield Academy. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [victor] Railway security guard. Worked my way up. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [victor] A small flat near the station. Moved when my son was born. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `victor.ctx.hra_residence_duration` (`victor-hra`) | [officer] How long have you lived at this address? / [victor] About fourteen years. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `victor.ctx.service_duration` (`victor-service`) | [officer] How long have you served? / [victor] Since 2004. Never missed a day unless I had to. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `victor.ctx.service_enjoy` (`victor-service`) | [officer] Do you enjoy your work? / [victor] It's not about enjoyment. It's about responsibility. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `victor.ctx.medical_injury` (`victor-medical`) | [officer] How did you sustain this injury? / [victor] An android attacked me at work. Looked just like any other man. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `victor.ctx.medical_aftermath` (`victor-medical`) | [officer] What happened after the assault? / [victor] Government officials took over. Told me not to discuss the details. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-medical.field.diagnosis::ev.victor.testimony.victor.testimony.ctx.medical_injury` (`victor.conf.assault_vs_medical`) | [victor] That's the one. Shoulder still gives me trouble. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-service.field.position::ev.victor.testimony.victor.testimony.generic.identity.occupation` (`victor.conf.employment_vs_service_record`) | [victor] Twenty years of service. All accounted for. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-hra.field.residence::ev.victor.testimony.victor.testimony.generic.identity.residence` (`victor.conf.residence_vs_hra`) | [victor] Correct. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-medical.field.circumstances::ev.victor.testimony.victor.testimony.generic.memory.android_encounter` (`victor.conf.android_encounter_vs_assault`) | [victor] They confirmed what he was afterwards. Until then, none of us knew. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-service.field.appointment::ev.victor.testimony.victor.testimony.generic.history.previous_occupation` (`victor.conf.prev_occ_vs_promotion`) | [victor] Took thirteen years to earn that position. Nobody handed it to me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-service.field.commencement::ev.victor.testimony.victor.testimony.generic.memory.childhood` (`victor.conf.father_railway_vs_service`) | [victor] He was proud when I joined. Wouldn't admit it, though. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-hra.field.residence::ev.victor.testimony.victor.testimony.generic.history.previous_residence` (`victor.conf.prev_residence_vs_current`) | [victor] My son needed a proper home. Couldn't raise him in that little flat. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor-medical.field.admission::ev.victor.testimony.victor.testimony.ctx.service_duration` (`victor.conf.service_attendance_vs_admission`) | [victor] I was off for six weeks after that. Couldn't even lift my arm. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor.testimony.victor.testimony.ctx.medical_aftermath::ev.victor.testimony.victor.testimony.generic.memory.android_encounter` (`victor.conf.govt_investigation_vs_android_encounter`) | [victor] Never heard what happened to him afterwards. I didn't exactly want to find out. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.victor.testimony.victor.testimony.generic.identity.household::ev.victor.testimony.victor.testimony.generic.identity.reason_for_visit` (`victor.conf.support_hra_vs_family`) | [victor] I've got a family to protect. Wouldn't you do the same? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `victor.verdict.approved` | [victor] Keep up the good work, officer. We're counting on you. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `victor.verdict.terminated` | [victor] What? I'm on your side! For God's sake, I'm on your side! | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `victor.fallback` | I don't see the connection. \| Surely my records speak for themselves. \| You're thorough. I'll give you that. | Implemented | Pass (logic) |

## Daniel Park (`daniel`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 5 contextual, 9 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Officer recognition vs prior screening certificate spans `daniel.intro` (initial recognition) and `daniel.ctx.have_we_met` (badge change + fishing memory); mapped pair #7 to `daniel.intro` x `daniel-previousScreening.meta.determination` and pair #8 to `daniel.ctx.have_we_met` x `daniel.intro` so both distinct replies remain reachable without self-pairing.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `daniel.intro` | [officer] Introduce yourself. / [daniel] Daniel Park. Thirty-six, electrician. I live on 14 Cedar Street. / [daniel] Wait… it's you again! Well, anyway. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [daniel] Fourteen Cedar Street. Not far from here, actually. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [daniel] My partner. We've been together for six years. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [daniel] Electrical work. Mostly houses and small businesses. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [daniel] My approval expires next month. Thought I'd get this out of the way. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [daniel] South District. My parents still live there. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [daniel] Spent most of it looking for tools I'd never heard of. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [daniel] Not that I know of. Bit hard to tell, isn't it? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [daniel] South District Public School. Then I trained as an electrician. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [daniel] Worked as an apprentice for a few years. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live before your current residence? / [daniel] With my parents. Saved up enough to move out eventually. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `daniel.ctx.have_we_met` (`daniel-hra`) | [officer] Have we met before? / [daniel] Last time I was here. We had quite a conversation, actually. / [officer] I don't remember you. / [daniel] You had a different officer number back then, though. Did you get promoted or something? / [officer] You're mistaken. / [daniel] No, I’m quite sure. You told me about your father. How he used to take you fishing on Sundays. / [daniel] You said, “I hated fishing, but I went because it made him happy.” / [officer] Impersonators are known to use personal information to manipulate officers. Choose your next words carefully. / [daniel] Right. Sorry, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `daniel.ctx.hra_residence_duration` (`daniel-hra`) | [officer] How long have you lived there? / [daniel] Since 2015. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `daniel.ctx.employment_joined` (`daniel-employment`) | [officer] When did you join the company? / [daniel] 2018. Been there ever since. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `daniel.ctx.employment_enjoy` (`daniel-employment`) | [officer] Do you enjoy your work? / [daniel] Most days. Depends on whose wiring I'm fixing. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `daniel.ctx.screening_when` (`daniel-previousScreening`) | [officer] When were you last screened? / [daniel] Eleven months ago. Time flies, doesn't it? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-employment.field.commencement::ev.daniel.testimony.daniel.testimony.ctx.employment_joined` (`daniel.conf.employment_vs_record`) | [daniel] Yep. Seven or eight years now. Lost count. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-hra.field.residence::ev.daniel.testimony.daniel.testimony.generic.identity.residence` (`daniel.conf.residence_vs_hra`) | [daniel] That's correct. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-previousscreening.field.screeningdate::ev.daniel.testimony.daniel.testimony.ctx.screening_when` (`daniel.conf.prev_screening_vs_certificate`) | [daniel] That's the one. Went through all this last year too. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-previousscreening.field.validity::ev.daniel.testimony.daniel.testimony.generic.identity.reason_for_visit` (`daniel.conf.expiration_vs_reason`) | [daniel] Didn't want to leave it until the last minute. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-hra.field.occupation::ev.daniel.testimony.daniel.testimony.generic.history.previous_occupation` (`daniel.conf.apprenticeship_vs_occupation`) | [daniel] My old supervisor taught me everything I know. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel.testimony.daniel.testimony.ctx.hra_residence_duration::ev.daniel.testimony.daniel.testimony.generic.identity.household` (`daniel.conf.residence_dur_vs_partner`) | [daniel] She moved in with me a few years after I bought the place. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel-previousscreening.meta.determination::ev.daniel.testimony.daniel.testimony.intro` (`daniel.conf.recognition_vs_prev_certificate`) | [daniel] That's when I remember meeting you. Maybe I've got the wrong person. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel.testimony.daniel.testimony.ctx.have_we_met::ev.daniel.testimony.daniel.testimony.intro` (`daniel.conf.officer_number_vs_recognition`) | [daniel] Same face, different number. That's all I remember. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.daniel.testimony.daniel.testimony.generic.identity.occupation::ev.daniel.testimony.daniel.testimony.generic.memory.first_day_work` (`daniel.conf.first_day_vs_occupation`) | [daniel] Everyone has to start somewhere, right? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `daniel.verdict.approved` | [daniel] Cheers, officer. See you next year, I suppose. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `daniel.verdict.terminated` | [daniel] Wait, what? You approved me before. What's changed? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `daniel.fallback` | I'm not sure what you're getting at. \| Sorry, is something wrong? \| I don't really see how those are related. | Implemented | Pass (logic) |

## Adrian Voss (`adrian`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 7 contextual, 11 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Catalogue expression `Uneasy` mapped to the locked `CharacterExpression` `confused`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `adrian.intro` | [officer] Introduce yourself. / [adrian] Adrian Voss, sixty-two. I've worked for the Department of Human Recognition for twenty-three years. / [adrian] I understand the importance of your work, officer. Please, take your time. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [adrian] Eight Westbury Avenue. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [adrian] My wife. Our children moved out years ago. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [adrian] Government administration. Personnel records, mostly. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [adrian] Government employees aren't exempt from screening. Nor should we be. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [adrian] North District. My father owned a small shop there. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [adrian] I remember being quite nervous. Though I couldn't tell you much about it now. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [adrian] I deal with their records occasionally. Never met one knowingly. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [adrian] North District Public School. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [adrian] I worked in another government department before transferring here. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [adrian] A little house near the city centre. The street name escapes me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.hra_residence_duration` (`adrian-hra`) | [officer] How long have you lived there? / [adrian] Nearly eighteen years. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.hra_father_passed` (`adrian-hra`) | [officer] When did your father pass away? / [adrian] Many years ago. I remember the funeral, but… I couldn't tell you where he's buried. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.govid_responsibilities` (`adrian-governmentId`) | [officer] What are your responsibilities? / [adrian] Maintaining employee records and processing administrative requests. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.service_started` (`adrian-service`) | [officer] When did you begin working here? / [adrian] Twenty-three years ago. In 2003, I believe. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.service_transfer` (`adrian-service`) | [officer] Do you remember your transfer? / [adrian] Vaguely. It was a long time ago. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.medical_fracture` (`adrian-medical`) | [officer] Have you ever broken a bone? / [adrian] My left arm, when I was a boy. Fell out of a tree. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `adrian.ctx.medical_memory` (`adrian-medical`) | [officer] Do you have any concerns about your memory? / [adrian] Nothing unusual for a man my age, I suppose. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-service.field.duration::ev.adrian.testimony.adrian.testimony.intro` (`adrian.conf.claimed_23_years_vs_12_documented`) | [adrian] I understand. But these are government-issued records, officer. Surely you trust those. / [officer] That doesn't explain the inconsistencies. / [adrian] No… I suppose it doesn't. / [adrian] It's strange. I remember these things happening. I just can't remember much about them. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-service.field.commencement::ev.adrian.testimony.adrian.testimony.ctx.service_started` (`adrian.conf.claimed_2003_vs_service_2014`) | [adrian] They may have lost some of the earlier records during a transfer. I can't say for certain. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-medical.field.diagnosis::ev.adrian.testimony.adrian.testimony.ctx.medical_fracture` (`adrian.conf.fracture_vs_medical_record`) | [adrian] Perhaps it was the other arm. It was nearly fifty years ago, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian.testimony.adrian.testimony.ctx.service_transfer::ev.adrian.testimony.adrian.testimony.generic.memory.first_day_work` (`adrian.conf.first_day_vs_uncertain_transfer`) | [adrian] I remember being there. It's the details I struggle with. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-governmentid.field.designation::ev.adrian.testimony.adrian.testimony.generic.identity.occupation` (`adrian.conf.occupation_vs_govid`) | [adrian] Yes. We're colleagues, in a sense. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-hra.field.residence::ev.adrian.testimony.adrian.testimony.generic.identity.residence` (`adrian.conf.residence_vs_hra`) | [adrian] That's correct. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-hra.field.age::ev.adrian.testimony.adrian.testimony.ctx.medical_memory` (`adrian.conf.memory_concern_vs_age`) | [adrian] Getting older isn't particularly enjoyable, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-governmentid.field.department::ev.adrian.testimony.adrian.testimony.generic.identity.reason_for_visit` (`adrian.conf.gov_emp_vs_screening_support`) | [adrian] We cannot expect citizens to follow rules that we refuse to follow ourselves. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian.testimony.adrian.testimony.ctx.service_started::ev.adrian.testimony.adrian.testimony.generic.history.previous_occupation` (`adrian.conf.gov_service_vs_prev_occ`) | [adrian] I've spent most of my working life in government offices. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian-governmentid.field.designation::ev.adrian-service.field.position` (`adrian.conf.emp_id_vs_service_record`) | [adrian] Both were issued by the department. I'd be surprised if there was an error. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.adrian.testimony.adrian.testimony.ctx.hra_father_passed::ev.adrian.testimony.adrian.testimony.generic.memory.childhood` (`adrian.conf.father_funeral_vs_childhood`) | [adrian] Funny how you remember someone's face, but forget all the little things. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `adrian.verdict.approved` | [adrian] Thank you, officer. I appreciate your diligence. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `adrian.verdict.terminated` | [adrian] There must be some misunderstanding. I work for the department. Please, check my records again. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `adrian.fallback` | I'm sorry, I don't quite understand. \| Could you explain the connection? \| Of course. You're simply doing your job. | Implemented | Pass (logic) |

## Clara Bennett (`clara`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (3 lines), 10 generic, 7 contextual, 13 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - UNRESOLVED RECORD DISCREPANCY: `docs/canon/case-documents.json` omits the `since` (`"2022"`) field on `clara-residence` (only `name` and `address` exist). Mapped branch transfer vs residence commencement using `ev.clara.testimony.ctx.hra_residence_duration` (`"Since 2022."`) until the Head Agent approves whether `clara-residence` should add `since`.
  - Catalogue expression `Defensive` mapped to the locked `CharacterExpression` `uneasy`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `clara.intro` | [officer] Introduce yourself. / [clara] Clara Bennett, thirty-two. I work as a receptionist at the Belmont Hotel. I live with my younger brother. / [clara] Is there anything else you need? Oh, right. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [clara] Seven Linden Court. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [clara] My younger brother, Oliver. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [clara] I'm a hotel receptionist. Bookings, guests, complaints. A bit of everything. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [clara] Just renewing my approval. My manager reminded me earlier this week. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [clara] North District. My brother Oliver used to walk me to school every morning. I was six when I started going. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [clara] I remember being terrified. The Central Branch was so busy. I've worked there ever since. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [clara] With the number of guests we get, probably. I wouldn't know, though. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [clara] North District Public School. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [clara] I worked at a bakery before joining the hotel. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [clara] A small apartment in North District. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.hra_residence_duration` (`clara-hra`) | [officer] How long have you lived at this address? / [clara] Since 2022. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.family_brother` (`clara-family`) | [officer] Tell me about your brother. / [clara] Oliver? He's twenty-two. Still figuring out what he wants to do with his life. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.family_close` (`clara-family`) | [officer] Are you close to your brother? / [clara] Very. We look after each other. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.employment_joined` (`clara-employment`) | [officer] When did you join the hotel? / [clara] In 2018. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.employment_north_branch` (`clara-employment`) | [officer] What do you remember about working at the North Branch? / [clara] Not much, honestly. I was only there for a few weeks. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.employment_transfer` (`clara-employment`) | [officer] Why did you transfer branches? / [clara] The Central Branch offered me better hours. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `clara.ctx.residence_moved` (`clara-residence`) | [officer] Why did you move here? / [clara] It was closer to work. Made things easier for both of us. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-family.row.0.age::ev.clara.testimony.clara.testimony.generic.memory.childhood` (`clara.conf.childhood_vs_oliver_age`) | [clara] Oh… my father. I meant my father. Sorry, I don't know why I said Oliver. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-employment.field.commencement::ev.clara.testimony.clara.testimony.generic.memory.first_day_work` (`clara.conf.first_day_central_vs_commencement`) | [clara] I must be mixing up my first day at the company with my first day at that branch. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-employment.field.history::ev.clara.testimony.clara.testimony.ctx.employment_north_branch` (`clara.conf.north_branch_weeks_vs_history`) | [clara] Four years? Right. Of course. I haven't had to think about those days in a while. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.ctx.employment_north_branch::ev.clara.testimony.clara.testimony.generic.memory.first_day_work` (`clara.conf.first_day_vs_north_branch`) | [clara] I'm sorry. I seem to have mixed up those memories. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.conf.childhood_vs_oliver_age::ev.clara.testimony.clara.testimony.generic.memory.childhood` (`clara.conf.childhood_vs_father_correction`) | [clara] It was my father. I'm sure of it now. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-residence.field.address::ev.clara.testimony.clara.testimony.generic.identity.residence` (`clara.conf.residence_vs_record`) | [clara] Yes, that's right. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-employment.field.commencement::ev.clara.testimony.clara.testimony.ctx.employment_joined` (`clara.conf.employment_joined_vs_record`) | [clara] Eight years already. Doesn't feel that long. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-family.row.0.relative::ev.clara.testimony.clara.testimony.ctx.family_brother` (`clara.conf.brother_vs_family_record`) | [clara] That's Oliver. He's ten years younger than me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.ctx.employment_transfer::ev.clara.testimony.clara.testimony.ctx.hra_residence_duration` (`clara.conf.branch_transfer_vs_residence_start`) | [clara] I moved shortly after transferring. The commute was getting ridiculous. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.generic.history.previous_occupation::ev.clara.testimony.clara.testimony.generic.identity.occupation` (`clara.conf.bakery_vs_receptionist`) | [clara] Both involved dealing with customers. The hotel just pays better. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.ctx.family_close::ev.clara.testimony.clara.testimony.ctx.residence_moved` (`clara.conf.brother_close_vs_shared_residence`) | [clara] Neither of us likes coming home to an empty apartment. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara.testimony.clara.testimony.generic.identity.household::ev.clara.testimony.clara.testimony.generic.memory.android_encounter` (`clara.conf.hotel_guests_vs_android_encounter`) | [clara] I wouldn't ask a guest whether they're human. That's not my job. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.clara-employment.meta.issuer::ev.clara.testimony.clara.testimony.generic.identity.reason_for_visit` (`clara.conf.reason_vs_employment_record`) | [clara] Hard to keep a job without a valid approval these days. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `clara.verdict.approved` | [clara] Thank you, officer. Have a lovely evening. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `clara.verdict.terminated` | [clara] Please. I have a life here. I'm not hurting anybody. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `clara.fallback` | I'm sorry, I don't see the connection. \| Is there something you'd like me to explain? \| I believe I've already told you everything I know. | Implemented | Pass (logic) |

## Simon Crowe (`simon`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (5 lines), 10 generic, 7 contextual, 10 authored confrontations, 4 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - AMBIGUOUS PAIR REFERENCES: Catalogue lists "Missing friend + support for government screening" and "Previous screening testimony + missing friend", but Simon has no dedicated government-screening support or previous-screening record. Mapped to `simon.ctx.blog_friend` x `generic.memory.android_encounter` and `generic.identity.reason_for_visit` x `simon-blog.field.paragraph2` respectively for Head Agent confirmation.
  - Catalogue expressions `Suspicious` and `Annoyed` mapped to the locked `CharacterExpression` `confrontational`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `simon.intro` | [officer] Introduce yourself. / [simon] Simon Crowe. Independent journalist. Although the government prefers the term unemployed. / [officer] Your place of residence? / [simon] I'd rather not advertise that. / [simon] So this is where they decide whether people exist. Lovely. I am real. Whatever that means nowadays. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [simon] Somewhere with a roof. That's all you need to know. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [simon] Nobody. People tend to find me exhausting. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [simon] I write about things the newspapers conveniently forget to mention. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [simon] Because apparently buying groceries requires proof that I exist now. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [simon] East District. I remember when nobody needed permission to be human. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [simon] Published an article about corruption at the local council. Got seventeen readers. One of them was my mother. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [simon] How would I know? Have you ever seen one that actually looked like a machine? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [simon] North District Public School. Never went to university. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [simon] Worked for a local newspaper. They told me I wasn't a good fit. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [simon] A registered apartment. Then I decided the government knew enough about me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.hra_missing_address` (`simon-hra`) | [officer] Why is your address missing? / [simon] Because I prefer knowing where I live without everyone else knowing too. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.hra_support` (`simon-hra`) | [officer] How do you support yourself? / [simon] Freelance articles, donations, occasional odd jobs. Not very successfully, admittedly. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.blog_friend` (`simon-blog`) | [officer] What happened to your friend? / [simon] He went in for his screening. Never came home. His family never got an explanation. / [officer] He may have been an android. / [simon] And how would you know? How would anyone know? / [officer] That's what we're trained to determine. / [simon] Right. And who determined that you're human? Have you ever been screened yourself? / [officer] We're assessing you, not me. I am real. / [simon] Tsk. That's what everyone says, officer. That's what everyone says. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.blog_incident` (`simon-blog`) | [officer] What do you know about the incident? / [simon] As much as you do, probably. Except I'm willing to admit I know nothing. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.blog_androids_exist` (`simon-blog`) | [officer] Do you believe androids exist? / [simon] Maybe. But believing they exist and believing everything the government says about them are two very different things. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.blog_clocks` (`simon-blog`) | [officer] Why are you investigating the clocks? / [simon] Three minutes. Every single one. You think that's a coincidence? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `simon.ctx.blog_silenced` (`simon-blog`) | [officer] Has anyone tried to silence you? / [simon] My landlord threatened to evict me once. Not sure if he was part of the conspiracy, though. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-hra.field.residence::ev.simon.testimony.simon.testimony.generic.identity.residence` (`simon.conf.unregistered_address_vs_residence`) | [simon] Yes, it's deliberate. Being difficult to find doesn't make me a machine. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-blog.field.headline::ev.simon.testimony.simon.testimony.generic.identity.occupation` (`simon.conf.journalist_vs_blog`) | [simon] You're holding my work. What more do you want, a press badge? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-hra.field.occupation::ev.simon.testimony.simon.testimony.generic.history.previous_occupation` (`simon.conf.prev_newspaper_vs_independent`) | [simon] They wanted stories that wouldn't upset anyone. I wasn't very good at those. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon.testimony.simon.testimony.ctx.hra_missing_address::ev.simon.testimony.simon.testimony.generic.history.previous_residence` (`simon.conf.missing_docs_vs_distrust`) | [simon] The less information I give them, the less information they can use against me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon.testimony.simon.testimony.ctx.blog_androids_exist::ev.simon.testimony.simon.testimony.ctx.blog_incident` (`simon.conf.incident_vs_android_doubts`) | [simon] I'm not saying nothing happened. I'm saying nobody's shown us what happened. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon.testimony.simon.testimony.ctx.blog_friend::ev.simon.testimony.simon.testimony.generic.memory.android_encounter` (`simon.conf.missing_friend_vs_android_encounter`) | [simon] Would you accept that explanation if it were someone you loved? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-blog.field.paragraph3::ev.simon.testimony.simon.testimony.ctx.blog_clocks` (`simon.conf.clock_theory_vs_journalism`) | [simon] You laugh now. They laughed at my council article too. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-hra.field.residence::ev.simon.testimony.simon.testimony.generic.identity.household` (`simon.conf.living_alone_vs_unregistered`) | [simon] I like my privacy. Apparently that's suspicious nowadays. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-blog.field.author::ev.simon.testimony.simon.testimony.ctx.hra_support` (`simon.conf.financial_struggles_vs_blogging`) | [simon] Believe me, officer, if I were doing this for money, I'd have chosen something else. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.simon-blog.field.paragraph2::ev.simon.testimony.simon.testimony.generic.identity.reason_for_visit` (`simon.conf.reason_vs_missing_friend_blog`) | [simon] I came because refusing would've given them an excuse. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `simon.verdict.approved` | [simon] Huh. Guess I'll have something to write about tonight. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `simon.verdict.terminated` | [simon] You're not even going to explain why, are you? Of course not. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (4) | `simon.fallback` | Interesting. Completely irrelevant, but interesting. \| Is this what passes for an investigation? \| You're starting to sound like one of my readers. \| What exactly are you trying to prove here? | Implemented | Pass (logic) |

## Rajiv Sharma (`rajiv`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (2 lines), 10 generic, 6 contextual, 9 authored confrontations, 3 fallbacks, 2 verdict reactions
- **Mapping notes & unresolved conflicts:**
  - Catalogue expression `Shocked` mapped to the locked `CharacterExpression` `indignant`.

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `rajiv.intro` | [officer] Introduce yourself. / [rajiv] Rajiv Sharma. Forty-one. I manage a grocery store on Mill Street. Married, two kids. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] Where do you live? / [rajiv] Twenty-three Maple Road. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Who do you live with? / [rajiv] My wife and our two children. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What do you do for a living? / [rajiv] I manage a grocery store. Nothing particularly exciting. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [rajiv] Routine screening. Took the afternoon off for it. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Where did you grow up? / [rajiv] West District. Used to play football with the neighbours' kids. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] Describe your first day at work. / [rajiv] Someone dropped an entire box of eggs. That was fun to clean up. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you ever encountered an android? / [rajiv] Not that I know of. I don't really think about it much. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] Where did you study? / [rajiv] Westfield Academy. Wasn't much of a student, honestly. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] What was your previous occupation? / [rajiv] Worked at the same store as a cashier before becoming manager. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] Where did you live previously? / [rajiv] A rented flat. My wife and I bought our house in 2016. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.hra_children` (`rajiv-hra`) | [officer] Tell me about your children. / [rajiv] Both adopted. My wife and I tried for years, but things didn't work out. Wouldn't change a thing, though. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.hra_married` (`rajiv-hra`) | [officer] How long have you been married? / [rajiv] Twelve years now. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.employment_joined` (`rajiv-employment`) | [officer] When did you join the store? / [rajiv] In 2013. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.employment_promoted` (`rajiv-employment`) | [officer] When were you promoted? / [rajiv] 2019. More responsibility, not nearly enough extra pay. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.employment_enjoy` (`rajiv-employment`) | [officer] Do you enjoy your work? / [rajiv] It's alright. Pays the bills. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `rajiv.ctx.residence_moved` (`rajiv-residence`) | [officer] When did you move? / [rajiv] In 2016. We wanted somewhere with a garden. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-employment.field.commencement::ev.rajiv.testimony.rajiv.testimony.ctx.employment_joined` (`rajiv.conf.employment_vs_record`) | [rajiv] Yep. Started behind the till in 2013. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-employment.field.history::ev.rajiv.testimony.rajiv.testimony.ctx.employment_promoted` (`rajiv.conf.promotion_vs_record`) | [rajiv] That's right. Been managing the place ever since. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-residence.field.address::ev.rajiv.testimony.rajiv.testimony.generic.identity.residence` (`rajiv.conf.residence_vs_record`) | [rajiv] Correct. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-residence.field.since::ev.rajiv.testimony.rajiv.testimony.generic.history.previous_residence` (`rajiv.conf.prev_residence_vs_since`) | [rajiv] We saved for quite a while before buying that house. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-hra.field.occupation::ev.rajiv.testimony.rajiv.testimony.generic.history.previous_occupation` (`rajiv.conf.cashier_vs_manager_role`) | [rajiv] Someone had to take over when the old manager retired. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-hra.field.employer::ev.rajiv.testimony.rajiv.testimony.generic.memory.first_day_work` (`rajiv.conf.first_day_vs_employer`) | [rajiv] Worst part was the smell. Took ages to get rid of it. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv-residence.field.address::ev.rajiv.testimony.rajiv.testimony.generic.identity.household` (`rajiv.conf.family_vs_residence_record`) | [rajiv] It's a nice neighbourhood. The kids like it there. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv.testimony.rajiv.testimony.ctx.hra_children::ev.rajiv.testimony.rajiv.testimony.generic.identity.household` (`rajiv.conf.adoption_vs_family`) | [rajiv] They're my children, officer. That's all that matters to me. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.rajiv.testimony.rajiv.testimony.ctx.employment_enjoy::ev.rajiv.testimony.rajiv.testimony.generic.identity.reason_for_visit` (`rajiv.conf.reason_vs_employment_enjoy`) | [rajiv] My assistant's looking after the shop until I get back. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `rajiv.verdict.approved` | [rajiv] Thanks, officer. Enjoy the rest of your day. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `rajiv.verdict.terminated` | [rajiv] Wait, seriously? On what grounds? | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (3) | `rajiv.fallback` | I'm not following. \| What about it? \| I'm sorry, is there a problem? | Implemented | Pass (logic) |

## Arthur Hayes (`hayes`)

- **Active status:** Authored in `ALL_CANONICAL_CASES` (inactive until PH05/PH06)
- **Counts:** 1 intro (2 lines), 10 generic, 4 contextual, 4 authored confrontations, 1 fallbacks, 2 verdict reactions

| Kind | Implemented ID / Pair Key | Expected Authored Response | Implementation | Test Status |
| --- | --- | --- | --- | --- |
| Intro | `hayes.intro` | [officer] Introduce yourself. / [hayes] Arthur Hayes. Commissioner of the Human Recognition Authority. I assume you're familiar with our procedures. Let's not make this any longer than necessary. I am real. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.residence` | [officer] What is your current address? / [hayes] 18 Wellington Avenue. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.household` | [officer] Are you exempt from screening? / [hayes] Nobody is exempt, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.occupation` | [officer] What is your occupation? / [hayes] Commissioner. I oversee the authority you work for. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.identity.reason_for_visit` | [officer] Why are you here? / [hayes] My recognition expires shortly. I happened to be in the building. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.childhood` | [officer] Describe your childhood. / [hayes] Unremarkable. My father was a civil servant. I suppose I followed his example. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.first_day_work` | [officer] What did you do this morning? / [hayes] Attended two meetings and reviewed departmental reports. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.memory.android_encounter` | [officer] Have you encountered an android? / [hayes] More than I care to remember. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.education` | [officer] When did you enter government service? / [hayes] 1995. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_occupation` | [officer] When did you become Commissioner? / [hayes] 2018. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Generic | `generic.history.previous_residence` | [officer] What happened during the classified incident? / [hayes] That information is restricted. I suggest you focus on your duties. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `hayes.ctx.hra_residence_duration` (`hayes-hra`) | [officer] How long have you lived at this address? / [hayes] Nearly twenty years. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `hayes.ctx.govid_responsibilities` (`hayes-governmentId`) | [officer] What are your responsibilities? / [hayes] Overseeing screening operations and maintaining public security. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `hayes.ctx.service_why_joined` (`hayes-service`) | [officer] Why did you join the government? / [hayes] I believed public service was important. I still do. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Contextual | `hayes.ctx.project_continuity` (`hayes-continuity`) | [officer] Commissioner, what is Project Continuity? / [hayes] Where did you get that? / [officer] It was among your documents. / [hayes] You weren't supposed to see that. / [hayes] Give me the documents. / [officer] Sir, I— / [hayes] Now. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.hayes-governmentid.field.designation::ev.hayes.testimony.hayes.testimony.generic.identity.occupation` (`hayes.conf.occupation_vs_govid`) | [hayes] Yes. That is my identification. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.hayes-service.field.appointment::ev.hayes-service.field.commencement` (`hayes.conf.service_commencement_vs_appointment`) | [hayes] I believe the dates are quite clear. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.hayes-hra.field.occupation::ev.hayes.testimony.hayes.testimony.generic.identity.household` (`hayes.conf.position_vs_mandatory_screening`) | [hayes] The authority is subject to its own regulations. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Confrontation | `ev.hayes-service.field.position::ev.hayes.testimony.hayes.testimony.generic.memory.android_encounter` (`hayes.conf.android_encounter_vs_service_position`) | [hayes] It comes with the position, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Approved) | `hayes.verdict.approved` | [hayes] Good. Carry on, officer. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Verdict (Terminated) | `hayes.verdict.terminated` | [hayes] Officer. I strongly suggest you reconsider what you've just done. | Implemented | Pass (logic; visual pending PH05/PH06) |
| Fallbacks (1) | `hayes.fallback` | Is there a discrepancy you would like to explain? | Implemented | Pass (logic) |
