# Notes

Real mistakes found while building, and how each was fixed.

1. **Live page couldn't reach the server (Stage 1).** The live backend had no
   working `CLIENT_URL`, so the browser blocked the frontend. Found by looking
   at the server's reply, which named no allowed website. Fixed in Render's
   settings; no code changed.
2. **A test expected the wrong thing (Stage 3).** It expected `/jobs?status[$ne]=done`
   to answer 400. Express ignores that kind of name, so the filter is simply not
   used and people still see only their own jobs. The test now checks that.
3. **The admin menu didn't fit on a phone (Stage 4).** "Log out" dropped to a
   second line for admins. Shortening the link to "All jobs" fixed it.
4. **The same customer could be added twice (found by me in the stranger test).**
   Nothing compared a new customer with the ones already saved. The server now
   answers 409 if the name and phone match, ignoring capitals, spaces and how the
   number is written. The customer lists also show phone numbers.
5. **Phones only offered the gallery, not the camera (found by me in the stranger
   test).** The photo box didn't ask for the camera. Phones now get a separate
   "Take a photo" choice.
6. **There was no way to delete a customer (found by me in the stranger test).**
   It wasn't in the plan, so I chose to add it. My jobs now has a "Delete this
   customer" button when one is picked in the filter. The server refuses if the
   customer still has jobs.
7. **Any text was accepted as a phone number (found by me in a guided code
   review).** The check only looked for blank or too long, so "12" was saved. The
   server now needs 10 to 15 digits. Older customers with short numbers still work.
8. **Broken requests got a server error (found in the security audit).** A bad web
   address, an unknown text type or fake compression gave a 500. Nothing leaked,
   but it was the caller's mistake, so the server now answers with a 4xx.
