# FRAME Core v0.1 — local controlled pilot

A new, isolated reference implementation of the publicly documented FRAME architecture. It supplements (does not replace) the existing Next.js and Prisma scaffold. No canonical record, production credential or new ratification is included.

**Status:** executable local prototype; not production-ready. Requires Node.js 24. Uses Node's built-in cryptography, SQLite and test runner; no third-party packages.

## What is implemented

- A restrictive signed payload profile (`FRAME-CORE-PILOT-0.1`): event, author, asserted UTC time, intent, value, author key ID, target registry, random nonce and optional SHA-256 evidence references. The detached Ed25519 signature completes the conceptual six-element record.
- Deterministic property sorting and UTF-8 serialization of the validated string-only profile. This is a limited JCS-inspired profile, **not** a general RFC 8785 implementation or a ratified FRAME codec.
- Key possession verification using Node's native Ed25519 implementation, separate SHA-256 digest check, policy-supplied binding of an author identifier to a public key, registry scope, revoked-key check, registration scope and HALT.
- SQLite transactions, replay protection, append-only triggers for ordinary writes, and a receipt hash chain. Signed packets and receipt history persist across process restarts.
- Local CLI for signer, trust-entry preparation, independent packet verification, registration, resolution and receipt-chain audit.

## Run automated tests

From this directory with Node.js 24:

```sh
npm ci --offline
npm test
```

The test suite uses synthetic inputs and disposable keys/databases. It covers the complete command-line lifecycle, signature and digest checks, wrong author/registry, unauthorized keys, scope, HALT, revocation, policy failure, invalid profile and encoding, replay, ordinary update/delete denial, receipt-chain tampering and persistence.

## Local demonstration with synthetic records only

Use a disposable private working directory outside any Git repository. The examples assume all commands run from that directory and `FRAME_CLI` points to this repository's absolute `frame-core/cli.mjs` path.

Signer: create a fresh local key pair. Never upload the private key. For real use, the signer and registry operator must be different security principals with segregated storage.

```sh
export FRAME_CLI=/absolute/path/to/frame-system/frame-core/cli.mjs
node "$FRAME_CLI" keygen signer-keys
node "$FRAME_CLI" trust-entry sample-author signer-keys/signer-public.pem > candidate-entry.json
```

Registry operator: independently review the public key and author binding. For a disposable demo only, assemble a local trust configuration from the candidate entry:

```sh
node --input-type=module -e 'import fs from "node:fs"; const entry=JSON.parse(fs.readFileSync("candidate-entry.json")); fs.writeFileSync("sample.policy.json",JSON.stringify({registry:"sample-registry",halt:false,keys:[entry]},null,2),{mode:0o600,flag:"wx"})'
```

Preparing a trust entry does not authorize it; the operator's configuration, not the packet or signer, determines accepted keys and scopes. Demo configuration proves only the mechanism, not the signer's real-world identity. The trust policy must live outside the signer's control.

Create an unsigned synthetic draft in `sample.draft.json`:

```json
{
  "registry": "sample-registry",
  "author": "sample-author",
  "event": "A synthetic declaration",
  "time": "2026-01-01T00:00:00.000Z",
  "intent": "Exercise the pilot",
  "value": "Integrity test",
  "evidenceDigests": []
}
```

The declaration time is asserted by the author, not a trusted time attestation. Optionally calculate an evidence digest using `node "$FRAME_CLI" digest path/to/file` and include its lowercase SHA-256 value before signing. The program does not store or verify the original evidence bytes.

```sh
node "$FRAME_CLI" sign sample.draft.json signer-keys/signer-public.pem signer-keys/signer-private.pem sample.packet.json
node "$FRAME_CLI" verify sample.packet.json sample.policy.json
node "$FRAME_CLI" register sample.sqlite sample.policy.json sample.packet.json
```

Copy the returned `frameId` into the resolver command:

```sh
node "$FRAME_CLI" resolve sample.sqlite frm-REPLACE_WITH_RETURNED_DIGEST
node "$FRAME_CLI" audit sample.sqlite
```

HALT: the registry operator can set `halt` to `true` in the local policy. Future registrations are denied. Changing a key's status to `revoked` also denies new registrations. Verification reports current policy eligibility separately from signature validity. The local file is a test-harness mechanism only; it is neither a signed mandate nor a production authority service.

## Boundaries that must remain visible

- Local-only CLI: no hosted UI, HTTP service, QR resolver, login, cloud DB or external action executor. Never expose this prototype as a public endpoint.
- Operator trust file and registry DB must be protected by the operating system. A user who can replace the trust file, change application code or control the database is outside this prototype's security boundary. HALT does not cancel an operation already in progress.
- The local append-only triggers protect normal updates and deletes, not a privileged database administrator. The receipt chain can detect inconsistent history, but fully rewriting or rolling back the history requires external checkpoints to detect. Audit checks receipt chain and payload digest, not independent witness/trusted timestamp or signature against a historic trust snapshot.
- A matching signature demonstrates possession of the configured private key; it does not prove independent human identity, intent, authorship in the everyday sense, evidence truth, or witnessed/verified standing. The program does not assign a canonical verification-ladder level.
- Private signing keys are unencrypted test keys, created under restrictive file permissions. Production requires a human-controlled secure signing mechanism, key recovery and rotation procedures, strong authentication, independent key enrollment, and protected signing.
- The profile is provisional and deliberately separate from canonical FRAME documents. Integrating the actual FRAME codec requires controlled versioning, test vectors, interoperability tests and applicable human approval.
- SQLite is the local pilot store, not a replacement for the project's planned production registry. No live data was imported.

## Next milestone

1. Independently reviewed signed-byte specification and test vectors.
2. Separate authority service/credential boundary, signed scoped mandates, durable anti-rollback state and reliable revocation/HALT semantics.
3. Protected append-only production storage with independently anchored checkpoints and separately verified evidence.
4. Authenticated API and privacy-filtered resolver, then web interface and QR representation.
5. Staging, CI, restore testing and independent security review before a controlled real-user pilot.
