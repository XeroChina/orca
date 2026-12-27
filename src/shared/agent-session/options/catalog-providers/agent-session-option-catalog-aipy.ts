import type { AgentSessionOptionCatalog } from './agent-session-option-catalog-types'

// The AiPy ACP bridge does not advertise models or session config options; AiPy uses the LLM
// configured in ~/.aipyapp.
export const AIPY_SESSION_OPTION_CATALOG: AgentSessionOptionCatalog = {
  models: [],
  modelApply: {}
}