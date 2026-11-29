import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Translate, {translate} from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const title = translate({id: 'homepage.title', message: 'Home'});
  const tagline = translate({
    id: 'homepage.tagline',
    message: 'Practical notes about computer science, Linux, programming languages, virtualization, and systems engineering.',
  });

  return (
    <Layout title={title} description={tagline}>
      <main className="container margin-vert--lg">
        <Heading as="h1">{siteConfig.title}</Heading>
        <p>{tagline}</p>
        <ul>
          <li>
            <Link to="/docs/topics/"><Translate id="homepage.docs">Docs</Translate></Link>
          </li>
          <li>
            <Link to="/blog/"><Translate id="homepage.blog">Blog</Translate></Link>
          </li>
        </ul>
      </main>
    </Layout>
  );
}
