# @nuxt-layers/error-normalisation

> **AI-driven development.** This repository is part of Nuxt Layers, an experimental initiative that develops software with AI under human direction. The project owner decides requirements, governance, acceptance and releases. All contributions meet the same standards; see [CONTRIBUTING.md](CONTRIBUTING.md).

A small, stateless TypeScript library that turns an artefact's own error codes into consistent results that are safe to show, with a separate view for diagnosis. It needs no framework, service, storage or configuration.

## Is it for you?

| It does | It leaves to you |
|---|---|
| Validate your error catalogue and classify a code | Define your codes and extract them from exceptions |
| Disclose nothing unless you explicitly allow it | Decide who may see what |
| Qualify retry advice against what you know about the outcome | Retry, reconcile or compensate |
| Prepare message references for translation | Write, translate and present messages |
| Format RFC 9457 Problem Details | Choose the status and send the response |

## Status

G1 conceptual design and G2 implementation accepted. All seven operations are implemented in ESM with TypeScript declarations. On 26 December 2026 the owner verified revision `f8a06972dde08fecb022f404a80160419fc66d02`: **507 tests passed, zero failures or skips**; build and typechecks passed.

G3 independent acceptance remains pending; G4 is deferred until the host application test platform is established. Package version remains `0.1.0`. No accepted operational release is claimed.

## Getting started

Use [CONTRACT.md](CONTRACT.md) alone to install, call and integrate this artefact. It specifies every public operation and source-owned responsibility. [Developer help](help/error-normalisation-help.md) provides an illustrated explanation, not additional integration requirements.

## Local development

From the repository root, synchronise to the intended revision and run:

```powershell
pnpm install --frozen-lockfile
pnpm test:local
```

Use the versions in [toolchain.json](toolchain.json). The command regenerates the runtime, typechecks the source and contract fixtures, then runs the full local suite. Review unexpected generated-output changes; never edit `runtime/` by hand. The test suite and synthetic fixtures are development-only.

For formal independent and integrated acceptance, see the [test specification](docs/test-specification.md) and [acceptance evidence handover](tests/acceptance/README.md).

## Documentation

| Document | Holds |
|---|---|
| [CONTRACT.md](CONTRACT.md) | The complete public contract and how to verify conformance |
| [Developer help](help/error-normalisation-help.md) | Source usage and responsibility diagrams |
| [Implementation assurance](docs/implementation-assurance.md) | Requirement cross-reference and security-control applicability |
| [Test specification](docs/test-specification.md) | Normative verification requirements and recorded evidence |
| [CHANGELOG.md](CHANGELOG.md) | Major changes |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [AGENTS.md](AGENTS.md) | Instructions for machine-assisted work |
| [RESOURCES.md](RESOURCES.md) | External references |

No runtime dependencies. MIT licensed: see [LICENSE](LICENSE).
