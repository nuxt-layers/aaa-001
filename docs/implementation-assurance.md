# Error Normalisation — implementation assurance

**Summary:** Retains the requirement identifiers and security-control applicability mapping used by the [test specification](test-specification.md) §15 and the independent acceptance evidence. This is a technical traceability companion, not a second conceptual design or public contract.

The approved Error Normalisation design and descriptor are identified in [RESOURCES.md](../RESOURCES.md). [CONTRACT.md](../CONTRACT.md) is the sole consumer integration authority. Consult the test specification for the exact assertions, gate dispositions and execution evidence.

## Requirement cross-reference

| Requirement | Scope | Authority and implementation surface |
|---|---|---|
| EN-A01 | Applicability and boundaries | Contract §§1–3, 4.1, 4.11, 5–7; root package, no infrastructure, service ports, state, presentation or native help |
| EN-01 | Source-owned catalogue | Contract §§2, 3, 4.2–4.3; `resolveDefinition` |
| EN-02 | Safe inspection, bounded work and projections | Contract §§2, 3, 4.1, 4.6, 8.4; all operations |
| EN-03 | Classification and retry qualification | Contract §§4.4–4.5; `classifyError`, `qualifyRetryAdvice` |
| EN-04 | Normalisation and disclosure | Contract §§4.6–4.7; `normaliseError`, `sanitiseError` |
| EN-05 | Message references and private diagnostic projection | Contract §§4.7–4.8; `prepareMessageReference` and internal normalisation behaviour |
| EN-06 | Standard HTTP error formatting | Contract §4.9; `formatStandardError` |
| EN-07 | Security and threat applicability | Control mapping below; security and privacy standards in RESOURCES.md |
| EN-C01 | Source catalogue ownership and revisioning | Contract §§3, 4.3, 8.2; source's public contract |
| EN-C02 | Provider boundary and known error mapping | Contract §§3, 4.1; source adapter |
| EN-C03 | Actual outcome, repeat safety and recovery | Contract §§3, 4.4–4.5; source operation |
| EN-C04 | Authorisation, audience separation and concealment | Contract §§4.6–4.7, 5; source and presenter |
| EN-C05 | Restricted diagnostic use | Contract §§4.6–4.7, 8.2; authorised source |
| EN-C06 | HTTP, messages and accessible presentation | Contract §§4.8–4.10, 6; transport and presenter |
| EN-C07 | Integration and compatible upgrades | Contract §§1, 8.3, 8.5; package and consuming owner |
| EN-C08 | Source-owned event flow | Contract §§4.11, 8.2; source operations, not library emissions |
| EN-C09 | Provenance and independent disclosure | Contract §§3, 4.7, 5, 8.2; each source/provider boundary |
| EN-C10 | Logging diagnostics | Source and Logging public contracts; test specification §11.1 |
| EN-C11 | Audit accountability and custody | Source and Audit public contracts; test specification §11.2 |
| EN-C12 | Observability technical monitoring | Source and Observability public contracts; test specification §11.3 |
| EN-C13 | Separate persistence, failure and reconciliation | Source/provider public contracts; test specification §11.4 |

The EN and SC identifiers are retained traceability labels, not new interfaces or independent requirements. T01–T18 and the primary assertion routes remain in [the test specification](test-specification.md). The library implementation is in `shared/index.ts`; `runtime/` is regenerated from it. See [the actual test inventory](../tests/acceptance/assertion-inventory.json) and [evidence handover](../tests/acceptance/README.md) for execution routes.

## Security-control applicability

Assets include source catalogue semantics, disclosure and outcome integrity, diagnostic references, host availability and package integrity. The source adapter establishes the trust boundary; the library validates supported trusted plain data, never reads the opaque raw exception and cannot authenticate the source. Source-to-provider admission and build/package resolution are separate boundaries.

