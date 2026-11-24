# XR Fieldbook — Project Specification v2

**Status:** Proposed plan; architecture and first-release scope require review  
**Working product name:** XR Fieldbook  
**Creator identity candidate:** XploreR150  
**Repository:** `fieldnotes-ai` until the product name is cleared  
**Primary objective:** Balanced personal utility, professional portfolio evidence, and AI certification preparation  
**Learning pace:** Flexible  
**Technology approach:** Hybrid — learn meaningful new tools, but avoid complexity without a use case

---

## 1. Product purpose

XR Fieldbook is a private trip, destination, and media journal with a carefully bounded AI-assisted storytelling workflow. It is designed around documenting motorcycle explorations, photography, and places of interest in Northeast Ohio, while remaining useful for other trips and creative projects.

The product has three mutually reinforcing goals:

1. **Useful application:** Plan a ride or outing, save destinations and source notes, attach selected photographs, and preserve the story of the trip.
2. **AI engineering curriculum:** Learn Claude Code, LLM application design, AI security, evaluation, local inference, RAG, MCP, and agent orchestration by building real features.
3. **Professional portfolio:** Demonstrate engineering judgment through bounded releases, architecture decisions, security controls, tests, operational evidence, and a deployed demonstration.

These goals can compete. The first useful release must therefore be small enough to complete and dependable enough to use. The amount of generated code, number of AI agents, or number of frameworks is not a success metric.

## 2. First useful release: the product promise

> Before a ride, I can save destinations and a trip plan. After a ride, I can attach selected photographs and notes, generate an editable draft grounded in those records, and export a privacy-checked content package.

This is the primary acceptance boundary for the first useful release.

### In scope for the first useful release

- Create, edit, view, and archive trips.
- Add destinations to a trip in an explicit order.
- Store destination notes, source links, access-verification notes, and the date a source was checked.
- Attach selected JPEG and PNG photographs to a trip or destination.
- Generate thumbnails and capture basic image metadata.
- Support manual tags and ordinary search/filtering.
- Keep user-written notes, extracted camera metadata, user corrections, AI observations, and generated prose as separate kinds of information.
- Use one cloud AI provider for one narrow feature: produce an editable short trip story or caption draft from user-approved trip facts and selected media context.
- Make the draft editable and preserve the human-edited version separately from the original AI generation.
- Export text and selected image derivatives as a content package.
- Remove GPS metadata from exported images by default; show what is included before export.
- Authentication and server-side authorization for protected operations.
- Basic logs, job status, backups, restore procedure, and deployment documentation.
- Mobile-readable trip and destination information.

### Explicitly deferred

- Turn-by-turn navigation or route guidance.
- AI-generated “safe motorcycle routes” or live safety advice.
- Autonomous destination research or claims that a destination is currently open or legally accessible.
- RAW image editing or complete RAW-file workflow.
- Full video ingestion, transcoding, automated editing, or video understanding. A video link/reference may be recorded later, but this is not video processing.
- Direct publishing to Instagram, TikTok, YouTube, or other platforms.
- Autonomous content campaigns and unattended posting.
- Public portfolio and public galleries.
- Cross-platform analytics.
- Multi-tenancy or a generalized tenant framework.
- Offline synchronization.
- Mandatory vector search, RAG, MCP, multi-agent orchestration, or Hermes integration.
- Automatic provider switching or silent local-to-cloud fallback.

Advanced features are learning extensions, not prerequisites for the first useful release.

## 3. First-release demonstration scenario

A release is not complete because a feature folder exists or a model returns text. Demonstrate this end-to-end scenario:

1. Create a trip with three ordered stops.
2. Add destination notes and source links.
3. Attach ten test JPEG/PNG photographs and user-written notes.
4. Generate a draft using only approved trip facts and selected media context.
5. Verify that the draft does not invent the bridge, building, location, access status, date, or route details.
6. Edit the draft and save the human-edited version.
7. Export a content package containing selected text and image derivatives, with GPS metadata excluded by default.
8. Restart the application and confirm that the trips, notes, original files, derivatives, and draft remain available.
9. Restore the database and media from backup into a clean environment and verify the data.

## 4. User and operating assumptions

- Initial user: one owner/operator.
- Initial content: selected JPEG and PNG images, trip notes, links, and limited metadata.
- Initial geography: Northeast Ohio, with no geographic hard-coding in the domain model.
- The application is a planning and journaling tool, not a navigation or live safety system.
- Any interaction while riding must be avoided; field use is designed for when the motorcycle is stopped.
- Multi-user support is not an initial requirement.
- Unknown hardware, budget, storage, collection size, and remote-access needs must be discovered rather than invented.

