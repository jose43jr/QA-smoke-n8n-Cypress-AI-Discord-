# QA Automation Hub

Projeto de portfólio para executar **smoke tests com Cypress**, orquestrar a execução via **n8n**, rodar no **GitHub Actions** e enviar o resultado para o **Discord**, com análise de falha por **OpenAI** quando houver erro.

Este `README.md` foi organizado em ordem prática de implantação:

1. subir o projeto no GitHub
2. configurar o workflow e os secrets
3. configurar o n8n
4. configurar o webhook do Discord
5. testar o fluxo completo

## Visão geral da arquitetura

```mermaid
flowchart LR
  A["Gatilho<br/>(Webhook, Cron, Discord bot opcional)"] --> B["n8n: QA Runner"]
  B --> C["GitHub Actions: QA Smoke"]
  C --> D["n8n: QA Results"]
  D --> E{"Status"}
  E -- "pass" --> F["Discord: notificacao de sucesso"]
  E -- "fail" --> G["OpenAI: analise do log"]
  G --> H["Discord: notificacao com analise"]
```

## O que este projeto entrega

- testes smoke com Cypress
- workflow do GitHub Actions para rodar os testes
- callback automático do GitHub Actions para o n8n com status, commit e trecho do log
- workflow do n8n para disparar a execução
- workflow do n8n para receber resultado, chamar OpenAI e notificar no Discord
- bot opcional do Discord com comando `/testar-agora`

## Estrutura do repositório

```text
.
├─ .github/
│  └─ workflows/
│     └─ qa-smoke.yml
├─ cypress/
│  ├─ e2e/
│  │  ├─ smoke-home.cy.js
│  │  └─ smoke-contact.cy.js
│  └─ support/
│     └─ e2e.js
├─ discord-bot/
│  └─ README.md
├─ n8n/
│  └─ workflows/
│     ├─ qa-runner.workflow.json
│     └─ qa-results.workflow.json
├─ scripts/
│  └─ post-result.mjs
├─ .env.example
├─ cypress.config.js
├─ package.json
└─ README.md
```

## Pré-requisitos

Antes de configurar tudo, tenha em mãos:

- uma conta no GitHub
- um repositório GitHub com este projeto
- uma instância do n8n com webhooks públicos
- um canal no Discord onde você possa criar um Incoming Webhook
- uma chave da OpenAI para análise de falhas

Também é recomendado ter:

- Node.js 18+ para testes locais
- npm

## 1. Configuração local inicial

Esta etapa serve para validar que o Cypress funciona antes de conectar GitHub, n8n e Discord.

### 1.1 Instalar dependências

```bash
npm install
```

### 1.2 Criar o arquivo `.env`

Copie `.env.example` para `.env` e ajuste os valores:

```env
BASE_URL=https://seu-site.com
SMOKE_H1_TEXT=texto exato do H1

CONTACT_PATH=/contato
CONTACT_SUBMIT_ENABLED=false
CONTACT_NAME=Teste Cypress
CONTACT_EMAIL=teste@example.com
CONTACT_MESSAGE=Mensagem automatica de smoke test.

CONTACT_NAME_SELECTOR=input[name="name"]
CONTACT_EMAIL_SELECTOR=input[name="email"]
CONTACT_MESSAGE_SELECTOR=textarea[name="message"]
CONTACT_SUBMIT_SELECTOR=button[type="submit"]

CONTACT_SUCCESS_SELECTOR=
CONTACT_SUCCESS_TEXT=
CONTACT_SUCCESS_URL_INCLUDES=
```

### 1.3 Rodar os testes localmente

```bash
npm run test:smoke
```

Se essa etapa falhar, corrija antes de seguir. O restante da automação depende desses testes estarem confiáveis.

## 2. Configuração do GitHub

Esta parte prepara o GitHub para executar o Cypress e enviar o resultado ao n8n.

### 2.1 Criar o repositório e subir o código

Se ainda não fez isso:

1. crie um repositório no GitHub
2. envie este projeto para ele
3. confirme que o arquivo [qa-smoke.yml](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/.github/workflows/qa-smoke.yml) está versionado

### 2.2 Confirmar o workflow do GitHub Actions

O workflow principal já existe em:

- [.github/workflows/qa-smoke.yml](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/.github/workflows/qa-smoke.yml)

Ele faz o seguinte:

- recebe `baseUrl`, `callbackUrl`, `callbackToken`, `traceId` e `suite`
- instala dependências
- roda o Cypress
- sobe artefatos
- envia o resultado para o n8n via `scripts/post-result.mjs`

