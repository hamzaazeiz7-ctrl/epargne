# SGC Épargne Pilotée

Application d'épargne personnelle (usage privé) : affectation mensuelle, objectifs, projections, alertes, analyses, exports Excel / Word / PDF / CSV, synchronisation PC ↔ téléphone chiffrée.

## Publier sur GitHub (pas à pas)

1. Sur github.com : **New repository** → nom `epargne` → **Public** (le dépôt du *code* ne contient aucune donnée) → Create.
2. **Add file → Upload files** : glissez **tout le contenu** du dossier dézippé (y compris `.nojekyll`, `icons`, `logos`), puis **Commit changes**.
3. **Settings → Pages** → *Deploy from a branch* → branche `main`, dossier `/ (root)` → Save. Après 1 à 2 minutes : `https://VOTRE-COMPTE.github.io/epargne/`.
4. Ouvrez le lien, **Nouvel espace**, choisissez un mot de passe d'au moins 8 caractères (ne l'oubliez pas : il n'est jamais enregistré).
5. Sur téléphone : ouvrez le lien → menu du navigateur → *Ajouter à l'écran d'accueil*.

## Synchroniser PC et téléphone (facultatif)

1. Créez un second dépôt **privé** `donnees-epargne` (distinct du site).
2. GitHub → Settings → Developer settings → **Fine-grained tokens** → accès à ce seul dépôt, **Contents : Read and write**.
3. App → Plus → Synchronisation : saisissez compte, dépôt, jeton → Enregistrer.
4. **Code de liaison** : à coller sur le téléphone (onglet *Rejoindre*), puis à supprimer de vos messageries (il contient jeton + mot de passe).

## Mot de passe et synchronisation

- **Plus de mot de passe à chaque actualisation** : cochez « Mémoriser sur cet appareil (30 jours) » sur l'écran de déverrouillage (ou Plus → Paramètres). Le mot de passe est alors gardé chiffré par une clé non exportable du navigateur. Le bouton « Verrouiller » le fait oublier. À réserver à vos appareils personnels protégés par un code.
- **PC et téléphone différents** : Plus → Synchronisation → « Comparer avec GitHub » montre les mois/objectifs de chaque côté et permet de garder l'un ou l'autre. Une copie de sécurité locale est faite avant.

## Sécurité

- Données stockées dans IndexedDB (quota large, propre à l'app) et chiffrées sur l'appareil (AES-GCM, clé PBKDF2 200 000 itérations) et chiffrées avant envoi sur GitHub.
- Verrouillage automatique (5 min, ou onglet masqué), délai après mots de passe erronés, mode discret.
- Aucune donnée ni jeton dans le code ; politique CSP stricte ; aucune dépendance externe.
- Limites : mot de passe oublié = données irrécupérables (gardez une sauvegarde JSON) ; un appareil déjà compromis n'est pas protégé.

## Reprendre vos anciennes données

À la création de l'espace : « Reprendre une ancienne sauvegarde » (JSON V1 à V3). Historique Excel/CSV : Plus → Données → Importer (modèle fourni dans `modeles-excel/`).

## Logos

Les logos de `logos/` sont des **remplaçants** (monogramme SG). Remplacez-les par vos vrais fichiers en gardant les mêmes noms : changez l'extension `.svg` en `.png` dans la fonction `logo()` de `core.js`, ou fournissez-moi les PNG et je le fais.

## Mise à jour

Après toute modification, incrémentez `CACHE` dans `sw.js` pour que les appareils rechargent la nouvelle version.

Limites : pas de graphiques Excel natifs (graphiques insérés dans Word/PDF), pas de notifications push.
