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
  /** Photos (photos-architecture.md section 4): uploads per tree per month, at most 600 of the 1,500 saves. */
  monthlyPhotoCap: 200,
  /** One photo costs this many saves: two files and one tree save. */
  photoWrites: 3,
  /** The profile file (512 × 512 or smaller) and the list file (128 × 128). */
  photoMaxBytes: 200 * 1024,
  thumbMaxBytes: 20 * 1024,
  photoMinSide: 128,
  photoMaxSide: 512,
  thumbSide: 128,
  /** thumbhash as base64 is about 25 to 35 characters. */
  photoHashMaxLength: 40,
  /** Photo files are never rewritten; this bounds how long a removed one stays reachable (Tony, 27 Dec 2026). */
  photoCacheSeconds: 30 * 24 * 60 * 60,
} as const;
