/*
 * Design card · 雪夜序曲 / Noël Nocturne
 * 物理：冰凉的玻璃、积雪松针、布质金缎、磨旧铜盒；转动、点灯。
 * 母语：收藏级音乐匣、唱片封套、箱体铭刻、分镜式烛光。
 * 主角：松枝上的一束光，从匣底沿缎带走到八芒树冠。
 * 情绪：冷静清透的雪夜，被小范围的暖光温柔地打开。
 * 反例：贴纸元素墙、通栏投影、荧光红绿、粒子堆出一个空心树。
 * 主张：愿每一个寒夜，都有光为你而来。
 * 规则：松墨作底、冰玉勾形、香槟金只点亮五金与文字；微型款识对大衬线；
 *       非对称封套；八芒光贯穿纽扣/树冠/铜铭；禁止圆角卡片与发光标题。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const base = new URL('./', import.meta.url);
const output = new URL('Noel-Nocturne.html', base);
const files = ['geometry.js', 'tree.js', 'plinth.js', 'atmosphere.js', 'engraving.js', 'shaders.js', 'renderer.js', 'fallback.js', 'chime.js', 'main.js'];
const read = (file) => readFile(new URL(file, base), 'utf8');
const scripts = [];
const exportsByFile = new Map();

// A deliberately narrow linker for this project: local, named ESM imports and named exports.
// Each file retains its own lexical scope. No parser/minifier package or eval is used at runtime.
for (const file of files) {
  const imports = [], ownExports = [];
  const script = (await read(`src/${file}`))
    .replace(/^import\s+\{([^\r\n{}]+)\}\s+from\s+['"]\.\/([^'"\r\n]+)['"];? *$/gm, (_, list, dependency) => {
      const available = exportsByFile.get(dependency);
      const names = list.split(',').map((name) => name.trim());
      if (!available || !names.every((name) => available.includes(name))) throw new Error(`Unresolved import in ${file}: ${list} from ${dependency}`);
      imports.push(`const {${names.join(',')}} = __modules[${JSON.stringify(dependency)}];`);
      return '';
    })
    .replace(/^export\s+((?:async )?(?:function|class|const|let)\s+([\w$]+))/gm, (_, declaration, name) => {
      ownExports.push(name); return declaration;
    });
  if (/^\s*(?:import|export)\s/m.test(script)) throw new Error(`Unsupported module declaration in ${file}`);
  exportsByFile.set(file, ownExports);
  scripts.push(`\n/* src/${file} */\n__modules[${JSON.stringify(file)}]=(()=>{\n${imports.join('\n')}\n${script.trim()}\nreturn {${ownExports.join(',')}};\n})();`);
}

const source = `(()=>{\n'use strict';\nconst __modules=Object.create(null);\n${scripts.join('\n')}\n})();`;
new Script(source, { filename: 'noel-inline.js' });
const css = await read('src/style.css');
if (/<\/style/i.test(css)) throw new Error('Unexpected closing style tag in CSS');
const cssTag = '<link rel="stylesheet" href="./src/style.css">';
const scriptTag = '<script type="module" src="./src/main.js"></script>';
const template = await read('index.html');
if (template.split(cssTag).length !== 2 || template.split(scriptTag).length !== 2) throw new Error('Development entry points changed');
if (template.indexOf(scriptTag) < template.indexOf('</main>')) throw new Error('The classic inline bundle must be placed after its DOM');
const csp = 'default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'';
const html = template
  .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`)
  .replace(cssTag, () => `<style>\n${css.trim()}\n</style>`)
  .replace(scriptTag, () => `<script>\n${source.replace(/<\/script/gi, '<\\/script')}\n</script>`);

const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
if (inline.length !== 1 || /<(?:script|img|audio|video|iframe)\b[^>]*\bsrc\s*=|<link\b[^>]*stylesheet/i.test(html)) throw new Error('Single-file invariants failed');
new Script(inline[0][1], { filename: 'Noel-Nocturne.html#script' });

if (process.argv.includes('--check')) {
  if ((await readFile(output, 'utf8')) !== html) throw new Error('Build is stale; run node build.mjs');
  console.log('Verified: reproducible, one valid inline script, no external asset tags.');
} else {
  await writeFile(output, html, 'utf8');
  console.log(`${fileURLToPath(output)} · ${Buffer.byteLength(html)} bytes · standalone`);
}
