# Maestro flows (AGENTS-FE §7)
Device/emulator runs. Needs the API on :3200 (`seed:ref`, `seed:demo`) and a dev build with `EXPO_PUBLIC_API_URL=http://10.0.2.2:3200/v1` (Android emulator) and `EXPO_PUBLIC_DEV_TOOLS=1`.
Run one: `maestro test .maestro/01-new-student.yaml`; all: `maestro test .maestro`.
Flows 1, 3 (to submit) and parts of 4 are also covered by the Playwright web gate in `e2e/`. Flows 2, 4 (QR/offline) and 5 need screens built in later milestones; they are authored now and refer to labels that will exist then.
