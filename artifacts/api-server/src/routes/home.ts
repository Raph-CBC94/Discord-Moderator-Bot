import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(/* html */ `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Anti Everyone Bot</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0b0d11;
      --surface: #13151c;
      --surface2: #1a1d27;
      --border: rgba(255,255,255,0.07);
      --accent: #5865f2;
      --accent2: #7983f5;
      --green: #23a55a;
      --red: #f23f42;
      --text: #e8eaf0;
      --muted: #8b8fa8;
      --card-glow: rgba(88,101,242,0.12);
    }

    html { scroll-behavior: smooth; }

    body {
      font-family: 'Inter', sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      overflow-x: hidden;
    }

    /* Background blobs */
    body::before, body::after {
      content: '';
      position: fixed;
      border-radius: 50%;
      filter: blur(120px);
      pointer-events: none;
      z-index: 0;
    }
    body::before {
      width: 600px; height: 600px;
      background: rgba(88,101,242,0.15);
      top: -200px; left: -200px;
    }
    body::after {
      width: 500px; height: 500px;
      background: rgba(114,137,218,0.08);
      bottom: -150px; right: -150px;
    }

    .container {
      position: relative;
      z-index: 1;
      max-width: 900px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* ── HERO ── */
    .hero {
      text-align: center;
      padding: 100px 0 64px;
    }

    .bot-avatar {
      width: 100px; height: 100px;
      border-radius: 50%;
      background: linear-gradient(135deg, #5865f2 0%, #7983f5 100%);
      display: flex; align-items: center; justify-content: center;
      font-size: 48px;
      margin: 0 auto 24px;
      box-shadow: 0 0 0 6px rgba(88,101,242,0.15), 0 20px 60px rgba(88,101,242,0.3);
      animation: float 4s ease-in-out infinite;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(35,165,90,0.12);
      border: 1px solid rgba(35,165,90,0.3);
      color: var(--green);
      font-size: 13px;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 999px;
      margin-bottom: 24px;
      letter-spacing: 0.3px;
    }

    .status-dot {
      width: 8px; height: 8px;
      background: var(--green);
      border-radius: 50%;
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.5; transform: scale(0.8); }
    }

    .hero h1 {
      font-size: clamp(36px, 6vw, 56px);
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -1px;
      margin-bottom: 16px;
      background: linear-gradient(135deg, #fff 30%, var(--accent2) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .hero p {
      font-size: 18px;
      color: var(--muted);
      max-width: 520px;
      margin: 0 auto 40px;
      line-height: 1.7;
    }

    .hero-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
      flex-wrap: wrap;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 13px 24px;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s ease;
      cursor: pointer;
    }

    .btn-primary {
      background: var(--accent);
      color: #fff;
      box-shadow: 0 4px 20px rgba(88,101,242,0.4);
    }
    .btn-primary:hover {
      background: var(--accent2);
      transform: translateY(-2px);
      box-shadow: 0 8px 30px rgba(88,101,242,0.5);
    }

    .btn-ghost {
      background: var(--surface2);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-ghost:hover {
      background: var(--surface);
      border-color: rgba(255,255,255,0.12);
      transform: translateY(-2px);
    }

    /* ── STATS ── */
    .stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 64px;
    }

    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      transition: border-color 0.2s, transform 0.2s;
    }
    .stat-card:hover {
      border-color: rgba(88,101,242,0.3);
      transform: translateY(-3px);
    }
    .stat-value {
      font-size: 32px;
      font-weight: 800;
      color: var(--accent2);
      margin-bottom: 4px;
    }
    .stat-label {
      font-size: 13px;
      color: var(--muted);
      font-weight: 500;
    }

    /* ── SECTION TITLE ── */
    .section-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: var(--accent2);
      margin-bottom: 12px;
    }
    .section-heading {
      font-size: clamp(24px, 4vw, 32px);
      font-weight: 800;
      margin-bottom: 40px;
      letter-spacing: -0.5px;
    }

    /* ── FEATURES ── */
    .features {
      margin-bottom: 72px;
    }
    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
    }
    .feature-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px;
      transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
      position: relative;
      overflow: hidden;
    }
    .feature-card::before {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--card-glow);
      opacity: 0;
      transition: opacity 0.3s;
    }
    .feature-card:hover {
      border-color: rgba(88,101,242,0.35);
      transform: translateY(-4px);
      box-shadow: 0 12px 40px rgba(88,101,242,0.12);
    }
    .feature-card:hover::before { opacity: 1; }

    .feature-icon {
      font-size: 28px;
      margin-bottom: 16px;
      display: block;
    }
    .feature-card h3 {
      font-size: 17px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .feature-card p {
      font-size: 14px;
      color: var(--muted);
      line-height: 1.6;
    }

    /* ── COMMANDS ── */
    .commands { margin-bottom: 72px; }
    .commands-list { display: flex; flex-direction: column; gap: 10px; }

    .command-item {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 22px;
      display: flex;
      align-items: flex-start;
      gap: 16px;
      transition: border-color 0.2s, transform 0.2s;
    }
    .command-item:hover {
      border-color: rgba(88,101,242,0.3);
      transform: translateX(4px);
    }
    .command-tag {
      background: rgba(88,101,242,0.15);
      color: var(--accent2);
      font-family: 'Courier New', monospace;
      font-size: 13px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 6px;
      white-space: nowrap;
      border: 1px solid rgba(88,101,242,0.2);
      flex-shrink: 0;
    }
    .command-desc {
      font-size: 14px;
      color: var(--muted);
      line-height: 1.5;
      padding-top: 4px;
    }

    /* ── FOOTER ── */
    .footer {
      border-top: 1px solid var(--border);
      padding: 32px 0;
      text-align: center;
      color: var(--muted);
      font-size: 13px;
    }
    .footer a { color: var(--accent2); text-decoration: none; }
    .footer a:hover { text-decoration: underline; }

    /* ── RESPONSIVE ── */
    @media (max-width: 600px) {
      .stats { grid-template-columns: 1fr 1fr; }
      .stats .stat-card:last-child { grid-column: span 2; }
      .hero { padding: 64px 0 48px; }
    }
  </style>
</head>
<body>
  <div class="container">

    <!-- HERO -->
    <section class="hero">
      <div class="bot-avatar">🛡️</div>
      <div class="status-badge">
        <span class="status-dot"></span>
        En ligne
      </div>
      <h1>Anti Everyone Bot</h1>
      <p>Protège ton serveur Discord contre les pings @everyone non autorisés. Suppression automatique + sanctions configurables.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="https://discord.com/api/oauth2/authorize?client_id=1530684929439043664&permissions=1342193478&scope=bot+applications.commands">
          ➕ Ajouter au serveur
        </a>
        <a class="btn btn-ghost" href="/api/healthz">
          📡 Statut API
        </a>
      </div>
    </section>

    <!-- STATS -->
    <div class="stats">
      <div class="stat-card">
        <div class="stat-value">100%</div>
        <div class="stat-label">Messages bloqués</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">4</div>
        <div class="stat-label">Types de sanction</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">0ms</div>
        <div class="stat-label">Délai de suppression</div>
      </div>
    </div>

    <!-- FEATURES -->
    <section class="features">
      <div class="section-title">Fonctionnalités</div>
      <h2 class="section-heading">Tout ce dont tu as besoin</h2>
      <div class="features-grid">
        <div class="feature-card">
          <span class="feature-icon">🔒</span>
          <h3>Blocage instantané</h3>
          <p>Supprime automatiquement tout message contenant @everyone ou @here envoyé par un rôle non autorisé.</p>
        </div>
        <div class="feature-card">
          <span class="feature-icon">⚖️</span>
          <h3>Sanctions configurables</h3>
          <p>Choisis entre avertissement, timeout, expulsion ou bannissement. La sanction s'applique en une fraction de seconde.</p>
        </div>
        <div class="feature-card">
          <span class="feature-icon">✅</span>
          <h3>Whitelist par rôle</h3>
          <p>Autorise uniquement les rôles de confiance à utiliser @everyone. Les autres sont bloqués automatiquement.</p>
        </div>
        <div class="feature-card">
          <span class="feature-icon">📢</span>
          <h3>Logs intégrés</h3>
          <p>Un embed s'affiche dans le salon à chaque tentative bloquée, avec le nom de l'auteur et la sanction appliquée.</p>
        </div>
        <div class="feature-card">
          <span class="feature-icon">📩</span>
          <h3>DM automatique</h3>
          <p>La personne sanctionnée reçoit un message privé expliquant pourquoi son message a été supprimé.</p>
        </div>
        <div class="feature-card">
          <span class="feature-icon">⚡</span>
          <h3>Simple à configurer</h3>
          <p>Tout se gère via des commandes slash directement dans Discord. Aucune interface externe nécessaire.</p>
        </div>
      </div>
    </section>

    <!-- COMMANDS -->
    <section class="commands">
      <div class="section-title">Commandes</div>
      <h2 class="section-heading">Commandes disponibles</h2>
      <div class="commands-list">
        <div class="command-item">
          <span class="command-tag">/bloquer-everyone</span>
          <div class="command-desc">Retire la permission @everyone du rôle @everyone sur tout le serveur. Point de départ essentiel.</div>
        </div>
        <div class="command-item">
          <span class="command-tag">/autoriser-role</span>
          <div class="command-desc">Donne la permission @everyone à un rôle spécifique (whitelist). Les autres restent bloqués.</div>
        </div>
        <div class="command-item">
          <span class="command-tag">/retirer-role</span>
          <div class="command-desc">Retire la permission @everyone d'un rôle. Il ne pourra plus mentionner @everyone.</div>
        </div>
        <div class="command-item">
          <span class="command-tag">/configurer-sanction</span>
          <div class="command-desc">Définit la sanction appliquée automatiquement : avertissement, timeout, expulsion ou bannissement.</div>
        </div>
        <div class="command-item">
          <span class="command-tag">/voir-sanction</span>
          <div class="command-desc">Affiche la sanction actuellement configurée sur le serveur.</div>
        </div>
        <div class="command-item">
          <span class="command-tag">/statut</span>
          <div class="command-desc">Liste les rôles autorisés à mentionner @everyone et la sanction active.</div>
        </div>
      </div>
    </section>

  </div>

  <!-- FOOTER -->
  <footer class="footer">
    <div class="container">
      <p>Anti Everyone Bot &mdash; Propulsé par <a href="https://discord.js.org">discord.js</a> &bull; Hébergé sur <a href="https://render.com">Render</a></p>
    </div>
  </footer>
</body>
</html>`);
});

export default router;
