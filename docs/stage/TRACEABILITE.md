# Matrice de traçabilité R01–R24

Instantané 15/12/2026, baseline logicielle `66a1a775416fc2861b4a9544aa5ce7d8d5a209cc`. Statut de workflow ≠ résultat de validation ≠ approbation. R01–R17 provisoires; R18–R24 propositions. Les rôles IVV sont proposés, pas des affectations nominatives approuvées.

| Requirement | Jira | Stories livraison | Cas de test | Tests clôturés / liés | Preuve / limite |
|---|---|---|---|---:|---|
| R01 | SCRUM-56 | SCRUM-18, SCRUM-19, SCRUM-40 | TC-01, TC-18, TC-23 | 2/3 | Synthetic/recorded/mocked sources CI green; actual RGB smoke; sustained qualification open. |
| R02 | SCRUM-57 | SCRUM-28, SCRUM-33, SCRUM-37 | TC-02 | 1/1 | Boundary and sample-rate tests pass; policy approval open. |
| R03 | SCRUM-58 | SCRUM-29, SCRUM-33 | TC-03 | 1/1 | Rolling expiry and partial clipping pass; policy approval open. |
| R04 | SCRUM-59 | SCRUM-22, SCRUM-25 | TC-04, TC-19 | 1/2 | Synthetic closure/blink pass; actual model accuracy open. |
| R05 | SCRUM-60 | SCRUM-30, SCRUM-32, SCRUM-37 | TC-05 | 1/1 | Core and mocked invalid/unknown/clock faults pass; policy approval open. |
| R06 | SCRUM-61 | SCRUM-20, SCRUM-21 | TC-06, TC-20, TC-23 | 2/3 | Gap and callback watchdog mocks pass; physical stall/frozen-content open. |
| R07 | SCRUM-62 | SCRUM-31, SCRUM-32 | TC-07 | 1/1 | 500 ms recovery and warning retention pass in session; policy approval open. |
| R08 | SCRUM-63 | SCRUM-22, SCRUM-23, SCRUM-24, SCRUM-26 | TC-08, TC-21 | 1/2 | Calibration window tests pass; single physical success; wrong-reference and repeats open. |
| R09 | SCRUM-64 | SCRUM-46, SCRUM-47 | TC-09, TC-22 | 1/2 | Offline network consent CI pass; third-party live code/traffic and consent governance open. |
| R10 | SCRUM-65 | SCRUM-37, SCRUM-38, SCRUM-40 | TC-10 | 1/1 | Affichage, raisons et export avec timers vérifiés logiciel; PR #14 intégrée. Approbation non établie. |
| R11 | SCRUM-66 | SCRUM-43 | TC-11 | 0/1 | PipelineMetrics intégré (#17), CI verte avant fusion; benchmark physique non effectué. |
| R12 | SCRUM-67 | SCRUM-27, SCRUM-44 | TC-12 | 0/1 | Évaluateur annoté intégré (#18), CI verte avant fusion; aucun jeu réel. |
| R13 | SCRUM-68 | SCRUM-33 | TC-13 | 1/1 | All four limits independently monotonic at 3501 samples and nine anchors. |
| R14 | SCRUM-69 | SCRUM-34 | TC-14 | 1/1 | Randomized independent oracle 100000 transitions; dynamic threshold pass. |
| R15 | SCRUM-70 | SCRUM-35, SCRUM-39 | TC-15 | 1/1 | Invalid and freshness boundary tests pass; UI fallback. |
| R16 | SCRUM-71 | SCRUM-39, SCRUM-40 | TC-16 | 1/1 | Simulated provenance and speed-change export correction passed. |
| R17 | SCRUM-72 | SCRUM-36 | TC-17 | 0/1 | Not implemented: real input interface and independent reference required. |
| R18 | SCRUM-95 | SCRUM-23 | À définir | 0/0 | No angular reference or approved target. |
| R19 | SCRUM-96 | SCRUM-24 | À définir | 0/0 | No approved dataset or target. |
| R20 | SCRUM-97 | SCRUM-29 | À définir | 0/0 | No context interface or approved policy. |
| R21 | SCRUM-98 | SCRUM-27 | À définir | 0/0 | Representative authorized test setup required. |
| R22 | SCRUM-99 | SCRUM-37 | À définir | 0/0 | Supervisor needs to specify intended behavior. |
| R23 | SCRUM-100 | SCRUM-21 | À définir | 0/0 | Architecture and timing targets not agreed. |
| R24 | SCRUM-101 | SCRUM-18 | À définir | 0/0 | Only one RGB commissioning session, no verified sensor clock. |

La matrice binaire complète, le catalogue des 23 tests et les exigences détaillées se trouvent dans [DMS_Suivi_Stage.xlsx](DMS_Suivi_Stage.xlsx). Sources : [REQUIREMENTS](../REQUIREMENTS.md), [TRACEABILITY](../TRACEABILITY.md), [PROPOSED_GAPS_REVIEW](../PROPOSED_GAPS_REVIEW.md).