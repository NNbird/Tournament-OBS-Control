# Tournament OBS Control · Lite

[简体中文](README.md) · [Example fixtures](examples/schedule.json) · [Contributing](CONTRIBUTING.md)

A local desk for small tournament broadcasts. Edit a series score and up to four fixtures, preview the graphics, then send the confirmed program to two transparent OBS browser sources. The control panel is in Chinese.

![Operator desk and scoreboard preview](docs/control.png)

## Quick start

With Node.js 20 or newer installed, open a terminal in the project directory and run

```sh
node server.js
```

No package installation, account, or cloud service is required. Keep the process running on the same computer as OBS.

1. Visit [the control desk](http://127.0.0.1:4317/admin). Both outputs start hidden.
2. Click **导入草稿** (import draft) and choose [the example](examples/schedule.json), or edit the sample fixtures. The selected tab controls the score strip. Scores count maps won in a BO1, BO3 or BO5 series.
3. In OBS Studio, add a Browser Source with Local file off. Use a 1920 × 1080 viewport. Put the two URLs in separate scenes if you want to alternate between them.
4. Choose **更新并显示** to publish all fixtures and show both sources. **隐藏输出** hides both without publishing your edits. The preview buttons only change the operator view.
5. Choose **导出 JSON** before closing the terminal. Import the file on the next run. No previous program goes live automatically.

| Source | Default URL |
| --- | --- |
| Current series | [http://127.0.0.1:4317/obs/live-info](http://127.0.0.1:4317/obs/live-info) |
| Fixture list | [http://127.0.0.1:4317/obs/schedule1](http://127.0.0.1:4317/obs/schedule1) |

![Fixture list with the current series highlighted](docs/schedule.png)

## Operating notes

- Times are display labels. Blank times appear as 待定 (TBD). The desk never switches OBS scenes or starts streaming.
- A browser refresh discards local edits. Published data lives in memory until the process exits. **还原草稿** discards local edits and reloads the current program.
- A stale editor cannot overwrite another window's update. Export any edits you want to keep before reloading.
- The server listens only on 127.0.0.1. If port 4317 is busy, set the PORT environment variable and copy the updated links from the desk. Do not expose the desk to a public network.
- Run `node --test` for local tests. See [OBS setup](docs/obs.md) and [developer notes](docs/development.md) for details in Chinese.

Private preview. No open-source license has been granted. Please do not redistribute without permission.
