import { existsSync } from 'node:fs'
import {
  getGitBashCandidatePaths,
  isGitForWindowsBashPath
} from '../../pty/shell-startup/git-bash-paths'

export const CLAUDE_CODE_GIT_BASH_PATH_ENV = 'CLAUDE_CODE_GIT_BASH_PATH'

export type ClaudeGitBashEnvOptions = {
  platform?: NodeJS.Platform
  exists?: (path: string) => boolean
}

function findEnvKey(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
  name: string
): string | undefined {
  const normalized = name.toLowerCase()
  return Object.keys(env).find((key) => key.toLowerCase() === normalized)
}

function readConfiguredGitBashPath(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>
): string | undefined {
  const key = findEnvKey(env, CLAUDE_CODE_GIT_BASH_PATH_ENV)
  const value = key ? env[key]?.trim() : undefined
  return value || undefined
}

/** Locate Git for Windows bash using Orca's resolver (standard, custom, and Scoop installs). */
export function resolveClaudeGitBashPath(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
  options: ClaudeGitBashEnvOptions = {}
): string | null {
  if ((options.platform ?? process.platform) !== 'win32') {
    return null
  }
  const exists = options.exists ?? existsSync
  for (const candidate of getGitBashCandidatePaths(env)) {
    if (isGitForWindowsBashPath(candidate) && exists(candidate)) {
      return candidate
    }
  }
  return null
}

/**
 * Claude Code runs Windows hooks through Git Bash. Without an explicit path it does not
 * recognize Scoop's shim layout, so forward the Git Bash path Orca resolved for terminals.
 */
export function withClaudeGitBashPathEnv<T extends Record<string, string | undefined>>(
  env: T,
  options: ClaudeGitBashEnvOptions = {}
): T {
  if ((options.platform ?? process.platform) !== 'win32') {
    return env
  }
  if (readConfiguredGitBashPath(env)) {
    return env
  }
  const gitBashPath = resolveClaudeGitBashPath(env, options)
  if (!gitBashPath) {
    return env
  }
  const next: Record<string, string | undefined> = { ...env }
  const existingKey = findEnvKey(next, CLAUDE_CODE_GIT_BASH_PATH_ENV)
  if (existingKey && existingKey !== CLAUDE_CODE_GIT_BASH_PATH_ENV) {
    delete next[existingKey]
  }
  next[CLAUDE_CODE_GIT_BASH_PATH_ENV] = gitBashPath
  return next as T
}

/** Set CLAUDE_CODE_GIT_BASH_PATH in the current environment so all spawned agents see it. */
export function applyClaudeGitBashPathEnv(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
  options: ClaudeGitBashEnvOptions = {}
): void {
  const next = withClaudeGitBashPathEnv(env, options)
  if (next === env) {
    return
  }
  const existingKey = findEnvKey(env, CLAUDE_CODE_GIT_BASH_PATH_ENV)
  if (existingKey && existingKey !== CLAUDE_CODE_GIT_BASH_PATH_ENV) {
    delete env[existingKey]
  }
  env[CLAUDE_CODE_GIT_BASH_PATH_ENV] = next[CLAUDE_CODE_GIT_BASH_PATH_ENV]
}