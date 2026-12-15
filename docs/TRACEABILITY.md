# Jira traceability — public reference snapshot

**Full lifecycle matrix:** [End-to-end lifecycle traceability](LIFECYCLE_TRACEABILITY.md) and [Excel master register](stage/DMS_Suivi_Stage.xlsx). The legacy mapping below is preserved as a concise cross-reference; the master table adds stakeholder needs, draft software requirements, architecture, interfaces, implementation, verification evidence and acceptance, plus reverse Jira and file links.

Jira remains the work-item system of record. Issue IDs below are provided for development coordination; private workspace URLs and records are deliberately omitted. The mapping is not live synchronization.

| Epic | Jira | Scope |
|---|---|---|
| EP-01 | SCRUM-5 | Requirements and architecture |
| EP-02 | SCRUM-6 | Camera and hardware |
| EP-03 | SCRUM-7 | Driver perception |
| EP-04 | SCRUM-8 | Decision engine |
| EP-05 | SCRUM-9 | Speed adaptation |
| EP-06 | SCRUM-10 | HMI |
| EP-07 | SCRUM-11 | IVV |
| EP-08 | SCRUM-12 | Privacy, deployment and documentation |

| Requirement | Jira | Delivery issues | Verification stories | Test-case issues |
|---|---|---|---|---|
| R01 | SCRUM-56 | 18,19,40 | 41,45 | 73,90,102 |
| R02 | SCRUM-57 | 28,33,37 | 41 | 74 |
| R03 | SCRUM-58 | 29,33 | 41 | 75 |
| R04 | SCRUM-59 | 22,25 | 41,44 | 76,91 |
| R05 | SCRUM-60 | 30,32,37 | 41,42 | 77 |
| R06 | SCRUM-61 | 20,21 | 42,45 | 78,92,102 |
| R07 | SCRUM-62 | 31,32 | 41,42 | 79 |
| R08 | SCRUM-63 | 22,23,24,26 | 41,45 | 80,93 |
| R09 | SCRUM-64 | 46,47 | 41 | 81,94 |
| R10 | SCRUM-65 | 37,38,40 | 41 | 82 |
| R11 | SCRUM-66 | 43 | 43,45 | 83 |
| R12 | SCRUM-67 | 27,44 | 44,45,53,54 | 84 |
| R13 | SCRUM-68 | 33 | 41 | 85 |
| R14 | SCRUM-69 | 34 | 41 | 86 |
| R15 | SCRUM-70 | 35,39 | 42 | 87 |
| R16 | SCRUM-71 | 39,40 | 41 | 88 |
| R17 | SCRUM-72 | 36 | 42,45 | 89 |

All numeric references are SCRUM- issue numbers. Proposed R18–R24 (SCRUM-95–101) require review through SCRUM-55. Prior core verification EV-001: SCRUM-41. Source and test linkage is not proof of functional or physical acceptance.

First development priority after bootstrap: SCRUM-18 (camera connectivity), then SCRUM-90 (physical RGB acquisition), SCRUM-44 / SCRUM-84 (independent accuracy evaluation). Physical testing only on an authorized supported platform and stationary setup.
