# Nightfall · Vampire Survivors achievement tracker

[Open the planner](https://mykdev.github.io/vampire-survivors-achievement-tracker/) · [Download the Windows package](https://github.com/Mykdev/vampire-survivors-achievement-tracker/archive/refs/heads/main.zip)

Plan a run around your remaining achievements. Nightfall includes 501 Steam goals, 227 characters, 162 evolution recipes and 81 Ode to Castlevania Adventure objectives. It starts with a blank manual checklist.

## Use the website

1. Open **Import Steam** and enter your Steam custom URL name, SteamID64 or profile link. A display name alone can match several people.
2. Click **Open Steam achievements**. On your personal Vampire Survivors achievements page, press **Ctrl+S** or **⌘S** and choose **Webpage, HTML Only**. Keep the saved page private.
3. Return to the planner and choose that HTML file. Nightfall reads the embedded progress locally. Completed achievements are hidden by default. Import a fresh file after a run to refresh progress.

The website works without a Steam account. Select **Continue manually** to track achievements yourself. If a browser removes embedded data from a saved page, try HTML Only in a desktop browser or use the local launcher.

## Direct Steam sync

Extract the ZIP and double-click **Start Nightfall.cmd** on Windows. On other platforms, run `python3 tracker.py` from the extracted folder. The launcher requires Python 3.10 or newer and uses only the standard library.

Open [Nightfall locally](http://127.0.0.1:17946/) and choose **Connect Steam**. Enter a public profile link, custom URL name or SteamID64. Game details must be public. Refresh after a run to check your achievements. Close the server window to stop the local app.

## Plan a run

- **Suggested runs** builds a fresh list from unfinished achievement requirements. Each card shows the character, stage, weapon levels, passives and settings. Check the starter against your skin and mirror weapon limits and seals in the game.
- **Compare level-up choices** ranks the options you enter. Selecting an offer advances your level. Use the build slots to add pickups or fix an item level. Undo reverses the latest change.
- **Achievements** filters by character, weapon, map or special conditions. Select a goal to see a path through its prerequisites and the other goals it helps unlock. **Load prerequisite run** takes you to a playable step. Choose **Local checks** to revisit a check.
- **Evolutions** lists ingredients and level requirements. Record an evolution when you actually receive it.
- **Adventure** tracks the 81 separate Ode to Castlevania objectives. Steam only reports the final achievement.

### How the planner works

Each achievement is a node. Unlock rewards connect it to goals that require that character, stage, relic or item. Some requirements allow several alternatives, such as a starter, a map pickup or an unlocked level-up item. Progress marks nodes complete. The graph is shared by every profile.

The planner generates eligible setups, checks recipe ingredients and reserves inventory space. It compares several ways to pack compatible goals, ranks them by immediate targets and uses progress toward later unlocks to break ties. Cumulative counters and partial checklists appear separately. The ranking is a heuristic and cannot guarantee a minimum number of runs. It assumes the catalog's DLC is available. Purchases, drops and in-game conditions still matter.

Suggestions depend on the bundled catalog and your entries. The tracker cannot see your live game, secret unlocks, partial counters or random offers. New achievements and changes to Steam's page format may require an update.

## Privacy

Nightfall starts without a Steam profile. It never asks for a password or API key. The website reads the selected HTML file as text and keeps only the profile ID, display name, achievement progress and import time. It does not upload the file. Browser storage also holds your pins, checklists and run. The hosted site and local launcher have separate storage. **Steam profile → Clear saved data** removes Nightfall data from the current site in this browser.

Opening a profile sends its ID to Steam. Local sync reads Steam Community through the loopback server. The app loads game icons from Steam and the Vampire Survivors Wiki, so those providers may receive normal image requests. The local launcher caches wiki icons in `.art`. Nightfall has no analytics and never writes to the game or your Steam account.

## Development

Run `node test.cjs` with Node 18 or newer. To preview the static build, run `python -m http.server 8080 --bind 127.0.0.1` in a clean checkout and open [the preview](http://127.0.0.1:8080/). GitHub Pages can serve the repository root directly from the main branch.

## References

- [Steam Community achievements](https://steamcommunity.com/stats/1794680/achievements/)
- [Character and starter reference](https://justgameguides.com/game/vampire-survivors/characters)
- [Evolution planner](https://justgameguides.com/game/vampire-survivors/evolutions)
- [Adventure reference](https://justgameguides.com/game/vampire-survivors/adventures/ode-to-castlevania)
- [Vampire Survivors Wiki](https://vampire.survivors.wiki/w/Weapons)
- [Castlevania route notes](https://en.seinanities.com/2026/12/vampire-survivors-ode-to-castlevania-guide-part-1.html)

Unofficial fan project. Game names and images belong to their respective rights holders. Cinzel is distributed under the SIL Open Font License in [Cinzel-LICENSE.txt](Cinzel-LICENSE.txt).
