# Mon budget

App de budget perso, installable sur téléphone. Le code est public, les chiffres jamais : ils sont dans une base Supabase privée, lisible après connexion par une seule personne.

En ligne : https://fausatu.github.io/mon-budget/

- `config.js` : adresse et clé publique de la base. Vide = version d'essai avec de faux chiffres.
- `base/schema.sql` : tables et règles d'accès.
- `base/rappels.sql`, `base/fonctions` : rappels envoyés sur le téléphone, épargne ajoutée le 2, cours de bourse du soir. Textes, dates et clés d'envoi sont dans la base.
- `app.js`, `style.css` : l'écran. `base.js` : le lien avec la base. `sw.js` : ouverture sans réseau.

Ne jamais mettre dans ce dépôt : un vrai montant, une photo ou capture perso, une clé secrète.
