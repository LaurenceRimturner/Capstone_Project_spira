# spira

Tagebuch-App für trans Personen (Abschlussprojekt): ein privater Ort für Stimmungen, medizinische / HRT-Informationen, rechtliche Schritte und persönliche Meilensteine.

## Funktionen (MVP)

- Anmeldung per Google oder Discord (OAuth)
- Einträge anlegen, ansehen, bearbeiten und löschen
- Einträge nach Tagen gruppiert in einer Timeline
- Eintragstypen: Eintrag, Termin, Meilenstein, Stimmung (acht Stimmungen) und Einnahme
- Jede Person sieht und ändert nur ihre eigenen Einträge

In Arbeit bzw. geplant: Lab Tests, Filter nach Typ, Routing, Erinnerungen und Dashboard (siehe GitHub-Issues).

## Datenschutz

Die Daten sind sehr sensibel. Deshalb gilt:

- Es werden weder Klarname, Pronomen noch Geschlecht verlangt oder gespeichert. Von Google bzw. Discord werden Subject-ID, Name, E-Mail und Avatar gespeichert (Standard von better-auth). Mehr wird nicht abgefragt, und andere Nutzende sehen davon nichts.
- Keine Drittanbieter: kein Tracking, keine Analytics, keine externen Fonts oder Embeds.
- Keine Einträge, Tokens oder Session-IDs in Logs.

## Bekannte Einschränkungen

spira ist ein Lern- und Abschlussprojekt und kein zertifiziertes Produkt.

- Die App speichert auch Gesundheitsdaten (z. B. Einnahmen und Laborwerte), erfüllt dafür aber keinen Datensicherheitsstandard.
- Eine richtige Sicherung solcher Daten unterliegt strengen Regeln (rechtlich und technisch). Das übersteigt den Rahmen dieses Projekts.
- Im Formular für Laborwerte weist ein Infokasten die Nutzenden darauf hin und erinnert sie daran, wichtige Befunde zusätzlich sicher aufzubewahren.
- Die App gibt keine Medikamentenempfehlungen. Eingetragene Werte dienen nur dem Vergleich und dem Darstellen eines Trends.
- Bewusst umgesetzt wurde, was im Rahmen des Projekts möglich war: Datensparsamkeit, nur eigene Einträge sichtbar, keine Drittanbieter und keine sensiblen Daten in Logs (siehe Datenschutz).
- Für einen echten Einsatz wären unter anderem nötig: Sicherheitsprüfung, Verschlüsselung und ein belastbares Backup-Konzept.

## Struktur

- `backend/` – API (Node.js 22, Express, TypeScript, MongoDB mit Mongoose, better-auth mit Session-Cookie)
- `frontend/` – React 19, TypeScript, Vite, Tailwind CSS v4, SWR, GSAP
- `docs/stories/` – User Stories mit Akzeptanzkriterien
- `.github/workflows/` – CI und Sonar

Die Arbeit ist in GitHub geplant: Epic „MVP – spira“ mit einer Story pro Sub-Issue.

## Start

Voraussetzung: Node.js 22.22 oder neuer.

```bash
cd backend && cp .env.example .env && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Das Backend läuft auf Port 3001, das Frontend auf Port 5173 (`/api` wird ans Backend weitergeleitet). Die benötigten Umgebungsvariablen stehen in `backend/.env.example`.

## Checks

```bash
cd frontend && npm run check && npm run lint && npm run build && npm run test:run
cd backend && npm run check && npm run test:run
```

Die Backend-Tests nutzen `mongodb-memory-server` und brauchen keine echte Datenbank.
