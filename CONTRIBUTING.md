# 本地验证 / Local checks

Use fictional fixtures, run `node --test`, then try the editor and both sources in separate browser tabs.

1. 编辑一个队名。预览应立即变化，已输出的画面保持不变。
2. 确认更新。两个输出页应同时切换，刷新一个来源应恢复最后一次发布的画面。
3. 尝试让 BO3 双方同时达到两胜。应保留上一次有效的节目。
4. 复制控制台到第二个窗口，先编辑草稿，再从第一个窗口发布。第二个窗口应提示冲突。
5. 关闭输出后，两个来源应为透明。桌面端检查 1920 × 1080，控制台另检查窄屏。

Do not include tournament exports, player identifiers, private room links, credentials, third-party logos or unlicensed media. For a bug report, include your operating system, Node.js and browser versions, reproduction steps and a redacted screenshot using the built-in demo.

## Scope / 修改范围

Keep the desk usable offline with Node.js built-ins. For fixture changes, update `web/schedule.js`, [the sample](examples/schedule.json), [the format guide](docs/development.md) and the corresponding tests together. Describe any compatibility changes before changing a file version or browser-source path.

赛程导入只修改草稿。提交前请确认导出再导入可恢复编排，错误文件不会覆盖上一份草稿。测试使用本机临时端口。PR 检查和手动触发的工作流会在 Linux 上执行 Node.js 20 / 24 测试，不能代替实际 OBS 验收。

For sensitive reports, use [private reporting](SECURITY.md). The repository is a private preview. Coordinate contributions with the maintainer before sharing source or third-party materials.
