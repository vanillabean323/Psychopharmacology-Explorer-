# Alpha 0.1 build specification
1. Implement static responsive application with search, symptom/indication filters, weight gain and other adverse-effect filters, medication cards and two-to-three-drug comparison.
2. Define structured medication and evidence schemas. Include class, generic/brand names, indication status, evidence strength and rationale, qualitative adverse-effect categories, source URLs and verification dates. Unknown values must remain unknown.
3. Populate 20–30 common medications across SSRIs, SNRIs, other antidepressants, anxiolytics, antipsychotics, mood stabilizers and ADHD agents using verified sources. If verification is unavailable, leave entries pending and exclude from clinical results.
4. Provide transparent filter logic, reset controls, empty states and accessible mobile UI. No patient inputs or individualized recommendations.
5. Add manifest and optional offline caching of static assets only; test relative URLs under GitHub Pages.
6. Add automated tests for schema, filtering, comparison and missing values. Configure GitHub Actions CI and Pages deployment on reviewed main branch changes; document required repository settings. Do not deploy unreviewed clinical data.
7. Open a pull request with screenshots or test notes, limitations and release notes for owner review.

## Alpha 0.1 review gates
- [ ] Review scope and confirm the repository and any preview remain private.
- [ ] Verify clinical records against each linked, formulation-specific primary source; record owner verdict on the exact data under review.
- [ ] Audit symptom crosswalks and qualitative adverse-effect classifications separately; keep unsupported or unmapped fields unknown.
- [ ] Verify tests run on the release commit and check narrow mobile layouts, keyboard use, and repository-prefixed paths.
- [ ] Confirm release destination, access restrictions, and owner authorization before merging or publishing.

## Foundation draft
- Foundation PR: public application code, empty reviewed catalog, synthetic tests and CI only.
- Next: owner review of the private source-linked medication draft; stage accepted claims in their own PR.
- The absence of a catalog entry or side-effect tag is not evidence of absence.
- Offline caching and deployment remain off pending a release plan.
