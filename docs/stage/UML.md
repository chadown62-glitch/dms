# UML — objets, séquences et états

Référence : `2c6335af5a4ec46ef99d5acc6beac0d807abd209`. Les classes réelles sont distinguées des objets de données conceptuels.

## Diagramme de classes

```mermaid
classDiagram
 class Engine {
  +cfg
  +speed
  +episodeFactor
  +last
  +prev
  +run
  +intervals
  +recovery
  +latched
  +output
  +reset()
  +step(obs,t,speedSample)
  +speedInfo()
  +total(t)
  +fail(reason,state,t)
 }
 class CalibrationWindow {
  +items
  +validMs
  +counts
  +lastGood
  +update(f,t,faceCount)
  +reset()
  +restart()
  +snapshot()
 }
 class ObservationMetrics {
  +frames
  +reasons
  +durationMs
  +record(t,obs,reason)
  +interrupt()
  +snapshot()
 }
 class PipelineMetrics {
  +source
  +capacity
  +samples
  +frames
  +record(t,inferenceMs,callbackToDecisionMs)
  +snapshot()
 }
 class FaceContinuity {
  +missingSince
  +invalidated
  +update(t,hasGeometry)
 }
 class FaceLandmarker {
  <<external>>
  +detectForVideo(video,t)
  +close()
 }
 class Features {
  <<data>>
  +headX
  +headY
  +eyeX
  +eyeY
  +openA
  +openB
  +eyeDiff
 }
 class SpeedSample {
  <<data>>
  +kmh
  +atMs
 }
 class Decision {
  <<data>>
  +state
  +reason
  +activeWarning
  +awayMs
  +closureMs
  +cumulativeMs
 }
 class Event {
  <<data>>
  +time
  +mode
  +state
  +reason
  +speedSource
 }
 class AppSession {
  <<concept>>
  +epoch
  +mode
  +stream
  +start()
  +stop()
  +show()
 }
 AppSession --> FaceLandmarker : uses
 AppSession --> CalibrationWindow : uses
 AppSession --> FaceContinuity : validates continuity
 AppSession --> Engine : orchestrates
 AppSession --> ObservationMetrics : aggregates
 AppSession --> PipelineMetrics : measures
 FaceLandmarker ..> Features : landmarks converted by features()
 CalibrationWindow ..> Features : samples
 Engine ..> SpeedSample : input
 Engine ..> Decision : produces
 AppSession ..> Event : exports
```

AppSession, Features, SpeedSample, Decision et Event ne sont pas des classes déclarées : ce sont des concepts représentant fonctions et objets de données.

## Séquence live et calibration

```mermaid
sequenceDiagram
 actor O as Opérateur
 participant A as app.js / session
 participant C as Caméra RGB
 participant T as Horloge effective
 participant M as MediaPipe
 participant K as CalibrationWindow
 participant E as Engine
 participant H as IHM / journal
 O->>A: Consentement + Start camera
 A->>M: Charger modèle
 A->>C: getUserMedia (vidéo seule)
 C-->>A: Flux vidéo
 O->>A: Calibrate forward
 loop Chaque callback accepté
  C-->>A: Frame
  A->>T: Valider timestamp et compteur
  alt Doublon
   T-->>A: null, ignorer
  else Timestamp accepté
   T-->>A: ms effectifs
   A->>M: detectForVideo
   M-->>A: landmarks
   A->>K: features + temps (si calibration)
   K-->>A: base ou motif
   A->>E: observation + temps + vitesse simulée
   E-->>H: état, warning, seuils, compteurs
  end
 end
 O->>A: Stop
 A->>C: Libérer les tracks
 A->>M: close()
```

## États et avertissement retenu (vue simplifiée)

```mermaid
stateDiagram-v2
 [*] --> UNKNOWN
 UNKNOWN --> FORWARD: observation valide et calibration
 FORWARD --> MONITORING: off-center / yeux fermés bref
 FORWARD --> NORMAL_GLANCE: contexte synthétique fourni
 NORMAL_GLANCE --> FORWARD: retour
 MONITORING --> POTENTIAL: seuil potentiel
 POTENTIAL --> DISTRACTED: seuil continu ou cumul
 MONITORING --> DISTRACTED: seuil cumulé
 DISTRACTED --> CRITICAL: seuil critique
 MONITORING --> EYE_CLOSURE: fermeture >= 1.5 s
 DISTRACTED --> FORWARD: récupération vérifiée
 CRITICAL --> FORWARD: récupération vérifiée
 EYE_CLOSURE --> FORWARD: récupération vérifiée
 MONITORING --> FORWARD: retour avant alerte
 FORWARD --> UNKNOWN: perte/ambiguïté
 DISTRACTED --> UNKNOWN: perte, avertissement retenu
 CRITICAL --> UNKNOWN: perte, avertissement retenu
 UNKNOWN --> FAULT: horloge/flux invalide
 FAULT --> UNKNOWN: reprise + recalibration
```

Vue pédagogique non exhaustive : le cumul peut déclencher une alerte sur plusieurs transitions, les erreurs peuvent survenir dans tout état, et le verrou `activeWarning` est indépendant de l'état UNKNOWN/FAULT. Les règles exactes restent dans `src/core.js`.

PR #20 : `FaceContinuity` est une classe réelle. L'adaptateur invalide la référence après perte prolongée, y compris au retour d'une géométrie valide après la limite. Le JSON comporte `currentMode` et `visionEvidence`, pour distinguer la session productrice des agrégats du mode actuel.

PR #21 : `show()` affiche également le seuil potentiel issu de `Decision`. Aucun changement des classes du moteur.

PR #23 : `cameraTrackError(tracks)` est une fonction partagée de l'adaptateur (une piste live et non mutée). `features()` rejette les ratios invalides; `FaceContinuity` invalide seulement une référence terminée, pas la demande de calibration en cours.
