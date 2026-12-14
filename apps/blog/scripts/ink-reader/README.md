# 清墨预览存档

[旧版阅读器和首页翻牌小样](https://github.com/ftvision/ftvision.github.io/tree/e1208e12597c6184d6e715499edb3f770b8ceaf6/apps/blog/scripts/ink-reader)已归档。现行实现位于 [阅读器](../../components/essay/ink/) 和 [首页](../../components/home/)。

如需复现小样，在仓库根目录运行以下命令，将旧代码提取到临时目录。按存档内的 README 准备对应版本的静态导出。

```sh
preview=$(mktemp -d)
git archive e1208e1 apps/blog/scripts/ink-reader | tar -xf - -C "$preview"
cd "$preview/apps/blog/scripts/ink-reader"
```

本目录保留的忽略规则用于保护本地草稿和预览产物。
