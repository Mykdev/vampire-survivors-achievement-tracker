# Nightfall · Vampire Survivors achievement tracker

[Open the planner](https://mykdev.github.io/vampire-survivors-achievement-tracker/) · [Download the Windows package](https://github.com/Mykdev/vampire-survivors-achievement-tracker/archive/refs/heads/main.zip)

Plan a run around your remaining achievements. Nightfall includes 501 Steam goals, 227 characters, 162 evolution recipes and 81 Ode to Castlevania Adventure objectives. It starts with a blank manual checklist.

## Look up a Steam profile

1. Choose **Connect Steam** and paste your Steam Community profile or achievements URL. A custom URL name or SteamID64 also works.
2. Choose **Look up achievements**. Nightfall hides earned achievements and builds runs from the remaining goals.
3. After playing, use the refresh button next to your profile. The dashboard also checks for updates on reload.

Your Steam profile and Game details must be public. No installation, HTML import, sign-in or API key is required. **Continue manually** keeps a separate checklist. If a sync fails, your previous progress and active run stay available.

## Optional local version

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

Nightfall remembers your SteamID64, public display name, earned achievements, sync time, pins, checklists and run in browser storage. **Steam profile → Clear saved data** removes Nightfall data from that browser and origin.

On GitHub Pages, the dashboard posts the requested public ID to the [Nightfall lookup service](https://nightfall-steam-lookup.willedsmile9.chatgpt.site/health). It fetches the public Steam Community achievement page for app 1794680 and returns only progress and profile metadata. The service has no profile database, sends no Steam session cookies and marks its responses as non-cacheable. Hosting and Steam providers may process normal request metadata.

The optional local version reads Steam Community through the local Python server. Game icons come from Steam and the Vampire Survivors Wiki. Nightfall never writes to Steam or modifies your game.

## Development

Run `node test.cjs` and `node lookup/test.mjs` with Node 18 or newer. The deployed lookup runs separately from static GitHub Pages. Its Worker source is in `lookup/worker.mjs`. The test uses simulated Steam responses and requires no account. To preview the static build, run `python -m http.server 8080 --bind 127.0.0.1` in a clean checkout and open [the preview](http://127.0.0.1:8080/). GitHub Pages can serve the repository root directly from the main branch.

## References

- [Steam Community achievements](https://steamcommunity.com/stats/1794680/achievements/)
- [Character and starter reference](https://justgameguides.com/game/vampire-survivors/characters)
- [Evolution planner](https://justgameguides.com/game/vampire-survivors/evolutions)
- [Adventure reference](https://justgameguides.com/game/vampire-survivors/adventures/ode-to-castlevania)
- [Vampire Survivors Wiki](https://vampire.survivors.wiki/w/Weapons)
- [Castlevania route notes](https://en.seinanities.com/2026/12/vampire-survivors-ode-to-castlevania-guide-part-1.html)

Unofficial fan project. Game names and images belong to their respective rights holders. Cinzel is distributed under the SIL Open Font License in [Cinzel-LICENSE.txt](Cinzel-LICENSE.txt).
