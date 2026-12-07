# Psychopharmacology Explorer

Alpha 0.1 engineering preview. No medication claims are published in this branch. This is an unvalidated educational reference, not clinical decision support.

Serve the checkout with a static HTTP server, then open `index.html` over HTTP. It uses relative URLs so it can run under a repository-prefixed path. There are no accounts, patient inputs, analytics, AI services, or runtime dependencies.

- `app/catalog.mjs`: evidence validation, search, filters and comparison logic.
- `app/app.mjs`: interface. Indication grouping is navigational; each claim keeps its exact qualifying language.
- `data/medications.json`: owner-reviewed data only. The empty state is intentional. Source type, URL and verification date are required; missing effects are unknown, not low risk.
- `tests/`: synthetic fixtures only. Run `node --test` with Node 24. For the browser smoke check, install Playwright and its Chromium build, then run `node tests/browser-smoke.cjs`.

## Review and release

Keep unreviewed data outside this public repository. After owner review, stage only the accepted claims in a separate PR, identify what the owner reviewed, rerun tests and review a mobile preview. Do not merge or publish until the owner authorizes the exact scope. No Pages workflow or publishing credentials are configured. Choose a hosting/access policy before enabling deployment. Manifest included; offline caching is deferred.
