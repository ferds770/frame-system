# THE FRAME SYSTEM™

**Provenance Operating System — Constitutional Architecture, Research & MVP**

*Documentation baseline: December 18, 2026*

### The Architecture of Governed Intelligence

FRAME is designed to preserve accountable human declarations as durable, verifiable, and queryable records, and to govern the relationship between human authority and machine capability. Its objective is to establish a clear provenance trail between human intent, authorization, evidence, and consequential action.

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

## Governed intelligence

> One Canon. Distributed Intelligence. Governed Authority.

FRAME separates intelligence, execution and authority. An agent may reason, propose, learn and execute within a valid mandate; it cannot authorize itself or independently enlarge its authority.

### Agent Qualification and Governance Protocol v0.1

The architectural requirements were verbally ratified on December 15, 2026. They establish six governing requirements:

1. **Human authority** — the accountable human remains the source of authorization.
2. **Canonical mastery** — consult authoritative, versioned records and disclose missing or conflicting evidence.
3. **Autocorrection** — improve within granted boundaries without rewriting governing law or expanding permissions.
4. **HALT** — enforce an authorized stop independently; resumption requires valid human authorization.
5. **Identity and authenticity** — replication or simulation of an identity does not confer its authority.
6. **Anti-drift** — trace material claims to evidence, disclose errors, and correct discrepancies.

### FRAME API Agent — FRAME-API-001 v0.1

The December 15, 2026 verbal ratification establishes architectural requirements for canonical knowledge distribution and synchronization:

```text
Human declaration
  -> Documentation
  -> Verification
  -> Canonical repository
  -> FRAME API
  -> Authorized FRAME agents
  -> Synchronization
  -> Audit
```

The design requires version and integrity verification, authenticated distribution, drift detection, reconciliation of conflicts, protection against unauthorized updates and rollback, and auditable synchronization. The API must never originate a ratification, impersonate human authority, expand its own permissions, or override HALT.

**Standing of both records:** verbal ratification of architectural requirements is documented. Human signatures, independent verification, operational permissions and implementation/security certification are not established by those records. This GitHub repository is an engineering workspace; its designation as canonical and any production authority require their own valid governance procedure.

## Research frontier and lineage

| Research direction | Standing |
| --- | --- |
| GRAFT / UNGRAFT | Proposed governed capability composition and revocation; collaboration must not expand authority. |
| FLAME / autocorrection | Bounded improvement and correction within authorization; no autonomous amendment of canon. |
| Wisdom, Power and Love | Proposed deliberation and impact-assessment architecture, with an independent authority gate. |
| TESSERACT | December 17 working analytical lineage index; useful for evidence-linked traversal, not canonical proof or production deployment. |

Historical continuity must preserve source distinctions and unresolved gaps. A hash match proves integrity relative to a reference, not authorship, authority, historical truth, or ratification. Conceptual beginnings, founding declarations, later formal records and engineering milestones must not be collapsed into one event.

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
- **FRAME API and agent sync** — authenticated read-only distribution, canonical version validation, durable anti-rollback state, drift reconciliation and audit reporting.
- **Governed execution** — independently enforce scoped permissions, revocation, HALT, and safe resumption; qualify agent behavior with adversarial tests.
- **MVP completion** — complete the application scaffold and API, validate the database schema, and implement access controls, integration tests, and integrity checks.

These are proposed implementation milestones, not claims of completed features.

## Governance of development

- Declaration before consequence.
- Human approval precedes changes to authoritative doctrine.
- AI-generated proposals remain proposals until authorized by the designated human authority.
- Git commits and pull requests provide engineering traceability; they are not substitutes for a valid FRAME signature or formal ratification.
- Preserve superseded records and evidence, disclose uncertainty, and subject consequential changes to independent authorization and review.

## Founding author

**Ferdinand Manalo Galang**  
ThirdMillennium Projects, Inc.

---

*This README describes the project's purpose and development status. It is not itself a ratification, a signed Frame, or a declaration of production readiness.*
