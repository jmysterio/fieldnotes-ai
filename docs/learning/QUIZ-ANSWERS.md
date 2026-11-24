# Quiz answers

Every quiz question, the owner's answer word for word, the verdict, and the correct answer. Newest first. At the end of the build, this becomes the source for training material, starting with the "Weak spots" list.

Verdicts: ✅ right · 🟡 partly · ❌ missed or didn't know

## Weak spots so far
- Idempotency keys: how a repeated request avoids a second paid AI call (M0–1 Q4)
- What actually protects a photo URL: the login check on every request (M0–1 Q2)
- Where secrets live: password hash in `.env`, session-token hashes in the DB (M2 Q1)
- Login lockout after repeated wrong passwords (M2 Q3)
- Sign-out works by deleting the server-side session (M2 Q4)
- Cross-site request protection: the Origin check and SameSite cookies (M2 Q5)

---

## 2026-11-24 — Milestone 2: Walking skeleton (about 2.5 of 5)

**Q1. When you sign in, what does the laptop save in the database: your password, the ticket (cookie), or something else? Why does that matter if someone copied the database file?**
- **Owner:** "it saves a scrambled version of the password as a hash. If someone copied the data base, they will not see my actual cookie or pw, just the scrambled version of it and that I have a login history."
- **Verdict:** 🟡 mostly right
- **Answer:** The database stores only a hash of the session token (the cookie). The password hash lives in `.env`, not in the database. A copied database holds only scrambled tokens, which can't be turned back into a working cookie.

**Q2. What happens if you open the app on your phone 31 days after you last used it, and why?**
- **Owner:** "the cookie would be expired after 30 days?"
- **Verdict:** ✅
- **Answer:** Correct. The expiry is sliding: it's counted from your last visit, and each visit resets it to 30 days.

**Q3. Someone guesses your password wrong 5 times in a row. What happens to the 6th try, even if it's the right password?**
- **Owner:** "Im guessing they would get in because we have not build a mechanism to lock the account if too many attempts happen to login with failed pw."
- **Verdict:** ❌
- **Answer:** The lockout exists. After 5 wrong passwords, login is blocked for 5 minutes, even for the right password ("Too many tries…"). A test proves it. Known shortcut: the count lives in memory and resets when the server restarts.

**Q4. You tap Sign out. Why can't someone who copied your old cookie keep using it?**
- **Owner:** "The cookie is randomly generated everytime we login."
- **Verdict:** 🟡 half
- **Answer:** Randomness stops anyone from guessing a cookie. Sign-out works because it deletes the session row from the database, so the old cookie no longer matches anything and gets 401.

**Q5. A sneaky website you visit tries to secretly submit the XR Fieldbook login form. What stops it?**
- **Owner:** "Im not sure, seems like a vulnarability currently."
- **Verdict:** ❌
- **Answer:** Two protections. (1) The Origin check: browsers label each form post with the site it came from, and the app refuses anything not from itself with 403. A test proves it. (2) The SameSite=Strict cookie: the browser won't attach your cookie to requests that start on another site.

---

## 2026-11-24 — Milestone 0–1: Architecture discovery (3 of 5)

**Q1. The diagram has two dashed boundaries. Why is your home Wi-Fi drawn as untrusted when it's your own network?**
- **Owner:** "Because technically people could park their car outside my house and access my network if they were able to figure out my password?"
- **Verdict:** ✅
- **Answer:** Right. Guests' phones and smart-home gadgets count too. Anything on the Wi-Fi can reach the laptop, so the app checks your login on every request.

**Q2. A stranger on your Wi-Fi guesses the URL of one of your photos. What stops them from loading it?**
- **Owner:** "They would have to have access to the source photo on my laptop?"
- **Verdict:** 🟡 partly
- **Answer:** The app serves photos to your phone through URLs. What stops a stranger is the login check on every photo request (no cookie means 401). Photos are also never in the `public/` folder, where a URL alone would work.

**Q3. Why does the app keep the AI's original draft separately from your edited version?**
- **Owner:** "So that old requirements do not get meshed into new ones?"
- **Verdict:** 🟡 close
- **Answer:** So you never lose work. Regenerating can't overwrite your edit. It also lets you compare the AI's first try with your fix, which is how you measure whether the AI is any good.

**Q4. You tap "Generate story" twice because the app seems slow. What keeps you from paying for two AI calls?**
- **Owner:** "Im not sure on this one but would love to know the answer."
- **Verdict:** ❌ didn't know
- **Answer:** An idempotency key: a fingerprint built from the trip, the exact facts sent and the prompt version. The database refuses a second job with the same fingerprint, so the second tap gets the first job back.

**Q5. A photo has no GPS in it, and the AI says "this looks like the Hope Memorial Bridge." Where does that go in the app: a fact, or something else?**
- **Owner:** "I would think that if ai is gps labeling photos, then it should be matched with one of the locations that are paired with a trip. The way I imagine it is that Ill do a trip per week, visit 3 locations for that trip, and all the images would be labeled as one of those three locations for that individual trip."
- **Verdict:** ✅ (better than the spec)
- **Answer:** It's an AI observation, not a fact. Your rule went further: the AI can only pick from that trip's stops, and you confirm the pick. It was added to ARCHITECTURE §3.
