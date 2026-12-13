# Surge-Modules

自用的 Surge 模块存放处。

## JDPure 二改版（保留京东首页分类）

- 原版：[Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 的 `JDPure.sgmodule`（京东去广告与界面精简 v20，脚本 `JD/JDPure.v20.js`，2026-12-13 同步上游），作者 Hey-sayiwanna。
- 二改内容：原版处理京东首页时会把首页分类图标排整排删掉（楼层类型 `dynamicIcon`、`kingkong`、`categoryTab`、`category`），首页只剩搜索框和商品流，过于干净。本二改版只改了这一处——把这四种楼层从删除名单里去掉，**京东首页保留分类图标排**；其余净化逻辑（去广告、浮层、角标、我的页精简等）与原版完全一致。
- 改动位置：`JDPure.keepcat.js` 中 `welcomeHome` 函数的楼层过滤名单（原版 `JD/JDPure.v20.js` 第 491 行）。

### 文件

- `JDPure.keepcat.js`：二改后的脚本（由模块自动加载，不要单独导入）
- `JDPure-keepcat.sgmodule`：二改版模块，脚本地址已指向本仓库

### 使用

在 Surge 里通过 URL 安装模块：

```
https://raw.githubusercontent.com/Bi8Boi/Surge-Modules/main/JDPure-keepcat.sgmodule
```

模块内三个开关（顶栏保留特价 / 顶栏保留新品 / 我的保留钱包）与原版相同，也可在京东「我的 → 设置 → 去广告设置」里改。

> 注意：请勿与原版 JDPure 模块同时启用，避免重复处理。

## JDPure 二改版 · Loon 版（保留京东首页分类）

- 来源：[Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 官方 Loon 插件 `JDPure.plugin`（v20，2026-12-13 同步上游）；去直播部分（直播讲解浮窗隐藏、直播详情接口拦截、直播拉流域名拦截）来自 [aoomee/Loon-Adblock](https://github.com/aoomee/Loon-Adblock) 的 `JDPure.lpx`，原样保留。
- 二改内容与 Surge 版相同：首页楼层删除名单去掉 `dynamicIcon`、`kingkong`、`categoryTab`、`category`，保留首页分类图标排；aoomee 版的去直播（直播讲解隐藏、直播拉流拦截）原样保留。
- 文件：`JDPure.loon.keepcat.js`（二改脚本）、`JDPure-keepcat.lpx`（插件，脚本地址已指向本仓库）。

一键导入 Loon：

```
https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBi8Boi%2FSurge-Modules%2Fmain%2FJDPure-keepcat.lpx
```