### 2.3 Criar os GitHub Secrets

No GitHub, abra:

`Settings -> Secrets and variables -> Actions`

Cadastre estes secrets se quiser habilitar o smoke do formulário de contato ou validar conteúdo específico:

- `SMOKE_H1_TEXT`
- `CONTACT_PATH`
- `CONTACT_SUBMIT_ENABLED`
- `CONTACT_NAME`
- `CONTACT_EMAIL`
- `CONTACT_MESSAGE`
- `CONTACT_NAME_SELECTOR`
- `CONTACT_EMAIL_SELECTOR`
- `CONTACT_MESSAGE_SELECTOR`
- `CONTACT_SUBMIT_SELECTOR`
- `CONTACT_SUCCESS_SELECTOR`
- `CONTACT_SUCCESS_TEXT`
- `CONTACT_SUCCESS_URL_INCLUDES`

Observação:

- se as variáveis mínimas de contato não forem preenchidas, o smoke do formulário será ignorado e apenas os demais testes rodarão
- com `CONTACT_SUBMIT_ENABLED=false`, o teste apenas valida que o formulário carrega e aceita preenchimento, sem enviar e-mail real
- use `CONTACT_SUBMIT_ENABLED=true` somente se você quiser validar a submissão de fato
- o `BASE_URL` do ambiente não é fixado como secret aqui porque ele será enviado pelo n8n no disparo

### 2.4 Habilitar o workflow

No GitHub:

1. abra a aba `Actions`
2. localize o workflow `QA Smoke (Cypress)`
3. execute manualmente uma vez em `Run workflow` para validar

Para esse teste manual, informe:

- `baseUrl`: URL do ambiente que será testado
- `callbackUrl`: pode ser o webhook final do n8n quando ele estiver pronto
- `callbackToken`: token que o n8n irá validar
- `suite`: `smoke`
- `traceId`: opcional

### 2.5 Criar o token que o n8n usará para disparar o workflow

O workflow `QA Runner` no n8n chama a API do GitHub para disparar o workflow. Para isso, crie um token.

Você pode usar:

- opção recomendada: Fine-grained Personal Access Token
- opção alternativa: Classic PAT

Permissões mínimas recomendadas:

- `Actions: Read and write`
- `Contents: Read`

Guarde esse token. Você vai usá-lo como credencial HTTP Header Auth dentro do n8n.

### 2.6 Montar a URL de dispatch do GitHub

No n8n você vai precisar deste endpoint:

```text
https://api.github.com/repos/OWNER/REPO/actions/workflows/qa-smoke.yml/dispatches
```

Substitua:

- `OWNER` pelo dono do repositório
- `REPO` pelo nome do repositório

## 3. Configuração do n8n

O n8n é o orquestrador do projeto. Ele faz duas coisas:

- dispara o GitHub Actions
- recebe o resultado da execução e decide como notificar

### 3.1 Importar os workflows

No n8n, importe estes arquivos:

- [n8n/workflows/qa-runner.workflow.json](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/n8n/workflows/qa-runner.workflow.json)
- [n8n/workflows/qa-results.workflow.json](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/n8n/workflows/qa-results.workflow.json)

### 3.2 Entender o papel de cada workflow

`QA Runner`

- recebe uma chamada em `POST /webhook/qa/run`
- ou dispara por agendamento
- monta o payload
- chama a API do GitHub para iniciar o workflow

`QA Results`

- recebe a chamada em `POST /webhook/qa/results`
- valida o header `x-qa-token`
- se houve falha, chama OpenAI
- envia a mensagem para o Discord

### 3.3 Criar as variáveis de ambiente do n8n

Configure estas variáveis no ambiente da sua instância n8n:

- `QA_BASE_URL`
- `QA_RESULTS_WEBHOOK_URL`
- `QA_RESULTS_TOKEN`
- `DISCORD_WEBHOOK_URL`
- `GITHUB_REF`
- `GITHUB_DISPATCH_URL`
- `OPENAI_MODEL`

Exemplo:

```env
QA_BASE_URL=https://seu-site.com
QA_RESULTS_WEBHOOK_URL=https://SEU_N8N/webhook/qa/results
QA_RESULTS_TOKEN=uma-senha-grande-e-unica
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
GITHUB_REF=main
GITHUB_DISPATCH_URL=https://api.github.com/repos/OWNER/REPO/actions/workflows/qa-smoke.yml/dispatches
OPENAI_MODEL=gpt-4.1-mini
```

