import test from 'node:test';
import assert from 'node:assert/strict';
import { LEGACY_COURSES, validateMigrationMap } from '../mova-migration-identities.mjs';
const row = {courseId: LEGACY_COURSES.ru, day: 1, legacyKey: 'task-a', taskIndex: 0};
test('preserves original identity', () => assert.deepEqual(validateMigrationMap([row]), [row]));
test('rejects duplicate source', () => assert.throws(() => validateMigrationMap([row, {...row, taskIndex: 1}])));
test('rejects duplicate target', () => assert.throws(() => validateMigrationMap([row, {...row, legacyKey: 'task-b'}])));
test('isolates courses and days', () => assert.equal(validateMigrationMap([row, {...row, courseId: LEGACY_COURSES.es}, {...row, day: 2}]).length, 3));
test('rejects invalid identity', () => assert.throws(() => validateMigrationMap([{...row, day: 31}])));
