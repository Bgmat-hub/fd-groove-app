# FD Groove

Appli web d'entraînement à la batterie sur partition : 332 études, évaluation de chaque coup
(en place, en avance, en retard, manqué), mode attente, éditeur de grooves, métronome, tap tempo,
test de timing, testeur MIDI, suivi des progrès. Aucun serveur, aucune dépendance : des fichiers
statiques, les données restent sur l'appareil.

## Lancer en local

    cd batterie && python3 -m http.server 8000

Puis ouvrir http://localhost:8000.

## Installer sur un téléphone ou une tablette

Le dossier doit être servi en HTTPS (n'importe quel hébergement de fichiers statiques).
Ensuite : Safari › Partager › « Sur l'écran d'accueil » (iPhone), ou Chrome › menu ›
« Installer l'application » (Android). L'appli fonctionne alors hors ligne.

| Entrée | iPhone / iPad | Android (Chrome) | Ordinateur (Chrome, Edge) |
| --- | --- | --- | --- |
| Pads à l'écran | oui | oui | oui |
| Micro (batterie acoustique) | oui | oui | oui |
| Batterie électronique USB MIDI | non (iOS ne gère pas le Web MIDI) | oui | oui |
| Clavier | avec clavier externe | avec clavier externe | oui |