## 5. Initial architecture direction

### Keep

- Modular monolith with explicit domain boundaries.
- One application repository and one primary relational database.
- TypeScript across the initial application.
- Application-owned domain services separated from UI and vendor SDKs.
- AI access behind task-specific application interfaces.
- Human approval before external publication or consequential actions.
- File-based handoffs before complex third-party integrations.
- Architecture decision records for consequential decisions.
- Hermes outside the core product.

### Clarify

One codebase and one application architecture do not require one runtime process. A background worker built from the same repository can be part of the modular monolith while running as a separate process.

### Proposed stack, subject to discovery and ADRs

| Area | Candidate | Decision status |
|---|---|---|
| Web application | Next.js, React, TypeScript | Proposed; validate against needs and experience |
| Styling | Tailwind CSS | Proposed |
| Database | PostgreSQL | Preferred direction |
| ORM | Drizzle ORM | Candidate; compare with alternatives |
| Media storage | Dedicated persistent local volume initially; object storage if hosted | Must decide before uploads |
| Background work | PostgreSQL-backed jobs or a suitable lightweight job library | Required capability; exact implementation TBD |
| AI | One cloud provider for first AI feature | Select after budget and privacy discussion |
| Local models | Ollama | Later learning lab, not MVP dependency |
| Vector search | pgvector | Only after ordinary search is shown insufficient |
| API contracts | OpenAPI where it adds value | Proposed |
| Testing | Vitest and Playwright | Proposed |
| Delivery | GitHub Actions and Docker | Proposed |
| Hermes | External optional agent runtime | Later lab only |

Do not select a library because it is fashionable. Record the meaningful alternatives and the reason for choosing one.

## 6. Deployment and persistence decision

The initial recommended operating model is **local-first development and private use**, followed by a small deployment experiment early in the project.

### Local-first option

- Application and database run on the development computer.
- Original media and derivatives live in a dedicated persistent directory/volume, not in the repository and not in a public web directory.
- Backups are stored separately from the primary disk.
- Remote/mobile access is an explicit later decision, not assumed.

### Hosted option to evaluate early

- Hosted application with persistent PostgreSQL.
- Private object storage with a documented access policy.
- HTTPS, authentication, secure sessions, upload limits, cost controls, backups, and secrets management.
- No reliance on ephemeral application disk for originals or derivatives.

Local disk is valid for a self-hosted deployment with persistent storage. It must not be assumed to persist on serverless or ephemeral hosting. Conduct a small deployment experiment before building serious upload processing so storage and worker assumptions are tested early.

## 7. Domain and information model

Initial conceptual entities:

- **Trip:** title, dates, status, narrative notes, visibility, created/updated timestamps.
- **Destination:** name, location fields, user notes, privacy classification, verification status.
- **TripStop:** ordered association between trip and destination.
- **SourceReference:** URL or citation, source label, checked date, access notes, verification status.
- **MediaAsset:** immutable original reference, filename as received, detected media type, size, checksum, upload state, privacy class.
- **MediaDerivative:** thumbnail or resized output, processing parameters, reference to original, creation status.
- **MediaMetadata:** raw extracted metadata, capture timestamp if available, GPS if available, orientation, camera details.
- **MetadataCorrection:** user correction kept separately from raw camera metadata.
- **Tag:** user-managed tag and association to supported domain objects.
- **ContentDraft:** input fact references, generated result, provider/model, prompt version, usage metadata, draft status.
- **ContentRevision:** human edits and revision history, separate from raw model output.
- **ProcessingJob:** type, resource reference, status, attempt count, timestamps, idempotency key, last error category, input version, provider/model if relevant, usage and estimated cost where available.
- **AuditEvent:** actor, action, resource, timestamp, and minimal safe context.

Avoid premature multi-tenant abstractions. Decide whether an owner identifier belongs in the first schema after choosing authentication and access model.

## 8. Media preservation and reliability invariants

These are product rules, not implementation suggestions:

1. Original media is immutable. AI and processing jobs cannot modify or overwrite originals.
2. Derivatives never overwrite originals.
3. User-written descriptions are distinct from AI suggestions.
4. Raw extracted metadata is distinct from user corrections.
5. Missing coordinates remain missing. AI must never invent GPS or factual location information.
6. Failed AI processing cannot make a saved trip or original photograph inaccessible.
7. Duplicate exact-byte uploads are detected and presented as an intentional choice; same filename with different bytes is a different asset.
8. Interrupted uploads are not presented as ready assets.
9. Unsupported formats are clearly explained and handled according to a defined preserve/reject policy.
10. Storage-full and partial-failure cases return explicit errors and do not endanger existing assets.
11. Define deletion semantics for originals, derivatives, jobs, database records, and future embeddings.
12. Reconciliation detects orphaned storage objects and records whose files are missing.
13. Private originals are never placed in `public/` or otherwise served without authorization.

