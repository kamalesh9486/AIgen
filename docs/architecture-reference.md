# Solution Architecture Document — Reference Guide

## Purpose

This document is the authoritative reference for generating Solution Architecture Documents (SADs) from design inputs, meeting transcripts, or migration briefs. Use this as the canonical standard for structure, content depth, component coverage, and output format.

It is grounded in the Shams Dubai Email Subscription architecture (Power Platform + Apigee + Dataverse stack) and generalises to any enterprise integration project.

---

## Document Identity

Every architecture document must open with:

```
# [Project Name] — Solution Architecture
> **Reference:** [Document ID, e.g. R01]  |  **Version:** 1.0  |  **Date:** [today's date]  |  **Status:** Draft
```

---

## Mandatory Sections (all must be present)

### 1. Project Overview
- One paragraph: what the system does, who uses it, and the business problem it solves
- State clearly whether this is a **new build**, **migration**, or **enhancement**
- Include: owning organisation, sponsoring department, target environment (DEV / UAT / PROD)

**Example:**
> Shams Dubai Email Subscription enables external users to subscribe to portal notifications via a confirmation email flow. The solution migrates from Kofax and is implemented on Microsoft Power Platform. Owned by DEWA, hosted in DEV environment (Power Apps environment ID: 4d29b618-02a6-e0a0-a6ea-6596db47e641).

---

### 2. High-Level Architecture

Describe the architecture in layers. Every architecture document must identify and describe each layer:

| Layer | Description | Components |
|---|---|---|
| Users | Who interacts with the system and how | External users, internal admins, service accounts |
| Front-end | User-facing interfaces | Web portals, Power Apps, mobile clients |
| Connectivity | How traffic flows between layers | Gateways, API proxies, connectors |
| Integration & Backend | Orchestration and business logic | Workflow engines, APIs, automation flows |
| Data | Persistence and storage | Databases, data platforms, file stores |

Include a textual description of the architecture diagram — label every box, arrow, and boundary zone. Do not assume diagrams are self-explanatory.

---

### 3. User Roles & Access

For each user type:

| Role | Type | Access Channel | Permissions |
|---|---|---|---|
| [Role name] | Internal / External | [Portal / App / API] | [Read / Write / Admin] |

**Minimum two roles required.** Distinguish external end-users from internal administrators.

**Example:**
| Role | Type | Access Channel | Permissions |
|---|---|---|---|
| External User | External | Shams Dubai Portal (web browser) | Submit subscription, confirm via email |
| DEWA Internal Admin | Internal | Power Apps (web browser) | View all subscriptions, export data |

---

### 4. Component Architecture

Detail every component in the solution. Group by layer.

#### 4.1 Front-End Components

| Component | Technology | Purpose | URL / Endpoint |
|---|---|---|---|
| [Name] | [Tech stack] | [What it does] | [URL if applicable] |

#### 4.2 Integration & Middleware Components

| Component | Technology | Purpose | Trigger |
|---|---|---|---|
| [Name] | [e.g. Power Automate, Apigee] | [What it does] | [Event / API call / schedule] |

#### 4.3 Data Components

| Component | Technology | Purpose | Server / Instance |
|---|---|---|---|
| [Name] | [e.g. Dataverse, SQL Server] | [What it stores] | [Host / IP / environment] |

#### 4.4 Connectors & Service Accounts

List all connectors used (OOB and custom):

| Connector | Type | Connected To | Authentication |
|---|---|---|---|
| [Name] | OOB / Custom | [Target system] | [Service account / OAuth / API key] |

**Example connectors from a Power Platform solution:**
- Custom Connector / HTTP — calls external APIs
- O365 Outlook — sends email notifications
- SharePoint — stores documents or lists
- Excel Online — data export/import
- Office 365 Users — directory lookups
- Power Apps for Makers — administration

---

### 5. Process Flow

Document the end-to-end process as a numbered sequence. Every step must identify:
- **Actor** (who/what initiates the step)
- **Action** (what happens)
- **System** (which component is involved)

| Step | Actor | Action | System |
|---|---|---|---|
| 1 | External User | Logs into the portal | Shams Dubai Portal |
| 2 | External User | Submits subscription details | Shams Dubai Portal |
| 3 | Shams Dubai Portal | Triggers API with subscription payload | Apigee API Gateway |
| 4 | Apigee API | Triggers workflow and stores subscription data | Power Automate + Dataverse |
| 5 | Power Automate | Sends confirmation email | O365 Outlook |
| 6 | External User | Clicks confirmation link in email | Shams Dubai Portal |
| 7 | Shams Dubai Portal | Calls API to confirm and persist to DB | Apigee API + SQL Server |
| 8 | DEWA Internal Admin | Views subscription records | Power Apps |
| 9 | DEWA Internal Admin | Exports subscriptions | Power Apps (Excel export) |

Include at least 5 steps. For each integration call, name the API or connector used.

---

### 6. Integration Architecture

For every system integration:

| Integration | Direction | Protocol | Source | Target | Data Exchanged |
|---|---|---|---|---|---|
| [Name] | Inbound / Outbound / Bidirectional | REST / SOAP / Event | [Source system] | [Target system] | [Payload description] |

