---
name: add-perfume
description: Use whenever the user says they bought, got, were given, traded for, or want to add a perfume to their collection (e.g. "I just bought X", "add X to my collection", "I got 2 new perfumes"), and when a wishlist item is bought. Runs a short quiz with AskUserQuestion to collect the rating, occasions, longevity, projection, price, size and store, then writes it to fragrance-content/collection.md.
---

# Add a perfume (quiz)

The user wants every new bottle captured completely, as a quiz, not as follow-up questions in prose.

## Steps

1. **Identify the perfume.** Name and brand from the user's message. If the brand is unclear, ask in the quiz or search once. For a dupe or clone, keep the style already in `collection.md`: `Name (clone of Original)`. Fill `Notes/Accords` from a quick search (retailer or Fragrantica-style pyramid `Top: …; Middle: …; Base: …`); if the sources disagree or nothing is found, say so and mark the notes "to confirm" rather than inventing them. For a clone, use the original's notes and say so. If it is on `wishlist.md`, take brand and notes from there and remove it from the wishlist.
2. **Skip what the user already told you** (for example "I rate it 9") and only ask the rest.
3. **Default: send the web quiz.** The user prefers an HTML page with exact values (rating in 0.5 steps, longevity in real hours, projection 1-10, exact price and size) over bands. Point them to `fragrance-app/public/quiz.html` (live at `/quiz.html` on the site once deployed; also send the file with `SendUserFile` if they can't reach the site). It outputs a markdown table row per perfume to paste back. When they paste it, **use the values exactly as given** (never round to a band), fill in `Notes/Accords` if left empty (search as in step 1), and continue at step 4. Longevity is stored as hours (`7.5h`) and projection as `Bucket (n/10)`, e.g. `Strong (7/10)`. Only fall back to the `AskUserQuestion` rounds below if the user asks for the quick in-chat version.
   Fallback quiz with `AskUserQuestion`, one perfume at a time (for several perfumes, do them in sequence). Use short question text that names the perfume. Allowed: at most 4 questions per call, 2-4 options each; the user can always type a custom answer via "Other".
   - **Round 1** (one call, 4 questions):
     - Rating (single choice): `9.5 to 10`, `8.5 to 9`, `7 to 8`, `Under 7`. If they pick a band, they can type an exact value (0.5 steps) in "Other"; if they didn't, use the band's midpoint lower value (9.5, 8.5, 7.5, 6) and say which value you used.
     - Day occasions (multi-select): `Everyday`, `Office`, `Gym`, `Beach`.
     - Night occasions (multi-select): `Evening`, `Date night`, `Special occasion`.
     - Season (multi-select): `Summer`, `Winter`.
   - **Round 2** (one call, up to 4 questions):
     - Longevity (single): `under 4h`, `4-6h`, `6-8h`, `8h+`.
     - Projection (single): `Weak`, `Moderate`, `Strong`, `Beast`.
     - Price paid in USD (single, with "Other" for the exact amount): `Under $20`, `$20-35`, `$35-50`, `$50+`. If they type an amount, store the number.
     - Size and store: size in ml (`50`, `100`, `Other`) and where it was bought can be asked as two questions in a third call only if the user hasn't said them; skip if already known.
   - Skip a round entirely if the user said "just add it" or asks to skip; leave those cells empty.
4. **Write it** to `fragrance-content/collection.md`, appending a row to the collection table. Columns: `Perfume | Brand | Notes/Accords | Purchased (YYYY-MM) | My Rating (1-10) | Occasion (comma-separated) | Size (ml) | Price (USD) | Bought at | Longevity | Projection`. Occasion tags are exactly: Everyday, Office, Evening, Date night, Special occasion, Summer, Winter, Beach, Gym. Purchased is the current month unless told otherwise. Empty unknown cells stay empty.
5. **Rebuild and commit:** run `node fragrance-app/build.mjs`, commit `collection.md`, `wishlist.md` (if touched) and `fragrance-app/public/data.json` in one commit, and push to the working branch.
6. **Confirm briefly:** one summary line of what was saved, plus anything left blank or marked to confirm.

Never add a perfume to `wishlist.md` from this skill: the wishlist only changes when the user explicitly says so.
