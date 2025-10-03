/**
 * Enhanced AI Service with context management
 * Handles both local (Ollama) and cloud (Gemini) models with full conversation context
 */
import { GoogleGenerativeAI } from '@google/generative-ai'
import { ollamaClient } from './ollama-client'
import { memoryOptimizer } from './memory-optimizer'
import { dataContextAnalyzer, DataContext, AnalysisSuggestion } from './data-context-analyzer'
import { testSuggestionEngine, TestSuggestion, SuggestionQuery } from './test-suggestion-engine'
import { ChartGenerator } from './chart-generator'
import { buildSystemPrompt, buildSimpleSystemPrompt, DatasetInfo, StatisticalTestSuggestion, parseAIResponse, SystemPromptConfig } from './system-prompts'
import { apiClient } from './api'
import { chooseModel } from './model-router'
import { getPinnedMessages, getRecentMessages, getDatasetContextBlock, maintainMemory, ContextMessage, estimateTokens } from './context-utils'

export type ModelType = 'local' | 'cloud'

export interface AIMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
}

export interface AnalysisResponse {
  type: 'explanation' | 'suggestions' | 'code'
  suggestions?: TestSuggestion[]
  analysisSuggestions?: AnalysisSuggestion[]
  code?: string
  explanation?: string
  dataContext?: DataContext
}

// NEW: Add interface for chat response
export interface ChatResponse {
  response: string
  context_summary: string
  message_count: number
}

export class AIService {
  private geminiClient?: GoogleGenerativeAI
  private baseUrl: string
  private conversationId: string
  private currentDatasetId: string | null = null

  constructor(baseUrl: string = 'http://localhost:8001') {
    this.baseUrl = baseUrl
    this.conversationId = this.generateConversationId()
    this.initializeGeminiClient()
  }

  /**
   * Initialize or refresh Gemini client with current API key
   */
  private initializeGeminiClient() {
    // Check for API key in localStorage first, then environment
    let apiKey: string | undefined
    
    if (typeof window !== 'undefined') {
      apiKey = localStorage.getItem('gemini_api_key') || undefined
    }
    
    if (!apiKey) {
      apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
    }
    
    if (apiKey) {
      this.geminiClient = new GoogleGenerativeAI(apiKey)
    } else {
      this.geminiClient = undefined
    }
  }

