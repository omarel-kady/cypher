---
name: md-sync
description: >
  Automatically keep all Markdown (.md) documentation files in sync with the
  codebase after any changes, and generate missing .md files that should exist
  for the project. Trigger this skill whenever the user makes code changes
  (adds files, refactors, creates new modules, changes APIs), asks to "update
  the docs", "sync the README", "generate docs", "add UML diagrams", "document
  this project", or when .md files are clearly out of date. Also trigger when
  the user adds a new feature and documentation is not mentioned — proactively
  offer to sync. Examples: "I just added a new service, update the docs", "create
  UML diagrams for this project", "make sure all .md files are up to date", 
  "add architecture docs", "document the new API endpoint".
---

# MD Sync Skill

## Document Metadata
- **Type:** Automation Skill Spec
- **Tags:** `documentation`, `automation`, `skill`
- **Relationships:** Depends on platform context and complements implementation references.
- **Related Links:** [README](../../../README.md), [CONTEXT](../../../CONTEXT.md), [ARCHITECTURE](../../../ARCHITECTURE.md)
- **Last Updated:** 2026-05-09


Keep all Markdown documentation files accurate and complete after any change
to the codebase. Also detect and create missing documentation files.

---

## Phase 1 — Discover the Project

Before touching any file, understand what exists:

```bash
# Find all existing .md files
find . -name "*.md" -not -path "*/node_modules/*" -not -path "*/.git/*"

# Find all source files to understand the project structure
find . -type f \( -name "*.py" -o -name "*.ts" -o -name "*.js" -o -name "*.java" \
  -o -name "*.go" -o -name "*.rs" -o -name "*.cs" -o -name "*.rb" \) \
  -not -path "*/node_modules/*" -not -path "*/.git/*" | head -60

# Check for package/config files that describe the project
ls -1 package.json pyproject.toml Cargo.toml go.mod pom.xml requirements.txt \
       docker-compose.yml Dockerfile .env.example 2>/dev/null
```

Read key source files to understand:
- Entry points (main, index, app, server)
- Module/service boundaries
- Public APIs and interfaces
- Class/function names that should appear in docs
- Recent git changes (if git is available): `git log --oneline -20`

---

## Phase 2 — Audit Existing .md Files

For every existing `.md` file found:

1. **Read it fully.**
2. **Check for staleness** — do class names, function signatures, endpoints,
   config keys, or file paths in the doc still match the source?
3. **Mark each file** as: `UP_TO_DATE | NEEDS_UPDATE | NEEDS_REWRITE`.

Common staleness patterns to look for:
- API routes that no longer exist or have changed signatures
- Import paths that have moved
- Environment variable names that changed
- Outdated installation steps (wrong package names, deprecated commands)
- Class/method names that were renamed
- Architecture descriptions that don't match the actual code structure

---

## Phase 3 — Detect Missing .md Files

Based on the project structure, determine which standard documentation files
should exist but don't. Use this checklist:

| File | When to create |
|------|---------------|
| `README.md` | Always — if missing, create it |
| `ARCHITECTURE.md` | Project has multiple modules/services/layers |
| `UML.md` | Project has classes, entities, or service interactions |
| `API.md` | Project exposes HTTP endpoints or a public SDK |
| `CONTRIBUTING.md` | Project has more than one contributor or is open-source |
| `CHANGELOG.md` | Project uses versioning or has notable releases |
| `DEPLOYMENT.md` | Project has non-trivial deployment (Docker, K8s, cloud) |
| `DATABASE.md` | Project uses a database with a schema |
| `docs/modules/<name>.md` | Large projects with distinct modules (one per module) |
| `SECURITY.md` | Project handles auth, secrets, or sensitive data |
| `TESTING.md` | Project has a non-trivial test setup |

Do **not** create files just to have them — only create a file if there is
real content to put in it from the codebase.

---

## Phase 4 — Generate UML Diagrams (UML.md)

