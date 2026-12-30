import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { normaliseError, formatStandardError, LIMITS } from '@nuxt-layers/error-normalisation';
import { makePerformanceFixture } from './fixtures/error-normalisation-mock-data.ts';

test('PERF: maximum input, bounded output, repeated independent results and reference timing', t=>{
  const { request, iterations, p95Milliseconds, p99Milliseconds, resultBytes, problemBytes,
    unknownRequest, oversizedRequest } = makePerformanceFixture();
  assert.equal(request.catalogue.definitions.length, LIMITS.definitions);
  assert.equal(request.context.parameters.length, LIMITS.messageParameters);
  assert.equal(resultBytes, LIMITS.resultBytes);
  assert.equal(problemBytes, LIMITS.problemBytes);
  for(let i=0;i<500;i++) normaliseError(request);
  const elapsed=[]; let peakHeap=process.memoryUsage().heapUsed;
  const reference=normaliseError(request);
  for(let i=0;i<iterations;i++) {
    const start=performance.now(); const result=normaliseError(request); elapsed.push(performance.now()-start);
    if(i%100===0) {
      assert.deepEqual(result,reference);
      assert.notStrictEqual(result, reference);
      assert.notStrictEqual(result.public.parameters, reference.public.parameters);
      assert.notStrictEqual(result.diagnostic.parameters, reference.diagnostic.parameters);
      peakHeap=Math.max(peakHeap,process.memoryUsage().heapUsed);
    }
  }
  elapsed.sort((a,b)=>a-b);
  const p95=elapsed[Math.ceil(elapsed.length*.95)-1],p99=elapsed[Math.ceil(elapsed.length*.99)-1];
  t.diagnostic(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,calls:elapsed.length,p95,p99,sampledPeakHeapBytes:peakHeap,
    note:'Sampled process heap is not an isolated peak temporary allocation measurement; collect allocator evidence separately at acceptance.'}));
  assert.equal(reference.resolution,'recognised');
  assert.ok(Buffer.byteLength(JSON.stringify(reference),'utf8')<=LIMITS.resultBytes);
  const formatted=formatStandardError(reference.public,{status:503,title:'x'.repeat(256),detail:'x'.repeat(2048),type:'/x'.padEnd(2048,'a'),instance:'/y'.padEnd(2048,'a')});
  assert.equal(formatted.state,'formatted');
  assert.ok(Buffer.byteLength(JSON.stringify(formatted.body),'utf8')<=LIMITS.problemBytes);
  assert.ok(p95<=p95Milliseconds,'reference p95 <= 10 ms');
  assert.ok(p99<=p99Milliseconds,'reference p99 <= 25 ms');
  assert.equal(normaliseError(unknownRequest).resolution,'unknown');
  assert.equal(normaliseError(oversizedRequest).resolution,'invalid');
  const changed=normaliseError({...request,disclosure:{}});
  assert.equal(changed.public.code,'unclassified');
  assert.equal('correlation' in changed.diagnostic,false);
});
