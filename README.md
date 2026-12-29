# Job board

A small job board built with Node.js 20+ and no third-party packages. The jobs and companies are fictional.

## What I built

- Added a **Save** action to each job and a **Saved jobs** section on the same page.
- Added `POST /api/saved`, `GET /api/saved`, and `DELETE /api/saved/:jobId`.
- Persisted saved job IDs in `saved.json`, so saved jobs survive page reloads and server restarts. Job details remain in `jobs.json`.
- Prevented duplicate saves and returned clear `400` / `404` errors for invalid or unknown job IDs.
- Added API tests for adding, listing, removing, duplicate saves, invalid input, and persistence.

## Run it

You need Node.js 20 or newer. No install step is required.

```sh
npm start
# Open http://localhost:3000
```

In another terminal, run:

```sh
npm test
```

## One design decision

I store only job IDs in `saved.json`, rather than copying complete job objects. This keeps `jobs.json` as the single source of truth and avoids saved copies becoming stale if job details change.

## What I would do next

I would add student accounts so each person has a private saved list, then add browser-level tests for the save and remove interactions.

## Tool use

I used ChatGPT to help implement the feature, write the tests, and update this README. I reviewed and adjusted the implementation and test coverage.
