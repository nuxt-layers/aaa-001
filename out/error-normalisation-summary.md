# `@nuxt-layers/error-normalisation` — Repository Summary

## 1. What it offers

A small, **stateless, framework-independent TypeScript/ESM library** (v0.1.0, contract 1.0.0, catalogue schema 1, MIT, no runtime dependencies) that turns an artefact's own error codes into:

- a **public view** that is safe to show (nothing disclosed unless explicitly approved), and
- a separate **diagnostic view** for source-side diagnosis (outcome, severity, correlation/cause references).

Core capabilities:

- Validate a bounded error catalogue and resolve a code to a definition.
- Classify errors and qualify retry advice against attested outcome facts (retry is never a permission to repeat work).
- Normalise/sanitise errors with per-field, per-audience disclosure flags (deny by default).
- Prepare message references (keys + approved parameters) for translation; it does not translate.
- Format an approved public view as RFC 9457 Problem Details (transport owner supplies status/title).

Not in scope (consumer's job): defining codes, extracting codes from exceptions, authorisation, retries/compensation, translation/presentation, sending responses, storing evidence.

Status: G1 design and G2 implementation accepted; G3 independent acceptance pending; not yet an accepted operational release.

## 2. API endpoints

**None.** No HTTP endpoints, events, components, composables, routes, screens, storage or queries. It is a pure in-process library.

## 3. Type operations (public exports)

Single entry point: the package root (`runtime/index.d.ts`).

**Constants:** `SCHEMA_VERSION` (1), `LIMITS` (token 96, definitions 256, messageParameters 16, resultBytes 16384, problemBytes 65536, title 256, detail 2048, uriReference 2048).

**Union types:**
| Type | Values |
|---|---|
| `Category` | invalid, unauthenticated, forbidden, not_found, conflict, throttled, unavailable, internal, unclassified |
| `Severity` | info, warning, error, critical |
| `Retry` | yes, no, conditional, unknown |
| `Outcome` | rejected, failed, cancelled, timed_out, uncertain, unknown, not_committed, committed |
| `Resolution` | recognised, unknown, invalid, incompatible |

**Interfaces / result types:** `Definition`, `Catalogue`, `MessageParameter`, `Context`, `Disclosure`, `MessageReference`, `Projection`, `Diagnostic` (extends Projection), `Result`, `NormaliseRequest`, `DefinitionResolution`, `Classification`, `ResponseFacts`, `ProblemDetails` (extends Projection), `FormatResult` (`formatted` | `fallback` with reasons `invalid-public-view`, `invalid-response-facts`, `projection-failed`).

## 4. Commands a consuming module calls

```ts
import {
  normaliseError, sanitiseError, resolveDefinition, classifyError,
  qualifyRetryAdvice, prepareMessageReference, formatStandardError,
  SCHEMA_VERSION, LIMITS,
  type Catalogue, type Definition, type Context, type Disclosure, type Result
} from '@nuxt-layers/error-normalisation'
```

| Operation | Syntax | Returns |
|---|---|---|
| `normaliseError` (preferred) | `normaliseError({ catalogue, inputCode?, context?, disclosure? })` | `Result` (`resolution`, `public`, `diagnostic`) |
| `normaliseError` (legacy) | `normaliseError(raw, inputCode, catalogue, context?, disclosure?)` | `Result` |
| `sanitiseError` | same two signatures as `normaliseError` | `Result` |
| `resolveDefinition` | `resolveDefinition(inputCode, catalogue)` | `DefinitionResolution` |
| `classifyError` | `classifyError(inputCode, catalogue, context?)` | `Classification` (resolution + retry + outcome) |
| `qualifyRetryAdvice` | `qualifyRetryAdvice(definition, context?)` | `Retry` |
| `prepareMessageReference` | `prepareMessageReference(key, field?, parameters?, correctionMessageKey?)` | `MessageReference` (invalid key → `{ key: 'error.unclassified' }`) |
| `formatStandardError` | `formatStandardError(publicView, { status, title, type?, detail?, instance? })` | `FormatResult` (body is Problem Details or a 500 fallback) |

Only `Result.public` or a formatted body may leave the trusted boundary; `diagnostic`, resolutions and classifications are source-side only.

Install (pin an exact revision):
```json
"@nuxt-layers/error-normalisation": "github:nuxt-layers/error-normalisation#f8a06972dde08fecb022f404a80160419fc66d02"
```
Requires Node.js ≥ 26 or ES2022 browsers; no initialisation or registration call.

## 5. Inputs the artefact expects

| Input | Shape / rules | Owner |
|---|---|---|
| **Catalogue** | `{ schemaVersion: 1, source, revision, definitions[≤256] }`; source/revision are tokens (≤96 chars) | Source artefact |
| **Definition** | `inputCode`, `code`, `category`, `messageKey`, `retry` (required); `severity`, `field`, `correctionMessageKey` (optional). Input codes unique; shared `code` entries must agree | Source artefact |
| **Input code** | A token, or omitted (→ `unknown`); `null`/non-token → `invalid`. Library never extracts it from an exception | Source adapter |
| **Context** | `outcome`, `retrySafe`, `correlation`, `cause`, `parameters` (1–16 `{name, value: string\|number\|boolean}`, unique names) — attested facts only | Source |
| **Disclosure** | Booleans: `publicCode/Field/Correction/Parameters/Source/Outcome`, `diagnostic`, `diagnosticField/Correction/Parameters/Correlation/Cause`, legacy `correlation`. Only an own data property equal to `true` grants; all else denies | Source / authorised host |
| **Response facts** | `status` (integer 400–599), `title` (1–256), optional `type` (URI ref, default `about:blank`), `detail` (≤2048), `instance` (URI ref, not `about:blank`) | Transport owner |

Size limits: result ≤16 KiB, Problem Details ≤64 KiB (UTF-8 JSON). Secrets, personal data, raw messages, stacks and provider text must not be placed in catalogues, parameters, references or response facts.

## 6. Caller obligations (summary)

- Establish identity, scope and authority to disclose before using a result; never derive disclosure from client claims.
- Give identical public views for `forbidden` and `not_found` where existence must be concealed.
- Translate message keys, show a generic error for missing keys, and do not auto-retry based on `retry`.
