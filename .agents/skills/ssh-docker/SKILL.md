---
name: ssh-docker
description: Read the status and logs of this project's containers on the staging server over SSH, through the restricted fk-docker wrapper. Use when asked whether dev or prod is running, or for container logs.
argument-hint: "[ps | logs <container>]"
context: fork
model: haiku
---

# Containers over SSH

Read-only. Uses only `sudo -n /usr/local/sbin/fk-docker` on the staging server, with the user's existing SSH setup. The wrapper is installed in Foundation step 7 of the [plan](../../../implementation_plan.md). If it is missing, say so and stop.

`~/.env.fk` holds `STAGING_SSH`, the user and host. Load it with `set -a; . ~/.env.fk; set +a`. Don't print it or write it anywhere, because this repository is public.

## Steps

1. **Check access:**

   ```sh
   ssh -o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=yes "$STAGING_SSH" 'sudo -n /usr/local/sbin/fk-docker ps'
   ```

   These options make SSH fail instead of asking for a password or trusting a new host. If it fails, report the error and stop. Never turn off host checking.
2. **Read logs** by replacing `ps` with `logs <container>`: `fk-dv-web-1`, `fk-dv-postgres-1`, `fk-prod-web-1` or `fk-prod-postgres-1`. The wrapper accepts no other names.
3. **Report** what you found. Logs may hold player names and addresses, so quote only the lines needed, and never in a public issue or PR.

## Limits

Never fall back to `docker`, `sudo docker`, another wrapper, another user or a root shell. Never change the wrapper, sudo rules or Docker permissions. Restarts and deploys go through the [jenkins skill](../jenkins/SKILL.md).
