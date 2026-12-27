import { GENERIC_ACP_DIALECT } from '../acp/acp-dialects/acp-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import type { AgentSessionModelOption } from '../../shared/agent-session/options/model-catalog/agent-session-model-option'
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

const DOUBAO_EFFORT_LABELS: Readonly<Record<string, string>> = {
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Extra high',
  max: 'Max'
}

type JsonObject = Record<string, unknown>

function asJsonObject(value: unknown): JsonObject | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null
}

/** Parses `doubao model list --json`, ignoring interleaved `[cli-chat]` log lines. */
export function parseDoubaoModelListing(stdout: string): AgentSessionModelOption[] {
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line.startsWith('{')) {
      continue
    }
    let parsed: JsonObject | null
    try {
      parsed = asJsonObject(JSON.parse(line))
    } catch {
      continue
    }
    if (parsed?.type !== 'result') {
      continue
    }
    const result = asJsonObject(parsed.result)
    if (result?.type !== 'model_list' || !Array.isArray(result.models)) {
      continue
    }
    const models: AgentSessionModelOption[] = []
    for (const entry of result.models) {
      const model = asJsonObject(entry)
      if (!model) {
        continue
      }
      const id = typeof model.id === 'string' ? model.id : ''
      if (!id) {
        continue
      }
      const label = typeof model.name === 'string' && model.name.length > 0 ? model.name : id
      const efforts = Array.isArray(model.efforts)
        ? model.efforts.flatMap((effort) =>
            typeof effort === 'string' && effort.length > 0
              ? [{ value: effort, label: DOUBAO_EFFORT_LABELS[effort] ?? effort }]
              : []
          )
        : []
      const effortsKnown = Array.isArray(model.efforts) && model.efforts.length > 0
      const defaultEffort =
        typeof model.default_effort === 'string' ? model.default_effort : undefined
      models.push({
        id,
        label,
        isDefault: Boolean(model.is_default),
        efforts,
        defaultEffort,
        declaredDefaultEffort: defaultEffort ?? null,
        ...(effortsKnown ? {} : { effortsKnown: false as const })
      })
    }
    return models
  }
  return []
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
  // Only a logged-in CLI lists the account's models; `model list --json` avoids opening a session.
  modelDiscovery: {
    kind: 'command',
    args: ['model', 'list', '--json'],
    parse: parseDoubaoModelListing,
    listingNamesConfiguredModel: true
  },
  transcriptImport: null,
  sessionHistory: DOUBAO_SESSION_HISTORY
}