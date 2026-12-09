# Roadmap
- Alpha 0.1: 20–30 common psychiatric medications; symptom and adverse-effect filters; side-by-side comparison; source links; mobile-first UI.
- Alpha 0.2: receptor pharmacology, metabolism, half-life and dose-dependent effects.
- Alpha 0.3: general treatment pathways and evidence-supported alternatives, without patient inputs.
- Alpha 0.4: expanded evidence library and update process.
- Alpha 0.5: local nonclinical preferences and saved medication comparisons.
- 1.0: expanded verified database, interaction reference and validated calculators.
Scope is educational reference only. No patient data functionality.

## Alpha 0.1 status
The static foundation supports indication and status filtering, source-linked evidence, and aligned comparisons. The bundled catalog is empty pending owner review of source-linked claims. Review and release remain pending.

## Next clinical and engineering work

- Establish consistent indication, adverse effect, and pharmacology terms during review of the first catalog. Preserve formulation and population qualifiers in each claim.
- Add typed, unit-bearing pharmacokinetic and quantitative outcome fields once verified records establish which quantities are comparable. Keep qualitative effects separate from quantified outcomes.
- Measure download and filtering latency as the reviewed catalog grows. Consider indexed or partitioned data only if the single-file design becomes a bottleneck.
