import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { logger } from "../lib/logger.js";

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
    .addRoleOption((option) =>
      option
        .setName("role")
        .setDescription("Le rôle à autoriser")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("retirer-role")
    .setDescription("Retire l'autorisation de mentionner @everyone d'un rôle")
    .addRoleOption((option) =>
      option
        .setName("role")
        .setDescription("Le rôle à restreindre")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),

  new SlashCommandBuilder()
    .setName("statut")
    .setDescription("Affiche quels rôles peuvent mentionner @everyone")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),
];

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

  // Enregistrement des commandes slash sur le serveur
  const rest = new REST({ version: "10" }).setToken(token);
  try {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: commands.map((cmd) => cmd.toJSON()),
    });
    logger.info("Commandes slash Discord enregistrées");
  } catch (err) {
    logger.error({ err }, "Échec de l'enregistrement des commandes Discord");
    return;
  }

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.once("ready", () => {
    logger.info({ tag: client.user?.tag }, "Bot Discord connecté et prêt");
  });

  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const guild = interaction.guild;
    if (!guild) return;

    try {
      switch (interaction.commandName) {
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

        case "statut": {
          await interaction.deferReply({ ephemeral: true });
          const allRoles = await guild.roles.fetch();
          const authorizedRoles = allRoles.filter((r) =>
            r.permissions.has(PermissionFlagsBits.MentionEveryone)
          );

          if (authorizedRoles.size === 0) {
            await interaction.editReply(
              "🔒 **Aucun rôle** ne peut mentionner @everyone sur ce serveur. Le blocage est actif pour tous."
            );
            return;
          }

          const list = authorizedRoles
            .map((r) => `• **${r.name}**`)
            .join("\n");

          await interaction.editReply(
            `📋 **Rôles autorisés à mentionner @everyone :**\n${list}\n\n💡 Utilise \`/retirer-role\` pour restreindre un rôle.`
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
        "❌ Une erreur est survenue. Assure-toi que le bot a la permission **Gérer les rôles** ou **Administrateur** sur le serveur.";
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
