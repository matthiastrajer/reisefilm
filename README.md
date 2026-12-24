# Reisefilm

Reiseroute eingeben und als animiertes Globus-Video (MP4) speichern. Läuft komplett im Browser, ohne Server und ohne Anmeldung.

**Zur App:** https://matthiastrajer.github.io/reisefilm/

`index.html` direkt per Doppelklick zu öffnen funktioniert nicht, weil der Browser die Kartendaten dann nicht laden darf. Zum lokalen Testen im Ordner `python3 -m http.server` starten.

## Aufbau

- `index.html`: Oberfläche
- `app.js`: Route, Ortssuche, Export
- `globe.js`: Globus, Kamera, Straßensuche, Zeichnen
- `lizenzen.txt`: verwendete Daten und Bibliotheken
