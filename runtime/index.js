export const SCHEMA_VERSION = 1;
export const LIMITS = Object.freeze({ token: 96, definitions: 256, messageParameters: 16, resultBytes: 16384, problemBytes: 65536, title: 256, detail: 2048, uriReference: 2048 });
const categories = Object.freeze(['invalid', 'unauthenticated', 'forbidden', 'not_found', 'conflict', 'throttled', 'unavailable', 'internal', 'unclassified']);
const retries = Object.freeze(['yes', 'no', 'conditional', 'unknown']);
const outcomes = Object.freeze(['rejected', 'failed', 'cancelled', 'timed_out', 'uncertain', 'unknown', 'not_committed', 'committed']);
const severities = Object.freeze(['info', 'warning', 'error', 'critical']);
const accessor = Symbol('accessor');
function member(values, value) {
    return typeof value === 'string' && values.includes(value);
}
function token(value) {
    return typeof value === 'string' && value.length <= LIMITS.token && /^[A-Za-z0-9][A-Za-z0-9_.:-]*(?![\s\S])/.test(value);
}
function record(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
// Read only fixed own descriptors. Accessors cannot establish facts or be copied.
function descriptor(value, key) {
    return typeof value === 'object' && value !== null ? Object.getOwnPropertyDescriptor(value, key) : undefined;
}
function strictOwn(value, key) {
    const d = descriptor(value, key);
    return d === undefined ? undefined : 'value' in d ? d.value : accessor;
}
function own(value, key) {
    const d = descriptor(value, key);
    return d && 'value' in d ? d.value : undefined;
}
function approved(value, key) {
    return own(value, key) === true;
}
function boundedLength(value, min, max) {
    if (!Array.isArray(value))
        return undefined;
    const length = strictOwn(value, 'length');
    return typeof length === 'number' && Number.isSafeInteger(length) && length >= min && length <= max ? length : undefined;
}
function definition(value) {
    if (!record(value))
        return undefined;
    const inputCode = strictOwn(value, 'inputCode'), code = strictOwn(value, 'code'), category = strictOwn(value, 'category'), messageKey = strictOwn(value, 'messageKey'), retry = strictOwn(value, 'retry'), severity = strictOwn(value, 'severity'), field = strictOwn(value, 'field'), correctionMessageKey = strictOwn(value, 'correctionMessageKey');
    if (!token(inputCode) || !token(code) || !member(categories, category) || !token(messageKey) || !member(retries, retry)
        || (severity !== undefined && !member(severities, severity))
        || (field !== undefined && !token(field))
        || (correctionMessageKey !== undefined && !token(correctionMessageKey)))
        return undefined;
    return { inputCode, code, category, messageKey, retry,
        ...(severity === undefined ? {} : { severity }),
        ...(field === undefined ? {} : { field }),
        ...(correctionMessageKey === undefined ? {} : { correctionMessageKey }) };
}
function equalMeaning(a, b) {
    return a.category === b.category && a.messageKey === b.messageKey && a.retry === b.retry
        && a.severity === b.severity && a.field === b.field && a.correctionMessageKey === b.correctionMessageKey;
}
export function resolveDefinition(inputCode, catalogue) {
    try {
        if (!record(catalogue))
            return { resolution: 'invalid' };
        const version = strictOwn(catalogue, 'schemaVersion');
        if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1)
            return { resolution: 'invalid' };
        if (version !== SCHEMA_VERSION)
            return { resolution: 'incompatible' };
        const source = strictOwn(catalogue, 'source'), revision = strictOwn(catalogue, 'revision'), entries = strictOwn(catalogue, 'definitions');
        const length = boundedLength(entries, 0, LIMITS.definitions);
        if (!token(source) || !token(revision) || length === undefined)
            return { resolution: 'invalid' };
        const seen = new Set(), meanings = new Map();
        let match;
        for (let i = 0; i < length; i++) {
            const item = definition(strictOwn(entries, String(i)));
            if (!item || seen.has(item.inputCode))
                return { resolution: 'invalid' };
            seen.add(item.inputCode);
            const previous = meanings.get(item.code);
            if (previous && !equalMeaning(previous, item))
                return { resolution: 'invalid' };
            meanings.set(item.code, item);
            if (item.inputCode === inputCode)
                match = item;
        }
        if (!token(inputCode))
            return { resolution: inputCode === undefined ? 'unknown' : 'invalid' };
        return match ? { resolution: 'recognised', source, revision, definition: match } : { resolution: 'unknown' };
    }
    catch {
        return { resolution: 'invalid' };
    }
}
function sourceOutcome(context) {
    const value = own(context, 'outcome');
    return member(outcomes, value) ? value : 'unknown';
}
function retryFor(d, context, outcome) {
    return d.retry === 'yes' && !(own(context, 'retrySafe') === true &&
        (outcome === 'rejected' || outcome === 'failed' || outcome === 'not_committed')) ? 'conditional' : d.retry;
}
export function qualifyRetryAdvice(value, context) {
    try {
        const d = definition(value);
        return d ? retryFor(d, context, sourceOutcome(context)) : 'unknown';
    }
    catch {
        return 'unknown';
    }
}
export function classifyError(inputCode, catalogue, context) {
    let outcome = 'unknown';
    try {
        outcome = sourceOutcome(context);
        const resolved = resolveDefinition(inputCode, catalogue);
        return { ...resolved, outcome, retry: resolved.resolution === 'recognised' ? retryFor(resolved.definition, context, outcome) : 'unknown' };
    }
    catch {
        return { resolution: 'invalid', retry: 'unknown', outcome };
    }
}
function copyParameters(value) {
    const length = boundedLength(value, 1, LIMITS.messageParameters);
    if (length === undefined)
        return undefined;
    const seen = new Set(), result = [];
    for (let i = 0; i < length; i++) {
        const item = strictOwn(value, String(i));
        if (!record(item))
            return undefined;
        const name = strictOwn(item, 'name'), entry = strictOwn(item, 'value');
        if (!token(name) || seen.has(name) || !(token(entry) || typeof entry === 'boolean' || (typeof entry === 'number' && Number.isSafeInteger(entry))))
            return undefined;
        seen.add(name);
        result.push({ name, value: entry });
    }
    return result;
}
export function prepareMessageReference(key, field, parameters, correctionMessageKey) {
    if (!token(key))
        return { key: 'error.unclassified' };
    const base = { key, ...(token(field) ? { field } : {}), ...(token(correctionMessageKey) ? { correctionMessageKey } : {}) };
    try {
        const copied = copyParameters(parameters);
        return copied ? { ...base, parameters: copied } : base;
    }
    catch {
        return base;
    }
}
function genericProjection() {
    return { schemaVersion: SCHEMA_VERSION, code: 'unclassified', category: 'unclassified', messageKey: 'error.unclassified', retry: 'unknown' };
}
function genericResult(resolution, outcome) {
    return { resolution, public: genericProjection(), diagnostic: { ...genericProjection(), outcome } };
}
function mappedProjection(d, retry) {
    return { schemaVersion: SCHEMA_VERSION, code: d.code, category: d.category, messageKey: d.messageKey, retry };
}
function permittedFields(d, context, disclosure, view) {
    const fieldKey = view === 'public' ? 'publicField' : 'diagnosticField';
    const correctionKey = view === 'public' ? 'publicCorrection' : 'diagnosticCorrection';
    const parameterKey = view === 'public' ? 'publicParameters' : 'diagnosticParameters';
    const parameters = approved(disclosure, parameterKey) ? copyParameters(own(context, 'parameters')) : undefined;
    return { ...(approved(disclosure, fieldKey) && d.field !== undefined ? { field: d.field } : {}),
        ...(approved(disclosure, correctionKey) && d.correctionMessageKey !== undefined ? { correctionMessageKey: d.correctionMessageKey } : {}),
        ...(parameters === undefined ? {} : { parameters }) };
}
// Private projection, invoked only from the recognised, diagnostic-authorised normalisation path.
function preserveCorrelation(context, disclosure) {
    if (!approved(disclosure, 'diagnostic'))
        return {};
    const allowed = (key) => {
        const choice = descriptor(disclosure, key);
        return choice === undefined ? approved(disclosure, 'correlation') : 'value' in choice && choice.value === true;
    };
    const correlation = allowed('diagnosticCorrelation') ? own(context, 'correlation') : undefined;
    const cause = allowed('diagnosticCause') ? own(context, 'cause') : undefined;
    return { ...(token(correlation) ? { correlation } : {}), ...(token(cause) ? { cause } : {}) };
}
function normaliseArguments(args) {
    let outcome = 'unknown';
    try {
        if (args.length !== 1 && args.length < 3)
            return genericResult('invalid', outcome);
        let catalogue, inputCode, context, disclosure;
        if (args.length === 1) {
            const request = args[0];
            if (!record(request))
                return genericResult('invalid', outcome);
            context = own(request, 'context');
            disclosure = own(request, 'disclosure');
            catalogue = strictOwn(request, 'catalogue');
            inputCode = strictOwn(request, 'inputCode');
        }
        else {
            // The legacy raw argument is never read, even for hostile or cyclic values.
            inputCode = args[1];
            catalogue = args[2];
            context = args[3];
            disclosure = args[4];
        }
        outcome = sourceOutcome(context);
        const found = resolveDefinition(inputCode, catalogue);
        if (found.resolution !== 'recognised')
            return genericResult(found.resolution, outcome);
        const { definition: d, source, revision } = found;
        const retry = retryFor(d, context, outcome);
        const publicView = approved(disclosure, 'publicCode')
            ? { ...mappedProjection(d, retry), ...permittedFields(d, context, disclosure, 'public'),
                ...(approved(disclosure, 'publicSource') ? { source } : {}),
                ...(approved(disclosure, 'publicOutcome') ? { outcome } : {}) }
            : genericProjection();
        const diagnostic = approved(disclosure, 'diagnostic')
            ? { ...mappedProjection(d, retry), source, revision, outcome,
                ...(d.severity === undefined ? {} : { severity: d.severity }),
                ...permittedFields(d, context, disclosure, 'diagnostic'), ...preserveCorrelation(context, disclosure) }
            : { ...genericProjection(), outcome };
        return { resolution: 'recognised', public: publicView, diagnostic };
    }
    catch {
        return genericResult('invalid', outcome);
    }
}
export function normaliseError(_requestOrRaw, _inputCode, _catalogue, _context, _disclosure) {
    return normaliseArguments(arguments);
}
export function sanitiseError(_requestOrRaw, _inputCode, _catalogue, _context, _disclosure) {
    return normaliseArguments(arguments);
}
function validatedProjection(value) {
    if (!record(value))
        return undefined;
    for (const key of ['revision', 'severity', 'correlation', 'cause'])
        if (descriptor(value, key) !== undefined)
            return undefined;
    const schemaVersion = strictOwn(value, 'schemaVersion'), code = strictOwn(value, 'code'), category = strictOwn(value, 'category'), messageKey = strictOwn(value, 'messageKey'), retry = strictOwn(value, 'retry'), field = strictOwn(value, 'field'), correctionMessageKey = strictOwn(value, 'correctionMessageKey'), source = strictOwn(value, 'source'), outcome = strictOwn(value, 'outcome'), parameters = strictOwn(value, 'parameters');
    if (schemaVersion !== SCHEMA_VERSION || !token(code) || !member(categories, category) || !token(messageKey) || !member(retries, retry)
        || (field !== undefined && !token(field)) || (correctionMessageKey !== undefined && !token(correctionMessageKey))
        || (source !== undefined && !token(source)) || (outcome !== undefined && !member(outcomes, outcome)))
        return undefined;
    const copied = parameters === undefined ? undefined : copyParameters(parameters);
    if (parameters !== undefined && copied === undefined)
        return undefined;
    return { schemaVersion, code, category, messageKey, retry,
        ...(field === undefined ? {} : { field }), ...(correctionMessageKey === undefined ? {} : { correctionMessageKey }),
        ...(copied === undefined ? {} : { parameters: copied }), ...(source === undefined ? {} : { source }), ...(outcome === undefined ? {} : { outcome }) };
}
function plainText(value, min, max) {
    if (typeof value !== 'string' || value.length < min || value.length > max)
        return false;
    for (let i = 0; i < value.length; i++) {
        const c = value.charCodeAt(i);
        if (c <= 0x1f || (c >= 0x7f && c <= 0x9f))
            return false;
        if (c >= 0xd800 && c <= 0xdbff) {
            if (++i >= value.length)
                return false;
            const low = value.charCodeAt(i);
            if (low < 0xdc00 || low > 0xdfff)
                return false;
        }
        else if (c >= 0xdc00 && c <= 0xdfff)
            return false;
    }
    return true;
}
// RFC 3986 character classes. Validate syntax without resolving or using WHATWG URL
// (which normalises some invalid inputs and has different host semantics).
const pathChars = /^[A-Za-z0-9._~!$&'()*+,;=:@%/-]*$/;
const queryChars = /^[A-Za-z0-9._~!$&'()*+,;=:@%/?-]*$/;
const regNameChars = /^[A-Za-z0-9._~!$&'()*+,;=%-]+$/;
function ipv4(value) {
    const parts = value.split('.');
    return parts.length === 4 && parts.every(x => /^(?:0|[1-9][0-9]{0,2})$/.test(x) && Number(x) <= 255);
}
function ipLiteral(value) {
    if (/^[vV][0-9A-Fa-f]+\.[A-Za-z0-9._~!$&'()*+,;=:-]+$/.test(value))
        return true;
    const parts = value.split('::');
    if (parts.length > 2)
        return false;
    const left = parts[0] === '' ? [] : parts[0].split(':');
    const right = parts.length === 2 && parts[1] !== '' ? parts[1].split(':') : [];
    const segments = [...left, ...right];
    let count = 0;
    for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        if (segment.includes('.')) {
            if (i !== segments.length - 1 || !ipv4(segment) || (parts.length === 2 && right.length === 0))
                return false;
            count += 2;
        }
        else {
            if (!/^[0-9A-Fa-f]{1,4}$/.test(segment))
                return false;
            count++;
        }
    }
    return parts.length === 2 ? count < 8 : count === 8;
}
function authority(value) {
    if (!value || value.includes('@'))
        return false;
    if (value.startsWith('[')) {
        const match = /^\[([^\]]+)\](?::([0-9]*))?$/.exec(value);
        return match !== null && ipLiteral(match[1]);
    }
    const match = /^([^:]+)(?::([0-9]*))?$/.exec(value);
    return match !== null && regNameChars.test(match[1]);
}
function uriReference(value, isType) {
    if (typeof value !== 'string' || value.length < 1 || value.length > LIMITS.uriReference
        || /[^\x21-\x7e]/.test(value) || /%(?![0-9A-Fa-f]{2})/.test(value) || /%(?:0[0-9a-f]|1[0-9a-f]|7f)|%c2%(?:8[0-9a-f]|9[0-9a-f])/i.test(value))
        return false;
    if (value === 'about:blank')
        return isType;
    const hash = value.indexOf('#'), beforeHash = hash < 0 ? value : value.slice(0, hash);
    if (hash >= 0 && !queryChars.test(value.slice(hash + 1)))
        return false;
    const question = beforeHash.indexOf('?'), main = question < 0 ? beforeHash : beforeHash.slice(0, question);
    if (question >= 0 && !queryChars.test(beforeHash.slice(question + 1)))
        return false;
    const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(main);
    if (scheme) {
        const name = scheme[1].toLowerCase(), rest = main.slice(scheme[0].length);
        if (name === 'http' || name === 'https') {
            if (!rest.startsWith('//'))
                return false;
            const after = rest.slice(2), slash = after.indexOf('/');
            return authority(slash < 0 ? after : after.slice(0, slash)) && (slash < 0 || pathChars.test(after.slice(slash)));
        }
        if (name === 'urn') {
            const colon = rest.indexOf(':');
            return colon > 0 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(rest.slice(0, colon))
                && rest.length > colon + 1 && pathChars.test(rest.slice(colon + 1));
        }
        return false;
    }
    return !main.startsWith('//') && !main.split('/', 1)[0].includes(':') && pathChars.test(main);
}
function validatedResponse(value) {
    if (!record(value))
        return undefined;
    const status = strictOwn(value, 'status'), title = strictOwn(value, 'title'), type = strictOwn(value, 'type'), detail = strictOwn(value, 'detail'), instance = strictOwn(value, 'instance');
    if (typeof status !== 'number' || !Number.isInteger(status) || status < 400 || status > 599
        || !plainText(title, 1, LIMITS.title) || (detail !== undefined && !plainText(detail, 0, LIMITS.detail))
        || (type !== undefined && !uriReference(type, true)) || (instance !== undefined && !uriReference(instance, false)))
        return undefined;
    return { status, title, type: type === undefined ? 'about:blank' : type,
        ...(detail === undefined ? {} : { detail }), ...(instance === undefined ? {} : { instance }) };
}
function formatFallback(reason) {
    return { state: 'fallback', reason, body: { type: 'about:blank', status: 500, title: 'Internal Server Error' } };
}
export function formatStandardError(view, response) {
    let projection;
    try {
        projection = validatedProjection(view);
    }
    catch {
        return formatFallback('invalid-public-view');
    }
    if (!projection)
        return formatFallback('invalid-public-view');
    let facts;
    try {
        facts = validatedResponse(response);
    }
    catch {
        return formatFallback('invalid-response-facts');
    }
    if (!facts)
        return formatFallback('invalid-response-facts');
    try {
        return { state: 'formatted', body: { ...facts, ...projection } };
    }
    catch {
        return formatFallback('projection-failed');
    }
}
