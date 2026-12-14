// A saída vai para pandora/web/nova (commitada): o cliente não precisa de Node. O Python serve em /nova com a credencial.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

// O CSS é um só para o programa inteiro. O que a entrada (main.jsx) carrega é de todos; qualquer outro arquivo de src/estilo
// é de uma tela e sai CERCADO: só vale dentro de quem tem a classe e-<arquivo>, que ferramentas/juntar_telas.py põe em cada
// endereço. Sem a cerca, em 01/12 a tela do projeto desmontou o Início e o painel (.pedido e .seg-pilula com o mesmo nome).
const COMUNS = new Set([...readFileSync(new URL('./src/main.jsx', import.meta.url), 'utf8').matchAll(/estilo\/([\w-]+)\.css/g)].map(m => m[1]));

function cercarCss() {
  return {
    name: 'pandora-cerca-css',
    enforce: 'pre',
    transform(css, id) {
      const m = /\/src\/estilo\/([\w-]+)\.css(?:$|\?)/.exec(id.replace(/\\/g, '/'));
      if (!m) return null;
      // o compactador de CSS, ao ver "backdrop-filter" seguido de "-webkit-backdrop-filter", ficava só com o segundo, que o
      // Chrome não entende: o vidro fosco sumia. Sem o prefixo na fonte, ele mesmo põe os dois na saída.
      css = css.replace(/-webkit-backdrop-filter\s*:[^;}]+;?/g, '');
      if (COMUNS.has(m[1])) return { code: css, map: null };
      // @keyframes não pode ficar dentro de @scope: vai para fora
      let fora = '', dentro = '', i = 0;
      const quadros = /@(?:-webkit-)?keyframes\s+[\w-]+\s*\{/g;
      for (let q; (q = quadros.exec(css));) {
        let j = quadros.lastIndex;
        for (let n = 1; n && j < css.length; j++) n += (css[j] === '{') - (css[j] === '}');
        dentro += css.slice(i, q.index);
        fora += css.slice(q.index, j) + '\n';
        i = quadros.lastIndex = j;
      }
      return { code: `${fora}@scope (.e-${m[1]}) {\n${dentro}${css.slice(i)}\n}\n`, map: null };
    },
  };
}

export default defineConfig({
  root: ROOT,
  plugins: [cercarCss(), react()],
  base: '/',
  define: {
    'import.meta.env.VITE_SO_NOVA': JSON.stringify(process.env.VITE_SO_NOVA ?? '1'),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
    fs: {
      allow: ['..'],
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
