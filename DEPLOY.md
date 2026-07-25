# 🚀 Déploiement du Bot Discord sur Render

Guide complet : GitHub → Render → UptimeRobot

---

## Étape 1 — Pousser le code sur GitHub

### 1.1 Créer un repo GitHub
1. Va sur [github.com/new](https://github.com/new)
2. Donne un nom au repo (ex: `anti-everyone-bot`)
3. Mets-le en **Privé** (recommandé — le token Discord ne doit pas être public)
4. Clique **Create repository**

### 1.2 Initialiser Git et pousser (dans le terminal Replit)
```bash
git init
git add .
git commit -m "Initial commit — bot Discord anti-everyone"
git branch -M main
git remote add origin https://github.com/TON_USERNAME/anti-everyone-bot.git
git push -u origin main
```

> **Important :** le `.gitignore` exclut déjà `node_modules/`, `dist/` et `.env`. Ton token ne sera **jamais** dans le repo.

---

## Étape 2 — Déployer sur Render

### 2.1 Créer le service
1. Va sur [render.com](https://render.com) et connecte-toi
2. Clique **New +** → **Web Service**
3. Connecte ton compte GitHub si ce n'est pas fait
4. Sélectionne le repo `anti-everyone-bot`
5. Clique **Connect**

### 2.2 Configurer le service
Render va détecter le `render.yaml` automatiquement. Vérifie quand même ces paramètres :

| Champ | Valeur |
|-------|--------|
| **Name** | `anti-everyone-bot` |
| **Region** | Frankfurt (EU) ou celle la plus proche |
| **Branch** | `main` |
| **Build Command** | `npx --yes pnpm@10 install --frozen-lockfile && npx --yes pnpm@10 --filter @workspace/api-server run build` |
| **Start Command** | `node --enable-source-maps ./artifacts/api-server/dist/index.mjs` |
| **Instance Type** | Free |

### 2.3 Ajouter les variables d'environnement
Dans la section **Environment Variables** (ou **Environment** dans le dashboard), ajoute :

| Clé | Valeur |
|-----|--------|
| `DISCORD_BOT_TOKEN` | ton token Discord (le secret) |
| `DISCORD_CLIENT_ID` | `1530684929439043664` |
| `DISCORD_GUILD_ID` | `1530168178955653292` |
| `NODE_ENV` | `production` |

> ⚠️ `DISCORD_BOT_TOKEN` doit être marqué comme **Secret** dans Render.

### 2.4 Lancer le déploiement
1. Clique **Create Web Service**
2. Attends 2-4 minutes que le build se termine
3. Vérifie dans les logs que tu vois :
   ```
   Commandes slash Discord enregistrées
   Bot Discord connecté et prêt
   ```
4. Note l'URL publique : `https://anti-everyone-bot.onrender.com`

### 2.5 Vérifier que le healthcheck fonctionne
Ouvre dans ton navigateur :
```
https://anti-everyone-bot.onrender.com/api/healthz
```
Tu dois voir : `{"status":"ok"}`

---

## Étape 3 — UptimeRobot (garder le bot en vie 24/7)

> Sur le plan gratuit de Render, le service **s'éteint après 15 min d'inactivité**. UptimeRobot le pinge toutes les 5 minutes pour l'empêcher de dormir.

### 3.1 Créer un compte
1. Va sur [uptimerobot.com](https://uptimerobot.com) et crée un compte gratuit

### 3.2 Ajouter un monitor
1. Clique **+ Add New Monitor**
2. Remplis :
   - **Monitor Type** : `HTTP(s)`
   - **Friendly Name** : `Anti Everyone Bot`
   - **URL** : `https://anti-everyone-bot.onrender.com/api/healthz`
   - **Monitoring Interval** : `5 minutes`
3. Clique **Create Monitor**

UptimeRobot va désormais pinger ton bot toutes les 5 minutes → il reste actif en permanence ✅

---

## Mises à jour futures

Quand tu modifies le code sur Replit, pousse simplement :
```bash
git add .
git commit -m "Mise à jour du bot"
git push
```
Render redéploiera automatiquement dès qu'il détecte un push sur `main`.

---

## Commandes du bot disponibles

| Commande | Description |
|----------|-------------|
| `/bloquer-everyone` | Retire la permission @everyone de mentionner @everyone/@here sur tout le serveur |
| `/autoriser-role @role` | Donne la permission @everyone à un rôle spécifique |
| `/retirer-role @role` | Retire la permission @everyone d'un rôle spécifique |
| `/statut` | Liste les rôles qui peuvent encore mentionner @everyone |

> Toutes les commandes sont réservées aux **Administrateurs** du serveur.
