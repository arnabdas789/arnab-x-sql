import assert from "node:assert/strict";
import { validateSnapshotCommit } from "../engine/mvcc_guard.js";

assert.equal(validateSnapshotCommit(100, 95), true);
assert.throws(() => validateSnapshotCommit(100, 101), /SERIALIZATION_FAILURE/);
console.log("✅ [PASS] arnab-x-sql Issue #03 (MVCC Snapshot Write-Skew Guard) Verified!");
