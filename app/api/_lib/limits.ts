/** Limits from the architecture (section "Server merge rules", rule 7, and the ops budget). */
export const LIMITS = {
  maxEditsPerRequest: 200,
  maxBodyBytes: 256 * 1024,
  maxNameLength: 200,
  maxDeletesPerBatch: 10,
  /** Refuse writes once a tree has made this many puts in the current month. */
  monthlyWriteCap: 1500,
  /** Write a backup when the new version is a multiple of this. */
  backupEvery: 50,
  /** Compare-and-swap attempts per edit request. */
  casAttempts: 5,
  casJitterMinMs: 50,
  casJitterMaxMs: 200,
  /** Guards against a runaway client growing one blob without bound. */
  maxPeople: 5000,
  maxFamilies: 500,
  maxSpouses: 20,
  /** Extra fathers or mothers per person, each (beside fatherId / motherId). */
  maxExtraParents: 10,
  /** Months of change counts kept per tree. */
  countMonths: 24,
  maxIdLength: 64,
  maxExtraFields: 20,
  maxExtraStringLength: 1000,
} as const;
