/**
 * Synthetic, deterministic public-contract fixtures; no implementation imports.
 * Target: ErrorNormalisation 1.0.0-target, catalogue schema 1.
 * Source: nuxt-layers/error-normalisation CONTRACT.md (master, blob
 * 3f94eca8f78bec441e4d769f39cb57b134a6b252), §§4, 8.5–8.6.
 *
 * Draft verification preparation only: G1 and target-contract acceptance pending.
 * The accepted conceptual design still lists standalone preserve-correlation;
 * these fixtures cover its proposed integration into normalise/sanitise, not an
 * approved removal. The checked-in 0.1.0 runtime is not the target.
 *
 * Each factory invocation returns a fresh fixture set. Invoke the named real public function with
 * case.args and compare its complete return value with case.expected (including
 * omitted fields). Inputs intentionally include invalid types and argument counts.
 * Hostile trusted-record shapes are deliberate boundary probes; raw proxies are
 * covered explicitly by the contract. No tests, providers, network calls, clocks,
 * random data or real personal data.
 */

type Operation = 'resolveDefinition' | 'classifyError' | 'qualifyRetryAdvice'
  | 'normaliseError' | 'sanitiseError' | 'prepareMessageReference' | 'formatStandardError'

export interface Fixture {
  id: string
  requirement: string
  operation: Operation
  args: unknown[]
  expected: unknown
}

const fixture = (id: string, requirement: string, operation: Operation,
  args: unknown[], expected: unknown): Fixture => ({ id, requirement, operation, args, expected })

const generic = () => ({
  schemaVersion: 1, code: 'unclassified', category: 'unclassified',
  messageKey: 'error.unclassified', retry: 'unknown',
} as const)
const genericResult = (resolution: string, outcome = 'unknown') => ({
  resolution, public: generic(), diagnostic: { ...generic(), outcome },
})
const fallback = (reason: string) => ({
  state: 'fallback', reason,
  body: { type: 'about:blank', status: 500, title: 'Internal Server Error' },
})

/** Contract §8.5 source-owned sample catalogue, with exact stable mappings. */
export function makeOrdersCatalogue() {
  return {
    schemaVersion: 1 as const, source: 'orders', revision: '1',
    definitions: [
      { inputCode: 'STALE', code: 'order.stale', category: 'conflict',
        messageKey: 'order.stale', retry: 'conditional' },
      { inputCode: 'TIMEOUT', code: 'order.timeout', category: 'unavailable',
        messageKey: 'order.timeout', retry: 'yes', severity: 'error' },
      { inputCode: 'QTY', code: 'order.quantity', category: 'invalid',
        messageKey: 'order.quantity', retry: 'no', severity: 'warning',
        field: 'quantity', correctionMessageKey: 'order.quantity.correct' },
    ],
  }
}

/** Illustrative source catalogues, not claims about actual artefact exports. */
export function makeSourceCatalogues() {
  return [
    makeOrdersCatalogue(),
    { schemaVersion: 1, source: 'identity', revision: 'mock-1', definitions: [
      { inputCode: 'NO_SESSION', code: 'identity.session-required', category: 'unauthenticated',
        messageKey: 'identity.session-required', retry: 'no', severity: 'info' },
      { inputCode: 'DENIED', code: 'identity.denied', category: 'forbidden',
        messageKey: 'identity.denied', retry: 'no', severity: 'warning' },
      { inputCode: 'MISSING', code: 'identity.missing', category: 'not_found',
        messageKey: 'identity.missing', retry: 'no', severity: 'info' },
    ] },
    { schemaVersion: 1, source: 'scheduler', revision: 'mock-1', definitions: [
      { inputCode: 'BUSY', code: 'scheduler.busy', category: 'throttled',
        messageKey: 'scheduler.busy', retry: 'yes', severity: 'warning' },
      { inputCode: 'TIMEOUT', code: 'scheduler.timeout', category: 'unavailable',
        messageKey: 'scheduler.timeout', retry: 'unknown', severity: 'error' },
      { inputCode: 'FAULT', code: 'scheduler.fault', category: 'internal',
        messageKey: 'scheduler.fault', retry: 'no', severity: 'critical' },
      { inputCode: 'UNMAPPED', code: 'scheduler.other', category: 'unclassified',
        messageKey: 'scheduler.other', retry: 'unknown' },
    ] },
  ]
}

