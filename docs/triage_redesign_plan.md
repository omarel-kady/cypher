# Triage Report Detail — Redesign Proposal

## The Problem With the Current Design

The page dumps **everything into two columns** with no clear visual hierarchy.
A triage analyst has to scroll up and down to connect:
- Bug details (top-left) → AI analysis (below left) → VPN logs (further below) → Bug validation (right column)
- There's no sense of "where am I in the review flow"
- The bounty amount is **not present at all** — the analyst has no place to set how much to pay per bug

---

## Design Direction: **Threat Intelligence Command Center**

**Aesthetic**: Dark operational / intelligence terminal.
Think: Splunk, Grafana Dark, CrowdStrike Falcon — but with premium polish.
**DFII Score: 13/15** — High impact, excellent context fit, clean to maintain.

**Differentiation anchor**: A **colored tab rail** with icon+label tabs acts as both navigation and a visual progress tracker — each tab glows its section color when active.

---

## Color System

```css
/* Section accent colors — each tab/sector has its own identity */
--sector-intel:    #6366f1;   /* Indigo  — Report & Bug Intel */
--sector-ai:       #a855f7;   /* Violet  — AI Analysis */
--sector-security: #06b6d4;   /* Cyan    — VPN / Security */
--sector-comms:    #10b981;   /* Emerald — Messaging */
--sector-decision: #f59e0b;   /* Amber   — Triage Actions (high attention) */

/* Base */
--bg-page:    #080a0f;
--bg-card:    #0d1017;
--bg-surface: #111620;
--border:     rgba(255,255,255,0.06);
--text-muted: #4b5563;
```

---

## New Page Structure

### Layout: Sticky Header + Tab Rail + Content Area