### 3.4 Criar a credencial do GitHub no n8n

No n8n, crie uma credencial do tipo `HTTP Header Auth` para o GitHub:

- Header Name: `Authorization`
- Header Value: `Bearer SEU_GITHUB_TOKEN`

Depois associe essa credencial ao node HTTP de dispatch no workflow `QA Runner`.

Dica importante:

- se voce preencher o token manualmente em `Send Headers`, nao versione esse valor em nenhum arquivo
- se um token vazar, revogue e gere outro no GitHub imediatamente

### 3.5 Criar a credencial da OpenAI no n8n

Crie outra credencial `HTTP Header Auth` para a OpenAI:

- Header Name: `Authorization`
- Header Value: `Bearer SUA_OPENAI_API_KEY`

Depois associe essa credencial ao node que chama:

```text
POST https://api.openai.com/v1/responses
```

### 3.6 Configurar o webhook de entrada do QA Runner

O `QA Runner` já espera:

```text
POST /webhook/qa/run
```

Exemplo de payload:

```json
{
  "baseUrl": "https://seu-site.com",
  "suite": "smoke",
  "traceId": "execucao-001"
}
```

Se `baseUrl`, `suite` ou `traceId` não forem enviados, o workflow tenta usar defaults definidos no próprio n8n.

### 3.7 Configurar o webhook de retorno do QA Results

O `QA Results` espera:

```text
POST /webhook/qa/results
```

O GitHub Actions enviará um corpo neste formato:

```json
{
  "status": "pass | fail",
  "baseUrl": "https://seu-site.com",
  "suite": "smoke",
  "traceId": "execucao-001",
  "runUrl": "https://github.com/.../actions/runs/123",
  "sha": "commit-sha",
  "logSnippet": "ultimas linhas do log"
}
```

E também enviará o header abaixo quando configurado:

```text
x-qa-token: SEU_TOKEN
```

O valor desse header deve ser igual ao valor de `QA_RESULTS_TOKEN`.

### 3.8 Revisar o fluxo do QA Runner no n8n

Confirme que o node de dispatch do GitHub:

- usa `POST`
- aponta para `{{$env.GITHUB_DISPATCH_URL}}`
- envia `ref`
- envia os inputs `baseUrl`, `callbackUrl`, `callbackToken`, `traceId` e `suite`

### 3.9 Revisar o fluxo do QA Results no n8n

Confirme que:

- o webhook de results está ativo
- o token do header está sendo validado
- a URL do Discord vem de `{{$env.DISCORD_WEBHOOK_URL}}`
- a chamada da OpenAI usa a credencial correta

### 3.10 Ativar os workflows

Depois da configuração:

1. publique o `QA Runner`
2. publique o `QA Results`

Sem isso os webhooks não ficarão disponíveis em produção.

## 4. Configuração do Discord Webhook

O Discord webhook é necessário para receber a notificação de sucesso ou falha.

### 4.1 Criar um Incoming Webhook no canal

No Discord:

1. abra o servidor
2. vá no canal onde quer receber os alertas
3. abra `Edit Channel`
4. vá em `Integrations`
5. crie um `Webhook`
6. copie a URL gerada

Ela terá formato parecido com:

```text
https://discord.com/api/webhooks/ID/TOKEN
```

### 4.2 Salvar a URL no n8n

Defina essa URL na variável:

- `DISCORD_WEBHOOK_URL`

### 4.3 O que o projeto envia para o Discord

Quando passar:

- base testada
- link da execução
- commit

Quando falhar:

- base testada
- link da execução
- análise curta gerada pela OpenAI

## 5. Ordem recomendada de configuração

Se quiser fazer sem se perder, siga exatamente esta sequência:

1. rodar o Cypress localmente e validar os testes
2. subir o projeto no GitHub
3. criar os GitHub Secrets
4. validar o workflow `QA Smoke (Cypress)` em execução manual
5. subir a instância do n8n com webhooks públicos
6. importar `qa-runner.workflow.json`
7. importar `qa-results.workflow.json`
8. criar variáveis de ambiente do n8n
9. criar credencial GitHub no n8n
10. criar credencial OpenAI no n8n
11. criar o webhook do Discord
12. preencher `DISCORD_WEBHOOK_URL`
13. ativar os workflows no n8n
14. testar o fluxo ponta a ponta

## 6. Teste ponta a ponta

Quando tudo estiver configurado, faça este teste.

### 6.1 Disparar o QA Runner

Faça um `POST` para o webhook do n8n:

