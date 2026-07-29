import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { env, features } from '@/lib/env'

export class AiNotConfiguredError extends Error {
  constructor() {
    super('AI features are not configured. Set ANTHROPIC_API_KEY.')
    this.name = 'AiNotConfiguredError'
  }
}

/** Sonnet is the right tier here: strong writing, fast, and cheap per call. */
export const AI_MODEL = 'claude-sonnet-5'

let cached: Anthropic | null = null

export function anthropic(): Anthropic {
  if (!features.ai) throw new AiNotConfiguredError()
  cached ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  return cached
}

export const isAiReady = () => features.ai
