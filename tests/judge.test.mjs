import assert from 'node:assert/strict';
import test from 'node:test';
import { executeCode, failure, runQueuedProgram, validCases } from '../lib/piston.ts';
import { getProblemSamples } from '../lib/cf_scraper.ts';

test('reject missing or incomplete cases before calling the judge', () => {
  for (const value of [undefined, [], [null], [{}], [{input:'1'}], [{input:2, output:2}]]) {
    assert.equal(validCases(value), false);
  }
  assert.equal(validCases([{input:'',output:'0'}]), true);
});

test('distinguish compile, runtime and service errors', () => {
  assert.equal(failure({compile:{code:1,output:'syntax error'}}).verdict, 'COMPILATION_ERROR');
  assert.equal(failure({run:{code:null,stdout:'',signal:'SIGTERM'}}).verdict, 'RUNTIME_ERROR');
  assert.equal(failure({}).verdict, 'JUDGE_ERROR');
  assert.equal(failure({run:{code:0,stdout:'42'}}), null);
});

test('queued runs require a configured service and return actual output', async t => {
  const old = process.env.PISTON_API_URL;
  t.after(() => {
    if (old === undefined) delete process.env.PISTON_API_URL;
    else process.env.PISTON_API_URL = old;
  });
  delete process.env.PISTON_API_URL;
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.equal(url, 'https://runner.invalid/execute');
    const data = JSON.parse(request.body);
    assert.equal(data.language, 'c++');
    assert.equal(data.stdin, '3');
    return Response.json({run:{stdout:'9\n',code:0}});
  });
  await assert.rejects(runQueuedProgram('cpp','test','3'), /PISTON_API_URL/);
  assert.equal(fetchMock.mock.callCount(), 0);
  process.env.PISTON_API_URL = 'https://runner.invalid/';
  assert.equal(await runQueuedProgram('cpp','test','3'), '9\n');
  fetchMock.mock.mockImplementation(async () => Response.json({compile:{code:1,output:'compile failed'}}));
  await assert.rejects(runQueuedProgram('cpp','test','3'), /compile failed/);
});

test('provider outage is not a wrong answer', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('offline', {status:503}));
  await assert.rejects(executeCode('js','test',['']), /HTTP 503/);
});

test('sample lookup accepts only Codeforces and uses HTTPS', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url,'https://codeforces.com/contest/123/problem/A');
    return new Response('<div class="input"><pre>1<br>2</pre></div><div class="output"><pre>3</pre></div>');
  });
  assert.deepEqual(await getProblemSamples('https://example.org/unrelated'), []);
  assert.deepEqual(await getProblemSamples('123A'), [{input:'1\n2',output:'3'}]);
  assert.equal(mock.mock.callCount(),1);
});
