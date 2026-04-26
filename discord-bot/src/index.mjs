import 'dotenv/config'
import { Client, GatewayIntentBits } from 'discord.js'

const botToken = process.env.DISCORD_BOT_TOKEN
const runWebhookUrl = process.env.QA_RUN_WEBHOOK_URL

if (!botToken) throw new Error('Missing DISCORD_BOT_TOKEN')
if (!runWebhookUrl) throw new Error('Missing QA_RUN_WEBHOOK_URL')

const client = new Client({ intents: [GatewayIntentBits.Guilds] })

client.on('ready', () => {
  console.log(`Bot ready as ${client.user?.tag}`)
})

client.on('interactionCreate', async (interaction) => {
  try {
    if (!interaction.isChatInputCommand()) return
    if (interaction.commandName !== 'testar-agora') return

    const baseUrl = interaction.options.getString('base_url') || process.env.DEFAULT_BASE_URL || ''
    const suite = interaction.options.getString('suite') || process.env.DEFAULT_SUITE || 'smoke'
    const traceId = interaction.options.getString('trace_id') || `discord-${interaction.id}`

    await interaction.deferReply({ ephemeral: true })

    const body = { baseUrl, suite, traceId, source: 'discord' }
    const res = await fetch(runWebhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    })

    const text = await res.text().catch(() => '')
    if (!res.ok) {
      await interaction.editReply(`Falha ao chamar n8n: ${res.status} ${res.statusText}${text ? '\n' + text.slice(0, 300) : ''}`)
      return
    }

    await interaction.editReply(`Disparo enviado. traceId=${traceId}`)
  } catch (err) {
    const msg = err?.message || String(err)
    if (interaction.isRepliable()) {
      try {
        await interaction.reply({ content: `Erro: ${msg}`, ephemeral: true })
      } catch {
        // ignore
      }
    }
  }
})

client.login(botToken)

