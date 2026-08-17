# Project TODO

- [x] Build a refined Arabic RTL dashboard shell for Sim Racing Shorts Studio
- [x] Add authenticated video idea management with title, hook, target platform, production status, and planned publish date
- [x] Enforce Arabic production statuses: فكرة / قيد الإنتاج / منشور
- [x] Add video detail editing for full script, hook, description, hashtags, and MODO.US compliance notes
- [x] Support only YouTube, Instagram, and X as view-tracking platforms
- [x] Add manual per-platform view entry for YouTube, Instagram, and X
- [x] Calculate estimated earnings at the fixed rate of $0.15 per 1,000 views
- [x] Prevent changing the fixed campaign earnings rate in the UI or API
- [x] Build dashboard KPI cards for published videos, estimated total views, and estimated total earnings
- [x] Add weekly publishing schedule with planned dates, videos, and production statuses
- [x] Add reusable Hook template library and quick-use flow when creating a video
- [x] Add MODO.US campaign guidance page with content requirements, logo rules, supported platforms, and payout rates
- [x] Add responsive empty, loading, error, and success states
- [x] Add Vitest coverage for fixed earnings calculations, supported platform validation, status validation, and core procedures
- [x] Run typecheck, tests, and visual verification
- [x] Save a checkpoint after all completed items are marked complete

- [x] Implement a true current-week publishing schedule with week context and day grouping
- [x] Add explicit loading and error states for dashboard, videos, hooks, performance, and campaign queries/mutations
- [x] Add Vitest procedure-level tests for video CRUD, view updates, dashboard summary, and invalid platform/status rejection

- [x] Add successful procedure tests for videos.create, videos.update, and videos.remove
- [x] Add successful procedure test for videos.views fixed-rate earnings response
- [x] Add dashboard.summary aggregation test

- [x] Strengthen videos.update success test to assert updated values reach the database mock
- [x] Strengthen videos.remove success test to assert both performance and video delete paths run

- [x] Add AI generation for English Hooks and video scripts
- [x] Persist generated AI outputs per video with type, content, and timestamps
- [x] Add generate, save, regenerate, and apply-to-video UI flows
- [x] Add tests for AI output validation, persistence, and apply-to-video behavior

- [x] Add an explicit Regenerate action for saved AI drafts
- [x] Strengthen AI persistence test to assert saved videoId, type, content, and model fields
- [x] Add AI failure tests for empty and malformed model output

- [x] Add a US-focused weekly publishing schedule with explicit timezone and per-platform slots
- [x] Add a schedule automation workflow in GitHub that prepares due content and sends notifications without auto-publishing
- [x] Add schedule configuration and approval guardrails so publishing remains manual until explicitly enabled
- [x] Add tests for timezone conversion, due-item selection, and no-auto-publish behavior

- [x] Add deterministic time override and automated tests for due-slot selection
- [x] Add GitHub workflow lint and no-auto-publish assertions

- [x] Add an explicit notification channel for due-content reports
- [x] Add workflow syntax validation in CI
- [x] Add a CI assertion that the workflow remains approval-only and cannot trigger any publish action automatically
