# Vorrat & Einkauf - erste Testversion

Dies ist eine einfache PWA für QR-Vorratsplanung.

## Enthalten

- QR-Code scannen per Handykamera
- Manuelle QR-Eingabe als Ersatz, falls Kamera noch nicht läuft
- Menge eintragen
- Automatischer Einkaufszettel
- Bereiche: Kühlschrank, Tiefkühltruhe, Vorrat
- Artikel anlegen
- Speicherung lokal im Browser des Handys

## Wichtig

Die Kamera funktioniert auf dem Handy normalerweise nur, wenn die App über HTTPS aufgerufen wird.
Ein lokales Öffnen der Datei mit `file://` ist daher nicht der richtige Test.

## Schnell testen mit GitHub Pages

1. Neues GitHub Repository erstellen, z. B. `vorrat-app`.
2. Alle Dateien aus diesem Ordner hochladen.
3. In GitHub unter Settings -> Pages die Veröffentlichung aktivieren.
4. Die angezeigte HTTPS-Adresse auf dem Handy öffnen.
5. Im Handy-Browser „Zum Startbildschirm hinzufügen“ wählen.

## QR-Codes

Die erste QR-Etiketten-PDF wurde separat erzeugt.
Der QR-Code enthält z. B. `vorrat:milch`.
Die App erkennt diesen Code und fragt nach der aktuellen Menge.
