# Assertion execution and evidence handover

The normative requirements remain in `docs/test-specification.md`. The inventory
assigns all 252 IDs to a primary verification route: 175 repository-local tests
and 77 evidence checks. The latter include all 59 G4 integration requirements,
plus governance, cross-environment, packaged consumer, performance and
security assessments. The existing compile-time, conformance and performance
fixtures remain supporting checks; the inventory is not acceptance evidence.

## Run in authorised CI / owner environment

Follow the specification's exact accepted toolchain, frozen install and build
procedure before `pnpm test`. Node tests import the package root, not source
aliases. The root test command includes the named local and inventory suites.
The published ESM/declarations must be genuinely regenerated and reviewed.
Follow the existing independent browser and packaged installation procedures.

The separate Phase 1 (G3) acceptance command is:

```sh
ERROR_NORMALISATION_GATE=G3 \
ERROR_NORMALISATION_CANDIDATE=<full-candidate-commit-sha> \
ERROR_NORMALISATION_EVIDENCE=<absolute-path-to-evidence-json> \
node --test tests/acceptance/evidence.test.mjs
```

Set the placeholders to real values using your shell's syntax. G3 is the default and validates the 18 independent evidence routes. GOV-004 requires G4 to be explicitly recorded with status `Pending`, an evidence reference and its outstanding actions; G4 observations are not executed or treated as passed in this phase. Once the authorised host platform is integrated, set `ERROR_NORMALISATION_GATE=G4` to validate all 77 evidence routes (including 59 G4 observations); GOV-004 then requires G4 status `Passed` and no outstanding applicable blockers, failures or not-run checks. Evidence must
be produced by the responsible consumer/provider or accepted assessor against
the exact candidate. Run the actual provider tests in their own repositories
and attach immutable execution reports, not simulated passing records. Do not
check private receipts or raw exception data into this repository.

Evidence JSON shape:

```json
{
  "candidateSha": "<40-character candidate SHA>",
  "observations": [
    {
      "id": "<normative assertion ID>",
      "candidateSha": "<same candidate SHA>",
      "origin": "actual-integration",
      "executor": "<responsible execution identity>",
      "sourceRevision": "<exact source revision>",
      "consumerRevision": "<exact consuming capability revision>",
      "providerRevision": "<exact provider revision when applicable>",
      "providerContractRef": "<accepted contract reference>",
      "executionRef": "<actual test execution reference>",
      "evidenceRef": "<immutable evidence reference>",
      "observed": {}
    }
  ]
}
```

The named checks in evidence.test.mjs define required observed fields and
comparisons per assertion. Non-integration rows use actual-execution or
accepted-assessment origins; provider revision is required for LOG/AUD/OBS/SINK.
No external evidence manifest has been supplied; all routes applicable to the selected gate are required. Missing or
duplicate observations fail the named test. The evidence validator checks
structure, relationships and expected outcomes; it cannot authenticate
externally supplied evidence. Reviewers must establish authenticity,
traceability, applicable controls and owner acceptance against the source
reports. Neither this validator nor a synthetic fixture proves a provider's
behaviour. No gate is certified by this test implementation alone.

G1 design and G2 implementation are accepted through architecture PR #270 and artefact PR #10. The owner reported 507 passing local tests, zero failures or skips, against master revision `f8a06972dde08fecb022f404a80160419fc66d02`; see the [test specification](../../docs/test-specification.md) for reference workload results and evidence limitations. Corrected-candidate local verification is complete. G3 independent evidence remains outstanding; G4 is deferred. No independent consumer or evidence-validator execution is claimed.

## Independent package consumer (G3)

`independent-consumer.mjs` runs the complete shared mock vector set against the installed package root in both Node and an ES2022 browser. It also measures maximum valid catalogue, unknown code and oversized rejection paths (10,000 warmed calls each), checks bounded output and reports environment and timings. No package source is compiled by the consumer. The development compiler may transpile the **test-only** TypeScript fixture into an ESM file before copying it to the isolated consumer; this does not compile the artefact.

Pack the exact clean candidate with `pnpm pack`, install the resulting tarball in a new temporary consumer using a genuine lockfile, and capture the tarball digest, package inventory, candidate SHA and selected root exports. Copy the harness into that directory as `independent-consumer.mjs` and the transpiled fixture as `error-normalisation-mock-data.mjs`. Execute the harness using Node directly; save its JSON report. For the browser, serve that directory on loopback, use an import map mapping `@nuxt-layers/error-normalisation` to the installed package's root runtime export (`./node_modules/@nuxt-layers/error-normalisation/runtime/index.js`), and include `<pre id="result">` and `<a id="download" hidden>` in the HTML. The harness displays JSON and exposes a download. Compare the two reports' `results` exactly, record the actual reference environments, and retain both reports. Capture allocation/linearity and security evidence separately; timing or sampled process heap alone is not proof of isolated peak allocation. Also perform unchanged-source upgrade verification of Theme Manager and Clock against their actual prior pins; do not update their accepted baseline as part of this assessment.

The evidence manifest must express actual observations with immutable references, not be generated as passing from an unexecuted check. See the named rules in `evidence.test.mjs`.
