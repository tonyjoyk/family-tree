# Veedu privacy note (beta)

29 Dec 2026. Rewritten short at the owner's request: it must fit one phone screen and be read, not scrolled past. Copy follows `UX-COPY.md` (the four tests). Shown at `/privacy`.

---

**Your family tree is for your family**

- Anyone with the link or the family code can see and change your tree. Share it only with family.
- What you add is used only for your family tree. We never sell it or share it, and there are no ads.
- We count how Veedu is used, to make it better. The counts never include names or anything you type.
- The number of the person who started the tree is locked away and never shown.
- A copy is saved every day, so mistakes can be undone.
- To remove someone, open them and tap Edit. To remove a whole tree, write to veedusupport@gmail.com.

---

## Notes for the build (not shown)

- **The usage line** (owner, 29 Dec 2026) is the third bullet. It went in with the usage counting, in the same commit (`POST /api/m`; success-metrics.md). If the counting is ever taken out, take the line out with it.
- No "securely" or "safe": the brand playbook says Veedu never implies protection it hasn't verified, and anyone with the link can see the tree.
- About 105 words. At 375 px it fits one screen with the title, with no scrolling at normal text size. There is no "Accept" button: it's something to read, not to agree to.
- Support email: veedusupport@gmail.com (owner, 29 Dec 2026). Show it as text that can be selected and copied, and also as a mailto link, since a mailto link fails in some in-app browsers. When it must wrap (200% text), it breaks after the "@" ("veedusupport@" / "gmail.com"), with no hidden character in the copied text.
- "Every day" and "can be undone" match the daily backup that is live (29 Dec 2026, kept 30 days). Change these lines if the backup changes.
- Linked from the Start page ("Who can see your family tree": not "keeps your tree private", which would promise more than the first line says; UX audit of batch 1 and E, 29 Dec 2026), and a quiet line in the Share sheet ("Privacy"). The beta notice's "Read more" is hidden for now (owner, 29 Dec 2026; backlog).
- A fuller policy for India's DPDP Act 2023 comes before Veedu leaves beta. This short note covers what people need to know now.
