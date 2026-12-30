import { describe, expect, it } from 'vitest'
import {
  CLAUDE_CODE_GIT_BASH_PATH_ENV,
  applyClaudeGitBashPathEnv,
  resolveClaudeGitBashPath,
  withClaudeGitBashPathEnv
} from './claude-git-bash-env'

const SCOOP = 'C:\\Users\\me\\scoop'
const SCOOP_BASH = `${SCOOP}\\apps\\git\\current\\bin\\bash.exe`
const DEFAULT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe'

function existsOnly(...paths: string[]): (path: string) => boolean {
  const existing = new Set(paths.map((path) => path.toLowerCase()))
  return (path) => existing.has(path.toLowerCase())
}

describe('Claude Code Git Bash environment', () => {
  it('resolves Scoop Git Bash from GIT_INSTALL_ROOT', () => {
    const env = {
      ProgramFiles: 'C:\\Program Files',
      GIT_INSTALL_ROOT: `${SCOOP}\\apps\\git\\current`
    }
    expect(
      resolveClaudeGitBashPath(env, {
        platform: 'win32',
        exists: existsOnly(SCOOP_BASH)
      })
    ).toBe(SCOOP_BASH)
  })

  it('resolves Scoop Git Bash from SCOOP when shims are not on PATH', () => {
    const env = {
      ProgramFiles: 'C:\\Program Files',
      SCOOP,
      Path: 'C:\\Windows\\System32'
    }
    expect(
      resolveClaudeGitBashPath(env, {
        platform: 'win32',
        exists: existsOnly(SCOOP_BASH)
      })
    ).toBe(SCOOP_BASH)
  })

  it('resolves a standard Git for Windows install', () => {
    const env = { ProgramFiles: 'C:\\Program Files' }
    expect(
      resolveClaudeGitBashPath(env, {
        platform: 'win32',
        exists: existsOnly(DEFAULT_BASH)
      })
    ).toBe(DEFAULT_BASH)
  })

  it('adds CLAUDE_CODE_GIT_BASH_PATH without overriding an existing value', () => {
    const env = {
      ProgramFiles: 'C:\\Program Files',
      GIT_INSTALL_ROOT: `${SCOOP}\\apps\\git\\current`
    }
    const options = { platform: 'win32' as const, exists: existsOnly(SCOOP_BASH) }
    expect(withClaudeGitBashPathEnv(env, options)).toEqual({
      ...env,
      [CLAUDE_CODE_GIT_BASH_PATH_ENV]: SCOOP_BASH
    })

    const configured = {
      ...env,
      [CLAUDE_CODE_GIT_BASH_PATH_ENV]: 'D:\\CustomGit\\bin\\bash.exe'
    }
    expect(withClaudeGitBashPathEnv(configured, options)).toBe(configured)
  })

  it('leaves the environment unchanged when Git Bash is missing or the platform is not Windows', () => {
    const env = { ProgramFiles: 'C:\\Program Files' }
    expect(
      withClaudeGitBashPathEnv(env, {
        platform: 'win32',
        exists: () => false
      })
    ).toBe(env)
    expect(
      withClaudeGitBashPathEnv(env, {
        platform: 'darwin',
        exists: () => true
      })
    ).toBe(env)
  })

  it('applies the resolved path in place', () => {
    const env: NodeJS.ProcessEnv = {
      ProgramFiles: 'C:\\Program Files',
      GIT_INSTALL_ROOT: `${SCOOP}\\apps\\git\\current`
    }
    applyClaudeGitBashPathEnv(env, {
      platform: 'win32',
      exists: existsOnly(SCOOP_BASH)
    })
    expect(env[CLAUDE_CODE_GIT_BASH_PATH_ENV]).toBe(SCOOP_BASH)
  })
})