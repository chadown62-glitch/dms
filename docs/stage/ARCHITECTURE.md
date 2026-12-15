# Architecture globale — DMS (stage)

Référence logicielle : `2c6335af5a4ec46ef99d5acc6beac0d807abd209`. Prototype stationnaire; aucune commande véhicule. Les sources sont exclusives.

```mermaid
flowchart LR
 subgraph INPUT[Sources]
  C[Orbbec Femto Bolt RGB]
  V[Vidéo locale]
  S[Scénarios et observations manuelles]
  SP[Vitesse simulée ou indisponible]
 end
 subgraph WEB[Application DMS dans le navigateur]
  A[Cycle de vie et acquisition]
  T[Horloge média et fallback live]
  M[MediaPipe Face Landmarker CPU]
  F[Features : ratios tête / iris / yeux]
  FC[FaceContinuity]
  K[CalibrationWindow]
  CL[Classification relative]
  P[Speed policy]
  E[Engine : temps, cumul, alertes]
  H[IHM : état et avertissement]
  Q[ObservationMetrics + PipelineMetrics]
  L[Journal JSON : 100 transitions]
 end
 C --> A
 V --> A
 A --> T --> M --> F
 F --> FC --> K --> CL
 F --> CL
 S --> E
 SP --> P --> E
 CL --> E --> H
 E --> L
 F --> Q --> L
 T --> Q
 subgraph OFF[Analyse hors ligne]
  REV[Evidence review]
  LABEL[Évaluateur annoté]
  GT[Annotations indépendantes]
 end
 L --> REV
 GT --> LABEL
 subgraph ENG[Gestion de projet]
  G[GitHub : code + docs]
  CI[GitHub Actions : tests]
  J[Jira : exigences et tickets]
  X[Excel : instantané et traçabilité]
 end
 G --> CI
 G --> X
 J --> X
```

## Déploiement

```mermaid
flowchart TB
 subgraph MAC[Mac de stage autorisé]
  USB[Caméra RGB USB]
  PY[Serveur Python local 127.0.0.1:8000]
  B[Safari / DMS.html]
  USB --> B
  PY --> B
  B --> JSON[Export JSON local]
 end
 CDN[Runtime jsDelivr 0.10.21] -. téléchargement consenti .-> B
 MODEL[Face Landmarker float16/1] -. téléchargement consenti .-> B
 subgraph REPO[Dépôt unique GitHub]
  SRC[src / DMS.html / tests / outils]
  DOC[docs / stage : XLSX, UML, architecture]
  CI[CI multi-OS et navigateur]
  SRC --> CI
 end
 SRC --> PY
 JIRA[Jira] --> DOC
```

Les fichiers d'exécution gardent leurs chemins : `src/`, `DMS.html`, `Launch_DMS.command`, `build.py`, `tests/` et `tools/`. Le dossier `docs/stage/` ne fait pas partie du runtime. Voir [classeur](DMS_Suivi_Stage.xlsx), onglets Architecture, Interfaces et Applications; [architecture de base](../ARCHITECTURE_SCOPE.md), [performance](../PERFORMANCE_COMMISSIONING.md) et [évaluation](../LABELLED_EVALUATION.md).

**Limites** : vitesse simulée, aucune mesure d'angle absolu, horloge de présentation ≠ exposition, aucun jeu annoté réel, aucune certification ou conduite sur route.

## Continuité de calibration

PR #20 : après 350 ms sans géométrie exploitable, la référence est invalidée. Une nouvelle calibration est nécessaire; l'avertissement retenu n'est pas effacé. Les exports identifient la session de vision et sa provenance. Voir [FACE_CONTINUITY.md](../FACE_CONTINUITY.md). Ce n'est pas une identification du conducteur.

## HMI vitesse et vérification documentaire

La PR #21 affiche les quatre seuils effectifs (potentiel, avertissement, critique et cumul) et indique la vitesse mesurée non connectée. La PR #22 vérifie la cohérence du classeur, sans dépendance au runtime DMS et sans connexion externe Jira.

## Audit de robustesse — PR #23

La géométrie retourne null si les ratios dérivés sortent du domaine existant. FaceContinuity invalide une référence terminée, tandis que CalibrationWindow continue de redémarrer sa fenêtre pendant la calibration demandée. Le contrôle initial de piste vidéo est partagé entre probe et live. Aucune modification des seuils d'alerte.
