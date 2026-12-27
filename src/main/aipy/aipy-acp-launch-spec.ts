import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { getAppEnvironment, hasAppEnvironment } from '../../shared/app-lifecycle/app-environment'
import { agentSessionSetupFor } from '../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { GENERIC_ACP_DIALECT } from '../acp/acp-dialects/acp-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import type { StructuredAgentSessionHistory } from '../native-chat/conversation-adoption/structured-agent-cli-conversations'

// AiPy keeps its configuration and LLM credentials under the user's home (`~/.aipyapp`); the
// pinned home variable records which profile each chat ran on.
const AIPY_HOME_VARIABLE = process.platform === 'win32' ? 'USERPROFILE' : 'HOME'

// The bridge stores aipy's own task.json files; Orca lists no CLI rows or resume flags for them.
const AIPY_SESSION_HISTORY: StructuredAgentSessionHistory = {
  rowAgents: [],
  rowSessionId: (link) => link.handle.nativeId,
  parseResumeArgs: () => null
}

const FALLBACK_AIPY_BRIDGE_PATH =
  'C:\\Users\\Sam\\WorkBuddy\\2026-12-27-18-46-59\\acp_bridge.py'

function resolveAipyBridgePath(): string {
  const candidates: string[] = []
  const configured = process.env.AIPY_ACP_BRIDGE_PATH?.trim()
  if (configured) {
    candidates.push(configured)
  }
  if (hasAppEnvironment()) {
    try {
      candidates.push(join(getAppEnvironment().getPath('userData'), 'bridges', 'aipy_acp_bridge.py'))
    } catch {
      // Fall through to the shared user script when the app environment is unavailable.
    }
  }
  candidates.push(FALLBACK_AIPY_BRIDGE_PATH)
  return candidates.find((candidate) => existsSync(candidate)) ?? FALLBACK_AIPY_BRIDGE_PATH
}

const AIPY_ACP_COMMAND = process.env.AIPY_PYTHON_PATH?.trim() || 'python'

export const AIPY_ACP_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'aipy',
  command: AIPY_ACP_COMMAND,
  args: () => [resolveAipyBridgePath()],
  env: {},
  dialect: GENERIC_ACP_DIALECT,
  loginCommand: agentSessionSetupFor('aipy')?.loginCommand ?? [],
  account: directoryAccountBinding(AIPY_HOME_VARIABLE, (homePath) => homePath),
  installDirectories: () => [],
  // The bridge returns only a session_id from new_session and does not advertise ACP modes or
  // model lists; AiPy runs with the LLM configured in ~/.aipyapp.
  modelDiscovery: {
    kind: 'unavailable',
    reason: 'AiPy uses its configured model from ~/.aipyapp'
  },
  transcriptImport: null,
  sessionHistory: AIPY_SESSION_HISTORY
}