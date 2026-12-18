## Title

Create a diary entry

## Value proposition

As a trans person
I want to write down an entry with a date, a title and a text
So that I keep a reliable record of everything that matters on my journey

## Description

- Form "New entry" with the fields:
  - Date (required, default: today)
  - Title (required, max. 100 characters)
  - Text (required, max. 1000 characters)
- "Save" stores the entry; "Cancel" discards it.
- No fields for legal name, pronouns or gender are required anywhere.

## Acceptance criteria

- [ ] Given the form is filled correctly, when I click "Save", then the entry is stored and I see it in the overview with the alert "Entry saved."
- [ ] Given the title or text is empty or only whitespace, when I click "Save", then nothing is stored and I see "Please fill in title and text." under the empty field.
- [ ] Given I enter more than 100 characters in the title, then the input stops accepting characters and a counter shows "100/100".
- [ ] Given I do not change the date, then today's date is used.
- [ ] Given the server is unreachable, when I click "Save", then I see "Could not save your entry. Please try again." and my input is kept.
- [ ] Given I click "Cancel" with unsaved input, then nothing is stored.

## Tasks

- [ ] MongoDB: `entries` collection (owner, date, title, text, createdAt, updatedAt)
- [ ] Backend: `POST /api/entries` with validation
- [ ] Frontend: entry form component with validation and alerts
- [ ] Tests: one failing test per acceptance criterion first (empty, too long, default date, server error, cancel)
