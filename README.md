# TorsioCalc — Calculateur de ressorts de porte sectionnelle

Application web statique (100 % côté client, sans serveur ni clé API) pour le dimensionnement, la vérification, le suivi d'usure et la conversion de ressorts hélicoïdaux de torsion pour portes sectionnelles (normes EN 13906-3 / EN 12604).

## Ouvrir immédiatement en local sur votre PC (sans installation)

Le dossier **`docs/index.html`** contient une version autonome entièrement précompilée (HTML + CSS + JS intégrés dans un seul fichier).
Double-cliquez simplement sur **`docs/index.html`** pour ouvrir TorsioCalc dans Chrome, Edge ou Firefox, même hors ligne.

## Publier sur GitHub Pages (2 méthodes au choix)

### Méthode la plus simple (recommandée) — Dossier `/docs`
1. Poussez ce dépôt sur GitHub.
2. Ouvrez **Settings → Pages**.
3. Dans **Build and deployment → Source**, choisissez **Deploy from a branch**.
4. Sélectionnez la branche **`main`** et le dossier **`/docs`**, puis cliquez sur **Save**.
5. Votre calculateur est en ligne sur `https://<votre-identifiant>.github.io/<votre-depot>/`.

### Méthode automatique — GitHub Actions
Dans **Settings → Pages → Source**, sélectionnez **GitHub Actions** : le workflow `.github/workflows/deploy-pages.yml` recompile et publie automatiquement à chaque push sur `main`.

## Développement local (Vite)

```bash
npm install
npm run dev
```

L'application est accessible sur `http://localhost:3000`. La commande `npm run build` met automatiquement à jour `dist/` et la version autonome `docs/index.html`.
