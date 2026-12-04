# Services Port
- [x] Port service directory, cleanout pages, remodeling page, and navigation edits.
- [x] Add service-lead admin functions, viewer, and tabs without database changes.
- [x] Verify mobile/desktop navigation and forms without submitting leads; run rule tests.
- [x] Record changed files and commit; do not publish.
- [x] Add Coming Soon specialty cleanup services: /coming-soon route, services grid, custom thank-you steps.

# AI Photo Quote
- [x] Add quote requests and private photo uploads without changing existing data.
- [x] Add approved pricing, Photo Quote form, and service-page sections.
- [x] Add supported server-function endpoint and PIN-protected Photo Quotes review.
- [x] Verify 52 new pricing/security tests, anonymous privacy, and full manual-fallback submission/admin readback; commit without publishing.
- [x] Activate approved Gemini 3.8 Flash and run S1–S4 directly through the gateway without database or storage writes.
- [x] Delete only the specified earlier QA request and its private photo.
- [x] Apply two byte-identical owner thumbnails and supplied registry/hero/form files; verify 53 tests and all three pages at desktop/mobile sizes; commit without publishing.

# Seller Lead Funnel — Draft Part 1
- [x] Add private seller-lead storage, admin roles, and token-secured server functions.
- [x] Add address autocomplete and preserve the /sell hero while navigating to the new funnel.
- [x] Build the 12-step resumable funnel, consent capture, optional map, and thank-you screen.
- [x] Add only missing SMS language to Privacy and Terms with legal-review notes.
- [x] Run focused tests, typecheck/build, full Playwright submission, and anonymous-access checks; commit without publishing.

# Lead CRM Back Office — Draft Part 2
- [x] Add stage-change timestamps and realtime support without changing existing lead data.
- [x] Add admin sign-in, password reset, role guard, responsive shell, and noindex metadata.
- [x] Move the existing PIN-based service lead page to /admin/service-leads unchanged.
- [x] Build seller-lead KPIs, URL filters, sortable table, detail sheet, consent evidence, and deletion.
- [x] Build pipeline configuration, KPIs, Kanban/List views, drag-and-drop, and optimistic stage updates.
- [x] Verify typecheck/build, mocked admin flows and drag PATCH, signed-out redirects, and anonymous/non-admin RLS.
- [x] Commit the draft changes without publishing or creating auth users.

# Lead Alerts + Settings — Draft Part 3
- [x] Add admin-only notification recipients and seller-lead alert delivery tracking.
- [x] Build responsive new/completed alert HTML and text templates with focused tests.
- [x] Add Settings recipient management, delivery status, test alert, and HTML preview.
- [x] Wire non-blocking, idempotent new/completed alerts after lead writes.
- [x] Open lead detail from CRM links and show alert delivery status in lead details.
- [x] Verify rendering, provider configuration, permissions, and cleanup QA rows.
- [x] Run final desktop/mobile QA and commit without publishing.
- [ ] Complete sender setup and one real test send (blocked: no Lovable email domain or Resend credentials configured).

# Funnel Visual Follow-up
- [x] Apply exact desktop spacing, original illustration scaling, and lead sender default.
- [x] Verify all four desktop measurements, step/question screenshots, 110 passing tests, and clean automatic build; remove both temporary QA leads and commit without publishing or accepting.

# Superseding Light Funnel Panel
- [x] Install supplied panel/copy/progress files and full-height shell; remove all step-number labels.
- [x] Verify fold/legal line at all four sizes, cards/house separation, owner/agent fades, mobile, unchanged sender default, 110 passing tests and automatic build; commit without accepting or deploying.

# Funnel Header Progress
- [x] Apply exact attached header shell, progress, and logo-free illustration.
- [x] Verify four desktop sizes, question step, mobile, 110 passing tests and clean automatic build; remove temporary QA lead and commit without accepting or deploying. Check hosted preview freshness after commit.

# Shared Site Nav on Funnel
- [x] Apply exact supplied shell/progress with unchanged Nav and no footer.
- [x] Verify all four desktop fold/legal measurements, question step, mobile, identical /sell header geometry, 110 passing tests and clean automatic build; commit without accepting or deploying.
- [x] Confirm preceding shared-Nav commit fba3cf1 is served by the hosted preview.

