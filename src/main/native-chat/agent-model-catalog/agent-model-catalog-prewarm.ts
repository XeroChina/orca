import type { AgentSessionAccountHome } from '../../../shared/agent-session/lifecycle/accounts/agent-session-account-home'
import type {
  AgentModelCatalogService,
  AgentModelCatalogServiceDeps
} from './agent-model-catalog-service-contract'
import { agentModelCatalogFingerprint } from './agent-model-catalog-fingerprint'

export async function newChatCatalogKey(
  deps: Pick<AgentModelCatalogServiceDeps, 'resolveAccountHome'>,
  agent: string,
  folder?: string
): Promise<{ fingerprint: string; accountHome: AgentSessionAccountHome } | null> {
  let accountHome: AgentSessionAccountHome
  try {
    accountHome = await deps.resolveAccountHome(agent)
  } catch {
    return null
  }
  return {
    fingerprint: agentModelCatalogFingerprint({ agent, accountHome, wslDistro: null, folder }),
    accountHome
  }
}

export async function prewarmAgentModelCatalog(
  deps: AgentModelCatalogServiceDeps,
  signal: AbortSignal,
  read: AgentModelCatalogService['read']
): Promise<void> {
  // Why: startup/background model-catalog probing spawns every known agent CLI in parallel;
  // catalogs are now probed on demand when a chat actually needs them.
  void deps
  void signal
  void read
}
