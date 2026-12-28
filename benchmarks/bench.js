import { validateSnapshotCommit } from "../engine/mvcc_guard.js";
const N = 250000;
const t0 = performance.now();
for (let i = 0; i < N; i++) { validateSnapshotCommit(500, 499); }
const dt = performance.now() - t0;
const ops = Math.round((N / dt) * 1000);
console.log(`⚡ [arnab-x-sql] MVCC Snapshot Lock: ${ops.toLocaleString()} ops/sec (${dt.toFixed(2)}ms)`);
