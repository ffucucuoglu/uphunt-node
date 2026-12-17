# uphunt: Upwork API SDK for Node.js and TypeScript

[![npm](https://img.shields.io/npm/v/uphunt)](https://www.npmjs.com/package/uphunt)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Official **UpHunt** SDK for Node.js and TypeScript: auto-apply to Upwork jobs, fetch archived job & client data, and generate AI proposals, all from your own stack.

- 📚 Full API docs: **https://uphunt.io/docs**
- 🔑 Get an API key: [**UpHunt dashboard**](https://uphunt.io/dashboard), Settings, API

## Install

```bash
npm install uphunt
# or: pnpm add uphunt / yarn add uphunt / bun add uphunt
```

Requires Node 18+ (uses the built-in `fetch`). Fully typed; works in ESM, CommonJS, and edge runtimes.

## Quickstart

```ts
import { UpHunt } from 'uphunt'

const uphunt = new UpHunt({ apiKey: process.env.UPHUNT_API_KEY })

// Apply to a job
const { queueId, creditsRemaining } = await uphunt.apply({
  jobId: '~022053140178050136031',
  coverLetter: "Hi, I'd love to help with this project…",
  proposal: { hourlyRate: 65, timeline: '1 to 3 months' },
})

// Poll status
const status = await uphunt.status({ queueId })
console.log(status.applicationStatus) // 'processing' | 'applied' | …
```

If you omit `apiKey`, the client reads `UPHUNT_API_KEY` from the environment.

## Methods

| Method | REST endpoint |
|---|---|
| `apply(input)` | `POST /api/auto-apply-v2/apply` |
| `status({ queueId, jobId })` | `GET /api/auto-apply-v2/status` |
| `appliedJobs({ limit, offset, status })` | `GET /api/auto-apply-v2/applied-jobs` |
| `generateProposal(input)` | `POST /api/auto-apply-v2/generate-proposal` |
| `freelancers()` | `GET /api/auto-apply-v2/freelancers` |
| `getJob(ciphertext)` | `GET /api/jobs/by-ciphertext` |
| `getClientJobs(companyId)` | `GET /api/clients/:companyId/jobs` |

## Error handling

Any non-2xx response throws an `UpHuntError` with `.status` and `.body`:

```ts
import { UpHunt, UpHuntError } from 'uphunt'

try {
  await uphunt.apply({ jobId: '~01abc', coverLetter: '…' })
} catch (err) {
  if (err instanceof UpHuntError) {
    console.error(err.status, err.message, err.body)
  }
}
```

## Generating a proposal then applying

```ts
const { proposal } = await uphunt.generateProposal({ jobId: '~01abc', reasoningEffort: 'medium' })
await uphunt.apply({ jobId: '~01abc', coverLetter: proposal })
```

## Related

- [uphunt-mcp](https://github.com/ffucucuoglu/uphunt-mcp): the same data inside Claude, Cursor and any MCP client
- [uphunt for Python](https://github.com/ffucucuoglu/uphunt-python)
- [Upwork jobs dataset](https://github.com/ffucucuoglu/upwork-jobs-dataset): free sample and market statistics
- [uphunt.io](https://uphunt.io): AI-scored Upwork job alerts and proposals

Not affiliated with, endorsed by or sponsored by Upwork.

## License

MIT © UpHunt
