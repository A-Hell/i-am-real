import type { CaseAuthoringRecord } from '../contracts/authoring';
import { ELIAS_CASE } from './elias';
import { MARA_CASE } from './mara';

/**
 * Ordered campaign cases currently implemented (Phase 4 Step 1: Mara Ellis + Elias Ward).
 */
export const CAMPAIGN_CASES: readonly CaseAuthoringRecord[] = [MARA_CASE, ELIAS_CASE];
