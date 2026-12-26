import { GENERIC_ACP_DIALECT } from '../acp/acp-dialects/acp-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import { agentSessionSetupFor } from '../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import type { StructuredAgentSessionHistory } from '../native-chat/conversation-adoption/structured-agent-cli-conversations'

// Doubao keeps its data under the user's home (`~/Doubao`), with no dedicated home variable; pinning
// the home variable records the account each chat and its model listing ran on.
const DOUBAO_HOME_VARIABLE = process.platform === 'win32' ? 'USERPROFILE' : 'HOME'

// `doubao --acp` keeps its sessions in its own store; Orca lists no CLI rows and reads no resume flags.
const DOUBAO_SESSION_HISTORY: StructuredAgentSessionHistory = {
  rowAgents: [],
  rowSessionId: (link) => link.handle.nativeId,
  parseResumeArgs: () => null
}

export const DOUBAO_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'doubao',
  command: 'doubao',
  args: () => ['--acp'],
  env: {},
  dialect: GENERIC_ACP_DIALECT,
  loginCommand: agentSessionSetupFor('doubao')?.loginCommand ?? ['doubao', 'login'],
  account: directoryAccountBinding(DOUBAO_HOME_VARIABLE, (homePath) => homePath),
  // Doubao's own session modes govern approvals; Orca writes the matching mode over ACP.
  permissionModeConfig: {
    values: {
      ask: 'default',
      'accept-edits': 'auto',
      auto: 'auto',
      'full-access': 'bypass_permissions'
    }
  },
  installDirectories: () => [],
  // Only a logged-in session lists the account's models; no model IDs are hardcoded.
  modelDiscovery: { kind: 'session', listingNamesConfiguredModel: true },
  transcriptImport: null,
  sessionHistory: DOUBAO_SESSION_HISTORY
}