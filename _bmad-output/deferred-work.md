# Deferred work

## From plan-veedu-beta-client (Veedu beta client)

- The client ignores `rejected` in the edits response. A refused edit simply does not appear after the next refresh; there is no message saying so.
- The in-page mock server is bundled into production builds (it only switches on with `EXPO_PUBLIC_MOCK_API=1`). It could be split out to save a few KB.
- On a row with both NEW and "In memory", the In memory tag wraps to its own line at 375 px.
- A person in memory who has only a rough age shows no age anywhere (spec: "In memory: no age"). Check with the owner whether S3 should still show the rough age.
- The older screenshot script (`npm run screenshots`) walks the old viewer routes, which are no longer routed.