const staleView = () => ({ schemaVersion: 1, code: 'order.stale', category: 'conflict',
  messageKey: 'order.stale', retry: 'conditional' })
const quantityView = () => ({ schemaVersion: 1, code: 'order.quantity', category: 'invalid',
  messageKey: 'order.quantity', retry: 'no' })
const timeoutView = () => ({ schemaVersion: 1, code: 'order.timeout', category: 'unavailable',
  messageKey: 'order.timeout', retry: 'conditional' })
const quantityPublic = () => ({ ...quantityView(), field: 'quantity',
  correctionMessageKey: 'order.quantity.correct', parameters: [{ name: 'maximum', value: 10 }],
  source: 'orders', outcome: 'rejected' })
const timeoutDiagnostic = () => ({ ...timeoutView(), source: 'orders', revision: '1',
  outcome: 'unknown', severity: 'error' })
const allPublic = () => ({ publicCode: true, publicField: true, publicCorrection: true,
  publicParameters: true, publicSource: true, publicOutcome: true })
const allDiagnostic = () => ({ diagnostic: true, diagnosticField: true, diagnosticCorrection: true,
  diagnosticParameters: true, diagnosticCorrelation: true, diagnosticCause: true })

/** All 21 normative target vectors, plus explicit outputs for abbreviated rows. */
export function makeContractVectors(): Fixture[] {
  const C = makeOrdersCatalogue()
  const [S, T] = C.definitions
  const n = (id: string, request: object, expected: unknown) =>
    fixture(id, 'CONTRACT §8.5', 'normaliseError', [{ catalogue: C, ...request }], expected)
  const f = (id: string, operation: Operation, args: unknown[], expected: unknown) =>
    fixture(id, 'CONTRACT §8.5', operation, args, expected)
  const refContext = { correlation: 'trace-1', cause: 'cause-1' }
  return [
    n('V01', { inputCode: 'STALE' }, genericResult('recognised')),
    f('V02', 'normaliseError', [new Error('synthetic-private-message'), 'STALE', C], genericResult('recognised')),
    n('V03', { inputCode: 'STALE', disclosure: { publicCode: true } },
      { ...genericResult('recognised'), public: staleView() }),
    n('V04', { inputCode: 'OTHER', context: { outcome: 'uncertain' },
      disclosure: { publicCode: true, diagnostic: true } }, genericResult('unknown', 'uncertain')),
    n('V05', {}, genericResult('unknown')),
    n('V06', { inputCode: null }, genericResult('invalid')),
    f('V07', 'resolveDefinition', ['STALE', { ...C, schemaVersion: 2 }], { resolution: 'incompatible' }),
    f('V08', 'resolveDefinition', ['STALE', { ...C, definitions: [S, S] }], { resolution: 'invalid' }),
    f('V09', 'qualifyRetryAdvice', [T, { outcome: 'failed', retrySafe: true }], 'yes'),
    f('V10', 'qualifyRetryAdvice', [T, { outcome: 'timed_out', retrySafe: true }], 'conditional'),
    n('V11', { inputCode: 'QTY', context: { outcome: 'rejected', parameters: [{ name: 'maximum', value: 10 }] },
      disclosure: allPublic() }, { ...genericResult('recognised', 'rejected'), public: quantityPublic() }),
    n('V12', { inputCode: 'QTY', disclosure: { publicField: true } }, genericResult('recognised')),
    n('V13', { inputCode: 'TIMEOUT', context: refContext, disclosure: { diagnostic: true, correlation: true } },
      { ...genericResult('recognised'), diagnostic: { ...timeoutDiagnostic(), ...refContext } }),
    n('V14', { inputCode: 'TIMEOUT', context: refContext,
      disclosure: { diagnostic: true, correlation: true, diagnosticCause: false } },
      { ...genericResult('recognised'), diagnostic: { ...timeoutDiagnostic(), correlation: 'trace-1' } }),
    n('V15', { inputCode: 'TIMEOUT', context: refContext, disclosure: { correlation: true } }, genericResult('recognised')),
    f('V16', 'prepareMessageReference', ['bad key', 'quantity'], { key: 'error.unclassified' }),
    f('V17', 'prepareMessageReference', ['order.quantity', 'quantity', [{ name: 'unit', value: 'two words' }],
      'order.quantity.correct'], { key: 'order.quantity', field: 'quantity', correctionMessageKey: 'order.quantity.correct' }),
    f('V18', 'formatStandardError', [quantityPublic(), { status: 422, title: 'Unprocessable Content' }],
      { state: 'formatted', body: { type: 'about:blank', status: 422, title: 'Unprocessable Content', ...quantityPublic() } }),
    f('V19', 'formatStandardError', [{ ...timeoutDiagnostic(), ...refContext }, { status: 503, title: 'Service Unavailable' }],
      fallback('invalid-public-view')),
    f('V20', 'formatStandardError', [generic(), { status: 200, title: 'OK' }], fallback('invalid-response-facts')),
    f('V21', 'formatStandardError', [generic(), { status: 400, title: 'Bad Request', instance: 'javascript:alert(1)' }],
      fallback('invalid-response-facts')),
  ]
}

