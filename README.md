# 个人笔记

![Avatar](./static/img/avator.png)

This site uses [Docusaurus](https://docusaurus.io/).

## Local preview

Use [Node.js 24](https://nodejs.org/). `npm ci` installs the dependencies in
`package-lock.json`. `npm start` starts the development server at
<http://localhost:3000/> and reloads when you edit content.

```bash
npm ci
npm start
```

Use `npm start -- --locale zh-Hans` to preview the Simplified Chinese site.
The production build generates both locales: English at `/` and Simplified
Chinese at `/zh-Hans/`.

`npm run typecheck` checks the TypeScript config and pages. `npm run build`
generates and checks the static site in `build/`, and `npm run serve` previews
that output locally. The GitHub Pages workflow runs the checks and publishes
`build/` from `main`.

## Writing

- Put dated posts in `blog/`. Add a `date` in
  front matter and use `{/* truncate */}` to end the blog-list excerpt.
- Put Simplified Chinese translations in
  `i18n/zh-Hans/docusaurus-plugin-content-blog/`. Match the original post's
  relative filename, date, and any explicit `slug` so the language switcher
  links to the same post. When no translation exists, the original appears in
  the Chinese locale.
- Put other notes in `docs/`. The sidebar is generated from `docs/` by `sidebars.ts`.
- Keep a post or doc's assets in a sibling `<filename>.assets/` folder. For
  example, `my-post.md` can link to `./my-post.assets/diagram.svg`. A translation
  can reuse the original with `@site/blog/my-post.assets/diagram.svg` (or the
  equivalent path under `@site/docs/`). Keep site-wide images in `static/img/`.
- Write inline LaTeX as `$...$` and put display equations between `$$`
  delimiters on their own lines. Docusaurus renders both with KaTeX at build
  time. Select and copy a rendered equation to get its LaTeX source when
  pasting as plain text.
