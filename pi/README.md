# Daily fetch on the Raspberry Pi

At 08:30 every weekday the Pi (`homepi`) fetches new £20 VUAG buys from Trading 212, adds them to
`data/purchases.csv` and pushes to `main`, which updates the website. If a run fails it tries again
every 5 minutes, up to 4 times in all, and the next run catches up on anything missed.

| On the Pi | What it is |
|---|---|
| `~/ellwsn` | Its own copy of this repository. Don't edit it there |
| `~/.ssh/ellwsn/t212.env` | Trading 212 API key and secret |
| `~/.ssh/ellwsn/id_ed25519` | Key that can push to this repository only |
| `~/.local/opt/node` | Node.js, from nodejs.org |

The keys are in `~/.ssh` because the Pi's other services are blocked from reading that folder.

Pull before you push from another computer, as the Pi adds a commit most weekdays.

## Everyday use (on the Pi)

- Next run: `systemctl --user list-timers ellwsn-daily-fetch.timer`
- Log: `journalctl _SYSTEMD_USER_UNIT=ellwsn-daily-fetch.service`
- Run it now: `systemctl --user start ellwsn-daily-fetch`
- Update the code: `git -C ~/ellwsn pull` (each run does this too)
- Pause it: `systemctl --user disable --now ellwsn-daily-fetch.timer`

## Setting it up again

1. Unpack the [Node.js](https://nodejs.org/en/download) Linux ARM64 build (20 or newer) in `~/.local/opt`,
   and link it: `ln -sfn node-v<version>-linux-arm64 ~/.local/opt/node`
2. Make a key, then add the `.pub` file on GitHub under **Settings → Deploy keys**, with write access:
   ```bash
   mkdir -p -m 700 ~/.ssh/ellwsn && ssh-keygen -t ed25519 -N '' -C 'homepi ellwsn' -f ~/.ssh/ellwsn/id_ed25519
   ```
3. Clone with that key:
   ```bash
   git clone -c core.sshCommand='ssh -i ~/.ssh/ellwsn/id_ed25519 -o IdentitiesOnly=yes' git@github.com:ElliottRW/ellwsn.com.git ~/ellwsn
   ```
4. On the Mac, send the Trading 212 key from the Keychain. It isn't shown:
   ```bash
   for k in key secret; do printf 'T212_API_%s=%s\n' "${(U)k}" "$(security find-generic-password -s ellwsn-t212 -a api-$k -w)"; done | ssh homepi 'umask 077; cat > ~/.ssh/ellwsn/t212.env'
   ```
5. Turn on the timer:
   ```bash
   cp ~/ellwsn/pi/systemd/* ~/.config/systemd/user/ && systemctl --user daemon-reload && systemctl --user enable --now ellwsn-daily-fetch.timer
   ```