```bash
curl -X POST "https://SEU_N8N/webhook/qa/run" \
  -H "Content-Type: application/json" \
  -d "{\"baseUrl\":\"https://seu-site.com\",\"suite\":\"smoke\",\"traceId\":\"teste-manual-001\"}"
```

### 6.2 Verificar no n8n

Confira se:

- o `QA Runner` recebeu a requisição
- o node HTTP chamou o GitHub com sucesso

### 6.3 Verificar no GitHub Actions

Confira se:

- a execução foi iniciada
- o Cypress rodou
- os artefatos foram anexados
- o step `Post Result to n8n` foi executado

### 6.4 Verificar no QA Results

Confira se:

- o `QA Results` recebeu o callback
- o header `x-qa-token` foi aceito
- a decisão `pass` ou `fail` foi processada

### 6.5 Verificar no Discord

Você deve receber:

- mensagem de sucesso, se os testes passaram
- mensagem com análise, se os testes falharam

## 7. Exemplo do fluxo completo

1. você faz um `POST` em `/webhook/qa/run`
2. o n8n chama a API do GitHub
3. o GitHub Actions roda o Cypress
4. o script [`scripts/post-result.mjs`](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/scripts/post-result.mjs) envia o resultado para `/webhook/qa/results`
5. o n8n avalia o status
6. se falhou, chama a OpenAI
7. o n8n envia a mensagem para o Discord

## 8. Bot opcional do Discord

O projeto também inclui um bot opcional para disparar o QA via slash command.

Documentação:

- [discord-bot/README.md](/c:/Users/feito/OneDrive/Desktop/Documentos/New%20project/discord-bot/README.md)

Ele não é necessário para o funcionamento básico do projeto. O que é obrigatório para o fluxo principal é apenas o `Discord Incoming Webhook`.

## 9. Troubleshooting

### O GitHub Actions roda, mas o n8n não recebe o resultado

Verifique:

- se `callbackUrl` está correto
- se o webhook do n8n está publicado e público
- se `QA_RESULTS_TOKEN` bate com o `callbackToken`
- se o step `Post Result to n8n` foi executado sem erro

### O n8n recebe o callback, mas o Discord não notifica

Verifique:

- se `DISCORD_WEBHOOK_URL` está correta
- se o webhook do Discord ainda está ativo
- se o node HTTP do Discord no n8n não está retornando erro

### A OpenAI não responde no fluxo de falha

Verifique:

- se a credencial `Authorization: Bearer ...` está correta
- se a chave da OpenAI está ativa
- se o modelo definido em `OPENAI_MODEL` existe para a sua conta

### O workflow não dispara do n8n para o GitHub

Verifique:

- se `GITHUB_DISPATCH_URL` está correta
- se o token GitHub tem permissão em Actions
- se o arquivo `qa-smoke.yml` está no branch informado em `GITHUB_REF`
- se o campo URL do node aparece como `undefined`, significa que `GITHUB_DISPATCH_URL` nao foi definida no ambiente do n8n
- para teste rapido, use temporariamente a URL fixa do dispatch no proprio node HTTP

## 10. Resumo das variáveis e credenciais

### Variáveis do n8n

- `QA_BASE_URL`
- `QA_RESULTS_WEBHOOK_URL`
- `QA_RESULTS_TOKEN`
- `DISCORD_WEBHOOK_URL`
- `GITHUB_REF`
- `GITHUB_DISPATCH_URL`
- `OPENAI_MODEL`

### Credenciais do n8n

- GitHub PAT em `HTTP Header Auth`
- OpenAI API Key em `HTTP Header Auth`

### GitHub Secrets opcionais para os testes

- `SMOKE_H1_TEXT`
- `CONTACT_PATH`
- `CONTACT_SUBMIT_ENABLED`
- `CONTACT_NAME`
- `CONTACT_EMAIL`
- `CONTACT_MESSAGE`
- `CONTACT_NAME_SELECTOR`
- `CONTACT_EMAIL_SELECTOR`
- `CONTACT_MESSAGE_SELECTOR`
- `CONTACT_SUBMIT_SELECTOR`
- `CONTACT_SUCCESS_SELECTOR`
- `CONTACT_SUCCESS_TEXT`
- `CONTACT_SUCCESS_URL_INCLUDES`

## 11. Próximo passo recomendado

Depois de tudo funcionando, o próximo melhor passo é configurar um gatilho real para o `QA Runner`, por exemplo:

- cron diário no próprio n8n
- webhook chamado ao final do deploy
- bot do Discord com `/testar-agora`
