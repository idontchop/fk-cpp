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

- **Decided to welcome AI players.** The question was how games keep them out. The honest answer was that they mostly can't, and a game with 10 hunts a day doesn't need to. Prompt: "Let's make it even encourage using AI, so someone could play their turns without actually visiting the site". A door game is text and a menu of letters, which suits an AI well. The plan is a key that lets a player's own AI take their turns, with the same limits as everyone else.

- **Settled the shape of the game in a round of hard questions.** Prompt: "Lets refine both the game mechanics a bit and the architecture. Grill me". In the original, defeating the king wiped everyone's character that night. Now it will open a new *shard*, a fresh world where everyone starts again, while older ones stay playable and the winner keeps a title. The storyline will vary between shards, so an AI that has won once can't just repeat it.
- **Chose less in some places.** Players will sign in with Google, so there are no passwords to look after. The offline version goes away once accounts work. Fights between players can wait, and automated tests guard who can reach what, while the game rules stay free to change until the whole storyline exists.
- **Chose one address for the whole game.** Prompt: "I don't like the idea of many endpoints". A door game has few things to ask for: what happened, and what can I do next. So every action will go to one address with its name in the body, instead of through GraphQL or dozens of endpoints.

Updates on **Friday, January 1**:

- **Made monsters easy to add.** A monster is now one small file with its stats, text, looks and where it lives. The 15 originals have files too, but their stats and text still come from the 1990s data. A new page draws every monster and plays 400 fights at several skill levels to show who wins, and a skill tells an AI how to go from a one-line idea to something you can meet in the forest. A test troll was met and then removed, so Hayward still has its original 15.
- **Gave the game its first server.** It serves the town and reports whether its database answers. There are no accounts or saves yet.
- **Changed the database plan to MySQL.** The home server already runs one that is backed up every night, so the game will share it instead of running Postgres in its own container. That is one less thing to run, in exchange for depending on a database that other sites use too. Trying it against a real MySQL found a login problem that the automated tests had missed.
- **Built the whole database at once.** All 21 tables exist before anything uses them, designed from the two records the original kept for each player. Its own check for tampered characters, written in C to catch faulty add-ons, now decides which values the database refuses.
- **Packed the game into a container.** One image holds the server and the game, and one Compose file will run both dev and prod. A script started it on an empty database, replaced it, stopped it and fed it a broken migration, and it passed every check. Jenkins now tests every pull request, database included. Nothing is online yet.

**What was verified:** 53 automated tests pass, including thousands of random fights that must end cleanly, and 11 more against a real database. The Tavern and the Forest were played in a browser, and a script played about a dozen game days without errors.

**What remains planned:** putting the server online, accounts, saved progress and playing by AI. For now a character lives only in the browser it was made in. The other 11 places in Hayward can be visited but not entered.

---

For later weeks, add a dated heading and a few brief bullets covering **what changed**, **what was verified** and **what remains planned**. Keep pictures in [images](images/), named by date, about 1000 pixels wide.