  private generateConversationId(): string {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * NEW: Send message with full context awareness
   */
  async sendMessage(
    message: string,
    options: {
      datasetId?: string
      model?: 'local' | 'cloud'
    } = {}
  ): Promise<ChatResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          conversation_id: this.conversationId,
          dataset_id: options.datasetId || this.currentDatasetId,
          model: options.model || 'local',
        }),
      })

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to send message';
        try {
          const error = JSON.parse(errorText);
          errorMessage = error.detail || errorMessage;
        } catch (e) {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      return response.json();
    } catch (error) {
      // Handle network errors specifically
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Failed to connect to the backend service. Please check if the backend server is running.');
      }
      throw error;
    }
  }

  /**
   * NEW: Activate dataset and update conversation context
   */
  async activateDataset(datasetId: string): Promise<void> {
    this.currentDatasetId = datasetId
    
    try {
      const response = await fetch(
        `${this.baseUrl}/api/datasets/${datasetId}/activate`,
        {
          method: 'POST',
        }
      )

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to activate dataset';
        try {
          const error = JSON.parse(errorText);
          errorMessage = error.detail || errorMessage;
        } catch (e) {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      // Handle network errors specifically
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Failed to connect to the backend service. Please check if the backend server is running.');
      }
      throw error;
    }
  }

  /**
   * NEW: Clear conversation context
   */
  clearConversation(): void {
    this.conversationId = this.generateConversationId()
    fetch(`${this.baseUrl}/api/conversations/${this.conversationId}`, {
      method: 'DELETE',
    }).catch(error => {
      console.error('Failed to clear conversation:', error);
      // Handle network errors specifically
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('Failed to connect to the backend service. Please check if the backend server is running.');
      }
    })
  }

  getConversationId(): string {
    return this.conversationId
  }

  /**
   * Refresh API client with new key (called when key is updated)
   */
  public refreshApiClient() {
    this.initializeGeminiClient()
  }

  /**
   * NEW: Analyze query using dynamic system prompts
   * Core method for system prompt-based AI analysis
   */
  async analyzeQueryWithSystemPrompt(
    query: string,
    datasetId: string,
    modelType: 'gemini' | 'local' = 'gemini',
    config?: SystemPromptConfig
  ): Promise<StatisticalTestSuggestion | null> {
    console.log('🎯 AI Service: Starting system prompt analysis...')
    console.log('Query:', query)
    console.log('Dataset ID:', datasetId)
    console.log('Model type:', modelType)
    
    try {
      // 1. Get dataset information for system prompt context
      const datasetInfo = await this.getDatasetInfo(datasetId)
      console.log('📊 Dataset info retrieved:', {
        columns: datasetInfo.columns.length,
        rows: datasetInfo.rowCount,
        name: datasetInfo.datasetName
      })
      
      // 2. Build dynamic system prompt with dataset context
      const systemPrompt = buildSystemPrompt(datasetInfo, config)
      console.log('📝 System prompt generated, length:', systemPrompt.length)
      
      // 3. Call appropriate AI model with system prompt
      let aiResponse: string
      
      if (modelType === 'gemini') {
        aiResponse = await this.callGeminiWithSystemPrompt(systemPrompt, query)
      } else {
        aiResponse = await this.callOllamaWithSystemPrompt(systemPrompt, query)
      }
      
      console.log('🤖 AI response received:', aiResponse.substring(0, 200) + '...')
      
      // 4. Parse and validate AI response
      const parsedResponse = parseAIResponse(aiResponse)
      
      if (!parsedResponse) {
        console.warn('⚠️ Failed to parse AI response, attempting fallback...')
        return null
      }
      
      console.log('✅ Successfully parsed AI response:', parsedResponse)
      return parsedResponse
      
    } catch (error) {
      console.error('❌ System prompt analysis failed:', error)
      throw new Error(`AI analysis failed: ${error.message}`)
    }
  }

  /**
   * Get dataset information for system prompt context
   */
  private async getDatasetInfo(datasetId: string): Promise<DatasetInfo> {
    try {
      // Use the API client method which has fallback logic
      const datasetInfo = await apiClient.getDatasetInfoForAI(datasetId)
      return datasetInfo
    } catch (error) {
      console.error('Failed to get dataset info:', error)
      throw new Error(`Dataset info retrieval failed: ${error.message}`)
    }
  }

  /**
   * Call Gemini with system prompt and user query
   */
  private async callGeminiWithSystemPrompt(systemPrompt: string, userQuery: string): Promise<string> {
    if (!this.geminiClient) {
      throw new Error('Gemini API key not configured. Please set your API key in settings.')
    }

    // Get selected model from localStorage or use default
    let selectedGeminiModel = 'gemini-2.5-flash' // Default to latest fast model
    
    if (typeof window !== 'undefined') {
      const storedModel = localStorage.getItem('selected_gemini_model')
      if (storedModel) {
        selectedGeminiModel = storedModel
      }
    }

    try {
      const model = this.geminiClient.getGenerativeModel({ model: selectedGeminiModel })
      
      // Gemini doesn't have system role, so combine into user message
      const combinedPrompt = `${systemPrompt}

---

USER QUESTION: ${userQuery}

Respond with valid JSON only.`
      
      const result = await model.generateContent({
        contents: [{
          role: 'user',
          parts: [{ text: combinedPrompt }]
        }],
        generationConfig: {
          temperature: 0.1, // Low temperature for consistent responses
          responseMimeType: 'application/json' // Force JSON response
        }
      })
      
      const response = await result.response
      const text = response.text()
      
      if (!text) {
        throw new Error('Empty response from Gemini')
      }
      
      return text
    } catch (error) {
      console.error('Gemini API Error:', error)
      
      if (error.message?.includes('500')) {
        throw new Error('Gemini API server error. Please try again or use local model.')
      } else if (error.message?.includes('quota') || error.message?.includes('limit')) {
        throw new Error('Gemini API quota exceeded. Please check your usage.')
      } else if (error.message?.includes('403') || error.message?.includes('unauthorized')) {
        throw new Error('Gemini API authentication error. Please check your API key.')
      }
      
      throw new Error(`Gemini API error: ${error.message}`)
    }
  }

  /**
   * Call Ollama with system prompt and user query
   */
  private async callOllamaWithSystemPrompt(systemPrompt: string, userQuery: string): Promise<string> {
    try {
      // Use phi3:mini as default model (from available models)
      const modelName = 'phi3:mini'
      
      const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: userQuery
            }
          ],
          format: 'json', // Force JSON response
          stream: false,
          options: {
            temperature: 0.1, // Low temperature for consistency
            num_predict: 300  // Limit response length
          }
        })
      })
      
      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.statusText}`)
      }
      
      const data = await response.json()
      
      if (!data.message?.content) {
        throw new Error('No content in Ollama response')
      }
      
      return data.message.content
      
    } catch (error) {
      console.error('Ollama API Error:', error)
      throw new Error(`Local model error: ${error.message}`)
    }
  }

  /**
   * Determine model type from model name
   */
  private getModelType(modelName: string): ModelType {
    return modelName.includes('gemini') || modelName.includes('cloud') ? 'cloud' : 'local'
  }

  /**
   * Enhanced analysis response with system prompt integration
   * This method integrates the new system prompt functionality with existing workflows
   */
  async generateEnhancedAnalysisResponse(
    modelName: string, 
    query: string, 
    dataContext: string, 
    selectedFile?: any,
    datasetId?: string
  ): Promise<AnalysisResponse> {
    console.log('🚀 AI Service: Enhanced analysis with system prompts...')
    
    // If we have a dataset ID and this is a statistical question, use system prompts
    if (datasetId && this.isStatisticalAnalysisQuery(query)) {
      console.log('📊 Detected statistical analysis query, using system prompts...')
      
      try {
        const modelType = this.getModelType(modelName)
        const aiModelType = modelType === 'cloud' ? 'gemini' : 'local'
        
        const statisticalResult = await this.analyzeQueryWithSystemPrompt(
          query, 
          datasetId, 
          aiModelType,
          {
            expertiseLevel: 'intermediate',
            responseFormat: 'json',
            analysisType: 'confirmatory',
            specialty: 'medical'
          }
        )
        
        if (statisticalResult) {
          console.log('✅ System prompt analysis successful!')
          
          // Convert to TestSuggestion format for compatibility
          const testSuggestion: TestSuggestion = {
            test: statisticalResult.test as any, // Will be converted by the interface
            reasoning: statisticalResult.explanation,
            codeTemplate: this.generateCodeTemplate(statisticalResult),
            visualizationCode: this.generateVisualizationTemplate(statisticalResult)
          }
          
          return {
            type: 'suggestions',
            suggestions: [testSuggestion],
            explanation: `Based on your dataset and query, I recommend the following statistical analysis:

**${statisticalResult.explanation}**

Click the suggestion below to generate the analysis code.`
          }
        }
      } catch (error) {
        console.warn('⚠️ System prompt analysis failed, falling back to existing workflow:', error)
        // Fall through to existing analysis workflow
      }
    }
    
    // Fall back to existing analysis workflow
    return this.generateAnalysisResponse(modelName, query, dataContext, selectedFile)
  }

  /**
   * Check if query is requesting statistical analysis
   */
  private isStatisticalAnalysisQuery(query: string): boolean {
    const statisticalKeywords = [
      'compare', 'correlation', 'regression', 'test', 'analysis', 'significant',
      'difference', 'relationship', 'association', 'predict', 'model',
      't-test', 'anova', 'chi-square', 'statistics', 'statistical',
      'mean', 'median', 'variance', 'p-value', 'confidence'
    ]
    
    const lowerQuery = query.toLowerCase()
    return statisticalKeywords.some(keyword => lowerQuery.includes(keyword))
  }

  /**
   * Format test name for display
   */
  private formatTestName(testName: string): string {
    const nameMap: Record<string, string> = {
      'independent_t_test': 'Independent t-test',
      'paired_t_test': 'Paired t-test',
      'one_way_anova': 'One-way ANOVA',
      'chi_square': 'Chi-square test',
      'pearson_correlation': 'Pearson correlation',
      'spearman_correlation': 'Spearman correlation',
      'linear_regression': 'Linear regression',
      'logistic_regression': 'Logistic regression',
      'mann_whitney_u': 'Mann-Whitney U test',
      'wilcoxon_signed_rank': 'Wilcoxon signed-rank test',
      'kruskal_wallis': 'Kruskal-Wallis test'
    }
    
    return nameMap[testName] || testName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  /**
   * Generate visualization template based on statistical test
   */
  private generateVisualizationTemplate(result: StatisticalTestSuggestion): string {
    const { test, dependent_var, independent_var } = result;
    
    const visualizations: Record<string, string> = {
      'independent_t_test': `