Start with JPEG and PNG only. Add formats such as HEIC or RAW after a concrete need and a tested handling policy exists.

## 9. Background processing model

Media processing and AI requests must not depend on a single HTTP request remaining alive.

Proposed pipeline:

```text
Import media
  -> validate file
  -> store original
  -> extract metadata
  -> generate derivative
  -> optionally request AI analysis
```

AI analysis is optional. A photograph must remain usable when AI is unavailable.

Use a durable jobs table or a suitable PostgreSQL-backed job library. Start with one simple worker; do not introduce a distributed queue platform without a demonstrated need.

Each job records:

- Job type and resource reference.
- Status and attempt count.
- Creation, start, completion, and retry timestamps.
- Idempotency key.
- Last error category.
- Input version.
- Provider/model when applicable.
- Usage and estimated cost where available.

Define retryable versus permanent failures, idempotent behavior, cancellation, retry limits, stale-job recovery, and reconciliation. A timeout followed by a user retry must not silently create duplicate assets or duplicate paid AI requests.

## 10. Facts, observations, evidence, and prose

The system must distinguish these categories:

| Category | Example | Authority |
|---|---|---|
| Recorded metadata | Camera-recorded timestamp or GPS | Device/file evidence, may be incomplete or wrong |
| User assertion | “I took this near the river overlook” | User-supplied fact |
| External evidence | Official destination page and date checked | Source-backed, may become stale |
| AI observation | “The image appears to show a steel bridge” | Model inference, not verified fact |
| Generated prose | Caption or story based on approved inputs | Editable draft, not source of truth |

A model identifying a bridge does not establish which bridge it is, public access, road status, motorcycle suitability, or current safety. AI-generated descriptions must not be elevated into verified location or access facts.

For destination research, save source, retrieval/check date, access notes, and verification status. Flag unverified or stale information. Users must confirm suitability before travel. The app does not promise legal access, opening status, route safety, or current road conditions.

## 11. Privacy and data boundaries

Use three primary categories:

1. **Private originals:** original photographs, raw metadata, home/private locations, internal notes.
2. **AI-approved derivatives and metadata:** selected resized images and specifically approved contextual fields sent to a cloud provider.
3. **Public/export-approved assets:** manually selected, reviewed derivatives and text approved by the user for export or eventual sharing.

Required controls:

- GPS metadata is excluded from export by default.
- Before cloud processing, show which image derivative and metadata will leave the system.
- Cloud processing can be disabled.
- Local-provider failure must never silently trigger a cloud upload.
- Home locations and sensitive destinations can be marked private.
- Logs exclude credentials, signed URLs, unnecessary private content, and secrets.
- Application deletion and AI-provider retention are documented separately.
- Backups have an explicit retention and deletion policy.
- Store credentials and OAuth tokens securely; do not commit them.
- Keep real private media and credentials outside the Claude Code project workspace where practical. Coding assistants may receive broader repository context than the currently open file.

## 12. Authentication and authorization

Single-user use does not justify postponing authorization until deployment.

Before real private media is uploaded:

- Select an authentication mechanism.
- Enforce authorization in server-side data-access or service boundaries on every protected operation.
- Distinguish authentication (who is signed in) from authorization (what that user can access).
- Protect media delivery; knowing a media URL must not grant access to a private original.
- Validate all input on the server.
- Protect credentials and OAuth tokens.
- Define session expiration and revocation behavior.
- Test unauthenticated and unauthorized requests directly, not only through hidden UI controls.

Do not build a multi-tenant framework “just in case.”

## 13. First AI feature and provider design

Do not start with one oversized generic `runAI()` function. Define application-level tasks with typed input and output contracts, for example:

```text
draftCaption(input) -> CaptionDraft
draftTripStory(input) -> StoryDraft
```

The application contract remains stable while providers differ in capabilities. Keep provider capability information separate, including:

- Image support.
- Structured-output support.
- Tool support.
- Input limits.
- Timeout and cancellation behavior.
- Usage reporting.
- Model identifier and version information.

For each AI feature, define behavior for refusal, timeout, rate limiting, invalid or incomplete output, unsupported factual details, truncation, model replacement, repeated requests, and cancellation.

