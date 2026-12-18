# TP Node.js — API REST de publications

**Plume** permet de lire, créer, modifier et supprimer des posts depuis une page web. Le serveur utilise les modules natifs de Node.js et enregistre les modifications dans `posts.json`. Aucune dépendance externe à installer.

## Lancer le projet

Avec Node.js 14 ou une version plus récente, exécuter les commandes suivantes dans un terminal.

```bash
git clone https://github.com/AbdeLali155/tp-nodejs-api.git
cd tp-nodejs-api
node server.js
```

Ouvrir [l’interface web](http://localhost:3000/) ou [la liste JSON](http://localhost:3000/api/posts). Les 100 posts de départ sont inclus dans le dépôt. Le serveur fonctionne donc aussi hors ligne.

Dans l’interface, sélectionner un titre pour lire le post. Le champ de recherche accepte un numéro, un mot du titre ou un extrait du contenu. **Nouveau post** ouvre le formulaire de création. **Modifier** et **Supprimer** agissent sur le post sélectionné.

## Récupérer les données avec le script de départ

Le script `seed.js` télécharge les posts de [JSONPlaceholder](https://jsonplaceholder.typicode.com/posts) avec `https`, vérifie les données puis écrit le fichier avec `fs`.

**Attention** — Relancer l’import remplace les modifications locales. Pour repartir du catalogue initial, arrêter le serveur avec Ctrl+C puis exécuter les deux commandes suivantes avec une connexion Internet.

```bash
node seed.js
node server.js
```

## API REST

| Méthode | Route | Résultat | Statut |
| --- | --- | --- | --- |
| GET | `/api/posts` | Liste de tous les posts | 200 |
| GET | `/api/posts/:id` | Un post | 200 |
| POST | `/api/posts` | Nouveau post avec son identifiant | 201 |
| PUT | `/api/posts/:id` | Post mis à jour | 200 |
| DELETE | `/api/posts/:id` | Post supprimé | 200 |

Pour POST et PUT, envoyer un corps JSON avec l’en-tête `Content-Type: application/json`.

```json
{
  "userId": 1,
  "title": "Une journée à Casablanca",
  "body": "Nous avons terminé la journée sur la corniche."
}
```

Le serveur choisit l’identifiant à la création et le conserve lors d’une modification. Il exige un numéro d’utilisateur entier positif, un titre et un contenu non vides. Une requête invalide renvoie `400`, un post ou un chemin inconnu `404` et une méthode non prise en charge `405`.

## Vérifier les routes

### Avec REST Client dans VS Code

1. Lancer le serveur avec `npm start` ou `node server.js`.
2. Ouvrir [api-tests.http](api-tests.http) dans VS Code avec l’extension REST Client.
3. Cliquer sur **Send Request** dans l’ordre du fichier. La création fournit l’identifiant utilisé pour les requêtes suivantes. Les deux dernières vérifications attendent les statuts 404 et 400.

### Avec les tests automatisés

```bash
npm test
```

La commande démarre son propre serveur sur un port libre et utilise un fichier temporaire. Elle vérifie les cinq routes, la persistance, les erreurs, les créations simultanées et la disponibilité de la page HTML. Elle laisse le catalogue de travail intact.

## Organisation du code

- [seed.js](seed.js) récupère le catalogue de départ.
- [postManager.js](postManager.js) exporte les cinq fonctions de gestion des posts avec `module.exports`. Les écritures sont traitées à tour de rôle pour préserver deux ajouts simultanés.
- [server.js](server.js) crée le serveur avec `http`, valide les données et transmet les opérations au module de gestion.
- [client/index.html](client/index.html) interroge les cinq routes avec `fetch`.
- [test.js](test.js) exécute les vérifications automatiques.

[Énoncé du TP](https://tp-nodejs01.daaif.net/) · [Source des données de démonstration](https://jsonplaceholder.typicode.com/)
