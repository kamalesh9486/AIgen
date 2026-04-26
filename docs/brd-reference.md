# Business Requirements Document — Reference Guide

## Purpose

This document is the authoritative reference for generating Business Requirements Documents (BRDs) from meeting transcripts and supporting materials. Use this as the canonical standard for structure, content quality, and formatting.

---

## Document Identity

Every BRD must open with:

```
# Business Requirements Document
> **Project:** [inferred from context]
> **Version:** 1.0 | **Date:** [today's date, e.g. 22 April 2026] | **Status:** Draft
```

---

## Mandatory Sections (all 16 must be present)

### 1. Executive Summary
Two to three focused paragraphs covering:
- What the project is
- Why it matters (business value)
- Expected business outcome

### 2. Project Background & Context
- Origin of the initiative
- Current state / pain points
- What triggered this work

### 3. Business Objectives
- Four to six SMART objectives (Specific, Measurable, Achievable, Relevant, Time-bound)
- Use numbered bullet points
- Each objective must have a clear, measurable success criterion

### 4. Problem Statement
- Clearly articulate the core problem(s) being solved
- Describe the impact of inaction (financial, operational, reputational)
- Distinguish symptoms from root causes

### 5. Stakeholders

| Stakeholder | Role | Responsibility | Influence |
|---|---|---|---|
| (name / group) | (title) | (what they own) | High / Med / Low |

Include all stakeholders mentioned or implied in the transcript. At minimum: project sponsor, business owner, end users, IT/technical team.

### 6. Scope

#### 6.1 In Scope
Bullet list of what this project will deliver.

#### 6.2 Out of Scope
Bullet list of what is explicitly excluded — prevents scope creep.

### 7. Functional Requirements

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-001 | [concise description] | Must Have | [verifiable condition] |

**Priority tiers:**
- **Must Have** — project fails without this
- **Should Have** — high value, needed soon
- **Nice to Have** — desirable if time/budget allows

Extract every requirement stated or implied. Minimum 10 functional requirements per document.

### 8. Non-Functional Requirements

| ID | Category | Requirement | Target |
|---|---|---|---|
| NFR-001 | Performance | Page load time | < 3 seconds |
| NFR-002 | Availability | System uptime | 99.9% |
| NFR-003 | Security | Authentication | MFA required |

**Common categories:** Performance, Availability, Security, Scalability, Usability, Maintainability, Compliance, Accessibility

### 9. Data Requirements
- Data entities involved and their relationships
- Data sources (internal systems, external feeds, manual entry)
- Data volume estimates
- Retention, archival, and purge policies
- Data quality rules and validation constraints

### 10. Integration Requirements
- List all systems this project must integrate with
- Direction of data flow (inbound / outbound / bidirectional)
- Integration method (API, database, file transfer, messaging queue)
- Frequency (real-time, batch, event-driven)
- Dependencies on third-party services

### 11. User Stories

Format: **US-001:** As a [role], I want [feature] so that [benefit].

Write at least one user story per major stakeholder group. User stories should map back to functional requirements.

### 12. Assumptions & Constraints

**Assumptions** — conditions assumed to be true:
- Bullet list

**Constraints** — limitations that bound the solution:
- Bullet list (budget, timeline, technology, regulatory, resource)

### 13. Dependencies
- Internal dependencies (other projects, teams, approvals)
- External dependencies (vendor delivery, regulatory sign-off, data availability)
- For each dependency: owner, due date, risk if delayed

### 14. Success Metrics & KPIs

| Metric | Baseline | Target | How Measured |
|---|---|---|---|
| [KPI name] | [current value] | [goal value] | [measurement method] |

Minimum four KPIs. Each must be measurable and time-bound.

### 15. Risks & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| [risk description] | High / Med / Low | High / Med / Low | [action plan] |

Include at least five risks. Consider: technical, resource, schedule, stakeholder, regulatory, and dependency risks.

### 16. Recommended Roadmap

#### Phase 1 — Foundation
Key deliverables, duration estimate, dependencies.

#### Phase 2 — Core Delivery
Key deliverables, duration estimate, dependencies.

#### Phase 3 — Optimisation
Key deliverables, duration estimate, dependencies.

---

## Quality Standards

- **Language:** Formal business English. No slang, contractions, or casual phrasing.
- **Completeness:** Fill every section. If data is genuinely unavailable, write "[To Be Confirmed]" — do not skip the section.
- **IDs:** Number every requirement (FR-001, NFR-001, US-001). Sequential, no gaps.
- **Tables:** All tables must have a header row and at least one data row.
- **Inferences:** Extract both explicit and implied requirements from the transcript. A well-run meeting contains far more requirements than those stated directly.
- **Specificity:** Avoid vague language. "The system should be fast" → "Pages must load within 3 seconds on a 10 Mbps connection."

---

## Output Format

- Pure markdown
- Headings use `##` for sections, `###` for sub-sections
- Tables use standard markdown pipe syntax
- Bold (`**text**`) for IDs and important terms
- No HTML tags, no LaTeX, no code blocks (unless showing data schemas)
