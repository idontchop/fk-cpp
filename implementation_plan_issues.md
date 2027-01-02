# Implementation plan issues

Open problems and gaps in the design in [web/README.md](./web/README.md) and the build order in [implementation_plan.md](./implementation_plan.md).

> **Keep this file current. It lists open issues only.**
>
> - When you fix an issue, or a decision makes it irrelevant, delete its entry **in the same change**. Git history keeps the record.
> - When a fix changes the design or the build order, update those files in that change too.
> - When you find a new problem, add it here with the next free ID before working around it.

IDs are stable; don't renumber them or reuse the IDs of deleted entries.

## Decisions needed

- **B9. Which AI apps can connect.** Blocks Phase 2 step 2. A play key works wherever the player can set a request header, such as coding agents and scripts. Some chat apps may connect only through an OAuth sign-in, which this server would have to offer itself. Signing in with Google doesn't provide it. Check the current requirements of the main ones, then decide whether to add OAuth.

- **B10. Two values the original lets grow past its own limits.** Settle before the shops are ported. Each White Sword bought adds 1 strength (`buyweapons`), and it can be sold and bought again, while the check in `med3rd.cpp` and the database stop at 22. Buying fish at the market adds meat (`marketbuy`) without looking at how much is carried, while the limit is 10. Stop at the limit, or raise it. Otherwise the save is refused.

## Risks

- **C1. Dev and prod share one machine.** A runaway dev build can slow or fill the server prod runs on. Memory limits and log rotation reduce this, and disk space isn't limited.
- **C2. MySQL upgrades.** The staging server runs MySQL 8.0, which Oracle no longer updates, so fixes depend on Ubuntu. Moving to a newer version happens for every site at once, and `fk-verify` must test the same version.
- **C3. Tables designed before the code that uses them.** The schema covers places that aren't ported yet, so some columns may turn out wrong. Unused tables can be changed freely until prod opens, and by a new migration after that.
- **C5. Everything depends on Google sign-in.** If Google is down or closes the client, nobody can start a new session, and a player who loses their Google account loses their characters. A second provider would reduce this.
- **C6. Older shards may empty out.** Each new shard draws players away from the last, and tavern talk and news need company.
- **C7. Regular players will come to recognize the paths.** With 3 or 4, a path returns after a few shards, and an AI can tell which one it is on from the first clues. Places, tellers and riddles still differ. More paths can be added later.
- **C8. The database server is shared.** Restarting it, filling its disk or overloading it takes down the game and the other sites together, and dev and prod share it too. Connection limits for the game's logins reduce this. Heavy queries aren't limited.

- **C9. Pull request checks run with real access.** `fk-verify` runs the pipeline and scripts of the branch it tests, so anyone who can push a branch here can run code on the worker and use the credentials stored in Jenkins. That is fine while only the owner and their agents can push. Before anyone else can, the checks need a worker and a token of their own.

## Topics the plan doesn't cover

- **D1. Noticing that prod is down.** Nothing watches `/api/health` or warns when a backup fails.
- **D2. Deleting an account,** and what happens to the titles, remarks and letters it leaves.
- **D3. License.** The repository has none, so nobody else may legally host or change the game.

## Assumptions to confirm

Written into the design without an explicit decision. Confirm or change each one, then delete it.

- **E3. Loopback port `8090`** for both environments. No container on the staging server used it when it was checked. Still to check: programs outside Docker.
- **E4. The environments are called `dv` and `prod`.**
- **E5. Players reach prod directly,** through the server's existing Apache and open web ports, like the other sites it hosts. The domain's public record shows the home network's address, as theirs already do.
- **E8. The preview shard stays open** after the race starts, like any older shard, and its characters don't move to the race.
- **E9. Containers can reach the server's MySQL** at `host.docker.internal`, and appear there with an address in `172.16.0.0/12`. That needs MySQL to listen on more than one address and the firewall to allow it. MySQL's `bind_address` shows the first.
- **E10. The container networks `172.31.90.0/28` and `172.31.91.0/28` are free** on the staging server. `docker network inspect` and `ip route` there show what is taken.
