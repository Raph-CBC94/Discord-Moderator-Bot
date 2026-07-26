import {
  Client,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  Colors,
  type GuildMember,
} from "discord.js";
import { logger } from "../lib/logger.js";
import { loadConfig, saveConfig, type SanctionType } from "./config.js";

// ─── Libellés français ────────────────────────────────────────────────────────
const SANCTION_LABELS: Record<SanctionType, string> = {
  avertissement: "⚠️ Avertissement",
  timeout: "🔇 Timeout (mise en sourdine)",
  expulsion: "👢 Expulsion (kick)",
  bannissement: "🔨 Bannissement",
};

// ─── Commandes slash ──────────────────────────────────────────────────────────
const commands = [
  new SlashCommandBuilder()
    .setName("bloquer-everyone")
    .setDescription(
      "Retire la permission @everyone de mentionner @everyone/@here sur tout le serveur"
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("autoriser-role")
    .setDescription("Autorise un rôle à mentionner @everyone et @here")
    .addRoleOption((o) =>
      o.setName("role").setDescription("Le rôle à autoriser").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("retirer-role")
    .setDescription("Retire l'autorisation de mentionner @everyone d'un rôle")
    .addRoleOption((o) =>
      o.setName("role").setDescription("Le rôle à restreindre").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("statut")
    .setDescription("Affiche quels rôles peuvent mentionner @everyone")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("configurer-sanction")
    .setDescription("Définit la sanction appliquée quand quelqu'un tente un @everyone non autorisé")
    .addStringOption((o) =>
      o
        .setName("type")
        .setDescription("Type de sanction")
        .setRequired(true)
        .addChoices(
          { name: "⚠️ Avertissement (message + DM)", value: "avertissement" },
          { name: "🔇 Timeout (mise en sourdine)", value: "timeout" },
          { name: "👢 Expulsion (kick)", value: "expulsion" },
          { name: "🔨 Bannissement", value: "bannissement" }
        )
    )
    .addIntegerOption((o) =>
      o
        .setName("durée")
        .setDescription("Durée du timeout en minutes (uniquement pour le timeout, défaut : 10)")
        .setMinValue(1)
        .setMaxValue(40320) // 28 jours max Discord
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("voir-sanction")
    .setDescription("Affiche la sanction actuellement configurée")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("logs")
    .setDescription("Définit ou affiche le salon où les logs de sanctions sont envoyés")
    .addChannelOption((o) =>
      o
        .setName("salon")
        .setDescription("Le salon texte qui recevra les logs (laisser vide pour voir la config actuelle)")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),
];

// ─── Application de la sanction ───────────────────────────────────────────────
async function applySanction(
  member: GuildMember,
  channelName: string,
  sanctionType: SanctionType,
  timeoutDuration: number
): Promise<string> {
  const tag = member.user.tag;

  switch (sanctionType) {
    case "avertissement": {
      try {
        await member.send(
          `⚠️ **Avertissement** sur **${member.guild.name}**\n\nTu as tenté d'utiliser \`@everyone\` / \`@here\` dans **#${channelName}**, ce qui est interdit pour ton rôle. Ton message a été supprimé.`
        );
      } catch {
        // DM fermés, on ignore
      }
      return `⚠️ ${tag} a reçu un **avertissement** (message supprimé + DM envoyé).`;
    }

    case "timeout": {
      const ms = timeoutDuration * 60 * 1000;
      await member.timeout(ms, `@everyone non autorisé dans #${channelName}`);
      const dureeLabel =
        timeoutDuration < 60
          ? `${timeoutDuration} minute${timeoutDuration > 1 ? "s" : ""}`
          : `${Math.round(timeoutDuration / 60)}h`;
      try {
        await member.send(
          `🔇 **Mise en sourdine** sur **${member.guild.name}**\n\nTu as tenté d'utiliser \`@everyone\` / \`@here\` dans **#${channelName}**. Tu es en sourdine pour **${dureeLabel}**.`
        );
      } catch {
        // DM fermés
      }
      return `🔇 ${tag} a été mis en **sourdine pendant ${dureeLabel}**.`;
    }

    case "expulsion": {
      try {
        await member.send(
          `👢 **Expulsion** de **${member.guild.name}**\n\nTu as été expulsé pour avoir tenté d'utiliser \`@everyone\` / \`@here\` sans autorisation.`
        );
      } catch {
        // DM fermés
      }
      await member.kick(`@everyone non autorisé dans #${channelName}`);
      return `👢 ${tag} a été **expulsé** du serveur.`;
    }

    case "bannissement": {
      try {
        await member.send(
          `🔨 **Bannissement** de **${member.guild.name}**\n\nTu as été banni pour avoir tenté d'utiliser \`@everyone\` / \`@here\` sans autorisation.`
        );
      } catch {
        // DM fermés
      }
      await member.ban({
        reason: `@everyone non autorisé dans #${channelName}`,
        deleteMessageSeconds: 0,
      });
      return `🔨 ${tag} a été **banni** du serveur.`;
    }
  }
}

// ─── Démarrage du bot ─────────────────────────────────────────────────────────
export async function startDiscordBot(): Promise<void> {
  const token = process.env["DISCORD_BOT_TOKEN"];
  const clientId = process.env["DISCORD_CLIENT_ID"];
  const guildId = process.env["DISCORD_GUILD_ID"];

  if (!token || !clientId || !guildId) {
    logger.warn(
      "Bot Discord non configuré — DISCORD_BOT_TOKEN, DISCORD_CLIENT_ID et DISCORD_GUILD_ID sont requis"
    );
    return;
  }

  // Enregistrement des commandes slash
  const rest = new REST({ version: "10" }).setToken(token);
  try {
    const registered = await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: commands.map((cmd) => cmd.toJSON()),
    }) as unknown[];
    logger.info(
      { count: registered.length, clientId, guildId },
      "Commandes slash Discord enregistrées"
    );
  } catch (err) {
    logger.error({ err, clientId, guildId }, "Échec de l'enregistrement des commandes Discord");
    return;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
    partials: [Partials.Message, Partials.Channel],
  });

  client.once("clientReady", () => {
    logger.info({ tag: client.user?.tag }, "Bot Discord connecté et prêt");
  });

  // ── Détection des @everyone non autorisés ──────────────────────────────────
  client.on("messageCreate", async (message) => {
    // Ignorer les bots et les messages hors serveur
    if (message.author.bot || !message.guild || !message.member) return;

    // Vérifier si le message contient @everyone ou @here dans le contenu brut
    // (message.mentions.everyone est false quand la permission est bloquée)
    const content = message.content ?? "";
    if (!content.includes("@everyone") && !content.includes("@here")) return;

    // Si le membre a la permission MENTION_EVERYONE → autorisé, on laisse passer
    if (message.member.permissions.has(PermissionFlagsBits.MentionEveryone)) return;

    const config = await loadConfig();
    const channelName =
      message.channel.isTextBased() && "name" in message.channel
        ? (message.channel.name ?? "inconnu")
        : "inconnu";

    // Appliquer la sanction EN PREMIER (avant la suppression)
    let sanctionResult = "";
    try {
      sanctionResult = await applySanction(
        message.member,
        channelName,
        config.sanction.type,
        config.sanction.timeoutDuration
      );
    } catch (err) {
      logger.error({ err }, "Erreur lors de l'application de la sanction");
      sanctionResult = `❌ Sanction échouée pour ${message.author.tag} — vérifie les permissions du bot (Gérer les rôles, Modérer, Expulser, Bannir).`;
    }

    // Supprimer le message (séparé de la sanction)
    let deleted = false;
    try {
      await message.delete();
      deleted = true;
    } catch (err) {
      logger.warn({ err }, "Impossible de supprimer le message — le bot a-t-il la permission Gérer les messages ?");
    }

    // Envoyer l'embed de log dans le salon configuré (ou le même salon par défaut)
    const embed = new EmbedBuilder()
      .setColor(Colors.Red)
      .setTitle("🚫 @everyone bloqué")
      .setDescription(
        `**${message.author.tag}** a tenté d'utiliser \`@everyone\` / \`@here\` sans autorisation.`
      )
      .addFields(
        { name: "Salon", value: `<#${message.channel.id}>`, inline: true },
        { name: "Message supprimé", value: deleted ? "✅ Oui" : "❌ Non (permission manquante)", inline: true },
        { name: "Sanction appliquée", value: sanctionResult, inline: false }
      )
      .setThumbnail(message.author.displayAvatarURL())
      .setTimestamp();

    try {
      let logChannel = message.channel;
      if (config.logChannelId) {
        const fetched = await message.guild.channels.fetch(config.logChannelId);
        if (fetched?.isTextBased()) logChannel = fetched as typeof message.channel;
      }
      await logChannel.send({ embeds: [embed] });
    } catch {
      // Pas les permissions pour envoyer dans ce salon
    }

    logger.info(
      { user: message.author.tag, channel: channelName, sanction: config.sanction.type },
      "@everyone non autorisé intercepté"
    );
  });

  // ── Commandes slash ────────────────────────────────────────────────────────
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const guild = interaction.guild;
    if (!guild) return;

    try {
      switch (interaction.commandName) {
        // ── /bloquer-everyone ──────────────────────────────────────────────
        case "bloquer-everyone": {
          await interaction.deferReply({ ephemeral: true });
          const everyoneRole = guild.roles.everyone;
          const perms = everyoneRole.permissions;

          if (!perms.has(PermissionFlagsBits.MentionEveryone)) {
            await interaction.editReply(
              "ℹ️ Le rôle **@everyone** ne peut déjà pas mentionner @everyone."
            );
            return;
          }

          await everyoneRole.setPermissions(
            perms.remove(PermissionFlagsBits.MentionEveryone),
            `Bloqué par ${interaction.user.tag}`
          );
          await interaction.editReply(
            "🔒 **@everyone bloqué !**\n\nLe rôle @everyone ne peut plus mentionner @everyone, @here ou tous les rôles.\n\n💡 Utilise `/autoriser-role` pour accorder cette permission à des rôles spécifiques."
          );
          break;
        }

        // ── /autoriser-role ────────────────────────────────────────────────
        case "autoriser-role": {
          await interaction.deferReply({ ephemeral: true });
          const roleOption = interaction.options.getRole("role", true);
          const guildRole = await guild.roles.fetch(roleOption.id);

          if (!guildRole) {
            await interaction.editReply("❌ Rôle introuvable.");
            return;
          }
          if (guildRole.permissions.has(PermissionFlagsBits.MentionEveryone)) {
            await interaction.editReply(
              `ℹ️ Le rôle **${guildRole.name}** peut déjà mentionner @everyone.`
            );
            return;
          }

          await guildRole.setPermissions(
            guildRole.permissions.add(PermissionFlagsBits.MentionEveryone),
            `Autorisé par ${interaction.user.tag}`
          );
          await interaction.editReply(
            `✅ Le rôle **${guildRole.name}** peut maintenant mentionner @everyone et @here.`
          );
          break;
        }

        // ── /retirer-role ──────────────────────────────────────────────────
        case "retirer-role": {
          await interaction.deferReply({ ephemeral: true });
          const roleOption = interaction.options.getRole("role", true);
          const guildRole = await guild.roles.fetch(roleOption.id);

          if (!guildRole) {
            await interaction.editReply("❌ Rôle introuvable.");
            return;
          }
          if (!guildRole.permissions.has(PermissionFlagsBits.MentionEveryone)) {
            await interaction.editReply(
              `ℹ️ Le rôle **${guildRole.name}** ne peut déjà pas mentionner @everyone.`
            );
            return;
          }

          await guildRole.setPermissions(
            guildRole.permissions.remove(PermissionFlagsBits.MentionEveryone),
            `Retiré par ${interaction.user.tag}`
          );
          await interaction.editReply(
            `🔒 Le rôle **${guildRole.name}** ne peut plus mentionner @everyone.`
          );
          break;
        }

        // ── /statut ────────────────────────────────────────────────────────
        case "statut": {
          await interaction.deferReply({ ephemeral: true });
          const config = await loadConfig();
          const allRoles = await guild.roles.fetch();
          const authorizedRoles = allRoles.filter((r) =>
            r.permissions.has(PermissionFlagsBits.MentionEveryone)
          );

          const sanctionLabel = SANCTION_LABELS[config.sanction.type];
          const sanctionDetail =
            config.sanction.type === "timeout"
              ? ` (${config.sanction.timeoutDuration} min)`
              : "";

          const rolesText =
            authorizedRoles.size === 0
              ? "_Aucun rôle autorisé — blocage total actif_"
              : authorizedRoles.map((r) => `• **${r.name}**`).join("\n");

          const embed = new EmbedBuilder()
            .setColor(authorizedRoles.size === 0 ? Colors.Green : Colors.Orange)
            .setTitle("📋 Statut du bot @everyone")
            .addFields(
              {
                name: "🔒 Rôles autorisés à mentionner @everyone",
                value: rolesText,
              },
              {
                name: "⚖️ Sanction configurée",
                value: `${sanctionLabel}${sanctionDetail}`,
              }
            )
            .setTimestamp();

          await interaction.editReply({ embeds: [embed] });
          break;
        }

        // ── /configurer-sanction ───────────────────────────────────────────
        case "configurer-sanction": {
          await interaction.deferReply({ ephemeral: true });
          const type = interaction.options.getString("type", true) as SanctionType;
          const duree = interaction.options.getInteger("durée") ?? 10;

          const config = await loadConfig();
          config.sanction.type = type;
          if (type === "timeout") config.sanction.timeoutDuration = duree;
          await saveConfig(config);

          const label = SANCTION_LABELS[type];
          const detail =
            type === "timeout"
              ? `\n⏱️ Durée du timeout : **${duree} minute${duree > 1 ? "s" : ""}**`
              : "";

          await interaction.editReply(
            `✅ **Sanction configurée : ${label}**${detail}\n\nDésormais, tout utilisateur non autorisé qui tentera un @everyone verra son message supprimé et recevra cette sanction.`
          );
          break;
        }

        // ── /voir-sanction ─────────────────────────────────────────────────
        case "voir-sanction": {
          await interaction.deferReply({ ephemeral: true });
          const config = await loadConfig();
          const label = SANCTION_LABELS[config.sanction.type];
          const detail =
            config.sanction.type === "timeout"
              ? `\n⏱️ Durée : **${config.sanction.timeoutDuration} minute${config.sanction.timeoutDuration > 1 ? "s" : ""}**`
              : "";

          await interaction.editReply(
            `⚖️ **Sanction actuellement configurée :**\n${label}${detail}\n\nUtilise \`/configurer-sanction\` pour la modifier.`
          );
          break;
        }

        // ── /logs ──────────────────────────────────────────────────────────
        case "logs": {
          await interaction.deferReply({ ephemeral: true });
          const config = await loadConfig();
          const channelOption = interaction.options.getChannel("salon");

          // Aucun argument → afficher la config actuelle
          if (!channelOption) {
            if (!config.logChannelId) {
              await interaction.editReply(
                "📋 **Salon de logs :** aucun configuré.\n\nLes embeds sont envoyés dans le salon où l'infraction a eu lieu.\n\nUtilise `/logs salon:#ton-salon` pour définir un salon dédié."
              );
            } else {
              await interaction.editReply(
                `📋 **Salon de logs configuré :** <#${config.logChannelId}>\n\nTous les embeds de sanctions y sont envoyés.\n\nUtilise \`/logs salon:#autre-salon\` pour changer, ou \`/logs\` sans argument pour voir cette info.`
              );
            }
            break;
          }

          // Vérifier que c'est bien un salon textuel
          const guildChannel = await guild.channels.fetch(channelOption.id);
          if (!guildChannel?.isTextBased()) {
            await interaction.editReply("❌ Ce salon n'est pas un salon textuel.");
            break;
          }

          config.logChannelId = channelOption.id;
          await saveConfig(config);

          await interaction.editReply(
            `✅ **Salon de logs défini sur <#${channelOption.id}>**\n\nDésormais, tous les embeds de sanctions seront envoyés dans ce salon au lieu du salon de l'infraction.`
          );
          break;
        }
      }
    } catch (err) {
      logger.error(
        { err, command: interaction.commandName },
        "Erreur lors d'une commande Discord"
      );
      const msg =
        "❌ Une erreur est survenue. Vérifie que le bot a les permissions nécessaires (**Gérer les rôles**, **Gérer les messages**, **Modérer les membres** selon la sanction choisie).";
      try {
        if (interaction.deferred) {
          await interaction.editReply(msg);
        } else {
          await interaction.reply({ content: msg, ephemeral: true });
        }
      } catch {
        // Interaction déjà expirée
      }
    }
  });

  await client.login(token);
}
