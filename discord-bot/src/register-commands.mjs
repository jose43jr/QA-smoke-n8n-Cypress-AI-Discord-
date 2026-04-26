import 'dotenv/config'
import { REST, Routes, SlashCommandBuilder } from 'discord.js'

const appId = process.env.DISCORD_APPLICATION_ID
const botToken = process.env.DISCORD_BOT_TOKEN
const guildId = process.env.DISCORD_GUILD_ID

if (!appId) throw new Error('Missing DISCORD_APPLICATION_ID')
if (!botToken) throw new Error('Missing DISCORD_BOT_TOKEN')
if (!guildId) throw new Error('Missing DISCORD_GUILD_ID')

const cmd = new SlashCommandBuilder()
  .setName('testar-agora')
  .setDescription('Dispara os smoke tests (Cypress) via n8n/GitHub Actions')
  .addStringOption((opt) =>
    opt.setName('base_url').setDescription('Base URL do ambiente').setRequired(false)
  )
  .addStringOption((opt) =>
    opt.setName('suite').setDescription('Nome da suite (ex: smoke)').setRequired(false)
  )
  .addStringOption((opt) =>
    opt.setName('trace_id').setDescription('ID opcional de correlacao').setRequired(false)
  )

const rest = new REST({ version: '10' }).setToken(botToken)
await rest.put(Routes.applicationGuildCommands(appId, guildId), { body: [cmd.toJSON()] })
console.log('Registered /testar-agora')

