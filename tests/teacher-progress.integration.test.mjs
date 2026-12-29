import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTeacherProgressRows } from '../mova-teacher-progress.mjs';

function fakeSupabase(fixtures) {
  const calls = [];
  return {
    calls,
    from(table) {
      return {
        select(columns) {
          const query = { table, columns, filters: [], orders: [], range: [0, 999] };
          const chain = {
            eq(column, value) { query.filters.push([column, value]); return chain; },
            order(column) { query.orders.push(column); return chain; },
            range(start, end) { query.range = [start, end]; return chain; },
            then(resolve, reject) {
              calls.push({ ...query, filters: [...query.filters], orders: [...query.orders] });
              const rows = (fixtures[table] || []).filter(row =>
                query.filters.every(([column, value]) => row[column] === value)
              );
              const [start, end] = query.range;
              return Promise.resolve({ data: rows.slice(start, end + 1), error: null }).then(resolve, reject);
            }
          };
          return chain;
        }
      };
    }
  };
}

test('teacher progress loader scopes every table to the requested learner', async () => {
  const client = fakeSupabase({
    mova_completed_blocks: [
      { user_id: 'learner-a', day_number: 1, block_number: 0 },
      { user_id: 'learner-b', day_number: 1, block_number: 1 }
    ],
    mova_section_progress: [
      { user_id: 'learner-a', course_id: 'es-a', day: 1, section_key: 'vocab' },
      { user_id: 'learner-b', course_id: 'es-a', day: 1, section_key: 'grammar' }
    ],
    mova_language_answers: [
      { user_id: 'learner-a', course_id: 'es-a', day: 1, task: 0, correct: true },
      { user_id: 'learner-b', course_id: 'es-a', day: 1, task: 1, correct: true }
    ]
  });

  const result = await loadTeacherProgressRows(client, 'learner-a');
  assert.deepEqual(result.blocks.map(row => row.user_id), ['learner-a']);
  assert.deepEqual(result.sections.map(row => row.user_id), ['learner-a']);
  assert.deepEqual(result.answers.map(row => row.user_id), ['learner-a']);
  assert.equal(client.calls.length, 3);
  for (const call of client.calls) {
    assert.ok(call.filters.some(([column, value]) => column === 'user_id' && value === 'learner-a'));
    assert.deepEqual(call.range, [0, 499]);
  }
});

test('teacher progress loader paginates answers without truncating at 500 rows', async () => {
  const answers = Array.from({ length: 501 }, (_, index) => ({
    user_id: 'learner-a', course_id: 'es-a', day: 1, task: index, correct: index % 2 === 0
  }));
  const client = fakeSupabase({
    mova_completed_blocks: [],
    mova_section_progress: [],
    mova_language_answers: answers
  });

  const result = await loadTeacherProgressRows(client, 'learner-a');
  assert.equal(result.answers.length, 501);
  const answerCalls = client.calls.filter(call => call.table === 'mova_language_answers');
  assert.deepEqual(answerCalls.map(call => call.range), [[0, 499], [500, 999]]);
});

test('teacher progress loader rejects missing learner scope and propagates read errors', async () => {
  const client = fakeSupabase({});
  await assert.rejects(() => loadTeacherProgressRows(client, ''), /learner id is required/);

  const broken = {
    from() {
      return { select() {
        const chain = {
          eq() { return chain; },
          order() { return chain; },
          range() { return chain; },
          then(resolve) { return Promise.resolve({ data: null, error: new Error('read denied') }).then(resolve); }
        };
        return chain;
      }};
    }
  };
  await assert.rejects(() => loadTeacherProgressRows(broken, 'learner-a'), /read denied/);
});
