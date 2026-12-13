// Static, opt-in study. Reuse the real profile, drawings and navigation.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const blog = path.resolve(process.env.BLOG_DIR || path.join(__dirname, '../..'));
const home = path.resolve(process.env.HOME_DIR || path.join(blog, 'components/home'));
const local = createRequire(path.join(blog, 'package.json'));
const { JSDOM } = local('jsdom');
const matter = local('gray-matter');
const esbuild = local('../../node_modules/.pnpm/node_modules/esbuild');
const read = (file) => fs.readFileSync(file, 'utf8');
const out = path.join(__dirname, 'site/flap');
fs.mkdirSync(out, { recursive: true });
const save = (file, data) => fs.writeFileSync(path.join(out, file), data);
const dom = new JSDOM(read(path.join(blog, 'out/index.html')));
const profile = dom.window.document.querySelector('.personal-home');
const digest = [
  ['017', 'Clang & text editors'],
  ['016', 'DALL·E & Rust'],
].map(([issue, topics]) => {
  const slug = 'digest-' + issue;
  const { data } = matter(read(path.join(blog, 'content/periodics', slug + '.mdx')));
  const href = '/zh/periodics/' + slug + '/';
  if (
    data.draft ||
    data.type !== 'digest' ||
    !fs.existsSync(path.join(blog, 'out', href, 'index.html'))
  )
    throw new Error('Missing published digest: ' + issue);
  const published = new Date(data.date);
  return {
    title: issue + ' · ' + topics,
    label: data.title + ' · ' + topics + ' (Chinese)',
    href,
    date: published.toISOString().slice(0, 10),
    when: published.toLocaleDateString('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
  };
});
const bundle = esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'flap.js')],
  alias: { '@home': home },
  bundle: true,
  format: 'iife',
  target: 'es2021',
  tsconfigRaw: { compilerOptions: { alwaysStrict: true } },
  write: false,
  minify: true,
  define: { __ISSUES__: JSON.stringify(digest) },
});
save('flap.js', bundle.outputFiles[0].contents);
save('flap.css', read(path.join(home, 'home.css')) + '\n' + read(path.join(__dirname, 'flap.css')));
save(
  'index.html',
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Feitong Yang · Series &amp; Digest</title><link rel="icon" href="data:,"><link rel="stylesheet" href="./flap.css"></head><body>' +
    profile.outerHTML +
    '<script src="./flap.js"></script></body></html>',
);
dom.window.close();