A schema validates output shape; it does not prove factual correctness. Store the raw generation, input references, provider/model, and prompt version separately from human edits. Regeneration must not destroy the user's edited result.

## 14. Evaluation and security start with the first AI feature

Do not postpone AI evaluation and security until the end of the curriculum.

Create an initial evaluation set of approximately 20–30 intentionally varied examples:

- Known-location photographs.
- Photographs without location data.
- Ambiguous subjects.
- Poor lighting.
- Signs containing text.
- Private-location examples.
- Incorrect or absent timestamps.
- Inputs designed to provoke invented details.

Keep development samples separate from a smaller held-out evaluation set.

Measure:

- Supported versus unsupported factual claims.
- Required output structure.
- Respect for privacy restrictions.
- Human editing required before usefulness.
- Latency and cost.
- Correct refusal and failure handling.

Use deterministic checks for objective properties and human review for subjective quality. An LLM-as-judge may assist but must not be the only evidence.

Test prompt injection through notes, retrieved pages, image text, metadata, and tool responses. External content is untrusted data, not authority. Defenses must exist in application permissions and tool design, not only in prompts.

## 15. RAG, MCP, agents, and Hermes are conditional extensions

### RAG and semantic search

First build ordinary search:

- Trip and date filters.
- Tags.
- Location filters.
- Text search.

Only add embeddings and semantic search after identifying questions ordinary search cannot answer, such as “find photographs with a quiet industrial mood.”

Before introducing RAG, decide:

- Whether to embed captions, notes, images, or a combination.
- How edits and deletions update the index.
- How embedding-model changes are handled.
- How retrieval is evaluated independently from generated answers.
- How the system responds when no relevant records are retrieved.
- Which model provides embeddings; do not assume the chat model is also the embedding model.

### MCP and agents

Begin with one read-only tool, for example `get_trip_summary(trip_id)`. Add narrowly scoped draft creation only after read access is understood and tested.

Do not provide arbitrary shell, unrestricted SQL, generic filesystem, or publishing access. Define step limits, time limits, budgets, allowed resources, and approval rules before enabling writes. Enforce permissions in code.

### Hermes

Keep Hermes as an optional external lab. Verify the exact installed product, version, capabilities, and intended integration before using it. A successful experiment must not require restructuring the core application.

### Orchestration

Start with deterministic workflows. Add agent autonomy only when it provides demonstrated value beyond ordinary application logic. Do not create multiple agents merely to demonstrate that agents exist.

## 16. Revised dependency-based learning milestones

Security, testing, documentation, and observability are acceptance criteria throughout—not separate final-week topics.

| Milestone | Deliverable | Demonstration of understanding |
|---|---|---|
| 0. Constraints and baseline | Hardware, budget, time, current skills, deployment assumptions | Explain what will not be built and why |
| 1. Thin architecture | Scope, context/container diagram, first schema, threat sketch, key ADRs | Trace one user workflow end to end |
| 2. Walking skeleton | Application, database, CI, authentication, test deployment | Explain browser/server/database boundaries and denied access |
| 3. Trips and destinations | CRUD, ordered stops, source references, server validation | Demonstrate invalid input and unauthorized access denial |
| 4. Reliable media import | Immutable originals, derivatives, durable jobs, metadata, recovery | Recover from interrupted processing and explain idempotency |
| 5. First useful AI feature | Grounded, editable caption/story draft plus initial eval set | Explain facts vs observations, cost, privacy, and failure handling |
| 6. Operational first release | Export, mobile checks, backup and restore | Restore into a clean environment and verify files and records |
| 7. Local-model lab | Ollama capability, cost, latency, and quality comparison | Explain when local inference helps and where it is weaker |
| 8. Retrieval lab | Search baseline and optional semantic search | Evaluate retrieval separately from answer generation |
| 9. Controlled MCP lab | Read-only tools, then narrowly approved writes | Demonstrate permission rejection and scope enforcement |
| 10. Workflow lab | Deterministic content pipeline; optional Hermes experiment | Justify whether an agent is needed |
| 11. Portfolio hardening | Regression evidence, runbooks, deployment, demo | Defend trade-offs and diagnose a failure |

## 17. Learning evidence required for each milestone

For each meaningful milestone:

1. Predict the system's behavior before running it.
2. Explain the intended design in your own words.
3. Implement the task with Claude Code, reviewing changes instead of blindly accepting them.
4. Make one small independent code or configuration change yourself.
5. Introduce a deliberate failure or adversarial input.
6. Diagnose it using logs, tests, or traces.
7. Explain one alternative design and why it was not selected.
8. Record one limitation intentionally left unresolved.
9. Update the learning log and project status.

