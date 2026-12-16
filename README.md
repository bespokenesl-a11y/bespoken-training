# Bespoken Training

Student and staff training pages for Bespoken English, an online English training platform whose motto is "learn exactly what you need."

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Bespoken Training home page |
| `clarity-focus.html` | Your Clarity Focus: a student's Language Clarity objectives |
| `practice.html` | Practice your sound: sound-by-sound practice |
| `record-studio.html` | Word recording studio for recording practice-word audio |
| `trainer.html` | Trainer portal: roster of the trainer's own students |
| `admin.html` | Admin portal: roster of every student, then the other admin panels |
| `staff-login.html` | Staff sign-in |

## Shared student script

- `idle-timeout.js`: signs students out after 30 minutes with no activity (a warning comes 2 minutes before). Loaded on `index.html`, `clarity-focus.html` and `practice.html` only. Admins and trainers are never signed out by it. The same file, pointing to this site's sign-in page, is in the vocabulary-placement-test repo.

## Shared staff script

- `staff-roster.js`: the student roster used by `admin.html` and `trainer.html`. Each student's name opens their signup information; the Language Clarity, B-ESL and Vocabulary links open that track's objectives, training status, results and notes. B-ESL (Business English as a Second Language) is stored as "grammar" in the database.

## Shared Language Clarity scripts

- `lc-taxonomy.js`: the standard list of sound categories
- `lc-practice-words.js`: one-syllable practice words for each sound and position
- `lc-technique-copy.js`: the "why" and technique text students see for each sound category

## Audio

The `.wav` files in `audio/` are recordings of the practice words. Upload new recordings into that folder; the practice page only looks there.

