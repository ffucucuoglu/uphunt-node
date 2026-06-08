/**
 * Official UpHunt SDK for Node.js & TypeScript.
 *
 * Docs: https://uphunt.io/docs
 *
 * ```ts
 * import { UpHunt } from 'uphunt'
 * const uphunt = new UpHunt({ apiKey: process.env.UPHUNT_API_KEY })
 * const { queueId } = await uphunt.apply({ jobId: '~01abc', coverLetter: 'Hi…' })
 * ```
 */

export type Timeline =
  | 'Less than 1 month'
  | '1 to 3 months'
  | '3 to 6 months'
  | 'More than 6 months'

export type ReasoningEffort = 'low' | 'medium' | 'high'

export type ApplicationStatus =
  | 'processing'
  | 'applied'
  | 'failed'
  | 'not_available'
  | 'not_eligible'
  | 'not_enough_connects'
  | 'logged_out'

export interface Proposal {
  /** USD hourly bid (hourly jobs only). */
  hourlyRate?: number
  /** USD fixed bid (fixed-price jobs only). */
  fixedBid?: number
  timeline?: Timeline
  /** Extra Connects to boost the proposal's visibility. */
  boostBids?: number
}

export interface QuestionAnswer {
  /** 0-indexed position from the job's `screeningQuestions`. */
  position: number
  answer: string
}

export interface ApplyInput {
  /** Ciphertext (`~01abc…`), full Upwork URL, or processed job UUID. */
  jobId: string
  coverLetter: string
  /** Freelancer profileId from `freelancers()`. Defaults to the primary profile. */
  profileId?: string
  proposal?: Proposal
  /** AI-answer remaining screening questions. */
  autoFillOtherQuestions?: boolean
  /** Explicit answers for screening questions. */
  questionAnswers?: QuestionAnswer[]
}

export interface ApplyResponse {
  success: boolean
  queueId: string
  creditsRemaining?: number
  message?: string
}

export interface StatusResponse {
  jobId: string | null
  processedJobId: string | null
  applicationStatus: ApplicationStatus | null
  applicationStatusMessage: string | null
  queueId: string | null
  appliedAt: number | null
  processedAt: number | null
  errorMessage: string | null
}

export interface AppliedJob {
  jobId: string | null
  processedJobId: string | null
  title: string | null
  url: string | null
  platform: 'upwork' | 'linkedin'
  applicationStatus: ApplicationStatus | null
  applicationStatusMessage: string | null
  matchingScore: number | null
  queueId: string | null
  appliedAt: number | null
  processedAt: number | null
  errorMessage: string | null
  coverLetter: string | null
  createdAt: number | null
}

export interface AppliedJobsResponse {
  jobs: AppliedJob[]
  total: number
  limit: number
  offset: number
}

export interface AppliedJobsParams {
  limit?: number
  offset?: number
  status?: ApplicationStatus
}

export interface GenerateProposalInput {
  /** Ciphertext, URL, or processed job UUID. Required unless title+description given. */
  jobId?: string
  jobTitle?: string
  jobDescription?: string
  /** Job listener ID whose custom prompt should be used. */
  feedId?: string
  reasoningEffort?: ReasoningEffort
}

export interface GenerateProposalResponse {
  success: boolean
  proposal: string
}

export interface FreelancerProfile {
  type: 'default'
  name: string
  hourlyRate: number | null
  currency: string
  profileId: string
}

export interface Freelancer {
  id: string
  name: string
  avatarUrl: string | null
  baseHourlyRate: number | null
  profiles: FreelancerProfile[]
}

export interface FreelancersResponse {
  freelancers: Freelancer[]
}

/** Full archived RawUpworkJob document. Shape is open-ended; key fields typed loosely. */
export type Job = Record<string, unknown>

export interface ClientJobsResponse {
  companyId: string
  lastSyncedAt: number
  buyer: Record<string, unknown>
  openJobs: Array<Record<string, unknown>>
  workHistory: Array<Record<string, unknown>>
  archivedCiphers: string[]
  archivedJobIds: string[]
}

