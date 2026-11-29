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
  favicon: 'img/logo.svg',
  future: {
    v4: true,
  },
  url: 'https://github.kicey.site',
  baseUrl: '/',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh-Hans'],
  },
  organizationName: 'Kicey',
  projectName: 'kicey.github.io',
  trailingSlash: true,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  headTags: [
    {
      tagName: 'meta',
      attributes: {
        name: 'google-site-verification',
        content: 'DaC7Ld_kS4qO1e4AxtoweuGG-EHZ7dTyKh2B-aPQokc',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'google-site-verification',
        content: '_lG_6xZimsGUHMTnj61DvyVq53ArF1ywp2ASlvGrgO4',
      },
    },
  ],
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  clientModules: ['./src/clientModules/copyTex.js'],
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
          blogSidebarCount: 'ALL',
          blogSidebarTitle: 'All posts',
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
        {to: '/blog/', label: 'Blog', position: 'left'},
        {type: 'docSidebar', sidebarId: 'docsSidebar', label: 'Docs', position: 'left'},
        {type: 'localeDropdown', position: 'right'},
      ],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
