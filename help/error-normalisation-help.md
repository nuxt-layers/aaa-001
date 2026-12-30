# Error Normalisation — developer help

**Summary:** Use the library to translate source-owned failure facts into a safe public representation and a separately controlled diagnostic view. This guide illustrates the integration; [CONTRACT.md](../CONTRACT.md) alone defines the public interface, behaviour, installation and acceptance status. This is developer help, not a runtime Help contribution.

## 1. Where responsibility belongs

The originating artefact owns its predefined error codes, catalogue revision, provider-specific mappings, actual outcome, retry policy and disclosure authority. Define codes and message references in source-controlled catalogues. Do not register them with this library or copy its transformation rules into consuming code.

![Independent source ownership and the seven-operation library](diagrams/02-capability-boundaries.svg)

Each call is independent. The caller owns its result. The library cannot establish identity, entitlement, commitment, custody or whether repeating a domain operation is safe.

## 2. Normalise at the source boundary

1. Map a known provider failure to the source's primitive input code in trusted adapter code. Never use an exception message or request-supplied disclosure flag as authority.
2. Supply the source catalogue, trusted outcome and independent public and diagnostic approvals.
3. Return only the authorised public view to the consumer; keep the resolution and diagnostic view restricted. With no approval, the library returns the generic public representation.
4. Where the existence of a protected resource must be concealed, the source must also align response status, headers and observable behaviour.

![Catalogue validation and resolution](diagrams/01-catalogue-resolution.svg)

![Normalisation, public approval and independent diagnostic projection](diagrams/03-runtime-flow.svg)

![Source trust boundary, restricted diagnostic data and provider admission](diagrams/06-security-trust-boundary.svg)

All details of validation precedence, failure states, disclosure and limits are in the contract. A malformed catalogue or incompatible schema cannot be repaired by rerunning the business operation. Correlation and cause are existing opaque source references, never credentials; they can be included only in a recognised, authorised diagnostic result. There is no separate public correlation function.

### Worked example

The scheduler codes below are illustrative, not the scheduler's published contract.

```ts
import {
  normaliseError,
  formatStandardError,
  type Catalogue
} from '@nuxt-layers/error-normalisation'

const catalogue: Catalogue = {
  schemaVersion: 1,
  source: 'scheduler',
  revision: '1',
  definitions: [{
    inputCode: 'INVALID_CRON',
    code: 'scheduler.invalid_schedule',
    category: 'invalid',
    messageKey: 'scheduler.invalid_schedule',
    retry: 'no',
    field: 'schedule',
    correctionMessageKey: 'scheduler.schedule.correct'
  }]
}

// Trusted source code has rejected an invalid schedule and authorised these fields.
const result = normaliseError({
  catalogue,
  inputCode: 'INVALID_CRON',
  context: { outcome: 'rejected', correlation: 'trace-12345' },
  disclosure: {
    publicCode: true,
    publicField: true,
    publicCorrection: true,
    diagnostic: true,
    diagnosticCorrelation: true
  }
})

const problem = formatStandardError(result.public, {
  status: 422,
  title: 'Unprocessable Content'
})

// Send problem.body with its actual status and application/problem+json.
// Keep result.diagnostic, result.resolution and any problem.reason restricted.
```

The public view includes the approved field and correction key; it excludes the diagnostic correlation reference. The transport chooses status and message text independently. A presenter resolves approved message references using its own localisation resources, supplies a safe generic localised fallback if a key is missing and presents errors and corrections accessibly. Never display an exception, raw key or unapproved parameter to the user.

For a timeout or uncertain result, preserve the source's uncertainty. A qualified retry hint is not permission to repeat an operation; the source reconciles the effect and establishes repeat safety before acting.

## 3. Evidence and retention are separate from normalisation

The responsible source applies the governing policy and maps separately authorised facts to the appropriate provider's published contract. There is no automatic delivery from this library, and no universal error record.

![Source-owned retention and independent receipts](diagrams/04-retention-integration.svg)

![Prior-intent custody and protected effects](diagrams/05-audit-capture.svg)

| Provider | Purpose | Source responsibility |
|---|---|---|
| Logging | Diagnostic records | Submit approved diagnostic facts with the provider's required identity, scope and context; distinguish hand-off from confirmed durable acceptance. |
| Audit | Accountable assertions | Apply the required capture policy, submit actual independently established facts, and reconcile custody; never infer evidence from an error projection. |
| Observability | Technical observations | Submit declared instruments and bounded labels from actual observations; distinguish sampling, loss and pending intake from confirmed coverage or retention. |

When an operation requires prior-intent evidence, satisfy the required gate before the protected effect. If an effect is already committed, preserve that truth and apply the required separate outcome-evidence gate; never imply that an evidence failure rolled it back.

Source and provider responsibilities, acceptance checks and retained security-control traceability are described in [implementation assurance](../docs/implementation-assurance.md) and the [test specification](../docs/test-specification.md). Consult the responsible providers' public contracts for their current operations and delivery semantics; this guide does not authorise provider adoption.

## 4. Consumer checklist

- Install and import according to [CONTRACT.md](../CONTRACT.md), using the package root only. Do not import private helpers, initialise a registry or duplicate common rules.
- Own the catalogue and source-side exception translation. Use trusted plain records; exclude secrets, personal data, raw payloads and executable inputs.
- Establish outcome, authority, scope and retry safety from trusted source facts. Re-authorise reused results for the current audience.
- Keep diagnostics separate; authorise correlation and cause independently. Send only the approved public representation.
- Use caller-owned localisation, transport, recovery and evidence policy. Reconcile retention separately without replaying domain work.
- Verify consumption with the real package; consult the [verification requirements](../docs/test-specification.md) for independent and integrated acceptance. Synthetic fixtures are test-only.
