import type { CaseAuthoringRecord } from '../contracts/authoring';
import { ADRIAN_CASE } from './adrian';
import { CLARA_CASE } from './clara';
import { DANIEL_CASE } from './daniel';
import { ELIAS_CASE } from './elias';
import { HAYES_CASE } from './hayes';
import { MARA_CASE } from './mara';
import { NORA_CASE } from './nora';
import { RAJIV_CASE } from './rajiv';
import { SIMON_CASE } from './simon';
import { VICTOR_CASE } from './victor';
import { WALTER_CASE } from './walter';

/**
 * Complete 11-subject canonical authoring catalog reconciled with
 * docs/canon/CHARACTER_DIALOGUE_CATALOGUE.md and GDD v1.8.
 */
export const ALL_CANONICAL_CASES: readonly CaseAuthoringRecord[] = [
  MARA_CASE,
  ELIAS_CASE,
  WALTER_CASE,
  NORA_CASE,
  VICTOR_CASE,
  DANIEL_CASE,
  ADRIAN_CASE,
  CLARA_CASE,
  SIMON_CASE,
  RAJIV_CASE,
  HAYES_CASE,
];

/**
 * Active 11-subject campaign in canonical order (PH05-A01).
 */
export const CAMPAIGN_CASES: readonly CaseAuthoringRecord[] = ALL_CANONICAL_CASES;
