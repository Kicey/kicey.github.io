import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

// Copy-tex registers a DOM listener as soon as it is loaded.
if (ExecutionEnvironment.canUseDOM) {
  require('katex/contrib/copy-tex');
}
