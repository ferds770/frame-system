import { DatabaseSync } from 'node:sqlite';
import { canonical, sha256, inspectFrame, validatePacket, validatePolicy, frameId, assert } from './core.mjs';

export function openRegistry(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS frame_log (
      seq INTEGER PRIMARY KEY,
      frame_id TEXT NOT NULL UNIQUE,
      packet TEXT NOT NULL,
      author TEXT NOT NULL,
      nonce TEXT NOT NULL,
      received_at TEXT NOT NULL,
      previous_digest TEXT NOT NULL,
      receipt_digest TEXT NOT NULL UNIQUE,
      UNIQUE(author, nonce)
    ) STRICT;
    CREATE TRIGGER IF NOT EXISTS frame_log_no_update BEFORE UPDATE ON frame_log
      BEGIN SELECT RAISE(ABORT, 'append-only registry'); END;
    CREATE TRIGGER IF NOT EXISTS frame_log_no_delete BEFORE DELETE ON frame_log
      BEGIN SELECT RAISE(ABORT, 'append-only registry'); END;
  `);
  return db;
}
function receiptDigest({seq,frame_id,packet,received_at,previous_digest}) {
  return sha256(canonical({
    sequence:String(seq), frameId:frame_id, packetHash:sha256(packet),
    receivedAt:received_at, previousDigest:previous_digest
  }));
}
// The policy reader is supplied by the trusted registry process, never the submitter.
// It is called within the writer transaction to reduce stale-policy use.
// This local implementation is not an isolated, multi-process production gate.
export function registerFrame(db, packet, readPolicy) {
  validatePacket(packet);
  db.exec('BEGIN IMMEDIATE');
  try {
    const policy = validatePolicy(readPolicy());
    const result = inspectFrame(packet, policy);
    assert(result.eligibleForRegistration, 'registration denied by trust policy or verification');
    auditRegistry(db);
    const prior = db.prepare('SELECT seq, receipt_digest FROM frame_log ORDER BY seq DESC LIMIT 1').get();
    const data = {
      seq: (prior?.seq ?? 0) + 1,
      frame_id: frameId(packet),
      packet: canonical(packet),
      received_at: new Date().toISOString(),
      previous_digest: prior?.receipt_digest ?? '0'.repeat(64),
    };
    const receipt = receiptDigest(data);
    db.prepare(`INSERT INTO frame_log
      (seq,frame_id,packet,author,nonce,received_at,previous_digest,receipt_digest)
      VALUES (?,?,?,?,?,?,?,?)`).run(data.seq,data.frame_id,data.packet,packet.payload.author,
      packet.payload.nonce,data.received_at,data.previous_digest,receipt);
    db.exec('COMMIT');
    return {sequence:data.seq,frameId:data.frame_id,receivedAt:data.received_at,receiptDigest:receipt};
  } catch(error) { db.exec('ROLLBACK'); throw error; }
}
// Resolver returns the packet to the local authorized operator only. No network endpoint.
export function resolveFrame(db,id) {
  const row = db.prepare('SELECT * FROM frame_log WHERE frame_id=?').get(id);
  assert(row, 'frame not found');
  const packet = JSON.parse(row.packet);
  validatePacket(packet);
  return {packet,receipt:{sequence:row.seq,frameId:row.frame_id,receivedAt:row.received_at,
    previousDigest:row.previous_digest,receiptDigest:row.receipt_digest,
    integrityMatches:receiptDigest(row) === row.receipt_digest && frameId(packet) === row.frame_id
      && canonical(packet) === row.packet && packet.payload.author === row.author && packet.payload.nonce === row.nonce}};
}
export function auditRegistry(db) {
  let previous = '0'.repeat(64), sequence = 0;
  for (const row of db.prepare('SELECT * FROM frame_log ORDER BY seq').iterate()) {
    sequence++;
    const result = resolveFrame(db,row.frame_id);
    assert(row.seq === sequence && row.previous_digest === previous && result.receipt.integrityMatches, 'registry integrity failure');
    assert(sha256(canonical(result.packet.payload)) === result.packet.digest, 'payload digest mismatch');
    previous = row.receipt_digest;
  }
  return {valid:true,count:sequence,headDigest:previous,
    limitation:'No external checkpoint: complete rollback or privileged rewriting is not ruled out.'};
}
