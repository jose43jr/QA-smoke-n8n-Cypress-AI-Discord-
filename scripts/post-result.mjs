import fs from 'node:fs'

function readLogSnippet(logPath, maxLines = 220) {
  try {
    const raw = fs.readFileSync(logPath, 'utf8')
    const lines = raw.split(/\r?\n/)
    const tail = lines.slice(Math.max(0, lines.length - maxLines))
    return tail.join('\n').trim()
  } catch {
    return ''
  }
}

async function main() {
  const callbackUrl = process.env.CALLBACK_URL
  if (!callbackUrl) {
    console.error('Missing CALLBACK_URL')
    process.exit(2)
  }

  const outcome = process.env.CYPRESS_OUTCOME || 'unknown' // success|failure|cancelled|unknown
  const status = outcome === 'success' ? 'pass' : outcome === 'failure' ? 'fail' : 'unknown'

  const payload = {
    status,
    baseUrl: process.env.BASE_URL || '',
    suite: process.env.SUITE || 'smoke',
    traceId: process.env.TRACE_ID || '',
    runUrl: process.env.RUN_URL || '',
    sha: process.env.SHA || '',
    logSnippet: readLogSnippet(process.env.LOG_PATH || 'cypress-run.log')
  }

  const headers = { 'content-type': 'application/json' }
  if (process.env.CALLBACK_TOKEN) headers['x-qa-token'] = process.env.CALLBACK_TOKEN

  const res = await fetch(callbackUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  })

  const text = await res.text().catch(() => '')
  if (!res.ok) {
    console.error(`Callback failed: ${res.status} ${res.statusText}`)
    if (text) console.error(text.slice(0, 1000))
    process.exit(1)
  }

  console.log('Callback OK')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

