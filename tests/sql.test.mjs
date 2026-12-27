import test from 'node:test';
import assert from 'node:assert/strict';
import { MVCCDatabase } from '../sql/mvccEngine.mjs';

test('MVCCDatabase enforces Snapshot Isolation, detects write-write conflicts, and executes B+Tree range queries', () => {
  const db = new MVCCDatabase();
  const t1 = db.begin();
  db.put(t1, 'acc:100', { owner: 'Arnab', balance: 500 });
  db.put(t1, 'acc:200', { owner: 'Node2', balance: 900 });
  db.put(t1, 'acc:300', { owner: 'Node3', balance: 1500 });
  db.commit(t1);

  const reader = db.begin();
  const writer = db.begin();
  db.put(writer, 'acc:100', { owner: 'Arnab', balance: 1200 });
  db.commit(writer);

  // Snapshot reader still sees pre-commit balance (500)
  assert.equal(db.get(reader, 'acc:100').balance, 500);

  // Concurrent conflicting writer is aborted on first-committer-wins rule
  assert.throws(() => db.put(reader, 'acc:100', { owner: 'Arnab', balance: 0 }), /Serialization failure/);

  const fresh = db.begin();
  const rich = db.queryRange(fresh, 'acc:100', 'acc:300', (r) => r.balance >= 900);
  assert.equal(rich.length, 3);
});