```
┌─────────────────────────────────────────────────────────┐
│  HEADER BAR (report ID, title, status, export, AI badge) │
├─────────────────────────────────────────────────────────┤
│  TAB RAIL ─ 5 colored tabs (sticky on scroll)           │
│  [📋 Intel] [🤖 AI Engine] [🔒 Security] [💬 Comms] [⚖️ Decision] │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  CONTENT AREA — changes based on active tab             │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Tab 1: 📋 Intel (Indigo)

**Purpose**: Everything about the report and its bugs.

```
┌──────────────────────────────────────────────────────────┐
│  [Overview Panel]        [Bug Selector tabs: Bug1 Bug2]  │
│  Title, program, dates   Status badges per bug           │
│  Quality Score meters    ─────────────────────────────── │
│                          Bug Type | Severity Claimed      │
│                          Domain / Endpoint / Parameter    │
│                          Description (mono block)         │
│                          Steps to Reproduce               │
│                          PoC Details                      │
│                          Business Impact                  │
│                          Attachments                      │
└──────────────────────────────────────────────────────────┘
```

**Left panel** (1/3): Report metadata + quality score breakdown bars.
**Right panel** (2/3): Bug tabs → full bug technical content.

---

## Tab 2: 🤖 AI Engine (Violet)

**Purpose**: All AI results in one clean view.

```
┌──────────────────────────────────────────────────────────┐
│  [BERT-Base NLP]          [Llama-3.3-70B NIM]            │
│  Severity badge           Severity + CVSS                 │
│  Duplicate similarity %   Attack vector                   │
│  ML summary text          Impact analysis                 │
│  [Repredict btn]          Reasoning excerpt               │
│                           [Regenerate btn]                │
│  ──────────────────────────────────────────────────────  │
│  [Duplicate Intelligence row — full width]                │
│  Similar bug matches with % bars                          │
│  [Recheck Duplicates btn]                                 │
│  ──────────────────────────────────────────────────────  │
│  [Retrigger All]    [HTTP Verifier status]                │
└──────────────────────────────────────────────────────────┘
```

---

## Tab 3: 🔒 Security (Cyan)

**Purpose**: VPN activity + researcher trust signals.

```
┌──────────────────────────────────────────────────────────┐
│  [Researcher Profile]       [VPN Sessions]               │
│  Avatar + name + rep score  IP, connected_at, MFA        │
│  MFA status                 Traffic bytes                 │
│  Submissions / Accept rate  Anomaly flag banners          │
│  Experience level           Session timeline              │
└──────────────────────────────────────────────────────────┘
```

---

## Tab 4: 💬 Comms (Emerald)

**Purpose**: Full-screen message thread with researcher.

Clean chat interface — no cramped scrollbox.
Shows researcher online indicator prominently.

---

## Tab 5: ⚖️ Decision (Amber) ← THE KEY NEW TAB

**Purpose**: Triage validation + **bounty assignment per bug**.

```
┌──────────────────────────────────────────────────────────┐
│  Bug Review Progress bar (X of Y validated)              │
│  ──────────────────────────────────────────────────────  │
│                                                          │
│  [Bug 1 Card]              [Bug 2 Card]                  │
│  ┌─────────────────────┐  ┌─────────────────────────┐   │
│  │ XSS — HIGH          │  │ SQLI — CRITICAL          │   │
│  │ Claimed: HIGH       │  │ Claimed: CRITICAL        │   │
│  │ AI Score: 7.5       │  │ AI Score: 9.1            │   │
│  │ Status: PENDING     │  │ Status: CONFIRMED ✓      │   │
│  │                     │  │                          │   │
│  │ [Review This Bug →] │  │ [Edit Decision →]        │   │
│  └─────────────────────┘  └─────────────────────────┘   │
│                                                          │
│  ──────────────────────────────────────────────────────  │
│  Final Review Notes (textarea)                           │
│  [Accept Report]  [Reject]  [Need Info]  [Duplicate]     │
└──────────────────────────────────────────────────────────┘
```

### The Bounty Card (slide-in drawer or centered modal)

Clicking **"Review This Bug →"** opens:

```
┌───────────────────────────────────────────────┐
│  ⚖️  Bug #1 — Decision & Bounty               │
│  Bug Title: "Reflected XSS on /search"        │
├───────────────────────────────────────────────┤
│  Claimed:  HIGH              AI:  HIGH         │
│  CVSS:     7.5               Similarity: 12%   │
├───────────────────────────────────────────────┤
│  Your Severity Decision                       │
│  ○ NONE  ○ LOW  ○ MEDIUM  ● HIGH  ○ CRITICAL  │
├───────────────────────────────────────────────┤
│  Final CVSS Score                             │
│  ━━━━━━━━━━━━●━━━━━━━━━━  7.2                │
│  Range: 0.0 — 10.0                            │
├───────────────────────────────────────────────┤
│  💰 Bounty Amount                             │
│  Severity: HIGH → Range: $500 — $2,000        │
│                                               │
│  ┌─────────────────────────────────────────┐  │
│  │  $  [    1250    ]  ← constrained input │  │
│  └─────────────────────────────────────────┘  │
│  ━━━━━━━━━━━━●━━━━━━━━━━━━━━━━               │
│  $500                               $2,000    │
│  Min                                 Max      │
├───────────────────────────────────────────────┤
│  Validation Notes                             │
│  ┌─────────────────────────────────────────┐  │
│  │ ...                                     │  │
│  └─────────────────────────────────────────┘  │
├───────────────────────────────────────────────┤
│  [✗ Invalid]  [⚠ Need Info]  [↕ Duplicate]  [✓ Confirm] │
└───────────────────────────────────────────────┘
```

**Bounty range per severity** (configurable, these are sensible defaults):
| Severity | Min | Max |
|----------|-----|-----|
| LOW | $50 | $200 |
| MEDIUM | $200 | $500 |
| HIGH | $500 | $2,000 |
| CRITICAL | $2,000 | $10,000 |

When the analyst changes severity → the bounty range **instantly updates** and clamps the current value within the new range.

---

## What Changes in the Code

### Files to Modify

#### [MODIFY] `TriageReportDetail.jsx`
- Add tab state: `const [activeTab, setActiveTab] = useState('intel')`
- Add `bountyAmount` state per bug: `const [bountyAmounts, setBountyAmounts] = useState({})`
- Add `showBountyCard` state + `selectedBugForCard` state
- Reorganize existing panels into 5 tab-conditional renders
- Add `BountyCard` component (modal/drawer)
- Pass `bountyAmount` to `handleBugReview` → sent to the API

#### [NEW] Tab rail component (inline or extracted)
Color-coded pill tabs that stick to top of the content area.

#### [MODIFY] `triageApi.reviewBug()`
Pass `bounty_amount` in the payload.

#### [MODIFY] Backend `review_bug` endpoint in `triage.py`
Accept `bounty_amount` field and save it to the `Bug` model.

---

## Open Questions

> [!IMPORTANT]
> **Q1**: Are the bounty ranges fixed system-wide, or set per bug bounty program? 
> If per-program, we need to fetch `program.severity_ranges` from the backend.
> If fixed, we hardcode them in the frontend constants.

> [!IMPORTANT]
> **Q2**: Should the bounty amount be sent when the bug is validated (per-bug decision), 
> or only at final "Accept Report" time?

> [!NOTE]
> **Q3**: Should the tab persist on page refresh (via URL hash `#decision`), 
> or is in-memory state fine?
