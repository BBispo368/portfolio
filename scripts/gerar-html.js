// Grava os textos em português direto no index.html, para o Google e outros robôs lerem a página sem JavaScript.
// Rode depois de mudar algo em js/ (textos, projetos, ferramentas, contatos):  node scripts/gerar-html.js
//
// Como funciona: executa o próprio js/main.js com uma página de mentira, que só anota o que ele escreveria,
// e copia o resultado para o index.html. Assim o HTML nunca usa regras diferentes das do site.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const escText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escText(s).replace(/"/g, "&quot;");

// Blocos que o main.js monta e que vão para o HTML
const IDS = ["photo", "models", "workIntro", "filters", "bento", "services", "steps", "tools", "aboutText", "stats", "faqList", "contactActions", "footerContact"];

// ───────── Página de mentira: cada elemento guarda o que recebe e ignora o resto
const elements = {};
function fakeElement() {
  return { dataset: {}, style: {}, children: [], href: "", content: "", innerHTML: "", textContent: "", addEventListener() {}, setAttribute() {}, remove() {} };
}
const window = { matchMedia: () => ({ matches: true }) };
const context = {
  window,
  document: {
    documentElement: { dataset: {} },
    addEventListener() {},
    querySelector: (s) => (elements[s] = elements[s] || fakeElement()),
    querySelectorAll: () => [],
  },
  location: { search: "", href: "https://bbispotech.com.br/" },
  localStorage: { getItem: () => null, setItem() {} },
  navigator: {},
  URL,
  URLSearchParams,
};
vm.createContext(context);
["config", "i18n", "projects", "projects.en", "tools", "main"].forEach((f) => vm.runInContext(read(`js/${f}.js`), context, { filename: `js/${f}.js` }));

// ───────── Escrita no index.html
let html = read("index.html");

// Troca o conteúdo da tag que começa em "start", contando as tags iguais de dentro para achar o fechamento certo
function setInner(start, inner) {
  const tag = /^<(\w+)/.exec(html.slice(start))[1];
  const from = html.indexOf(">", start) + 1;
  const re = new RegExp(`<(/?)${tag}\\b`, "g");
  re.lastIndex = from;
  let depth = 1;
  for (let m; (m = re.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (!depth) {
      html = html.slice(0, from) + inner + html.slice(m.index);
      return;
    }
  }
  throw new Error(`<${tag}> sem fechamento: ${html.slice(start, from)}`);
}

const texts = window.I18N.pt;
const get = (key) => {
  const v = key.split(".").reduce((o, k) => (o ? o[k] : undefined), texts);
  if (typeof v !== "string") throw new Error(`Texto não encontrado em js/i18n.js: ${key}`);
  return v;
};

// Blocos por id. Os espaços entre as tags saem para o arquivo não acumular linhas vazias
IDS.forEach((id) => {
  const start = html.search(new RegExp(`<\\w+[^>]*\\sid="${id}"`));
  if (start < 0) throw new Error(`id não encontrado no index.html: ${id}`);
  const el = elements[`#${id}`];
  const inner = el.innerHTML || escText(el.textContent);
  if (!inner) throw new Error(`O main.js não gerou nada para #${id}`);
  setInner(start, inner.replace(/\s*\n\s*/g, ""));
});

// Textos simples: <tag data-i18n="chave"> e aria-label de <tag data-i18n-aria="chave">
for (const m of [...html.matchAll(/<\w+[^>]*\sdata-i18n="([^"]+)"/g)].reverse()) setInner(m.index, escText(get(m[1])));
html = html.replace(/(<\w+[^>]*?)(?: aria-label="[^"]*")?( data-i18n-aria="([^"]+)")(?: aria-label="[^"]*")?/g, (_, before, attr, key) => `${before}${attr} aria-label="${escAttr(get(key))}"`);

fs.writeFileSync(path.join(root, "index.html"), html);
console.log("index.html atualizado com os textos em português.");
