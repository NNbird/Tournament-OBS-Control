# Tournament OBS Control · Lite

[简体中文](README.md) · [Full demo](examples/studio.json) · [Contributing](CONTRIBUTING.md)

A local desk for small tournament broadcasts. Edit a series score and up to four fixtures, preview the graphics, then send the confirmed program to four transparent OBS browser sources. The control panel is in Chinese.

![Seven maps revealed in veto order, with bans, picks and a decider](docs/demo/bp.gif)

**Live score** · ORBIT wins the first map. Only the left score changes.

![Score strip entrance and a single point update](docs/demo/score.gif)

| Fixture list | Post-match stats |
| :--- | :--- |
| ![Fixtures appear in order with the current match highlighted](docs/demo/schedule.gif) | ![Player rows appear in pairs with ratings highlighted](docs/demo/stats.gif) |

These previews use fictional teams. The purple backdrop appears only in the desk. OBS sources have transparent backgrounds.

Use **预览动画** to rehearse the current draft locally. After syncing, **重播到 OBS** replays only the selected browser source. Score and stat edits animate the changed values in place.

<details>
<summary>View the operator desk and editing panels</summary>

![Operator desk and map veto preview](docs/control.png)

![Fixture list with the current series highlighted](docs/schedule.png)

![Post-match player stats](docs/stats.png)

</details>

## Quick start

With Node.js 20 or newer installed, open a terminal in the project directory and run

```sh
node server.js
```

No package installation, account, or cloud service is required. Keep the process running on the same computer as OBS.

1. Visit [the control desk](http://127.0.0.1:4317/admin). All four sources start hidden.
2. Choose **预览动画** to try the built-in demo, or click **导入草稿** to import [basic fixtures](examples/schedule.json). Select a fixture to set the matchup on the score strip. Scores count maps won in a BO1, BO3 or BO5 series.
3. In OBS Studio, add a Browser Source with Local file off. Use a 1920 × 1080 viewport. Put the URLs in separate scenes if you want to alternate between them.
4. Choose **更新并显示** to publish all fixtures and show all sources. **隐藏输出** hides all four without publishing your edits. The preview buttons only change the operator view.
5. Choose **导出 JSON** before closing the terminal. Import the file on the next run. No previous program goes live automatically.

| Source | Default URL |
| --- | --- |
| Current series | [http://127.0.0.1:4317/obs/live-info](http://127.0.0.1:4317/obs/live-info) |
| Fixture list | [http://127.0.0.1:4317/obs/schedule1](http://127.0.0.1:4317/obs/schedule1) |
| Map veto | [http://127.0.0.1:4317/obs/bp](http://127.0.0.1:4317/obs/bp) |
| Post-match stats | [http://127.0.0.1:4317/obs/postmatch](http://127.0.0.1:4317/obs/postmatch) |

Import [the full demo](examples/studio.json) or click **新建赛程** to start with a blank draft. In **地图 BP**, edit the seven map names, swap map slots and record each team's bans and picks manually. The art is illustrative. Under **比分条**, choose local team logos (PNG, JPEG or WebP, up to 5 MB each). **赛后数据** accepts up to five players per team, with K/D/A, ADR and a manually entered rating. Sources without a veto board or players remain transparent. Rich fixtures export as version 2, while plain version 1 schedules are still supported.

## Operating notes

- Times are display labels. Blank times appear as 待定 (TBD). The desk never switches OBS scenes or starts streaming.
- A browser refresh discards local edits. Published data lives in memory until the process exits. **还原草稿** discards local edits and reloads the current program.
- A stale editor cannot overwrite another window's update. Export any edits you want to keep before reloading.
- The server listens only on 127.0.0.1. If port 4317 is busy, set the PORT environment variable and copy the updated links from the desk. Do not expose the desk to a public network.
- Run `node --test` for local tests. See [OBS setup](docs/obs.md) and [developer notes](docs/development.md) for details in Chinese.

This repository is public for inspection. No open-source license has been granted. Please contact the rights holder before redistributing code or assets.