**Key questions this section must answer:**
- What triggers each integration?
- Is communication synchronous or asynchronous?
- What is the error/retry strategy?
- Are there rate limits or payload size constraints?

---

### 7. Technology Stack

| Category | Technology | Version / Tier | Purpose |
|---|---|---|---|
| Front-end | Power Apps | Canvas App | Subscription management UI |
| API Gateway | Apigee | — | API proxy and traffic management |
| Workflow | Power Automate Cloud | — | Email trigger and data persistence |
| Data Platform | Microsoft Dataverse | — | Subscription record storage |
| Database | SQL Server | DEV: DEWASERV5954 (10.108.98.31) | Persistent relational store |
| Email | O365 Outlook via connector | — | Confirmation email delivery |
| Gateway | On-premise Data Gateway | — | Connects cloud flows to on-premise SQL Server |
| Portal | Shams Dubai Portal | — | External-facing web interface |

List every technology, including infrastructure, runtime, and third-party services.

---

### 8. Connectivity & Network

| Connection | Source | Target | Protocol | Path |
|---|---|---|---|---|
| [Name] | [Component] | [Component] | HTTPS / SQL / AMQP | Internet / Internal / VPN |

**Required for:**
- All connections traversing network boundaries (cloud ↔ on-premise, internal ↔ external)
- On-premise data gateway configuration: list the server name, IP address, and environment
- API gateway base URLs for each environment (DEV / UAT / PROD)

---

### 9. Environment Configuration

| Environment | Purpose | Power Apps Environment ID | Server | IP Address |
|---|---|---|---|---|
| DEV | Development & testing | [ID] | [Hostname] | [IP] |
| UAT | User acceptance testing | [ID] | [Hostname] | [IP] |
| PROD | Production | [ID] | [Hostname] | [IP] |

Document all environment-specific values — never embed production credentials or connection strings.

---

### 10. Security Considerations

- Authentication method for each user role (SSO, OAuth, API key, Basic)
- How service accounts are managed and rotated
- Data in transit: TLS version, certificate management
- Data at rest: encryption at rest for Dataverse / SQL Server
- API security: Apigee policies (rate limiting, IP allowlisting, token validation)
- Email link security: confirmation tokens, expiry, replay prevention

---

### 11. Scalability & Performance

- Expected transaction volume (subscriptions per day, peak load)
- Power Automate flow run limits and concurrency settings
- Dataverse row limits and storage quotas
- SQL Server connection pooling and indexing strategy
- API Gateway throughput capacity

---

### 12. Assumptions & Open Items

**Assumptions:**
- Bullet list of conditions assumed true at design time

**Open Items / TBD:**
- Bullet list of decisions not yet made, with owner and target date

---

## Output Format

- Pure markdown
- `#` for document title, `##` for sections, `###` for sub-sections, `####` for component groups
- All component lists use tables — do not use unstructured prose for technical details
- Process flows use numbered tables (not free-text paragraphs)
- Code or configuration values (IDs, IPs, URLs) use inline code `` `like this` ``
- Never embed credentials, passwords, or API keys — use `[REDACTED]` or `[ENV VAR: NAME]`

---

## Quality Standards

1. **Every layer is named and described** — no anonymous boxes. If it appears in the architecture, it has a row in a table.
2. **Every integration has a direction and protocol** — bidirectional arrows without labels are incomplete.
3. **Environment values are explicit** — document the DEV server name, IP, and environment ID as concrete values, not placeholders.
4. **Process flow is actionable** — each step names the actor, the action, and the system. A reader must be able to trace exactly what happens when a user submits a form.
5. **Connectors are enumerated** — list every connector (OOB and custom) with its target system and auth method.
6. **Security is not an afterthought** — Section 10 must be substantive. "TLS encrypted" alone is insufficient.
7. **Assumptions are separated from facts** — if something is not confirmed, it goes in Section 12, not embedded in a component description.
8. **No orphan components** — every component in the technology stack must appear in at least one other section (process flow, integration table, or component table).

---

## Common Pitfalls to Avoid

- **Missing the on-premise gateway** — Power Platform solutions connecting to on-premise SQL Server always require an On-premise Data Gateway. Document it explicitly, including server name and IP.
- **Vague process flows** — "the system processes the request" is not a step. Name the specific component and the specific action.
- **Unnamed service accounts** — list every service account used, what it has access to, and how it is provisioned.
- **Single-environment thinking** — always show DEV / UAT / PROD distinctions even if only DEV is configured at design time.
- **Treating API gateway as transparent** — Apigee (or any gateway) has its own policies, routing rules, and security configuration. Document them.

---

## Example Invocation Prompt

When asking the model to generate an architecture document, use this pattern:

> "You are a senior solution architect. Analyse the following [design brief / meeting transcript / migration document] and produce a complete Solution Architecture Document following the reference guide exactly. Include all 12 sections. For every component, fill in concrete values — not placeholders. Today's date: [date]."

Then append `[UNTRUSTED INPUT START]` ... `[UNTRUSTED INPUT END]` around the source material.
