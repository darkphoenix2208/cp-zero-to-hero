import test from 'node:test';
import assert from 'node:assert/strict';
import { getUpcomingContests } from '../lib/contests.ts';

test('Sunday before the UTC start still has four future weekly rounds', async t => {
  t.mock.timers.enable({apis:['Date'], now: Date.parse('2026-03-08T01:30:00Z')});
  t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const contests = await getUpcomingContests();
  for (const [site, weekday] of [['LeetCode', 0], ['AtCoder', 6], ['CodeChef', 3]]) {
    const rows = contests.filter(c => c.site === site);
    assert.equal(rows.filter(c => c.status === 'BEFORE').length, 4);
    assert.equal(new Set(rows.map(c => c.start_time)).size, 8);
    assert.ok(rows.every(c => new Date(c.start_time).getUTCDay() === weekday));
  }
  assert.equal(contests.find(c => c.in_24_hours === 'Yes').start_time, '2026-03-08T02:30:00.000Z');
});

test('provider times override estimates and past rounds are never upcoming', async t => {
  const now = Date.parse('2026-03-08T03:00:00Z');
  t.mock.timers.enable({apis:['Date'], now});
  t.mock.method(globalThis, 'fetch', async url => Response.json(url.includes('codeforces') ?
    {status:'OK', result:[-60,86400,86401].map((offset,id) => ({
      id, name:'round '+id, startTimeSeconds:now/1000+offset, durationSeconds:10
    }))} : {data:{contestUpcomingContests:[
      {title:'Live',titleSlug:'live',startTime:now/1000-1800,duration:5400},
      {title:'Official',titleSlug:'official',startTime:now/1000+3600,duration:5400}
    ]}}));
  const contests = await getUpcomingContests();
  assert.deepEqual(contests.filter(c => c.site === 'Codeforces').map(c => c.in_24_hours), ['No','Yes','No']);
  assert.equal(contests.filter(c => Date.parse(c.start_time) === now-1800000).length, 1);
  assert.equal(contests.find(c => c.name === "Live").status, "CODING");
  assert.deepEqual(contests.filter(c => c.site === 'LeetCode' && Date.parse(c.start_time)>now).map(c=>c.name), ['Official']);
});
