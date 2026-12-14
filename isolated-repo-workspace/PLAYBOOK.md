# Isolated Repo Workspace — Playbook

How to use the `isolated-repo-workspace` skill day to day. Each play is a sequence of `/isolated-repo-workspace <mode>` calls.

## Before you start
- OrbStack installed and up to date (`orb create --help` must list `--isolated`).
- VS Code with the `code` CLI on your PATH.
- Know the repo URL and pick a risk level:
  - **normal**: a private repo you mostly trust.
  - **high**: unknown origin, a job-interview "take-home", a suspicious PR, or anything that might be malicious.
  - **public**: read-only, no credentials needed.

---

## Play 1: New repo, normal risk
```
/isolated-repo-workspace install          # Debian, agent forwarding ON
/isolated-repo-workspace repo set git@github.com:owner/repo.git
/isolated-repo-workspace vscode
/isolated-repo-workspace claude
```
Check: `ssh -T git@github.com` greets you inside the VM.

## Play 2: Untrusted / high-risk repo
```
/isolated-repo-workspace install          # answer "high" → no agent forwarding
/isolated-repo-workspace repo set <url>   # generates a deploy key; add it on GitHub (read-only)
```
`repo set` automatically runs `inspect`: Claude reads the repo's VS Code/Claude config, install scripts and git hooks over SSH (without executing them) and gives you a verdict. You only act on what it flags.

Then:
```
/isolated-repo-workspace vscode           # choose Restricted Mode
/isolated-repo-workspace claude           # decline repo MCP servers and hooks
```
Don't run `npm install` or build scripts until you've read them.

## Play 3: Public repo, just reading
```
/isolated-repo-workspace install          # risk "public", consider alpine
/isolated-repo-workspace repo set https://github.com/owner/repo.git
/isolated-repo-workspace vscode
```

## Play 4: Switch to another repo
- Both repos are normal risk: `repo change <new-url>` (the skill shows unpushed work first).
- Either one is high risk: `nuke`, then Play 2 with a fresh VM. Leftovers from the old repo (dependencies, caches, Claude history) must not leak into the new one.

## Play 5: Finished with the repo, keep the VM
```
/isolated-repo-workspace repo remove
```
Afterwards, delete the deploy key or revoke the token on GitHub (the skill reminds you).

## Play 6: Something looks off
```
/isolated-repo-workspace status
```
| Symptom | Action |
|---|---|
| The isolation check shows Mac files | `nuke` now, update OrbStack, recreate |
| Agent "forwarded" on a high-risk VM | `nuke` + `install` with high risk |
| VM is slow or the Mac fan spins | Cap CPU/RAM in OrbStack settings; check `top` in the VM |
| Unexpected outbound traffic or processes | Disconnect, `nuke`, revoke credentials |
| Disk filling | `df -h /`; clear caches or recreate |

## Play 7: Run factory tickets in the VM
After Play 1 or 2, once `inspect` is clean or its risks are accepted:
```
/isolated-repo-workspace factory          # copies factory into the VM, runs factory init
```
To draft tickets with Claude first:
```
/isolated-repo-workspace skills           # installs mattpocock/skills in the VM's Claude
```
In the VM, run `claude` in the repo, `/setup-matt-pocock-skills` once, then ask it to split a feature into `factory new` tickets.

Then work from a VM shell: `ssh <vm>@orb`, `cd <repo>`, `factory new "Title" "details"`, `factory start 1`. Tickets keep running after you disconnect. After a `git pull`, run `inspect` again before starting tickets: the mode refuses a stale verdict.

## Play 8: Teardown
```
/isolated-repo-workspace nuke
```
Then on GitHub, remove the deploy key or revoke the token. In VS Code, remove `<vm>@orb` from the recent remotes list. For high risk, also revoke the Claude session in your account settings if logout failed.

---

## Troubleshooting
| Problem | Fix |
|---|---|
| `--isolated` flag unknown | Update OrbStack |
| `ssh <vm>@orb` fails | `orb list`, then `orb start <vm>` |
| `ssh -T git@github.com` denied (normal risk) | Run `ssh-add -l` on the Mac; the VM must have been created with `--forward-ssh-agent` |
| Deploy key denied | Key not added on GitHub yet, or `~/.ssh/config` is missing the `IdentitiesOnly` block |
| VS Code server won't start on Alpine | `apk add libgcc libstdc++`; if it still fails, recreate on Debian |
| Claude install/search broken on Alpine | `apk add ripgrep`, `export USE_BUILTIN_RIPGREP=0` |
| Claude login URL won't complete | Open the URL in the Mac browser and paste the code back into the VM terminal |

## Golden rules
1. Never create a VM without `--isolated`.
2. Never copy personal files, `.env` files, cloud credentials or broad API keys into the VM.
3. Use one VM per high-risk repo.
4. Let `inspect` finish before VS Code, Claude or `npm install` touch the repo; rerun it after `git pull`.
5. When in doubt, `nuke`. VMs are cheap; leaked credentials aren't.
