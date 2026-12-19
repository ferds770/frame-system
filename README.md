# THE FRAME SYSTEM™

**Provenance Operating System — Research & MVP**

### The Architecture of Governed Intelligence

FRAME is designed to preserve accountable human declarations as durable, verifiable, and queryable records. Its objective is to establish a clear provenance trail between human intent, authorization, evidence, and consequential action.

## Constitutional invariant

> AI may assist. AI does not originate a Frame.

Capability may scale. Authority must remain governed.

FRAME is designed to adjudicate procedure, not truth: verification of a declaration's provenance does not, by itself, establish the truth of its contents.

## FRAME Elementary Record (FER)

The conceptual record consists of six elements:

| Element | Purpose |
| --- | --- |
| Event | What is being declared or recorded |
| Author | The accountable human origin |
| Time | The time associated with the declaration |
| Intent | The declared purpose |
| Value | The significance or value assigned by the author |
| Signature | The human authorization bound to the record |

The FER is a conceptual specification; the current database schema does not yet implement every requirement of the signed record.

## Verification architecture

**Structural → Consistent → Attested → Witnessed → Verified**

Each stage has a distinct evidentiary meaning. A technically consistent record is not necessarily attested, witnessed, or verified. The ladder describes the intended verification model, not a claim about the status of this MVP.

## Current repository

This repository contains early implementation scaffolding using TypeScript, Next.js Pages Router, Prisma, and PostgreSQL.

| Path | Current purpose |
| --- | --- |
| [pages/frame/create.tsx](pages/frame/create.tsx) | Frame declaration form |
| [pages/api/frames/[id].ts](pages/api/frames/%5Bid%5D.ts) | Frame API route |
| [pages/resolve/[frameId].tsx](pages/resolve/%5BframeId%5D.tsx) | Frame resolver view |
| [prisma/schema.prisma](prisma/schema.prisma) | Initial registry data models, including evidence, witnesses, ownership history, audit and governance records |

The repository is **pre-production**. The existing source is not yet a complete runnable application, and the constitutional, authorization, cryptographic, and immutability guarantees have not been demonstrated. Do not use this MVP to store sensitive or authoritative records.

## Engineering roadmap

- **Constitutional runtime** — enforce human authorization before legitimate consequential action.
- **Authority Kernel** — verify signatures and authority independently of automated execution.
- **FRAME Registry** — preserve signed records and append-only evidence.
- **Cryptographic Codec** — define canonical serialization, signed-byte profile, evidence binding, and resolver identifiers.
- **Witness and verification protocols** — distinguish structural validity, signatures, evidence, attestation, and witness status.
- **MVP completion** — complete the application scaffold and API, validate the database schema, and implement access controls, integration tests, and integrity checks.

These are proposed implementation milestones, not claims of completed features.

## Governance of development

- Declaration before consequence.
- Human approval precedes changes to authoritative doctrine.
- AI-generated proposals remain proposals until authorized by the designated human authority.
- Git commits and pull requests provide engineering traceability; they are not substitutes for a valid FRAME signature or formal ratification.

## Founding author

**Ferdinand Manalo Galang**  
ThirdMillennium Projects, Inc.

---

*This README describes the project's purpose and development status. It is not itself a ratification, a signed Frame, or a declaration of production readiness.*
