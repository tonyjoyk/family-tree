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
  /** Photos a tree can hold at once (multi-tree-mvp-plan.md section 5): 50 trees × 200 × ~70 KB fits the 1 GB free space. */
  maxPhotosPerTree: 200,

  /** Many family trees (multi-tree-mvp-plan.md sections 3 to 5). Findable trees for the beta; MAX_TREES overrides it. */
  maxTrees: 50,
  /** Search: a query this long (normalised) matches from the start of names; shorter ones only match a whole name. */
  findPrefixLetters: 4,
  /** Search: below this, refused before any storage call. */
  findMinLetters: 2,
  findResults: 5,
  /** Fuzzy search (fuzzy=1): at most this many 'close' results inside findResults (plan R6). */
  findCloseResults: 3,
  /** The search folder's listing is kept this long on a warm instance. */
  findCacheMs: 60_000,
  /** Characters of the tree name kept in its search entry. */
  findNameLength: 60,
  /** Per address, in-function, best effort. */
  findPerAddress: { max: 30, windowMs: 10 * 60_000 },
  createPerAddress: { max: 3, windowMs: 24 * 60 * 60_000 },
  /** Wrong family codes per address, then a wait. Right codes never count. */
  joinWrongPerAddress: { max: 5, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  /** Wrong family codes per tree in an hour, from anyone; then joining that tree by code pauses for an hour. */
  joinWrongPerTree: { max: 20, windowMs: 60 * 60_000, pauseMs: 60 * 60_000 },
  joinBodyBytes: 1024,
} as const;
