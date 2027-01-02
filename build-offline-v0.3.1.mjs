// Bundle only the public examples and the checked-in browser assets.
import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = (file, type) => 'data:' + type + ';base64,' + readFileSync(new URL('docs/v0.3.1/' + file, import.meta.url)).toString('base64');
const samples = {
  zh: JSON.parse(read('docs/v0.3.1/examples/family.json')),
  en: JSON.parse(read('docs/v0.3.1/examples/family.en.json')),
  branches: JSON.parse(read('docs/v0.3.1/examples/family.branches.json'))
};
const modules = ['model','copy','card','app'].map(name => read('docs/v0.3.1/' + name + '.mjs')
  .replace(/^import .*;$/gm, '').replace(/^export /gm, '')).join('\n');
const code = ('window.bloomSamples = ' + JSON.stringify(samples) + ';\n' + modules).replace(/<\/script/gi, '<\\/script');
const html = read('docs/v0.3.1/index.html')
  .replace('<link rel="stylesheet" href="styles.css">', () => '<style>' + read('docs/v0.3.1/styles.css') + '</style>')
  .replace(/src="(vendor[^"]+\.js)"/g, (_,file) => 'src="' + data(file, 'text/javascript') + '"')
  .replace(/<!-- app-loader -->[\s\S]+?<!-- \/app-loader -->/, () => '<script type="module">' + code + '</script>')
  .replace(/(?:flower|lotus|plum)\.svg/g, file => data(file,'image/svg+xml'))
  .replace(/(?:meadow|plum-bg|lotus-bg)\.jpg/g, file => data(file,'image/jpeg'));
const notices = ['LICENSE','docs/v0.3.1/vendor/d3-7.9.2/LICENSE','docs/v0.3.1/vendor/pinyin-pro-3.29.5/LICENSE'].map(read).join('\n');
writeFileSync(new URL('docs/亲缘开花-v0.3.1.html', import.meta.url), html + '\n<!--\n' + notices + '\n-->\n');
