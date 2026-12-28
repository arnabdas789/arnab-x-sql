export function validateSnapshotCommit(txStartTs, latestRowCommitTs) {
  if (latestRowCommitTs > txStartTs) {
    throw new Error("SQL_ERR_SERIALIZATION_FAILURE: Write-skew conflict detected (First-Committer-Wins)");
  }
  return true;
}
