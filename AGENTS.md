# Architecture Rules
- Service landing pages share ServiceLandingPage with typed per-service configs and an optional hero image, so visual refinements stay consistent.
- SiteLayout accepts optional footer and class overrides, so service pages can retain navigation without the full marketing footer.
- The service directory is the single source for card destinations and ZIP-bar selection, so both entry points open the same routes.
- Service lead admin validation and seller filtering live in a browser-safe utility module; privileged clients load only inside authorized server handlers, so secret code stays server-side.
- Photo Quote prices are computed only in the shared pricing module; AI reports volume and flags so model output cannot choose prices.
- Photo Quote private AI reads require a signed, expiring upload-folder capability; admin lists and signed photo links use the existing server-side PIN check so anonymous uploads never grant public reads.
- Photo Quote AI runs through TanStack server functions with server-only streaming gateway helpers; never add new Edge Functions or silently replace a retired user-selected model.
- Keep US phone formatting, normalization, and telephone links in the browser-safe phone helper module so forms and lead displays agree.
- Seller-funnel public writes use token-secured TanStack server functions and the service-role client; anonymous database access stays revoked, resume tokens are hashed, and legal consent strings come from the shared consent module.

- Seller funnel illustration receives the active step and sources supporting bullets from its dedicated browser-safe copy module, so the panel follows question navigation consistently.

- Nav uses a funnel variant while sharing the header and logo markup, so funnel-only phone navigation cannot restyle the default site header.
- Seller timeline normalization and display helpers live in seller-funnel.ts, so legacy inputs persist as canonical values and CRM/email labels agree.
- Seller question headings share QuestionTitle in a top-aligned centered column; a measured spacer aligns the reserved Back row with the first illustration card, so Back and progress stay fixed across steps.
- Public contact messages use server-only admin inserts and admin-only browser reads; their alerts reuse the seller-alert delivery configuration without sharing public write access.
- Admin CRM reads use a shared authenticated provider and explicit safe lead columns; manual inserts verify the admin role before loading the privileged client, so public funnel writes and tokens remain isolated.
- Lead scoring, focus filters, and financial aggregates are pure browser-safe helpers; database triggers own stage and task history, so every editing path records consistent activity.
- CRM QA examples stay TEST-only in db/seed.sql; screenshots are raw base64 files outside the app graph, so ordinary views never depend on demonstration data.

- /offers must mirror /sell except its phone-only header; reuse SellLandingPage, SellerFunnel, and the shared search/flow contract so future sell edits cannot drift.
- Paid offers attribution uses a separate first-touch storage key and a server-validated base path, so prior sell visits cannot mislabel offers leads.