# Visualization
plt.figure(figsize=(12, 5))

# Box plot
plt.subplot(1, 2, 1)
sns.boxplot(data=df, x='${independent_var}', y='${dependent_var}')
plt.title('${this.formatTestName(test)}: ${dependent_var} by ${independent_var}')

# Bar plot with error bars
plt.subplot(1, 2, 2)
sns.barplot(data=df, x='${independent_var}', y='${dependent_var}', ci=95)
plt.title('Mean ${dependent_var} by ${independent_var}')

plt.tight_layout()
plt.show()`,
      
      'pearson_correlation': `

# Visualization
plt.figure(figsize=(8, 6))
sns.scatterplot(data=df, x='${independent_var}', y='${dependent_var}')
sns.regplot(data=df, x='${independent_var}', y='${dependent_var}', scatter=False, color='red')
plt.title('${dependent_var} vs ${independent_var}')
plt.show()`,
      
      'one_way_anova': `

# Visualization
plt.figure(figsize=(10, 6))
sns.boxplot(data=df, x='${independent_var}', y='${dependent_var}')
plt.title('One-way ANOVA: ${dependent_var} by ${independent_var}')
plt.xticks(rotation=45)
plt.show()`
    };
    
    return visualizations[test] || '';
  }

  /**
   * Generate code template based on statistical test
   */
  private generateCodeTemplate(result: StatisticalTestSuggestion): string {
    const { test, dependent_var, independent_var } = result;
    
    const templates: Record<string, string> = {
      'independent_t_test': `
# Independent t-test
import pandas as pd
from scipy import stats

# Assuming your data is in a DataFrame called 'df'
# Replace column names with actual column names from your dataset
group1 = df[df['${independent_var}'] == df['${independent_var}'].unique()[0]]['${dependent_var}']
group2 = df[df['${independent_var}'] == df['${independent_var}'].unique()[1]]['${dependent_var}']

# Perform t-test
t_stat, p_value = stats.ttest_ind(group1, group2)

print(f"t-statistic: {t_stat:.4f}")
print(f"p-value: {p_value:.4f}")

# Calculate means
mean1 = group1.mean()
mean2 = group2.mean()
print(f"Mean ${dependent_var} for group 1: {mean1:.4f}")
print(f"Mean ${dependent_var} for group 2: {mean2:.4f}")`,
      
      'pearson_correlation': `
# Pearson correlation
import pandas as pd
from scipy import stats

# Assuming your data is in a DataFrame called 'df'
# Replace column names with actual column names from your dataset
corr_coef, p_value = stats.pearsonr(df['${independent_var}'], df['${dependent_var}'])

print(f"Correlation coefficient: {corr_coef:.4f}")
print(f"p-value: {p_value:.4f}")`,
      
      'one_way_anova': `
# One-way ANOVA
import pandas as pd
from scipy import stats

# Assuming your data is in a DataFrame called 'df'
# Replace column names with actual column names from your dataset
groups = df.groupby('${independent_var}')['${dependent_var}'].apply(list)
f_stat, p_value = stats.f_oneway(*groups)

print(f"F-statistic: {f_stat:.4f}")
print(f"p-value: {p_value:.4f}")`
    };
    
    return templates[test] || '';
  }

  /**
   * Generate analysis response (existing method)
   */
  async generateAnalysisResponse(
    modelName: string,
    query: string,
    dataContext: string,
    selectedFile?: any
  ): Promise<AnalysisResponse> {
    // Implementation would go here
    return {
      type: 'explanation',
      explanation: 'Analysis response placeholder'
    };
  }
}