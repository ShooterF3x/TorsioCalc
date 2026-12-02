# TorsioCalc — Calculateur de ressorts de porte sectionnelle

Application web statique (100 % côté client, sans serveur ni clé API) pour le dimensionnement, la vérification, le suivi d'usure et la conversion de ressorts hélicoïdaux de torsion pour portes sectionnelles (normes EN 13906-3 / EN 12604).

## Lancer en local sur votre PC

Un projet React/TypeScript (Vite) doit être compilé avant de s'afficher — ouvrir `index.html` directement par double-clic affiche une page vide.

```bash
npm install
npm run dev
```

Ouvrez ensuite **`http://localhost:3000`** dans votre navigateur.

### Générer la version autonome tout-en-un (`docs/index.html`)

```bash
npm run build
```

Cette commande génère automatiquement **`docs/index.html`** (un seul fichier HTML autonome avec CSS et JS intégrés) qui peut ensuite s'ouvrir par simple double-clic sur votre PC sans serveur, ou être poussé sur GitHub pour un déploiement via `/docs`.

## Publier sur GitHub Pages

### Méthode recommandée — GitHub Actions (automatique)
1. Poussez ce dépôt sur GitHub (vérifiez que le fichier `.github/workflows/deploy-pages.yml` est bien présent dans le dépôt).
2. Ouvrez **Settings → Pages**.
3. Dans **Build and deployment → Source**, choisissez **GitHub Actions** (et **non** *Deploy from a branch*).
4. Dans l'onglet **Actions**, cliquez sur **Déploiement sur GitHub Pages → Run workflow** (ou faites un commit sur `main`).
5. Le site est publié sur `https://<votre-identifiant>.github.io/<votre-depot>/`.

### Alternative sans GitHub Actions — Dossier `/docs`
1. Exécutez `npm install` puis `npm run build` sur votre PC pour créer `docs/index.html`.
2. Ajoutez et poussez `docs/index.html` et `docs/.nojekyll` sur GitHub.
3. Dans **Settings → Pages → Source**, sélectionnez **Deploy from a branch → `main` → `/docs`**.
