# DMS — Dossier de suivi du stage

**Version documentaire : 15 décembre 2026** · **Référence du code :** `8fd603362ce98ebe4e7d9a679a0b1c4417076f79` · **Jira :** 47/106 terminés, 45 en cours, 14 à faire.

## Livrables

| Fichier | Contenu |
|---|---|
| [DMS_Suivi_Stage.xlsx](DMS_Suivi_Stage.xlsx) | Classeur de pilotage, 106 tickets (4 génériques signalés hors DMS), 24 exigences, 23 tests, matrice de traçabilité, matrice TC, composants, UML, applications, interfaces, risques, GitHub, journal et sources |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architecture globale et déploiement, diagrammes Mermaid visibles dans GitHub |
| [UML.md](UML.md) | Classes, objets, séquence et états |
| [TRACEABILITE.md](TRACEABILITE.md) | Matrice lisible directement dans GitHub |
| [snapshot.json](snapshot.json) | Données versionnées et paramètres du classeur |
| [regenerate.cjs](regenerate.cjs) | Génération déterministe du XLSX depuis l'instantané, sans réseau ni dépendance npm |

## Organisation du dépôt

- `src/`, `DMS.html`, `Launch_DMS.command`, `build.py` : application et lancement. Ne pas déplacer ces fichiers sans revue du build.
- `tests/`, `tools/`, `.github/workflows/` : vérification et outils techniques.
- `docs/` : spécifications et protocoles techniques.
- `docs/stage/` : dossier de stage séparé du runtime; documentation et suivi uniquement.

## Maintenir le suivi

1. Relever les statuts actuels Jira et la référence exacte GitHub, les tests et les CI.
2. Mettre à jour `snapshot.json` (les feuilles et leurs cellules; maintenir les plages de formules si le nombre de tickets/tests change). Actualiser les preuves, dates, matrices et diagrammes concernés. Ne pas changer les statuts sans preuve.
3. Depuis la racine du dépôt, exécuter `node docs/stage/regenerate.cjs` (Node 22 ou compatible). Le XLSX est régénéré dans ce dossier. Contrôler le fichier et committer les modifications documentaires ensemble.
4. Jira reste la source de vérité; Excel est un instantané versionné, pas une connexion Jira automatique. Les statuts ne constituent pas une approbation formelle. Les rôles IVV sont des propositions.

Le dépôt est public : ne jamais committer de photos, vidéos, identifiants, logs privés ni documents confidentiels du stage. Les preuves sont limitées aux résumés techniques déjà autorisés. Démonstration stationnaire seulement. Pas de qualification automobile.

## Mise à jour du 15 décembre — PR #20

78 tests du moteur réussis, CI candidate complète verte (Windows/Linux/macOS et navigateur/mutation), fusion sur main. Le suivi inclut les nouvelles protections de continuité faciale et la provenance des agrégats. Les statuts sont un instantané Jira; le classeur ne contacte pas Jira automatiquement. La preuve réelle après ce changement reste à produire.

## Contrôle de cohérence

Les statuts des exigences et tests sont des formules reliées à l'onglet Jira. Le générateur recalcule les caches et refuse les références incohérentes, la matrice invalide et les exigences baseline sans cas de test. `node docs/stage/regenerate.cjs --check` contrôle la cohérence interne et le XLSX exact; le workflow Stage documentation verification l'exécute sur chaque push/PR. Modifier `snapshot.json` après un relevé réel Jira, régénérer et committer les deux fichiers ensemble. Les résultats d'essais et approbations ne sont pas déduits automatiquement d'un statut; cette CI ne contacte pas Jira et ne vérifie pas l'actualité externe.

## Mise à jour — PR #21 et #22

Les 15 scénarios navigateur et les 28 valeurs de seuil HMI ont réussi. L'interface affiche les quatre seuils et signale que la vitesse mesurée n'est pas connectée. SCRUM-39 et SCRUM-50 sont terminés pour leur périmètre prototype. La CI documentaire vérifie le classeur; pas de nouvelle mesure physique ni de présentation finale effectuée.

## Audit approfondi — PR #23

Classeur désormais à 16 onglets (Audit bugs et Blocages ajoutés). Trois défauts corrigés, 79 tests moteur réussis, 20 000 perturbations synthétiques sans violation du domaine de géométrie contrôlé; 5 workflows candidat verts. SCRUM-17 et SCRUM-18 clôturés dans leur périmètre documentaire/connexion. Voir [responsabilités IVV et gates](VERIFICATION_RESPONSIBILITIES.md), [audit](../DEEP_REGRESSION_AUDIT.md), [connexion caméra](../CAMERA_CONNECTION_RECORD.md). La validation sur la caméra physique de ces changements reste à faire.

## Audit complémentaire — candidat D4/D5
Le classeur ajoute deux contre-exemples synthétiques : iris individuel hors domaine masqué par la moyenne, et divergence verticale annulée par la moyenne. 76 tests moteur exécutés via harnais JS, deux régressions échouent sur la baseline et passent sur le candidat. CI native et retest physique requis. La référence logicielle du classeur reste celle du dernier code validé; ces modifications sont candidates.

## PR #24 et revue privacy en cours
PR #24 fusionnée sur 433ca9ebab7c46b6ef7c0606c42f9b971aa122d4. CI PR 5/5 verte, relance push verte. SCRUM-46/47 sont en cours : inventaire et revue statique, retrait du consentement, stabilisation proposée du test navigateur. Voir [revue privacy](../PRIVACY_DEPENDENCY_REVIEW.md). TC-22 réel et approbations restent ouverts.

## Essai physique Mac — 15 décembre
12/12 scénarios déclarés PASS par l'opérateur. Voir [compte rendu](../MAC_PHYSICAL_SMOKE_2026-12-15.md). 8 tickets en cours de validation supplémentaires; pas de clôture sans preuve complète. PR #25 fusionnée après CI verte; SHA effectivement testé sur Mac non confirmé.

## Alignement Automotive SPICE 4.1
Voir [exigences et plan ASPICE](../ASPICE_REQUIREMENTS_PLAN.md). Allocations SWE proposées, 24 transitions Jira vérifiées, aucune approbation formelle. PR #27 reste candidate.

## PR #28 — banc LAB réel
Trois contrôles initiaux réussis dans le cloud (run 49546613499), sans validation physique ni précision indépendante. Voir [rapport](../REAL_INFERENCE_BENCH.md). Suivi Jira synchronisé; PR non fusionnée.

## DMS Studio RC1
Voir [checklist de livraison](../RELEASE_CANDIDATE.md). PR #29 consolidée vers main. Validation physique, CI exacte et approbations encore ouvertes.

Voir aussi [dossier de clôture](../RC1_CLOSURE_DOSSIER.md) et [revue des politiques de défaut](../RC1_FAULT_POLICY_REVIEW.md).

## End-to-end lifecycle register
The workbook opens on **Lifecycle Trace**: 24 requirement chains, 95 repository file paths, 106 Jira items (102 DMS, four explicitly excluded), 1000 typed edges. See [generated master table](../LIFECYCLE_TRACEABILITY.md). SWREQ and ARCH namespaces disambiguate existing draft software and architecture IDs; linkage and approval are distinct. All views regenerate from the snapshot with the stage CI.

## Simulator extension (planned)
See [extension plan](../SIMULATOR_EXTENSION_PLAN.md). Master lifecycle now contains 29 chains and 134 Jira items, including five new draft requirements and seven planned tests. Original baseline catalogues preserved; no implementation or acceptance claim.
