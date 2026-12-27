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
