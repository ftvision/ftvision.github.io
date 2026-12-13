# 清墨文章预览

这是改版时的本地小样，生产构建不依赖本目录。文章小样从旧版 HTML 读取 `.essay-content` 和 `[data-reading-pass-content]`。当前站点已改用 `InkEssay`，复现文章小样时请使用下方的旧版导出。只看首页翻牌时可直接跳到「首页翻牌小样」。

`tokens.css` 是文章、目录和排版面板共用的样式来源。正文、主标题、章节、小节和可折叠标题按语言与字体取值。调整正文时请保持 `--essay-size`、`--essay-gap`、`--essay-width`、`--essay-step` 和 `--essay-tracking` 使用像素，`--essay-lead` 使用无单位行高。网页上按 A 调整的偏好只保存在本机，按语言、字型独立，点「恢复默认」即可读取最新 CSS。

[试调中文](http://127.0.0.1:4389/zh/essays/decision-game-zh/?type=open#赢得决策博弈) 会打开排版面板。Noto 宋随预览提供，其他中文字体取决于系统字体。章节字号控件调节它与正文字号的差值。

在本目录运行以下命令，用临时目录构建已验证的旧版导出，保留当前工作区的文件。已有该版本的依赖、字体和导出时，直接把 `BLOG_DIR` 设为其 `apps/blog` 绝对路径即可。`EXTRA_BLOG_DIR` 可从第二份本地内容目录补充缺少的 slug。

```sh
legacy=$(mktemp -d)
git -C "$(git rev-parse --show-toplevel)" archive 60098b29ed04ccb493536dc75504b2642394823f | tar -xf - -C "$legacy"
(
  cd "$legacy" &&
  pnpm install --frozen-lockfile --ignore-scripts &&
  pnpm --filter @blog/tokens build &&
  pnpm --filter @blog/blog build
)
export BLOG_DIR="$legacy/apps/blog"
node graphics.cjs
node build.cjs
python3 serve.py
```

本地地址为 [中文文章](http://127.0.0.1:4389/zh/essays/) 和 [英文文章](http://127.0.0.1:4389/essays/)。改动样式后重新运行 `node build.cjs` 并刷新页面。服务器与测试均支持 `INK_PORT`。预览服务器仅对文章路由停用旧导出中的 Next 数据预取，其他页面仍由原始导出提供。

`site/` 是仅供本机查看的增量预览，可能含有本地草稿，不能直接发布。此脚本不会改写生产导出或线上内容。

在本目录的另一终端将 `BLOG_DIR` 设为同一旧版导出的 `apps/blog` 绝对路径，然后运行以下检查。浏览器测试使用本机 Chrome，拦截外部请求。

```sh
node parity.cjs
node tokencheck.cjs
node typerule.cjs
node incoming.cjs
```

它们分别检查《产品十诫》三层内容一致性、全部非草稿文章的样式版本和偏好、大小屏及大字号的标题层级、从其他站内页面实际点击到文章的路径。

## 首页翻牌小样

这里使用当前工作区的首页导出。若上一步设置了 `BLOG_DIR`，请先运行 `unset BLOG_DIR`。在仓库根目录运行 `pnpm --filter @blog/blog build` 生成首页导出后，回到本目录运行下方脚本，并用 `python3 serve.py` 启动预览。

运行 `node flap.cjs` 生成 [麻球版](http://127.0.0.1:4389/flap/) 和 [定时版](http://127.0.0.1:4389/flap/?mode=clock)。前者由第一次落爪触发，后者保留首页的原始开场。两版都使用最新两期已发布的中文文摘，以刊内话题作英文短题，栏目标题与每期均可点击。悬停时出现的小翻牌按钮也可以手动切换。系统开启减少动态效果时，只保留手动切换。

启动预览服务后可用 `node flap-check.cjs` 验证触发时机、文字布局、链接、键盘与触屏。生成器读取已有的首页导出和组件源文件。如在独立预览包中运行，请把 `HOME_DIR` 设为包内 `source/home` 的绝对路径。

[翻牌动作对照](http://127.0.0.1:4389/flap/?study=1) 在两行链接下面加一排仅用于试播的按钮。点「逐字」「连翻」「滚筒」「整行」「波纹」立即翻到另一面，弧形箭头再翻一次，½× 可在播放中切换半速。对照页只自动翻一次。刷新会让麻球用选中的动作开场。删去地址里的 `study=1` 即可在原排版下观察当前动作，也会恢复定时轮换。

`style` 依次对应 `split`、`cascade`、`drum`、`fold`、`ripple`，`slow=1` 开启半速。麻球版、定时版和对照页均默认使用[常速滚筒](http://127.0.0.1:4389/flap/)，可另看[半速滚筒](http://127.0.0.1:4389/flap/?slow=1)。没有写入首页或阅读偏好。