When creating or updating `UML.md`, generate diagrams in **Mermaid syntax**
(no external tools required, renders on GitHub and most doc platforms).

### Which diagrams to include

| Diagram type | When to include |
|---|---|
| Class diagram | Project has OOP classes with relationships |
| Sequence diagram | Project has multi-step request/response flows |
| Component / C4 diagram | Microservices or multi-layer architecture |
| ER diagram | Project has a database with multiple tables |
| State diagram | Project has objects with meaningful state transitions |
| Flowchart | Complex business logic or decision trees |

### UML.md template

```markdown
# UML Diagrams

> Auto-generated — reflects codebase as of `<date>`.  
> Re-run `md-sync` after structural changes to regenerate.

## Class Diagram

\`\`\`mermaid
classDiagram
    class ClassName {
        +field: Type
        +method(): ReturnType
    }
    ClassName --> OtherClass : relationship
\`\`\`

## Sequence Diagram — <flow name>

\`\`\`mermaid
sequenceDiagram
    participant Client
    participant Server
    Client->>Server: request
    Server-->>Client: response
\`\`\`

## Component Diagram

\`\`\`mermaid
graph LR
    A[Component A] --> B[Component B]
    B --> C[(Database)]
\`\`\`
```

### Mermaid tips
- Use `classDiagram` for classes. Mark visibility: `+` public, `-` private, `#` protected.
- In `sequenceDiagram`, use `->>` for sync calls, `-->>` for responses, `--)` for async.
- In `graph LR`, use `[box]`, `(rounded)`, `{diamond}`, `[(cylinder)]` for shapes.
- Keep each diagram focused — split large ones into logical sections.
- Add a brief prose description above each diagram explaining what it shows.

---

## Phase 5 — Update / Create Files

### Updating an existing file

- Preserve the document's overall structure and writing style.
- Only change sections that are factually wrong or outdated.
- If a section is entirely irrelevant now (e.g., a removed feature), remove it.
- Add new sections for new features/modules that didn't exist before.
- Update version numbers, dates, and "last updated" footers if present.

### Creating a new file

Follow this structure for new documentation:

```markdown
# <Title>

> Brief one-sentence description of what this document covers.

## Overview

[2-3 paragraph high-level description]

## [Main content sections]

...

## Related

- [Link to related .md files in the project]

---
*Last updated: <date> — auto-generated by md-sync.*
```

### README.md must always contain

1. Project name + one-line description
2. Badges (build, coverage, license) if CI config exists
3. Prerequisites / requirements
4. Installation steps (runnable commands, copy-pasteable)
5. Quick start / usage example
6. Project structure overview (tree or table)
7. Links to other .md docs in the project
8. License

---

## Phase 6 — Report to the User

After all changes, output a summary:

```
📄 MD Sync Complete
===================
Updated:
  ✏️  README.md         — updated installation steps, added new env vars
  ✏️  API.md            — added POST /users endpoint, removed deprecated GET /legacy

Created:
  ✨  UML.md            — class diagram, sequence diagram for auth flow
  ✨  ARCHITECTURE.md   — component diagram, layer descriptions

No changes needed:
  ✅  CONTRIBUTING.md
  ✅  CHANGELOG.md

Skipped (insufficient source info):
  ⏭️  DEPLOYMENT.md     — no Dockerfile or cloud config found
```

---

## Conventions & Rules

- **Never hallucinate** — only document what you can verify in the source code.
  If unsure, write `<!-- TODO: verify this section -->` as a comment.
- **Keep docs close to code** — prefer updating existing files over
  restructuring them; minimize diff noise.
- **Mermaid over images** — always use Mermaid code blocks for diagrams so
  they stay text-based and version-controllable.
- **Relative links** — all cross-references between `.md` files use relative
  paths, not absolute URLs.
- **Date stamp** — add/update `*Last updated: YYYY-MM-DD*` footer on every
  file you touch.
- **No duplication** — if information lives in one `.md` file, link to it from
  others rather than copying it.
