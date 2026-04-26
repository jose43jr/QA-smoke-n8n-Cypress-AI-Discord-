# Discord Bot (opcional) - /testar-agora

Este bot adiciona um slash command `/testar-agora` no seu servidor do Discord e, quando acionado,
ele chama o webhook do n8n `POST /webhook/qa/run` para disparar o GitHub Actions (Cypress).

## O que voce precisa ter em maos

- Discord Application + Bot criado em https://discord.com/developers/applications
- `DISCORD_APPLICATION_ID`
- `DISCORD_BOT_TOKEN`
- `DISCORD_GUILD_ID` (o servidor onde registrar o comando)
- URL do webhook do n8n (o endpoint de run):
  - `QA_RUN_WEBHOOK_URL` (ex: `https://SEU_N8N/webhook/qa/run`)

## Rodar local

1) Instalar deps:
```bash
cd discord-bot
npm install
```

2) Copiar env:
- copie `discord-bot/.env.example` para `discord-bot/.env` e preencha

3) Registrar o comando (uma vez, ou sempre que mudar options):
```bash
npm run register
```

4) Subir o bot:
```bash
npm start
```

