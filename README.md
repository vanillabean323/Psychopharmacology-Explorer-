# Psychopharmacology Explorer

Alpha 0.1 engineering preview. No medication claims are published in this branch. This is an unvalidated educational reference, not clinical decision support.

Serve the checkout with a static HTTP server, then open `index.html` over HTTP. It uses relative URLs so it can run under a repository-prefixed path. There are no accounts, patient inputs, analytics, AI services, or runtime dependencies.

Choose an indication and approval status to discover medications. Open **More filters** for class, adverse effect and qualitative category, or pharmacology category and target. Add two or three medications and open **View comparison** to align claims by indication, adverse effect, and pharmacology. Set a comparison indication to narrow the indication rows while keeping other evidence visible. Expand any claim to see its source, evidence type, verification date, and rationale when provided.

- `app/catalog.mjs` validates reviewed evidence, filters records, and aligns comparison rows.
- `app/app.mjs` renders the interface. Grouping labels support navigation while claim labels retain their exact qualifying language.
- `data/medications.json` contains only owner-reviewed records. The bundled catalog is intentionally empty.
- Run `node --test` with Node 24. With Playwright and Chromium installed, run `node tests/browser-smoke.cjs` to exercise the 320px layout and repository-prefixed path. Tests use synthetic evidence.

## Evidence fields

Each medication has an `id`, `name`, `className`, `reviewStatus`, optional `brands`, and arrays of claims. Each accepted claim has a `label`, HTTPS `sourceUrl`, `evidenceType`, and `verifiedOn` in YYYY-MM-DD format. Use `rationale` to carry source-specific context.

| Array | Claim fields |
| --- | --- |
| `indications` | `status` is FDA-approved or off-label. Optional `group` aligns related indications while preserving each exact claim label. |
| `effects` | `level` is a documented qualitative category. Store context in the claim and rationale. Missing values remain unknown. |
| `pharmacology` | `category` groups the claim by domain, such as receptor, metabolism, or half-life. Optional `target` provides a controlled label for browsing and comparison. The claim label carries the actual finding and its qualifiers. |

Only reviewed records with usable evidence appear in the interface. Runtime checks validate record structure and provenance fields. Clinical verification and consistent grouping labels require editorial review. The client reads the catalog in one request and limits the initial result view to 24 cards. If the dataset grows beyond a practical single download, measure on mobile before introducing a search index or splitting the catalog.

## Review and release

Keep unreviewed data outside this public repository. After owner review, stage only the accepted claims in a separate PR, identify what the owner reviewed, rerun tests and review a mobile preview. Do not merge or publish until the owner authorizes the exact scope. No Pages workflow or publishing credentials are configured. Choose a hosting/access policy before enabling deployment. Manifest included; offline caching is deferred.
