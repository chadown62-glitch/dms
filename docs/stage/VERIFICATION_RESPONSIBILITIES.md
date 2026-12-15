# Verification ownership and open-gate plan — 15 December 2026

Engineering reference: 2c6335af5a4ec46ef99d5acc6beac0d807abd209. Scope: stationary internship prototype. The DMS project coordination role owns maintenance of the verification dossier, assignment tracking and escalation; the following role-based owners are designated in the technical work plan for R01–R17. These are responsibilities by function, not claims that a named independent reviewer, supervisor or external interface owner has accepted an assignment. The execution role must provide evidence, and the supervisor remains the approval authority for provisional requirements and policies.

| Requirement | Verification responsibility (role) | Test reference |
|---|---|---|
| R01 | Integration / bench operator | TC-01 / SCRUM-73; TC-18 / SCRUM-90; TC-23 / SCRUM-102 |
| R02 | Decision IVV | TC-02 / SCRUM-74 |
| R03 | Decision IVV | TC-03 / SCRUM-75 |
| R04 | Perception IVV | TC-04 / SCRUM-76; TC-19 / SCRUM-91 |
| R05 | Fault IVV | TC-05 / SCRUM-77 |
| R06 | Integration / bench operator | TC-06 / SCRUM-78; TC-20 / SCRUM-92; TC-23 / SCRUM-102 |
| R07 | Decision IVV | TC-07 / SCRUM-79 |
| R08 | Perception IVV / bench operator | TC-08 / SCRUM-80; TC-21 / SCRUM-93 |
| R09 | Privacy reviewer | TC-09 / SCRUM-81; TC-22 / SCRUM-94 |
| R10 | HMI IVV | TC-10 / SCRUM-82 |
| R11 | Bench performance IVV | TC-11 / SCRUM-83 |
| R12 | Independent perception IVV | TC-12 / SCRUM-84 |
| R13 | Decision IVV | TC-13 / SCRUM-85 |
| R14 | Decision IVV | TC-14 / SCRUM-86 |
| R15 | Fault IVV | TC-15 / SCRUM-87 |
| R16 | HMI IVV | TC-16 / SCRUM-88 |
| R17 | Authorized interface owner / bench IVV | TC-17 / SCRUM-89 |

R18–R24 are proposals and remain subject to review; no test approval inferred from a trace link. Test execution, evidence, requirement acceptance and Jira workflow are distinct. See the stage workbook.

## In-progress gate dispositions
| Ticket | Disposition | What is missing to close |
|---|---|---|
| SCRUM-2, SCRUM-3 | No scope supplied; outside identified DMS backlog | Owner must define the tasks or decide whether to archive them |
| SCRUM-5 / EP-01 | Architecture, requirements and traceability prepared | Supervisor approval of baseline and fault policies (SCRUM-14/16) |
| SCRUM-8 / EP-04 | Decision implementation and automated verification delivered | Review/approval of the warning and recovery policy |
| SCRUM-9 / EP-05 | Simulated speed and strict fallback implemented and verified | Authorized actual speed source and test TC-17, or agreed scope revision |
| SCRUM-11 / EP-07 | Automated suites and evidence tools delivered | Controlled physical TC-11/12/18–21, dependency review and remaining evidence; no invented metrics |
| SCRUM-17 | Role-based responsibility and all 17 baseline test mappings established | Named role acceptance and requirement approval remain separate |
| SCRUM-18 | Recorded actual RGB device recognition and documented fallback | Full hardware/SDK qualification remains separate under TC-18 and R24 |

## Supervisor review checklist
Record the chosen internship scope and decision for each item: accept as prototype / revise / defer, with actual approver and date. Review R01–R17 in docs/REQUIREMENTS.md, R18–R24 in docs/PROPOSED_GAPS_REVIEW.md, fault matrix in docs/ARCHITECTURE_SCOPE.md, and whether real speed is within scope. No public-road use or automotive safety qualification is intended. Do not equate approval of an experimental rule with measured perception accuracy.
