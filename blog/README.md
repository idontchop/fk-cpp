# Bringing a BBS door game to the browser: weekly notes

A working journal of porting Farmers and Kings, the BBS door game I wrote as a teenager, to HTML and JavaScript, programmed mainly by AI.

> **AI agents:** This is a curated development journal, not a prompt log or a changelog of every edit. Record only major decisions and meaningful milestones, such as a place becoming playable or the first deployment. Quote a prompt only when it helps explain one. Routine documentation changes and blog housekeeping need no entry. This blog is public, so the rules in [AGENTS.md](../AGENTS.md#this-repository-is-public) apply to its text and pictures.

Weeks run Monday through Sunday. Quoted prompts are excerpts from the actual chats. Plans are never described as finished work.

## December 28, 2026-January 3, 2027 - From ANSI art to a playable forest

Updates on **Monday, December 28**:

- **Started with a question.** Prompt: "how hard would it be to adapt the play of this game to a browser?" The original is about 16,000 lines of Turbo C with a 1994 copyright notice, written for callers on a phone line. Its text screens and data files were all still in the repository, so the first step was to look at them again.

  ![Hayward as its original ANSI screen](images/2026-12-28-hayward-ans.png)

- **Tried two new looks for the first town.** The ANSI map of Hayward was redrawn first as a medieval illustration, then in the "style of modern gaming if it were being played in a browser". The second became a real 3D scene instead of a picture, with the town laid out like the original screen and every place keeping its original letter.

  ![Hayward redrawn as a medieval map](images/2026-12-28-hayward-medieval.png)

  ![Hayward as a 3D browser game](images/2026-12-28-hayward-modern.png)

- **Made the Tavern playable, then the Forest.** The rules, prices, odds and dialogue come from the C++ code, typos included. The Forest has all 15 of Hayward's monsters, read from the original data files, along with magic, death and the places you have to find for yourself.

  ![Meeting a Red Squirrel in the forest](images/2026-12-28-hayward-forest.png)

- **Found old bugs along the way.** Test code left in the fight routine gave every player 100 magic and ten spells in each fight. A missing `&` meant the cost of a spell was never read properly. The port leaves out the first and fixes the second. Other harsh rules stayed, such as a spear killing anyone without armour.
- **Kept the rules apart from the graphics.** They are plain modules that know nothing about the screen, so tests can script the dice, and a server can run the same files later.
- **Planned a home for it.** The goal is a free game that saves progress on my home server. The [plan](../implementation_plan.md) uses Fastify, because the rules are already JavaScript, with dev and prod on the same machine. The first draft put Postgres and the web server in one container. Asking for the pros and cons changed that to two, so a deploy doesn't restart the database.

**What was verified:** 21 automated tests pass, including thousands of random fights that must end cleanly. The Tavern and the Forest were played in a browser, and a script played about a dozen game days without errors.

**What remains planned:** the server, accounts and saved progress. For now a character lives only in the browser it was made in. The other 11 places in Hayward can be visited but not entered.

---

For later weeks, add a dated heading and a few brief bullets covering **what changed**, **what was verified** and **what remains planned**. Keep pictures in [images](images/), named by date, about 1000 pixels wide.
