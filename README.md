# caohaoxuan.com — 个人作品集站点

曹浩轩（泻火）的个人作品集网站：声音艺术、乐器设计与互动作品（Sound art, instrument design and interactive work）。
纯静态站点：原生 HTML / CSS / JavaScript，无框架、无打包；页面与字体由 `scripts/` 内的生成器预生成后提交。通过 GitHub Pages 部署，自定义域名为 <https://caohaoxuan.com>。

## 快速开始

```bash
bash scripts/start-https.sh          # HTTP 127.0.0.1:8888，支持音频 Range 请求
bash scripts/start-https.sh --https  # HTTPS 4443（证书缺失时自动生成）
bash scripts/start-https.sh --lan    # 允许同一局域网内的设备访问
```

推送到 `main` 后 GitHub Pages 自动重建；自定义域名由 `CNAME`（`caohaoxuan.com`）指定。

## 文档索引

- `程序编写说明.md` — 架构、命名空间与脚本加载机制
- `STYLEGUIDE.md` — 排版与视觉规范；§9 是文件结构的唯一维护处
- `PERFORMANCE.md` — 性能基线与实测方法
- `AGENTS.md` — 与 AI 协作的约束

## 目录速览（顶层已跟踪项）

- `index.html`（首页）、`works.html` / `works/`（作品）、`about.html` / `about/`（关于）、`changelog.html` / `changelog/`（变更记录）、`zh/`（中文页面）
- `data/`、`css/`、`js/`、`img/`、`audio/`、`video/` — 数据、样式、脚本与素材
- `scripts/` — 本地预览服务与页面/字体生成脚本
- `404.html`、`robots.txt`、`sitemap.xml`、`favicon.ico`、`CNAME` — 站点配置
- 完整文件树见 `STYLEGUIDE.md` §9

## 许可

`LICENSE` 区分两类内容：代码（`css/`、`js/`、`scripts/`）为 MIT 许可，并附加 Non-Commercial & Claude Exclusion Clause（见 LICENSE）；图像、音频、文字与整体视觉设计等作品内容保留所有权利，未经书面许可不得复制、转载、修改或用于商业用途。