export interface UpHuntOptions {
  /** Your UpHunt API key. Falls back to `process.env.UPHUNT_API_KEY`. */
  apiKey?: string
  /** API base URL. Defaults to `https://uphunt.io`. */
  baseUrl?: string
  /** Custom fetch implementation (defaults to global `fetch`; Node 18+). */
  fetch?: typeof fetch
}

/** Thrown for any non-2xx API response. */
export class UpHuntError extends Error {
  readonly status: number
  readonly body: unknown
  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'UpHuntError'
    this.status = status
    this.body = body
  }
}

type Query = Record<string, string | number | boolean | undefined>

function envApiKey(): string | undefined {
  return typeof process !== 'undefined' ? process.env?.UPHUNT_API_KEY : undefined
}

export class UpHunt {
  private readonly apiKey: string
  private readonly baseUrl: string
  private readonly fetchImpl: typeof fetch

  constructor(options: UpHuntOptions = {}) {
    const apiKey = options.apiKey ?? envApiKey()
    if (!apiKey) {
      throw new Error(
        'UpHunt: missing API key. Pass `new UpHunt({ apiKey })` or set UPHUNT_API_KEY.',
      )
    }
    this.apiKey = apiKey
    this.baseUrl = (options.baseUrl ?? 'https://uphunt.io').replace(/\/+$/, '')
    const f = options.fetch ?? globalThis.fetch
    if (!f) {
      throw new Error('UpHunt: no global fetch found. Use Node 18+ or pass `{ fetch }`.')
    }
    this.fetchImpl = f
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    opts: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    const url = new URL(this.baseUrl + path)
    if (opts.query) {
      for (const [k, v] of Object.entries(opts.query)) {
        if (v !== undefined) url.searchParams.set(k, String(v))
      }
    }

    const headers: Record<string, string> = { 'x-api-key': this.apiKey }
    if (opts.body !== undefined) headers['content-type'] = 'application/json'

    const res = await this.fetchImpl(url, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })

    const text = await res.text()
    let data: unknown
    try {
      data = text ? JSON.parse(text) : undefined
    } catch {
      data = text
    }

    if (!res.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : res.statusText || `HTTP ${res.status}`
      throw new UpHuntError(message, res.status, data)
    }

    return data as T
  }

  /** Queue a proposal submission. One credit is deducted on success. */
  apply(input: ApplyInput): Promise<ApplyResponse> {
    return this.request<ApplyResponse>('POST', '/api/auto-apply-v2/apply', { body: input })
  }

  /** Poll an application's status by `queueId` or `jobId`. */
  status(params: { queueId?: string; jobId?: string }): Promise<StatusResponse> {
    return this.request<StatusResponse>('GET', '/api/auto-apply-v2/status', {
      query: params as Query,
    })
  }

  /** Paginated list of jobs you've applied to. */
  appliedJobs(params: AppliedJobsParams = {}): Promise<AppliedJobsResponse> {
    return this.request<AppliedJobsResponse>('GET', '/api/auto-apply-v2/applied-jobs', {
      query: params as Query,
    })
  }

  /** Generate an AI cover letter for a job. */
  generateProposal(input: GenerateProposalInput): Promise<GenerateProposalResponse> {
    return this.request<GenerateProposalResponse>(
      'POST',
      '/api/auto-apply-v2/generate-proposal',
      { body: input },
    )
  }

  /** List the freelancers in your agency and their profiles. */
  freelancers(): Promise<FreelancersResponse> {
    return this.request<FreelancersResponse>('GET', '/api/auto-apply-v2/freelancers')
  }

  /** Fetch a single archived Upwork job by its ciphertext (`~02…`). */
  getJob(ciphertext: string): Promise<Job> {
    return this.request<Job>('GET', '/api/jobs/by-ciphertext', { query: { cipher: ciphertext } })
  }

  /** Fetch a buyer's open jobs and work history by Upwork companyId. */
  getClientJobs(companyId: string): Promise<ClientJobsResponse> {
    return this.request<ClientJobsResponse>(
      'GET',
      `/api/clients/${encodeURIComponent(companyId)}/jobs`,
    )
  }
}

export default UpHunt