A generated implementation, green screenshot, or AI-generated explanation does not alone prove that a milestone is complete.

## 18. GitHub repository direction

Keep the current repository slug `fieldnotes-ai` until product naming has been reviewed and cleared. Proposed structure:

```text
fieldnotes-ai/
├── .claude/
│   ├── agents/
│   ├── skills/
│   └── settings.json
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   ├── architecture/
│   ├── adr/
│   ├── product/
│   ├── security/
│   ├── learning/
│   ├── evaluations/
│   └── runbooks/
├── drizzle/
├── public/                  # Only public UI assets; never private originals
├── scripts/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── trips/
│   │   ├── destinations/
│   │   ├── media/
│   │   ├── content/
│   │   └── exports/
│   └── lib/
│       ├── ai/
│       ├── auth/
│       ├── db/
│       ├── jobs/
│       ├── security/
│       ├── storage/
│       └── validation/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── evals/
├── .env.example
├── .gitignore
├── CLAUDE.md
├── compose.yaml
├── Dockerfile
├── package.json
├── README.md
└── tsconfig.json
```

Create folders as work requires them. Do not create empty scaffolding merely to make the repository look larger.

### Development workflow

Issue with requirements and acceptance criteria → small feature branch → Claude-assisted implementation → pull request → review → GitHub Actions checks → merge → versioned release/deploy.

CI should eventually validate formatting/lint, type checks, tests, build, dependency/security checks, and AI evals where appropriate. Do not claim checks passed without actual workflow evidence.

## 19. Operational acceptance criteria

Before treating the app as a trusted personal journal:

- Database and media backups are documented and automated where practical.
- A successful restore is performed into a clean environment.
- Database migrations and failed-migration recovery are documented.
- Missing files and orphaned objects are detectable.
- Logs correlate requests, background jobs, and AI calls without leaking private content.
- Storage and cloud spending have limits/alerts appropriate to the chosen deployment.
- Dependencies and secrets have update/rotation procedures.
- Data export provides a way to leave the application without losing records.
- AI cannot delete or modify originals.
- Cloud spending limits are enforced by application checks where possible.
- Local processing failure causes an explicit error rather than an unauthorized cloud fallback.

Set numerical reliability targets only after the deployment and expected collection size are known.

## 20. Portfolio outcomes

The portfolio should show evidence, not a tool list:

- One bounded product workflow delivered end to end.
- Architecture and trust-boundary diagrams.
- A small set of meaningful ADRs.
- Data preservation and privacy invariants.
- Threat model and executable negative security tests.
- A durable background-processing workflow with recovery evidence.
- An evaluated AI feature with examples, metrics, and limitations.
- CI/CD, deployment, backup, and restore evidence.
- A clear demonstration video and a concise technical case study.
- A candid explanation of where conventional software was preferable to AI.

No project or certification guarantees employment. The project can provide credible examples of requirements shaping, architecture, data-boundary design, safe AI integration, evaluation, operations, and engineering judgment.

## 21. Certification alignment

Certification preparation is a supporting curriculum, not the product roadmap. Periodically verify official exam objectives and eligibility. The prior plan's wording was inconsistent: Anthropic's published overview identifies four role-based credentials, not three. The exam path may be restricted to Claude Partner Network members; check current eligibility through official Anthropic resources before scheduling.

Map project work to relevant topics in an appendix or learning matrix. Do not add product complexity solely to tick an exam-topic box.

## 22. Session continuity

Maintain these files in the repository:

- `docs/learning/STATUS.md`
- `docs/learning/LEARNING-LOG.md`
- `docs/learning/OPEN-QUESTIONS.md`

`STATUS.md` records the current milestone, last verified commit, completed acceptance criteria, known failures, active assumptions, and next small task.

At the start of each Claude Code session, inspect repository state and these learning files. Do not read credentials or private media unnecessarily. Project instructions are guidance, not a security boundary.

## 23. Approval conditions before implementation

The first implementation task must not start until these are settled:

1. Bounded first-release workflow and non-goals.
2. Initial local/hosted deployment and persistence approach.
3. Storage and background-job approach compatible with that deployment.
4. Authentication and private-media access boundaries.
5. Original-media, metadata, privacy, export, deletion, backup, and restore rules.
6. First AI feature's factual grounding, failure handling, cost/privacy limits, and evaluation approach.
7. User's hardware, format, scale, access, budget, and desired first-use constraints.

The first assignment is intentionally documentation-only and stops for review.
