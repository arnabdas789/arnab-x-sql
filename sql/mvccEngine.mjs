import { BPlusTree } from './btree.mjs';

export class MVCCDatabase {
  constructor() {
    this.txSeq = 0;
    this.committedWatermark = 0;
    this.activeTx = new Map();
    this.versions = new Map(); // rowKey -> [{ beginTs, endTs, row }]
    this.primaryIndex = new BPlusTree(4);
  }

  begin() {
    const txId = ++this.txSeq;
    const tx = { txId, readTs: this.committedWatermark, writeSet: new Map(), aborted: false };
    this.activeTx.set(txId, tx);
    return tx;
  }

  put(tx, key, row) {
    if (tx.aborted) throw new Error('Transaction already aborted');
    const chain = this.versions.get(key) || [];
    const latest = chain[chain.length - 1];
    if (latest && latest.beginTs > tx.readTs) {
      tx.aborted = true;
      this.activeTx.delete(tx.txId);
      throw new Error(`Serialization failure: write-write conflict on key '${key}'`);
    }
    tx.writeSet.set(key, { ...row });
  }

  get(tx, key) {
    if (tx.writeSet.has(key)) return tx.writeSet.get(key);
    const chain = this.versions.get(key) || [];
    for (let i = chain.length - 1; i >= 0; i--) {
      const v = chain[i];
      if (v.beginTs <= tx.readTs && v.endTs > tx.readTs) return v.row;
    }
    return undefined;
  }

  commit(tx) {
    if (tx.aborted) throw new Error('Cannot commit aborted transaction');
    const commitTs = ++this.txSeq;
    for (const [key, row] of tx.writeSet.entries()) {
      const chain = this.versions.get(key) || [];
      const latest = chain[chain.length - 1];
      if (latest && latest.beginTs > tx.readTs) {
        tx.aborted = true;
        this.activeTx.delete(tx.txId);
        throw new Error(`Commit conflict on key '${key}'`);
      }
      if (latest && latest.endTs === Infinity) latest.endTs = commitTs;
      chain.push({ beginTs: commitTs, endTs: Infinity, row });
      this.versions.set(key, chain);
      this.primaryIndex.insert(key, key);
    }
    this.activeTx.delete(tx.txId);
    this.committedWatermark = commitTs;
    return commitTs;
  }

  queryRange(tx, minKey, maxKey, predicate = () => true) {
    const keys = this.primaryIndex.range(minKey, maxKey).map(([k]) => k);
    const rows = [];
    for (const k of keys) {
      const r = this.get(tx, k);
      if (r && predicate(r)) rows.push({ key: k, ...r });
    }
    return rows;
  }
}
