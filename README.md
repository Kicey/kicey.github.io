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

`npm run typecheck` checks the TypeScript config and pages. `npm run build`
generates and checks the static site in `build/`, and `npm run serve` previews
that output locally. The GitHub Pages workflow runs the checks and publishes
`build/` from `main`.

## Writing

- Put dated posts in `blog/` (`blog/zh/` for Chinese posts). Add a `date` in
  front matter and use `{/* truncate */}` to end the blog-list excerpt.
- Put other notes in `docs/`. Keep images near the Markdown that refers to them
  and use relative links. The sidebar is generated from `docs/` by `sidebars.ts`.
  Site-wide images go in `static/img/`.
- Write inline LaTeX as `$...$` and put display equations between `$$`
  delimiters on their own lines. Docusaurus renders both with KaTeX at build
  time.
