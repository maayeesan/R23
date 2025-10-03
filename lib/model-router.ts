/**
 * Model Router for AI Service
 * Determines which model to use based on capabilities and user context
 */

export interface ModelCapability {
  local: boolean;
  code: boolean;
  tokens: number;
  latency: 'low' | 'medium' | 'high';
  cost: 'free' | 'low' | 'medium' | 'high';
}

export interface ModelInfo {
  name: string;
  type: 'local' | 'cloud';
  capabilities: ModelCapability;
}

export interface ModelSelectionCriteria {
  requiredCapabilities: string[];
  userId?: string;
  costSensitive?: boolean;
  latencySensitive?: boolean;
}

// Model capability matrix
const MODEL_CAPABILITIES: Record<string, ModelCapability> = {
  'tinyllama': { 
    local: true, 
    code: false, 
    tokens: 2048, 
    latency: 'low', 
    cost: 'free' 
  },
  'phi3:mini': { 
    local: true, 
    code: true, 
    tokens: 4096, 
    latency: 'medium', 
    cost: 'free' 
  },
  'biomistral:7b': { 
    local: true, 
    code: true, 
    tokens: 8192, 
    latency: 'high', 
    cost: 'free' 
  },
  'gemini-2.5-flash': { 
    local: false, 
    code: true, 
    tokens: 256000, 
    latency: 'medium', 
    cost: 'low' 
  },
  'gemini-1.5-pro': { 
    local: false, 
    code: true, 
    tokens: 2097152, 
    latency: 'high', 
    cost: 'medium' 
  }
};

// Available models
const AVAILABLE_MODELS: ModelInfo[] = [
  { name: 'tinyllama', type: 'local', capabilities: MODEL_CAPABILITIES['tinyllama'] },
  { name: 'phi3:mini', type: 'local', capabilities: MODEL_CAPABILITIES['phi3:mini'] },
  { name: 'biomistral:7b', type: 'local', capabilities: MODEL_CAPABILITIES['biomistral:7b'] },
  { name: 'gemini-2.5-flash', type: 'cloud', capabilities: MODEL_CAPABILITIES['gemini-2.5-flash'] },
  { name: 'gemini-1.5-pro', type: 'cloud', capabilities: MODEL_CAPABILITIES['gemini-1.5-pro'] }
];

/**
 * Choose the best model based on criteria
 */
export function chooseModel(criteria: ModelSelectionCriteria): ModelInfo {
  // Filter models by required capabilities
  let eligibleModels = AVAILABLE_MODELS.filter(model => {
    return criteria.requiredCapabilities.every(cap => {
      switch (cap) {
        case 'code':
          return model.capabilities.code;
        case 'large-context':
          return model.capabilities.tokens >= 8192;
        case 'low-latency':
          return model.capabilities.latency === 'low';
        default:
          return true;
      }
    });
  });

  // If no models meet all criteria, relax constraints
  if (eligibleModels.length === 0) {
    eligibleModels = AVAILABLE_MODELS;
  }

  // Sort by preference:
  // 1. Prefer cloud models for code generation if cost/latency allows
  // 2. Prefer local models for privacy/latency
  // 3. Consider token limits
  eligibleModels.sort((a, b) => {
    // If cost sensitive, prefer local models
    if (criteria.costSensitive) {
      if (a.type === 'local' && b.type === 'cloud') return -1;
      if (a.type === 'cloud' && b.type === 'local') return 1;
    }
    
    // If latency sensitive, prefer models with lower latency
    if (criteria.latencySensitive) {
      const latencyOrder = { 'low': 0, 'medium': 1, 'high': 2 };
      return latencyOrder[a.capabilities.latency] - latencyOrder[b.capabilities.latency];
    }
    
    // Prefer models with higher token limits
    return b.capabilities.tokens - a.capabilities.tokens;
  });

  // Return the best model
  return eligibleModels[0];
}

/**
 * Get model capabilities for debugging
 */
export function getModelCapabilities(): Record<string, ModelCapability> {
  return MODEL_CAPABILITIES;
}

/**
 * Get all available models
 */
export function getAvailableModels(): ModelInfo[] {
  return AVAILABLE_MODELS;
}