# Funnel Phone Header, Spacing, and Timelines
- [x] Apply supplied Nav/progress/shell and canonical timeline migration/labels.
- [x] Verify 116 rule tests, all eleven question steps at four desktop sizes, full-height Continue/legal lines, mobile, and clean automatic build; remove temporary QA leads.
- [x] Commit this draft without accepting, deploying, or merging.
- [x] Confirm hosted preview serves phone-header commit 7926e46.

# Funnel Pinned Progress and Unclipped Art
- [x] Apply supplied shell, shared question title, unclipped bubble, and shorter desktop map.
- [x] Verify every step at four desktop sizes and mobile: progress top 92px with zero spread, no scrolling, one-line question titles, and unclipped bubble with positive clearance; 116 tests pass and automatic build is clean.
- [x] Remove all six temporary TEST leads; commit draft only without accepting, deploying, or merging.
- [ ] Confirm hosted preview serves the new commit (requires platform commit sync).

# Public Contact Form + Messages Inbox
- [x] Add private contact-message storage and a validated, spam-guarded public submission server function.
- [x] Build the /contact form with optional phone/SMS consent and accessible validation/success states.
- [x] Add the admin Messages inbox, detail view, navigation, and contact alert email without changing seller-funnel behavior.
- [x] Add and run contact/seller regression tests; verify public submission and draft-only TEST storage, then commit without accepting, deploying, or merging.

# DEV-2 Funnel Back Alignment
- [x] Top-align illustration cards and align the reserved Back row with the first card; tighten only step-1 form internals.
- [x] Verify exact Back alignment on every step at four desktop sizes, mobile spacer behavior, pinned progress, one-line headings, bubble clearance, full navigation, and 127 regression tests; commit in this draft only.
- [x] Resolve step-1 short-desktop fold with the five supplied margin changes: legal gaps 15px / 15px / 4.72px / 15px at 1512x800 / 1440x800 / 1366x700 / 1280x720; zero page/main scrolling, unchanged 0px Back/card delta, and 127 passing tests.

# Step-1 v6 Restoration + Panel Spacing
- [x] Restore only step 1 to the dcfc3cf form and spacer layout, without its reserved Back row.
- [x] Lower the left-panel headline/cards and verify Back alignment, fold fit, bubble clearance, and regression tests; commit this draft only.

# Real-Data CRM Rebuild — Draft Only
- [x] Add admin-only deal fields, activities, tasks, goals, read state, and manual lead creation (0008; 0009 explicitly revokes inherited public grants).
- [x] Rebuild admin shell, dashboard, shared table/pipeline, detail page, notifications, and goals; preserve public pages.
- [x] Add score/focus/aggregate/security tests; 149 tests pass, including real anon/non-admin denial and stage-trigger integration.
- [x] Add ten TEST-only example leads, three tasks, notes/history and zero goals; verify signed-in manual lead, deal/task/note readback, real drag, collapse persistence and mobile. Temporary action-check leads removed.
- [x] Prepare feature work and six requested raw-base64 screenshots for separate commits; no publishing or acceptance.
- QA note: action workflow had no console errors; capture workflow intermittently emitted a React development mount warning, with no runtime failures.

# Admin Shell Layout v2
- [x] Use a neutral admin background, simplified three-item sidebar, top-aligned collapse control, and profile/top-bar destination links.
- [x] Verify the existing QA admin at 1512x800, 149 passing regression tests, working direct destinations, and separate layout/screenshot commits.

# Admin Sidebar Polish v3
- [x] Center the expanded logo, move the circular collapse control onto the sidebar edge, and use neutral charcoal sidebar tokens.
- [x] Verify expanded and collapsed states at 1512x800, 149 passing regressions, clean preview build, and separate code/screenshot commits.

# Offers Paid Landing Twin — Current Draft Only
- [x] Extract shared sell landing and add phone-only offers routes with shared funnel/search.
- [x] Keep paid attribution separate and add noindex without changing sell or CRM.
- [x] Run 156 passing regression tests and verify identical landing markup, navigation, headers, noindex, campaign capture, and unchecked SMS defaults without submitting leads.
- [x] Prepare feature and four verified raw-base64 QA screenshots for separate feature/temporary screenshot commits; never accept or deploy.
- [x] Fix shared mobile hero clipping and logo-row overflow at 360/390 while preserving desktop.
- [x] Remove all temporary QA screenshots, run regression and browser checks, and commit without accepting or deploying.
