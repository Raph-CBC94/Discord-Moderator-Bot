import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { logger } from "../lib/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_DIR = path.resolve(__dirname, "../../data");
const CONFIG_FILE = path.join(CONFIG_DIR, "discord-config.json");

export type SanctionType = "avertissement" | "timeout" | "expulsion" | "bannissement";

export interface DiscordConfig {
  sanction: {
    type: SanctionType;
    timeoutDuration: number; // en minutes, uniquement pour "timeout"
  };
  logChannelId: string | null; // salon où envoyer les logs, null = même salon
}

const DEFAULT_CONFIG: DiscordConfig = {
  sanction: {
    type: "avertissement",
    timeoutDuration: 10,
  },
  logChannelId: null,
};

export async function loadConfig(): Promise<DiscordConfig> {
  try {
    if (!existsSync(CONFIG_FILE)) {
      await saveConfig(DEFAULT_CONFIG);
      return DEFAULT_CONFIG;
    }
    const raw = await readFile(CONFIG_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DiscordConfig>;
    // Fusionner avec les valeurs par défaut pour les nouvelles clés
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch (err) {
    logger.error({ err }, "Impossible de charger la config Discord, utilisation des valeurs par défaut");
    return DEFAULT_CONFIG;
  }
}

export async function saveConfig(config: DiscordConfig): Promise<void> {
  try {
    if (!existsSync(CONFIG_DIR)) {
      await mkdir(CONFIG_DIR, { recursive: true });
    }
    await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
  } catch (err) {
    logger.error({ err }, "Impossible de sauvegarder la config Discord");
  }
}
