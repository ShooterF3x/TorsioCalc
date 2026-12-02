import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  return {
    base: command === 'build' ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Generates a self-contained docs/index.html (inlined CSS + classic non-module JS)
      // that runs directly via file:// on any PC and on GitHub Pages (/docs branch mode).
      {
        name: 'generate-standalone-docs',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const assetsDir = path.resolve(distDir, 'assets');
          const distHtmlPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(distHtmlPath) || !fs.existsSync(assetsDir)) {
            return;
          }

          const assetFiles = fs.readdirSync(assetsDir);
          const jsFile = assetFiles.find((f) => f.endsWith('.js'));
          const cssFile = assetFiles.find((f) => f.endsWith('.css'));
          if (!jsFile) {
            return;
          }

          const jsCode = fs
            .readFileSync(path.resolve(assetsDir, jsFile), 'utf8')
            .replace(/<\/script/gi, '<\\/script');
          const cssCode = cssFile
            ? fs
                .readFileSync(path.resolve(assetsDir, cssFile), 'utf8')
                .replace(/<\/style/gi, '<\\/style')
            : '';

          let html = fs.readFileSync(distHtmlPath, 'utf8');
          // Remove external module script, stylesheet links, and unbuilt-notice script
          html = html.replace(/<script\s+type="module"[^>]*><\/script>\s*/gi, '');
          html = html.replace(/<script\s+id="unbuilt-notice">[\s\S]*?<\/script>\s*/gi, '');
          html = html.replace(/<link\s+rel="stylesheet"[^>]*href="[^"]*assets\/[^"]*\.css"[^>]*>\s*/gi, '');

          // Inline CSS in <head> using a callback so $-patterns in CSS are never interpreted
          if (cssCode) {
            html = html.replace('</head>', () => `  <style>\n${cssCode}\n  </style>\n  </head>`);
          }

          // Inline classic non-module script before </body> using a callback so $-patterns (e.g. "$&" in React) are never replaced with </body>
          html = html.replace(
            '</body>',
            () =>
              `  <script>\n(function(){\n${jsCode}\n})();\n  </script>\n  </body>`
          );

          const docsDir = path.resolve(__dirname, 'docs');
          fs.mkdirSync(docsDir, {recursive: true});
          fs.writeFileSync(path.resolve(docsDir, 'index.html'), html, 'utf8');
          fs.writeFileSync(path.resolve(docsDir, '.nojekyll'), '', 'utf8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
