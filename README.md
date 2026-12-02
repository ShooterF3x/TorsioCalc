# TorsioCalc — Calculateur de ressorts de porte sectionnelle

Application web statique (100 % côté client, sans serveur ni clé API) pour le dimensionnement, la vérification et la conversion de ressorts hélicoïdaux de torsion pour portes sectionnelles (normes EN 13906-3 / EN 12604, catalogue de tambours GTP Web / Flexiforce `TCN`, `TLV`, `TPV`).

## Développement local

```bash
npm install
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

## Publication sur GitHub et GitHub Pages

Ce dépôt est préconfiguré pour **GitHub Pages** (`base: './'` dans `vite.config.ts` et workflow automatique `.github/workflows/deploy-pages.yml`).

1. Créez un dépôt vide sur GitHub (par exemple `torsiocalc`).
2. Poussez les fichiers sur la branche `main` :
   ```bash
   git init
   git add .
   git commit -m "Initial commit — TorsioCalc"
   git branch -M main
   git remote add origin https://github.com/<votre-identifiant>/<votre-depot>.git
   git push -u origin main
   ```
3. Dans votre dépôt GitHub, ouvrez **Settings → Pages**.
4. Dans **Build and deployment → Source**, sélectionnez **GitHub Actions**.
5. Le workflow **Déploiement sur GitHub Pages** compile automatiquement `dist/` et publie le site sur `https://<votre-identifiant>.github.io/<votre-depot>/`.
