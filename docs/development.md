# 开发说明

[首页](../README.md) · [示例 JSON](../examples/schedule.json) · [测试清单](../CONTRIBUTING.md)

## 数据流

```text
示例或本地文件 → 控制台草稿 → 预览
                         ↓ 更新并显示
                   内存中的当前节目
                         ↓ SSE
                  比分条 / 赛程表 / 地图 BP / 赛后数据
```

- `server.js` 用 Node.js 标准库提供页面、状态与事件流。启动时读取静态文件，修改前端代码后须重启进程。
- `web/schedule.js` 在浏览器和服务端复用同一套赛程校验规则，导出时仅保留允许的赛程字段。
- `web/app.js` 管理本页草稿、文件操作、提交回执和四类输出。`web/style.css` 区分控制台预览和真实来源。
- `test/` 包含赛程格式、状态更新、冲突、重启和事件流的回归测试。无需外部账号或数据库。

## 赛程文件 v1

UTF-8 JSON，控制台导入上限 2 MiB。最小示例可以另存为 `match.json`。

```json
{
  "version": 1,
  "event": "邀请赛 · 决赛",
  "selected": 0,
  "matches": [
    {"time":"待定","left":"云帆","right":"星港","bo":3,"a":1,"b":0}
  ]
}
```

| 字段 | 规则 |
| --- | --- |
| version | 文件版本，数字 1 |
| event | 非空，最多 36 个 UTF-16 代码单元 |
| selected | 从 0 起算的当前场次下标，必须存在 |
| matches | 1–4 场，按数组顺序显示 |
| time | 24 小时制 HH:mm 或字符串「待定」。控制台留空时自动转为「待定」 |
| left / right | 各最多 24 个 UTF-16 代码单元，去掉首尾空白后非空且不同 |
| bo | 数字 1、3、5 |
| a / b | 左右双方的系列赛胜场，整数，从 0 到 (bo + 1) / 2。双方不能同时达到胜场上限 |

导入只替换草稿，额外字段不保留。导出不含服务器版本号和显示开关。导出时不会自动备份到服务器。

## 扩展赛程文件 v2

[完整示例](../examples/studio.json)包含以下可选字段。使用扩展字段时，导出版本自动升级为 2。旧版控制台只接受版本 1。

- 每场 bp 数组包含七项，每项为 map 和 action。地图名最多 18 个 UTF-16 代码单元。动作可取 pending、left-ban、right-ban、left-pick、right-pick、decider。BO N 允许最多 7−N 张禁用、N−1 张选用、一张决胜，支持未完成的 BP。
- leftLogo / rightLogo 为内置示意标志或本地处理后的 PNG 数据网址。不会请求外部图片。
- leftStats / rightStats 各有 0–5 行，每行包含 name、k、d、a、adr、rating。缺失数值保存为 null。K、D、A 取 0–999 的整数，ADR 上限 999，Rating 上限 99。
- web/production.js 校验扩展字段，web/editor.js 管理编辑控件，web/graphics.js 渲染节目，web/motion.js 负责增量更新与入场动效，web/art.js 提供本地原创图形。

## 本地页面和状态

| 入口 | 行为 |
| --- | --- |
| GET / 或 /admin | 控制台 |
| GET /obs/live-info | 当前场比分条 |
| GET /obs/schedule1 | 所有场次与当前场高亮 |
| GET /obs/bp | 七张地图禁选，未设置时透明 |
| GET /obs/postmatch | 赛后选手统计，无选手时透明 |
| GET /state | 当前内存快照，含 event、matches、selected、visible 和 revision |
| GET /events | Server-Sent Events。连接时立即发一份快照，此后每次更新发送快照 |
| POST /replay | 同源传入 view（bp、score、schedule、stats）和 revision。仅向已连接页面发出一次 replay 事件，由指定来源执行。不会更新快照。隐藏或无可用内容时返回 422。 |
| POST /state | 控制台用同源 JSON 提交整份有效节目、可见性以及当前 revision。成功返回新快照 |

浏览器源用 SSE 接收实时更新。控制台每 1.2 秒用 ETag 复核快照，内容未变时返回 304，避免重复传输队徽。每次接受更新都分配新的 revision。版本不一致时返回 409 和最新快照，格式错误返回 400，超过 2 MiB的请求返回 413。隐藏时提交已发布的内容和关闭的显示开关，未发布的编辑不会被带出。时间字段不触发定时任务。

该接口仅用于本机控制台，不提供多用户账号和远程访问。默认端口 4317，可用 PORT 指定 1–65535 的空闲端口。