/** Exact retry × outcome × safety matrix; expected values are explicit policy rows. */
export function makeRetryVectors(): Fixture[] {
  const template = makeOrdersCatalogue().definitions[1]
  const outcomes = ['rejected', 'failed', 'cancelled', 'timed_out', 'uncertain', 'unknown', 'not_committed', 'committed']
  const rows = [
    { retry: 'yes', safe: ['yes', 'yes', 'conditional', 'conditional', 'conditional', 'conditional', 'yes', 'conditional'], unsafe: 'conditional' },
    { retry: 'no', safe: Array<string>(8).fill('no'), unsafe: 'no' },
    { retry: 'conditional', safe: Array<string>(8).fill('conditional'), unsafe: 'conditional' },
    { retry: 'unknown', safe: Array<string>(8).fill('unknown'), unsafe: 'unknown' },
  ]
  return rows.flatMap(row => outcomes.flatMap((outcome, i) =>
    [true, false, undefined].map(retrySafe => fixture(
      `R-${row.retry}-${outcome}-${String(retrySafe)}`, 'CONTRACT §4.5',
      'qualifyRetryAdvice', [{ ...template, retry: row.retry }, { outcome, retrySafe }],
      retrySafe === true ? row.safe[i] : row.unsafe))))
}

/** Catalogue size and lookup boundary cases. */
export function makeSizedCatalogue(count: number) {
  return { schemaVersion: 1, source: 'mock-boundary', revision: '1',
    definitions: Array.from({ length: count }, (_, i) => ({
      inputCode: `INPUT-${i}`, code: `mock.error-${i}`, category: 'internal',
      messageKey: `mock.error-${i}`, retry: 'no',
    })) }
}
export function makeParameters(count: number) {
  return Array.from({ length: count }, (_, i) => ({ name: `param-${i}`, value: i }))
}
export function makeLookupVectors(): Fixture[] {
  const C = makeOrdersCatalogue(), S = C.definitions[0]
  const bad = (id: string, catalogue: unknown, expected = 'invalid', code: unknown = 'STALE') =>
    fixture(id, 'CONTRACT §4.3', 'resolveDefinition', [code, catalogue], { resolution: expected })
  const valid = (id: string, definition: object, catalogue = C, code: unknown = 'STALE') =>
    fixture(id, 'CONTRACT §4.3', 'resolveDefinition', [code, catalogue],
      { resolution: 'recognised', source: 'orders', revision: '1', definition })
  const large = makeSizedCatalogue(256)
  const alias = { ...S, inputCode: 'STALE-ALIAS' }
  const extraDefinition = { ...S, extra: 'ignore' }
  return [
    valid('L-match', S),
    valid('L-alias', alias, { ...C, definitions: [S, alias] }, 'STALE-ALIAS'),
    valid('L-extra-field', S, { ...C, definitions: [extraDefinition] }),
    bad('L-empty', { ...C, definitions: [] }, 'unknown'),
    fixture('L-max', 'CONTRACT §4.3', 'resolveDefinition', ['INPUT-255', large],
      { resolution: 'recognised', source: 'mock-boundary', revision: '1', definition: large.definitions[255] }),
    bad('L-over', makeSizedCatalogue(257)),
    bad('L-case', C, 'unknown', 'stale'),
    ...[null, '', ' ', 'bad/code', 'é', '-bad', 'a'.repeat(97), 1, true, {}, []].map((code, i) =>
      bad(`L-code-${i}`, C, 'invalid', code)),
    ...[0, -1, 1.5, '1', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map((schemaVersion, i) =>
      bad(`L-schema-${i}`, { ...C, schemaVersion })),
    bad('L-schema-precedence', { schemaVersion: 2, definitions: null }, 'incompatible', null),
    bad('L-invalid-unmatched', { ...C, definitions: [S, { ...S, inputCode: 'OTHER', category: 'bad' }] }),
    bad('L-conflicting-alias', { ...C, definitions: [S, { ...alias, retry: 'yes' }] }),
    bad('L-conflicting-correction', { ...C, definitions: [S, { ...alias, correctionMessageKey: 'some.correction' }] }),
    bad('L-invalid-optional', { ...C, definitions: [{ ...S, severity: null }] }),
    bad('L-invalid-source', { ...C, source: 'bad source' }),
    bad('L-invalid-revision', { ...C, revision: '' }),
    bad('L-non-array', { ...C, definitions: {} }),
    bad('L-sparse', { ...C, definitions: Array(1) }),
    bad('L-inherited-required', { ...C, definitions: [Object.create(S)] }),
    bad('L-getter', { ...C, definitions: [Object.defineProperty({ ...S }, 'severity',
      { get() { throw new Error('definition getter must not run') } })] }),
    fixture('L-code-omitted', 'CONTRACT §4.3', 'resolveDefinition', [undefined, C], { resolution: 'unknown' }),
  ]
}

/** Disclosure, reference precedence and malformed parameter boundaries. */
export function makeDisclosureVectors(): Fixture[] {
  const C = makeOrdersCatalogue()
  const context = { outcome: 'rejected', correlation: 'trace-1', cause: 'cause-1',
    parameters: [{ name: 'maximum', value: 10 }] }
  const qDiagnostic = { ...quantityView(), source: 'orders', revision: '1',
    outcome: 'rejected', severity: 'warning' }
  const qFullDiagnostic = { ...qDiagnostic, field: 'quantity', correctionMessageKey: 'order.quantity.correct',
    parameters: [{ name: 'maximum', value: 10 }], correlation: 'trace-1', cause: 'cause-1' }
  const make = (id: string, disclosure: unknown, expected: unknown, ctx: unknown = context) =>
    fixture(id, 'CONTRACT §§4.6–4.7', 'normaliseError',
      [{ catalogue: C, inputCode: 'QTY', context: ctx, disclosure }], expected)
  const base = genericResult('recognised', 'rejected')
  return [
    make('D-all', { ...allPublic(), ...allDiagnostic() }, { resolution: 'recognised',
      public: quantityPublic(), diagnostic: qFullDiagnostic }),
    ...[
      ['publicField', { field: 'quantity' }],
      ['publicCorrection', { correctionMessageKey: 'order.quantity.correct' }],
      ['publicParameters', { parameters: [{ name: 'maximum', value: 10 }] }],
      ['publicSource', { source: 'orders' }],
      ['publicOutcome', { outcome: 'rejected' }],
    ].map(([choice, fields]) => make(`D-public-${choice}`, { publicCode: true, [String(choice)]: true },
      { ...base, public: { ...quantityView(), ...(fields as object) } })),
    ...[
      ['diagnosticField', { field: 'quantity' }],
      ['diagnosticCorrection', { correctionMessageKey: 'order.quantity.correct' }],
      ['diagnosticParameters', { parameters: [{ name: 'maximum', value: 10 }] }],
      ['diagnosticCorrelation', { correlation: 'trace-1' }],
      ['diagnosticCause', { cause: 'cause-1' }],
    ].map(([choice, fields]) => make(`D-only-${choice}`, { diagnostic: true, [String(choice)]: true },
      { ...base, diagnostic: { ...qDiagnostic, ...(fields as object) } })),
    make('D-public-only', allPublic(), { ...base, public: quantityPublic() }),
    make('D-diagnostic-only', allDiagnostic(), { ...base, diagnostic: qFullDiagnostic }),
    make('D-subordinate-only', { publicField: true, diagnosticParameters: true }, base),
    make('D-truthy-denied', { publicCode: 1, diagnostic: 'true' }, base),
    make('D-inherited-denied', Object.create({ publicCode: true, diagnostic: true }), base),
    make('D-getter-denied', Object.defineProperty({}, 'publicCode',
      { get() { throw new Error('disclosure getter must not run') } }), base),
    make('D-legacy', { diagnostic: true, correlation: true },
      { ...base, diagnostic: { ...qDiagnostic, correlation: 'trace-1', cause: 'cause-1' } }),
    make('D-legacy-undefined', { diagnostic: true, correlation: true, diagnosticCorrelation: undefined },
      { ...base, diagnostic: { ...qDiagnostic, cause: 'cause-1' } }),
    make('D-legacy-accessor', Object.defineProperty({ diagnostic: true, correlation: true }, 'diagnosticCause',
      { get() { throw new Error('reference approval getter must not run') } }),
      { ...base, diagnostic: { ...qDiagnostic, correlation: 'trace-1' } }),
    make('D-reference-separate', { diagnostic: true, diagnosticCorrelation: true },
      { ...base, diagnostic: { ...qDiagnostic, correlation: 'trace-1' } }),
    make('D-reference-invalid', { diagnostic: true, diagnosticCorrelation: true, diagnosticCause: true },
      { ...base, diagnostic: { ...qDiagnostic, cause: 'cause-1' } }, { ...context, correlation: 'bad ref' }),
    make('D-parameter-invalid', allPublic(),
      { ...base, public: { ...quantityView(), field: 'quantity', correctionMessageKey: 'order.quantity.correct',
        source: 'orders', outcome: 'rejected' } }, { ...context, parameters: [{ name: 'maximum', value: 1.5 }] }),
    make('D-outcome-invalid', { publicCode: true, publicOutcome: true },
      { ...genericResult('recognised'), public: { ...quantityView(), outcome: 'unknown' } }, { outcome: 'invented' }),
  ]
}

export function makeMessageVectors(): Fixture[] {
  const key = 'order.quantity', field = 'quantity', correction = 'order.quantity.correct'
  const valid = [{ name: 'maximum', value: 10 }, { name: 'enabled', value: false },
    { name: 'prototype', value: 'a' }, { name: 'constructor', value: -1 }]
  const make = (id: string, parameters: unknown, expected: unknown) => fixture(id, 'CONTRACT §4.8',
    'prepareMessageReference', [key, field, parameters, correction], expected)
  const base = { key, field, correctionMessageKey: correction }
  return [
    make('M-valid', valid, { ...base, parameters: valid.map(p => ({ ...p })) }),
    make('M-max', makeParameters(16), { ...base, parameters: makeParameters(16) }),
    ...[[], makeParameters(17), Array(1), null, [{ name: 'same', value: 1 }, { name: 'same', value: 2 }],
      [{ name: 'a', value: Number.MAX_SAFE_INTEGER + 1 }], [{ name: 'a', value: NaN }],
      [{ name: 'a', value: '' }], [{ name: 'a', value: 'x'.repeat(97) }],
      [{ name: 'a', value: {} }], [{ name: 'a', value: null }],
      [Object.defineProperty({ name: 'a' }, 'value', { get() { throw new Error('parameter getter must not run') } })],
    ].map((p, i) => make(`M-invalid-${i}`, p, base)),
    fixture('M-bad-optional', 'CONTRACT §4.8', 'prepareMessageReference',
      [key, 'bad field', undefined, 'bad correction'], { key }),
    fixture('M-max-token', 'CONTRACT §4.8', 'prepareMessageReference',
      ['a'.repeat(96)], { key: 'a'.repeat(96) }),
    fixture('M-own-only', 'CONTRACT §4.8', 'prepareMessageReference',
      [key, field, [{ name: 'a.b', value: true, private: 'ignore' }]],
      { key, field, parameters: [{ name: 'a.b', value: true }] }),
  ]
}

/** Formatter expectations including exact fallback, precedence and legal URI forms. */
export function makeFormatVectors(): Fixture[] {
  const response = { status: 400, title: 'Bad Request' }
  const f = (id: string, view: unknown, facts: unknown, expected: unknown) =>
    fixture(id, 'CONTRACT §4.9', 'formatStandardError', [view, facts], expected)
  const good = (id: string, facts: object, view = generic()) =>
    f(id, view, facts, { state: 'formatted', body: { type: 'about:blank', ...facts, ...view } })
  const bad = (id: string, facts: unknown) => f(id, generic(), facts, fallback('invalid-response-facts'))
  const uriCases = ['https://example.invalid/problems/invalid', 'HTTP://example.invalid/p',
    'urn:mock:invalid', '/problems/invalid', 'problems/invalid', '#section', '?view=public']
  return [
    good('F-min-status', response),
    good('F-max-status', { status: 599, title: 'Synthetic server error' }),
    good('F-max-text', { status: 422, title: 'a'.repeat(256), detail: 'é'.repeat(2048) }),
    good('F-empty-detail', { ...response, detail: '' }),
    good('F-unicode', { ...response, title: 'Échec de validation 🧪' }),
    good('F-max-uri', { ...response, type: '/' + 'a'.repeat(2047) }),
    ...uriCases.map((type, i) => good(`F-uri-valid-${i}`, { ...response, type, instance: '/occurrences/mock-1' })),
    ...[399, 600, 400.5, '400', NaN, Infinity, null].map((status, i) =>
      bad(`F-status-${i}`, { ...response, status })),
    ...['', 'a'.repeat(257), 'line\nbreak', 'tab\there', 'control\u007f', 'control\u0080',
      '\ud800', '\udc00', null].map((title, i) => bad(`F-title-${i}`, { ...response, title })),
    ...['a'.repeat(2049), '\u0000', '\u009f', '\ud800', 42, null].map((detail, i) =>
      bad(`F-detail-${i}`, { ...response, detail })),
    ...['', 'https://', 'https://user:pass@example.invalid/p', '//example.invalid/p',
      'javascript:alert(1)', 'data:text/plain,hello', 'ftp://example.invalid', '/bad path',
      '/bad%2', '/bad%GG', '/bad%00', '/bad%1F', '/bad%7f', '/bad%C2%80', '/bad%c2%9f',
      'urn:mock:', '/raw\ncontrol', 'a'.repeat(2049)].map((type, i) =>
      bad(`F-uri-invalid-${i}`, { ...response, type })),
    bad('F-instance-blank', { ...response, instance: 'about:blank' }),
    ...['revision', 'severity', 'correlation', 'cause'].flatMap(field =>
      [undefined, 'synthetic-private'].map((value, i) =>
        f(`F-diagnostic-${field}-${i}`, { ...generic(), [field]: value }, response, fallback('invalid-public-view')))),
    f('F-view-precedence', { ...generic(), schemaVersion: 2 }, { status: 200 }, fallback('invalid-public-view')),
    f('F-view-parameters', { ...generic(), parameters: [] }, response, fallback('invalid-public-view')),
    f('F-extra-fields', { ...generic(), arbitrary: 'never copy', detail: 'not response detail' },
      { ...response, arbitrary: 'never copy' },
      { state: 'formatted', body: { type: 'about:blank', ...response, ...generic() } }),
    f('F-view-getter', Object.defineProperty(generic(), 'field',
      { get() { throw new Error('public view getter must not run') } }), response, fallback('invalid-public-view')),
  ]
}

/** Raw values are outside the trusted-data boundary and must NEVER be read. */
export function makeRawErrorVectors(): Fixture[] {
  const C = makeOrdersCatalogue()
  const cycle: { self?: unknown; message: string } = { message: 'synthetic-private-message' }
  cycle.self = cycle
  const fail = () => { throw new Error('raw error was inspected') }
  const hostile = new Proxy({}, {
    get: fail, has: fail, ownKeys: fail, getPrototypeOf: fail,
    getOwnPropertyDescriptor: fail, set: fail, deleteProperty: fail, isExtensible: fail,
  })
  const guarded = Object.defineProperty({}, 'message', { get: fail })
  return [cycle, hostile, guarded, new AggregateError([new Error('synthetic-private')]),
    'synthetic-private-token', null, undefined, Symbol('synthetic-private')].flatMap((raw, i) =>
    (['normaliseError', 'sanitiseError'] as const).map(operation =>
      fixture(`RAW-${operation}-${i}`, 'CONTRACT §§3, 4.1, 4.6',
        operation, [raw, 'STALE', C], genericResult('recognised'))))
}

/** Classification, overload dispatch and namespace isolation. */
export function makeOperationVectors(): Fixture[] {
  const C = makeOrdersCatalogue(), T = C.definitions[1]
  const cases: Fixture[] = [
    fixture('O-classify', 'CONTRACT §4.4', 'classifyError', ['TIMEOUT', C, { outcome: 'failed', retrySafe: true }],
      { resolution: 'recognised', source: 'orders', revision: '1', definition: { ...T }, retry: 'yes', outcome: 'failed' }),
    fixture('O-classify-unknown', 'CONTRACT §4.4', 'classifyError', ['OTHER', C, { outcome: 'committed' }],
      { resolution: 'unknown', retry: 'unknown', outcome: 'committed' }),
    fixture('O-classify-invalid', 'CONTRACT §4.4', 'classifyError', [null, C, { outcome: 'not_committed' }],
      { resolution: 'invalid', retry: 'unknown', outcome: 'not_committed' }),
    fixture('O-classify-incompatible', 'CONTRACT §4.4', 'classifyError',
      ['TIMEOUT', { ...C, schemaVersion: 2 }, { outcome: 'timed_out' }],
      { resolution: 'incompatible', retry: 'unknown', outcome: 'timed_out' }),
    fixture('O-bad-retry-definition', 'CONTRACT §4.5', 'qualifyRetryAdvice', [{ ...T, code: '' }], 'unknown'),
    fixture('O-bad-retry-context', 'CONTRACT §4.5', 'qualifyRetryAdvice', [T, { outcome: 'failed', retrySafe: 1 }], 'conditional'),
    fixture('O-absent-retry-context', 'CONTRACT §4.5', 'qualifyRetryAdvice', [T], 'conditional'),
  ]
  for (const operation of ['normaliseError', 'sanitiseError'] as const) {
    const add = (id: string, args: unknown[], expected: unknown) =>
      cases.push(fixture(`${operation}-${id}`, 'CONTRACT §4.6', operation, args, expected))
    add('zero', [], genericResult('invalid'))
    add('two', [null, 'STALE'], genericResult('invalid'))
    add('one-bad', [null], genericResult('invalid'))
    add('one-valid', [{ catalogue: C, inputCode: 'STALE' }], genericResult('recognised'))
    add('positional-extra', [null, 'STALE', C, { outcome: 'rejected' }, { publicCode: true }, 'ignored'],
      { ...genericResult('recognised', 'rejected'), public: staleView() })
    add('incompatible', [{ catalogue: { ...C, schemaVersion: 2 }, inputCode: 'STALE',
      context: { outcome: 'failed' }, disclosure: allDiagnostic() }], genericResult('incompatible', 'failed'))
  }
  const [, identity, scheduler] = makeSourceCatalogues()
  cases.push(
    fixture('O-denied', 'CONTRACT §5', 'normaliseError', [{ catalogue: identity, inputCode: 'DENIED' }], genericResult('recognised')),
    fixture('O-missing', 'CONTRACT §5', 'normaliseError', [{ catalogue: identity, inputCode: 'MISSING' }], genericResult('recognised')),
    fixture('O-order-timeout', 'CONTRACT §§4.6, 5', 'normaliseError',
      [{ catalogue: C, inputCode: 'TIMEOUT', disclosure: { publicCode: true, publicSource: true } }],
      { ...genericResult('recognised'), public: { ...timeoutView(), source: 'orders' } }),
    fixture('O-scheduler-timeout', 'CONTRACT §§4.6, 5', 'normaliseError',
      [{ catalogue: scheduler, inputCode: 'TIMEOUT', disclosure: { publicCode: true, publicSource: true } }],
      { ...genericResult('recognised'), public: { schemaVersion: 1, code: 'scheduler.timeout', category: 'unavailable',
        messageKey: 'scheduler.timeout', retry: 'unknown', source: 'scheduler' } }),
  )
  return cases
}

/** Worst-case representative workload: last match, maximum token/parameter sizes.
 * Measure externally in accepted Node and Chromium, ≥10,000 warmed calls each.
 * Actual size, timing and allocation checks belong to the verification harness.
 */
export function makePerformanceFixture() {
  const catalogue = makeSizedCatalogue(256)
  const definition = {
    inputCode: 'I'.repeat(96), code: 'C'.repeat(96), category: 'invalid',
    messageKey: 'M'.repeat(96), retry: 'no', field: 'F'.repeat(96),
    correctionMessageKey: 'K'.repeat(96), severity: 'critical',
  }
  catalogue.definitions[255] = definition
  const parameters = Array.from({ length: 16 }, (_, i) => ({
    name: String(i).padStart(2, '0') + 'n'.repeat(94), value: 'v'.repeat(96),
  }))
  const request = { catalogue, inputCode: definition.inputCode,
    context: { outcome: 'rejected', retrySafe: false, parameters,
      correlation: 'r'.repeat(96), cause: 'c'.repeat(96) },
    disclosure: { ...allPublic(), ...allDiagnostic() } }
  return { request, iterations: 10000, p95Milliseconds: 10, p99Milliseconds: 25,
    resultBytes: 16384, problemBytes: 65536,
    unknownRequest: { ...request, inputCode: 'UNRECOGNISED' },
    oversizedRequest: { ...request, catalogue: makeSizedCatalogue(257) } }
}

/**
 * Fresh suite per invocation. Some vectors within one suite share catalogue inputs
 * deliberately; instantiate the suite again for mutation/adversarial isolation.
 * Compare exact values, not property order or object identity. Additionally test
 * independent references, no mutation, bounded work, no side effects, generated
 * declarations and source/host authority with the appropriate external harness.
 */
export function makeAllFixtures(): Fixture[] {
  return [
    ...makeContractVectors(),
    ...makeContractVectors().filter(v => v.operation === 'normaliseError')
      .map(v => ({ ...v, id: `${v.id}-sanitise`, operation: 'sanitiseError' as const })),
    ...makeLookupVectors(), ...makeRetryVectors(),
    ...makeDisclosureVectors(), ...makeMessageVectors(), ...makeFormatVectors(),
    ...makeRawErrorVectors(), ...makeOperationVectors(),
  ]
}