The following SC-01–09 mapping is retained from the design/build assurance proposal for G3 evidence. The ASVS 5.0.0 identifiers are proposed control references and require exact applicable-release and control validation by the responsible assessor against the governing Security Standard and the OWASP ASVS entry in [RESOURCES.md](../RESOURCES.md). No row is represented as verified or as application certification.

| Control ID / threat | Required control and residual risk | Requirement / ASVS 5.0.0 | Evidence / owner |
|---|---|---|---|
| SC-01 Disclosure / confused deputy | Independently deny mapped views by default; exact allowlists, no raw read; source may still wrongly approve a valid token or disclose full result | EN-02,04,05; 16.5.1, 15.3.1 | NRM, COR, SEC, INT; library + source |
| SC-02 Cross-call and cross-tenant leakage | No mutation, retained state, registry or input sharing; source reauthorises scope and concealment on every use; library cannot authenticate | EN-02,04, EN-C04; 15.3.1, 16.5.1 | STA, INT; library + source |
| SC-03 Availability / resource exhaustion | Positive structural bounds, reject list length before reading entries; linear local work, bounded output; source rate/aggregate limits are not library controls | EN-01,02; 2.1.1, 2.2.1, 15.1.3, 15.2.2 | RES, PERF, SEC; library, source/host |
| SC-04 Property-path, prototype and type confusion | Named own data descriptors only; no coercion, spread of unknown data or interpreted names; use safe local maps; contractual token syntax | EN-01,02,05; 15.3.5, 15.3.6, 2.2.3 | SEC, MSG, RES; library |
| SC-05 Executable/excessively complex input | No getter invocation or raw inspection, never enumerate opaque proxy; trusted plain records only; outside-boundary proxy inspection cannot be made generally safe | EN-02,04; 2.2.1, 15.3.5 | SEC, NRM, STA; library + source |
| SC-06 Failure or forged outcome | Validated resolution and safe fallback; preserve source uncertainty; hint never authorises retry; no inferred identity, custody or commitment | EN-03,04,06, EN-C03; 16.5.3 | CLS, RET, NRM, FMT, INT; library + source |
| SC-07 Unsafe HTTP representation | Exact body allowlist; reject diagnostic-only keys and invalid status, text or URI; no fetch; transport separately establishes authority and presentation encoding | EN-06, EN-C06; 15.3.1, 16.5.1, 16.5.3 | FMT, INT; library + transport |
| SC-08 Supply chain / compromised distribution | Root-only ESM/declarations; zero runtime/peer dependencies, scoped dev-only inventory and genuine lockfile, trusted registry/commit pins, approved remediation deadlines, protect CI and compare generated outputs; never deploy test doubles | EN-02, EN-A01; 15.1.1, 15.1.2, 15.2.1, 15.2.3; 15.2.4 (L3 applicability review) | ARC, CMP, CON, SEC-017–020; library/repository maintainer |
| SC-09 False custody, exposure or sink outage | Source-specific approved submissions, distinct receipts, reconcile identity/content; provider-enforced retrieval, retention and integrity; no recursive reporting or false finality | EN-C08–13; 16.5.2, 16.5.3, 16.4.1–3 | LOG, AUD, OBS, SINK; consuming source/providers |

Record the exact control reference/revision, applicable requirement, responsible owner, assessment evidence and residual risk for each control; confirm applicability against the accepted security programme. The source owns caller authentication, disclosure decisions, rate limits, redaction, transport encoding and legally required evidence. Providers own admitted records, retrieval, integrity and retention. The library has no retained state, provider emissions or application-level exception handler. Never introduce secrets or real user data into fixtures or evidence.

A source must reconcile distinct delivery receipts and preserve actual effects, independently of normalisation. Prior-intent and actual-outcome Audit obligations cannot be met by a diagnostic projection. See the [developer help](../help/error-normalisation-help.md#3-evidence-and-retention-are-separate-from-normalisation) and the normative integration assertions for the applicable gate.
