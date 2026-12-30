// Shared independent-consumer harness. Copy into a fresh package consumer with
// the transpiled *test fixture only*. All artefact calls use the installed root.
import * as api from '@nuxt-layers/error-normalisation';
import { makeAllFixtures, makePerformanceFixture } from './error-normalisation-mock-data.mjs';

const check = (condition, message) => { if (!condition) throw new Error(message); };
function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  return ka.length === kb.length && ka.every((key, i) => key === kb[i] && equal(a[key], b[key]));
}
const canonical = value => Array.isArray(value) ? value.map(canonical) :
  value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
function measure(request, resolution, iterations) {
  const reference = api.normaliseError(request);
  check(reference.resolution === resolution, 'workload resolution: ' + resolution);
  check(bytes(reference) <= api.LIMITS.resultBytes, 'bounded result');
  for (let i = 0; i < 500; i++) api.normaliseError(request);
  const elapsed = [];
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    const result = api.normaliseError(request);
    elapsed.push(performance.now() - start);
    if (i % 100 === 0) {
      check(equal(result, reference) && result !== reference, 'independent equivalent result');
    }
  }
  elapsed.sort((a, b) => a - b);
  return { resolution, warmup: 500, calls: elapsed.length,
    p95Ms: elapsed[Math.ceil(elapsed.length * 0.95) - 1],
    p99Ms: elapsed[Math.ceil(elapsed.length * 0.99) - 1],
    resultBytes: bytes(reference) };
}
function run() {
  const operations = Object.keys(api).filter(k => typeof api[k] === 'function').sort();
  check(equal(operations, ['classifyError','formatStandardError','normaliseError',
    'prepareMessageReference','qualifyRetryAdvice','resolveDefinition','sanitiseError']), 'root callable inventory');
  const fixtureIds = makeAllFixtures().map(f => f.id);
  const results = fixtureIds.map((id, index) => {
    const f = makeAllFixtures()[index];
    check(f.id === id, 'fixture identity');
    const result = Reflect.apply(api[f.operation], undefined, f.args);
    check(equal(result, f.expected), 'contract vector ' + id);
    return { id, operation: f.operation, result: canonical(result) };
  });
  const { request, unknownRequest, oversizedRequest, iterations, p95Milliseconds, p99Milliseconds } = makePerformanceFixture();
  const maximum = measure(request, 'recognised', iterations);
  const unknown = measure(unknownRequest, 'unknown', iterations);
  const oversized = measure(oversizedRequest, 'invalid', iterations);
  check(maximum.p95Ms <= p95Milliseconds && maximum.p99Ms <= p99Milliseconds, 'reference latency');
  return { status: 'passed', environment: typeof document === 'undefined' ?
    { node: process.version, platform: process.platform, arch: process.arch } :
    { browser: navigator.userAgent, platform: navigator.platform },
    operations, results, performance: { maximum, unknown, oversized },
    limitations: 'Timing and repeated results are not isolated peak temporary allocation evidence.' };
}
try {
  const result = JSON.stringify(run(), null, 2);
  if (typeof document === 'undefined') console.log(result);
  else {
    document.querySelector('#result').textContent = result;
    const download = document.querySelector('#download');
    download.href = URL.createObjectURL(new Blob([result], {type:'application/json'}));
    download.download = 'browser-result.json';
    download.hidden = false;
  }
} catch (error) {
  if (typeof document !== 'undefined') document.querySelector('#result').textContent = JSON.stringify({status:'failed',message:String(error)});
  throw error;
}
