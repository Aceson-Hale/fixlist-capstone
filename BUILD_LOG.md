# FixList build log

- **Frontend:** https://fixlist-capstone.vercel.app
- **Backend:** https://fixlist-capstone-api.onrender.com
- **Repo:** https://github.com/Aceson-Hale/fixlist-capstone
- **Path:** A, a job tracker for a handyman and their workers, rebuilt from an empty folder.
- **Untaught feature:** an admin role. The server looks up my role in the database, then shows an admin everyone's jobs, view only.

**Required items**

- **Deployed:** Next.js runs on Vercel, Express on Render, with data in MongoDB Atlas and photos on Cloudinary.
- **Full CRUD:** I can add, view, edit and delete jobs. The server uses my token to allow only my own.
- **Login:** passwords are saved as bcrypt hashes, and logging in gives a token that lasts one hour.
- **Tests:** 73 automated tests run on a temporary database, and a script makes 32 checks on the live site.

**What the AI got wrong, and how I corrected it**

In a guided code review, I read the route that adds a customer. The AI's phone check only made sure the box wasn't blank or too long, so "12" would be saved as a phone number. I asked for a minimum of 10. We made the rule 10 to 15 digits, because counting characters would still allow letters. The server now answers 400 for anything else, and new tests cover it.
