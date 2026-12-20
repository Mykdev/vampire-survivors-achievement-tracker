# Nightfall · Vampire Survivors achievement tracker

[Open the planner](https://mykdev.github.io/vampire-survivors-achievement-tracker/) · [Download the Windows package](https://github.com/Mykdev/vampire-survivors-achievement-tracker/archive/refs/heads/main.zip)

Plan a run around your remaining achievements. Nightfall includes 501 Steam goals, 227 characters, 162 evolution recipes and 81 Ode to Castlevania Adventure objectives. It starts with a blank manual checklist.

## Look up a Steam profile

1. Choose **Connect Steam** and paste your Steam Community profile or achievements URL. A custom URL name or SteamID64 also works.
2. Choose **Look up achievements**. Nightfall hides earned achievements and builds runs from the remaining goals.
3. After playing, use the refresh button next to your profile. The dashboard also checks for updates on reload. Successful lookups can be reused for up to 30 seconds. If you hit a limit, the refresh button shows when you can try again.

Your Steam profile and Game details must be public. No installation, HTML import, sign-in or API key is required. **Continue manually** keeps a separate checklist. If a sync fails, your previous progress and active run stay available.

## Optional local version

Extract the ZIP and double-click **Start Nightfall.cmd** on Windows. On other platforms, run `python3 tracker.py` from the extracted folder. The launcher requires Python 3.10 or newer and uses only the standard library.

Open [Nightfall locally](http://127.0.0.1:17946/) and choose **Connect Steam**. Enter a public profile link, custom URL name or SteamID64. Game details must be public. Refresh after a run to check your achievements. Close the server window to stop the local app.

## Plan a run

- **Suggested runs** combines unfinished goals by character, stage, starter, equipment and settings. Match your weapon limit and seals to the game.
- **Still to pick** shows all missing weapons, passives and cards. Map items, boss drops, gifts and items that need another weapon are labeled separately. Select an item to add it. Click an equipped slot to edit its level.
- **Compare new items** ranks unequipped choices. Undo reverses the latest build change.
- **Achievements** filters by character, weapon, map or special conditions. Select a goal to see a path through its prerequisites and the other goals it helps unlock. **Load prerequisite run** takes you to a playable step. Choose **Local checks** to revisit a check.
- **Evolutions** lists ingredients and level requirements. Record an evolution when you actually receive it.
- **Adventure** tracks the 81 separate Ode to Castlevania objectives. Steam only reports the final achievement.

### How the planner works

Each achievement is a node. Unlock rewards connect it to goals that require that character, stage, relic or item. Some requirements allow several alternatives, such as a starter, a map pickup or an unlocked level-up item. Progress marks nodes complete. The graph is shared by every profile.

The planner generates eligible setups, checks recipe ingredients and reserves inventory space. It compares several ways to pack compatible goals, ranks them by immediate targets and uses progress toward later unlocks to break ties. Cumulative counters and partial checklists appear separately. The ranking is a heuristic and cannot guarantee a minimum number of runs. It assumes the catalog's DLC is available. Purchases, drops and in-game conditions still matter.

Suggestions depend on the bundled catalog and your entries. The tracker cannot see your live game, secret unlocks, partial counters or random offers. New achievements and changes to Steam's page format may require an update.

## Privacy

Nightfall remembers your SteamID64, public display name, earned achievements, sync time, pins, checklists and run in browser storage. **Steam profile → Clear saved data** removes Nightfall data from that browser and origin.

On GitHub Pages, the dashboard posts the requested public ID to the [Nightfall lookup service](https://nightfall-steam-lookup.willedsmile9.chatgpt.site/health). It fetches the public Steam Community achievement page for app 1794680 and returns only progress and profile metadata. Steam profiles are never written to the rate-limit database. Public results may be reused in memory or at the edge for up to 30 seconds. The service sends no Steam login cookies and uses no-store on responses to the browser. Hosting and Steam providers may process normal request metadata.

The optional local version reads Steam Community through the local Python server. The hosted site loads game sprites and stage images from the Vampire Survivors Wiki and achievement icons from Steam. These image providers receive the IP address and requested image path. Nightfall never writes to Steam or modifies your game.

## Lookup limits

The public service accepts up to 10 valid profile lookups per IP address and 120 total per UTC minute, including cache hits. Shared networks share the IP allowance. Additional lookups receive HTTP 429 with a Retry-After delay. These limits apply to the hosted lookup endpoint. They do not block page views, manual tracking or the optional local launcher.

A shared D1 database stores a counter, the minute and a keyed client identifier that changes each minute. It never receives raw IP addresses, Steam IDs or achievement data. A new minute's first quota check removes previous counters. The service stops before contacting Steam if the counter store is unavailable.

## Development

Run `node test.cjs` and `node lookup/test.mjs` with Node 20+ and Python 3 with SQLite 3.35+ for the in-memory database tests. The deployed lookup runs separately from static GitHub Pages. Its Worker source is in `lookup/worker.mjs`. Apply the migration in `lookup/drizzle/` to the Worker’s D1 binding `DB` and set a private random Worker secret named `NIGHTFALL_RATE_KEY`. Keep it out of source control. The tests use synthetic IPs and simulated Steam responses. To preview the static build, run `python -m http.server 8080 --bind 127.0.0.1` in a clean checkout and open [the preview](http://127.0.0.1:8080/). GitHub Pages can serve the repository root directly from the main branch.

## Project notice

Nightfall is an unofficial fan guide independent of poncle, Valve and the DLC rights holders. Results are estimates and may change with new game versions. The [disclaimer and privacy notice](https://mykdev.github.io/vampire-survivors-achievement-tracker/#disclaimer) explains data handling, clearing saved progress and reporting rights concerns. Opening the site loads your browser’s saved progress. Only the lookup and refresh controls request Steam data.

For corrections and removal requests, use [project issues](https://github.com/Mykdev/vampire-survivors-achievement-tracker/issues). Reports are public. Do not include personal details, credentials or account identifiers.

## References

- [Steam Community achievements](https://steamcommunity.com/stats/1794680/achievements/)
- [Character and starter reference](https://justgameguides.com/game/vampire-survivors/characters)
- [Evolution planner](https://justgameguides.com/game/vampire-survivors/evolutions)
- [Adventure reference](https://justgameguides.com/game/vampire-survivors/adventures/ode-to-castlevania)
- [Vampire Survivors Wiki](https://vampire.survivors.wiki/w/Weapons)
- [Castlevania route notes](https://en.seinanities.com/2026/12/vampire-survivors-ode-to-castlevania-guide-part-1.html)

Unofficial fan project. Game names and images belong to their respective rights holders. Cinzel is distributed under the SIL Open Font License in [Cinzel-LICENSE.txt](Cinzel-LICENSE.txt).
