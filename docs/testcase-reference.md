# Test Case Document — Reference Guide

## Purpose

This document is the authoritative reference for generating test case documents from meeting transcripts, requirement documents, and supporting materials. Use this as the canonical standard for structure, content quality, coverage, and output format.

---

## Output Format — JSON Only

The response must be **raw JSON only** — no markdown fences, no explanations, no text before or after the JSON object. The Groq API caller parses this response directly.

### Top-level schema

```json
{
  "project_name": "string — inferred from context",
  "module": "string — main module or system under test",
  "feature": "string — specific feature or functionality being tested",
  "build_version": "1.0",
  "test_cases": [ /* array of TestCase objects — see below */ ]
}
```

### TestCase object schema

```json
{
  "id": "TC-001",
  "scenario": "string — high-level category (e.g. Login, Search, Payment, Authorization)",
  "test_case": "string — specific test case name / description",
  "pre_condition": "string — required system state or setup before executing this test",
  "test_steps": "string — numbered steps separated by \\n, e.g. 1. Navigate to...\\n2. Enter...\\n3. Click...",
  "test_data": "string — specific input values, credentials, or dataset used",
  "expected_result": "string — precise outcome when steps are followed correctly",
  "post_condition": "string — system state after successful execution"
}
```

IDs are sequential with no gaps: TC-001, TC-002, TC-003, ...

---

## Mandatory Coverage Areas

Every test case document must include test cases for all applicable areas below. Missing coverage is a defect in the output.

### 1. Happy Path / Positive Scenarios
- Standard user journey with valid inputs
- All primary workflows end-to-end
- Expected success responses and confirmations

### 2. Negative Scenarios
- Invalid inputs (wrong format, wrong type, disallowed characters)
- Missing required fields
- Incorrect credentials or unauthorized actions
- Submitting forms with empty data
- Duplicate entries where uniqueness is required

### 3. Boundary Value Analysis
- Minimum valid value (e.g., 1 character, 0.01 AED)
- Maximum valid value (e.g., 255 characters, 999,999 AED)
- Just below minimum (e.g., 0, -1, empty string)
- Just above maximum (e.g., 256 characters, 1,000,000 AED)
- Null / undefined / whitespace-only inputs

### 4. Integration Touchpoints
- Data passed between modules or services
- API response handling (success, error, timeout, empty response)
- Third-party service connectivity
- Database read/write consistency after operations

### 5. UI / UX Validation
- Field labels match requirements
- Placeholder text, tooltips, and help text accuracy
- Error messages are clear and actionable
- Responsive behavior (if applicable)
- Loading states, spinners, and disabled states during async operations
- Navigation flows (back button, breadcrumbs, redirects)

### 6. Access Control & Authorization
- Unauthenticated user attempting protected actions
- Role-based access: each role can only access what it is permitted to
- Privilege escalation attempts
- Session expiry handling
- Multi-user concurrent access where relevant

### 7. Data Persistence & Consistency
- Created records appear correctly in list/detail views
- Updated records reflect changes immediately
- Deleted records are no longer accessible
- Data survives page refresh (where expected)
- Correct data returned after sorting, filtering, or searching

### 8. Error Handling & Recovery
- Network failure during a critical operation
- Server error (5xx) response handling
- Timeout behaviour
- Partial failure recovery (e.g., form data retained after validation error)
- Meaningful error messages surfaced to user

---

## Quality Standards

### Minimum quantity
Generate at least **30 test cases** per document. For complex features (multi-step workflows, integrations, role-based systems), aim for 50+.

### Pre-conditions
Must be specific and actionable. Not "system is running" — instead: "User is logged in as `admin@example.com`. At least one active record exists in the system. Browser is Chrome 120+."

### Test steps
Must be numbered, sequential, and granular enough that a manual tester with no prior knowledge can execute them without ambiguity.

**Weak:** "1. Log in. 2. Do the action. 3. Check result."

**Strong:**
```
1. Navigate to https://[app-url]/login
2. Enter username: testuser@example.com
3. Enter password: Test@1234
4. Click the "Sign In" button
5. Verify redirection to the dashboard
```

### Test data
Provide real, concrete values — not placeholders. Examples:
- Username: `qa.tester@dewa.gov.ae`
- Amount: `AED 1,500.00`
- Date: `2026-04-22`
- File: `invoice_april.pdf` (< 2 MB, PDF format)

### Expected results
Must be precise and verifiable. Not "it works correctly" — instead: "A success toast notification appears: 'Record saved successfully.' The new record appears at the top of the list with status 'Active'."

### IDs
Sequential, no gaps, zero-padded to three digits: TC-001 through TC-NNN.

---

## Scenario Grouping

Group test cases by scenario for readability. Use consistent scenario names across all test cases in a document. Examples:

| Scenario | What it covers |
|---|---|
| Authentication | Login, logout, session, password reset |
| User Management | Create, read, update, deactivate users |
| Search & Filter | Keyword search, filter combinations, sorting, pagination |
| Data Entry | Form validation, field rules, submission |
| File Upload | Format validation, size limits, preview, download |
| Notifications | Email/SMS triggers, in-app alerts |
| Reports & Export | Data accuracy, export formats, date ranges |
| Authorization | Role access, permission boundaries |

---

## Excel Export Columns

The generated test cases are exported to Excel with these exact columns (in order):

| Column | Field | Notes |
|---|---|---|
| A | Test Case ID | e.g. TC-001 |
| B | Scenario | High-level category |
| C | Test Case | Specific description |
| D | Pre-Condition | System state before test |
| E | Test Steps | Numbered, newline-separated |
| F | Test Data | Concrete values |
| G | Expected Result | Precise expected outcome |
| H | Post-Condition | System state after test |
| I | Status | Left blank for tester to fill |
| J | Actual Result | Left blank for tester to fill |
| K | Remarks | Left blank for tester to fill |

Do not include fields that are not in this list. The JSON keys map directly to columns A–H; columns I–K are added by the export function.
