# Matrice de traçabilité R01–R24

**Matrice complète cycle de développement :** [Lifecycle Traceability](../LIFECYCLE_TRACEABILITY.md). Le classeur [DMS_Suivi_Stage.xlsx](DMS_Suivi_Stage.xlsx) s'ouvre sur Lifecycle Trace et contient le registre exhaustif des artefacts, les liens inverses Jira, les preuves et les relations typées. Le tableau historique ci-dessous reste conservé.

Instantané 15/12/2026, baseline logicielle `2c6335af5a4ec46ef99d5acc6beac0d807abd209`. Statut de workflow ≠ résultat de validation ≠ approbation. R01–R17 provisoires; R18–R24 propositions. Les rôles IVV sont proposés, pas des affectations nominatives approuvées.

| Requirement | Jira | Stories livraison | Cas de test | Tests clôturés / liés | Preuve / limite |
|---|---|---|---|---:|---|
| R01 | SCRUM-56 | SCRUM-18, SCRUM-19, SCRUM-40 | TC-01, TC-18, TC-23 | 2/3 | SCRUM-18 terminé pour le dossier de connexion RGB et le fallback documenté. Femto Bolt RGB 640×480 nominal 30fps observé; qualification physique complète TC-18 ouverte. PR #23 contrôle le nombre et l'état initial des pistes. |
| R02 | SCRUM-57 | SCRUM-28, SCRUM-33, SCRUM-37 | TC-02 | 1/1 | Boundary and sample-rate tests pass; policy approval open. |
| R03 | SCRUM-58 | SCRUM-29, SCRUM-33 | TC-03 | 1/1 | Rolling expiry and partial clipping pass; policy approval open. |
| R04 | SCRUM-59 | SCRUM-22, SCRUM-25 | TC-04, TC-19 | 1/2 | Synthetic closure/blink pass; actual model accuracy open. |
| R05 | SCRUM-60 | SCRUM-30, SCRUM-32, SCRUM-37 | TC-05 | 1/1 | PR #23 : ratios géométriques impossibles rejetés avant le contrôle de continuité, tests géométriques et navigateur verts. Fuzz 20 000 cas, 0 violation de domaine; pas de mesure d'exactitude réelle. |
| R06 | SCRUM-61 | SCRUM-20, SCRUM-21 | TC-06, TC-20, TC-23 | 2/3 | PR #23 : vérification d'une piste vidéo live non mutée à l'acquisition; quatre formes de flux invalides rejetées. Surveillance du flux et récupération testées en simulation; contenu figé et physique ouverts. |
| R07 | SCRUM-62 | SCRUM-31, SCRUM-32 | TC-07 | 1/1 | 500 ms recovery and warning retention pass in session; policy approval open. |
| R08 | SCRUM-63 | SCRUM-22, SCRUM-23, SCRUM-24, SCRUM-26 | TC-08, TC-21 | 1/2 | PR #23 : perte prolongée pendant la calibration redémarre la fenêtre sans annuler la demande; référence terminée invalidée en cas de géométrie invalide prolongée. Rejeu 21 observations / 2000 ms; CI verte. Retest physique requis. |
| R09 | SCRUM-64 | SCRUM-46, SCRUM-47 | TC-09, TC-22 | 1/2 | Offline network consent CI pass; third-party live code/traffic and consent governance open. |
| R10 | SCRUM-65 | SCRUM-37, SCRUM-38, SCRUM-40 | TC-10 | 1/1 | PR #21 : 15/15 scénarios navigateur, export et reset, CI complète verte. PR #20 provenance session; pas de nouvelle acceptation physique. |
| R11 | SCRUM-66 | SCRUM-43 | TC-11 | 0/1 | PipelineMetrics intégré (#17), CI verte avant fusion; benchmark physique non effectué. |
| R12 | SCRUM-67 | SCRUM-27, SCRUM-44 | TC-12 | 0/1 | Évaluateur annoté intégré (#18), CI verte avant fusion; aucun jeu réel. |
| R13 | SCRUM-68 | SCRUM-33 | TC-13 | 1/1 | All four limits independently monotonic at 3501 samples and nine anchors. |
| R14 | SCRUM-69 | SCRUM-34 | TC-14 | 1/1 | Randomized independent oracle 100000 transitions; dynamic threshold pass. |
| R15 | SCRUM-70 | SCRUM-35, SCRUM-39 | TC-15 | 1/1 | Fallback vitesse indisponible, affichage des quatre seuils validé par PR #21; politique provisoire. |
| R16 | SCRUM-71 | SCRUM-39, SCRUM-40 | TC-16 | 1/1 | SCRUM-39 terminé (HMI du prototype); PR #21 : 28/28 valeurs des quatre seuils, CI navigateur verte. Vitesse mesurée explicitement non connectée; R17 ouvert. |
| R17 | SCRUM-72 | SCRUM-36 | TC-17 | 0/1 | Not implemented: real input interface and independent reference required. |
| R18 | SCRUM-95 | SCRUM-23 | À définir | 0/0 | No angular reference or approved target. |
| R19 | SCRUM-96 | SCRUM-24 | À définir | 0/0 | No approved dataset or target. |
| R20 | SCRUM-97 | SCRUM-29 | À définir | 0/0 | No context interface or approved policy. |
| R21 | SCRUM-98 | SCRUM-27 | À définir | 0/0 | Representative authorized test setup required. |
| R22 | SCRUM-99 | SCRUM-37 | À définir | 0/0 | Supervisor needs to specify intended behavior. |
| R23 | SCRUM-100 | SCRUM-21 | À définir | 0/0 | Architecture and timing targets not agreed. |
| R24 | SCRUM-101 | SCRUM-18 | À définir | 0/0 | Only one RGB commissioning session, no verified sensor clock. |

La matrice binaire complète, le catalogue des 23 tests et les exigences détaillées se trouvent dans [DMS_Suivi_Stage.xlsx](DMS_Suivi_Stage.xlsx). Sources : [REQUIREMENTS](../REQUIREMENTS.md), [TRACEABILITY](../TRACEABILITY.md), [PROPOSED_GAPS_REVIEW](../PROPOSED_GAPS_REVIEW.md).
Voir [responsabilités de vérification](VERIFICATION_RESPONSIBILITIES.md) : 17 exigences, 24 associations de test, propriétaire de responsabilité par rôle; acceptation nominative et approbation des exigences restent distinctes.
