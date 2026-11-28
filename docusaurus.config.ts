import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

const math = {
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeKatex],
};

const config: Config = {
  title: "kicey's blog",
  tagline: 'Practical notes about computer science, Linux, programming languages, virtualization, and systems engineering.',
  favicon: 'img/logo.svg',
  future: {
    v4: true,
  },
  url: 'https://github.kicey.site',
  baseUrl: '/',
  organizationName: 'Kicey',
  projectName: 'kicey.github.io',
  trailingSlash: true,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  presets: [
    [
      'classic',
      {
        docs: {
          ...math,
          sidebarPath: './sidebars.ts',
        },
        blog: {
          ...math,
          feedOptions: {type: null},
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],
  themeConfig: {
    navbar: {
      title: "kicey's blog",
      logo: {
        alt: "kicey's blog",
        src: 'img/logo.svg',
      },
      items: [
        {type: 'docSidebar', sidebarId: 'docsSidebar', label: 'Docs', position: 'left'},
        {to: '/blog/', label: 'Blog', position: 'left'},
      ],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
