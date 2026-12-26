# Decision: the app is general-purpose and multi-family

## Context
The owner clarified that the app is for anyone, not for one family. Early brand boards used the owner's family name (Kokkad) as the brand, which would not work for other users.

## Decision
- The app is general-purpose and supports multiple families per user.
- Families are data. They are derived from the parents' family names (for example Kokkad on Dad's side and Chempakamattom on Mom's side).
- Kinship-term packs are pluggable (for example ml-christian and en). If a pack has no term, the app falls back to English. It never guesses a term.
- No family name is hard-coded in the brand or the app. The display name is a placeholder until naming is decided (working names: Kinline, Hearth, circles, Canopy).
- Kokkad and Chempakamattom are the owner's sample data only.

## Consequences
- Brand boards, copy and screens use the tagline "who's who in your family" and show family names only as sample data.
- The data model and onboarding must handle several families and per-user kinship packs.
- A missing term shows the English fallback, which is visible to users and may need a way to report it.
- Names need a trademark and app-store check before launch.
