# Implementation plan issues

Open problems and gaps in the design in [web/README.md](./web/README.md) and the build order in [implementation_plan.md](./implementation_plan.md).

> **Keep this file current. It lists open issues only.**
>
> - When you fix an issue, or a decision makes it irrelevant, delete its entry **in the same change**. Git history keeps the record.
> - When a fix changes the design or the build order, update those files in that change too.
> - When you find a new problem, add it here with the next free ID before working around it.

IDs are stable; don't renumber them or reuse the IDs of deleted entries.

## Decisions needed

- **B1. Host names for dev and prod.** Blocks Foundation step 7. The deploy script checks the name, so it must be known before the first deploy.
- **B2. How players sign in.** Blocks Phase 1 step 1. Recommended: a name and password, as on a BBS. It needs no email service and stores the least about players. The alternatives are an emailed link or a Google sign-in, which solve lost passwords but need an email address or a provider account.
- **B3. Lost passwords.** Blocks Phase 1 step 1. Without an email address there is no automatic reset. Recommended: an optional email used only for resets, added later, and a command the owner runs until then.
- **B4. Who can reach prod.** Blocks Phase 1 step 4. A free game for anyone needs a public DNS name and inbound HTTPS to the home server, on the same machine as dev, Jenkins and other sites. Decide between opening the router's port and a tunnel service that hides the home address.
- **B5. Real people and characters in the monster data.** Blocks Phase 1 step 4. The original `.dat` files include two former presidents, a children's TV character and a tax agent. Decide whether the public version keeps them or renames them when the data is generated.
- **B6. How the browser talks to server-run rules.** Blocks Phase 3 step 1. A fight waits on the player many times. Choose between a WebSocket with the game held in memory, which loses the fight when the server restarts, and one request per choice with the state stored each time.
- **B7. Characters from before server-run rules.** Blocks Phase 3 step 2. Those saves may have been edited. Decide whether to keep them, cap them or start everyone again.

## Risks

- **C1. Dev and prod share one machine.** A runaway dev build can slow or fill the server prod runs on. Memory limits and log rotation reduce this, and disk space isn't limited.
- **C2. Postgres major upgrades.** A new major version can't open the old version's data, so moving to one needs a dump and restore instead of a normal deploy.

## Topics the plan doesn't cover

- **D1. Noticing that prod is down.** Nothing watches `/api/health` or warns when a backup fails.
- **D2. Deleting an account,** and how long inactive characters are kept.
- **D3. License.** The repository has none, so nobody else may legally host or change the game.

## Assumptions to confirm

Written into the design without an explicit decision. Confirm or change each one, then delete it.

- **E2. Tests run on GitHub Actions, not Jenkins.** The repository is public, so anyone can open a pull request, and Jenkins would run their code on the home server. Jenkins only deploys.
- **E3. Loopback port `8090`** for both environments. It isn't used by any container on the staging server, and programs outside Docker haven't been checked.
- **E4. The environments are called `dv` and `prod`.**
