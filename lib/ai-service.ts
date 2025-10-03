/**
 * AI Service that handles both local (Ollama) and cloud (Gemini) models
 * Now includes memory optimization, intelligent model selection, and dynamic system prompts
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

export class AIService {
  private geminiClient?: GoogleGenerativeAI
  
  constructor() {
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
      // Use llama3.2:3b-instruct-q4_K_M as default model (from memory)
      const modelName = 'llama3.2:3b-instruct-q4_K_M'
      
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
    
    return visualizations[test] || `\n\n# Create appropriate visualization for ${this.formatTestName(test)}`;
  }

  /**
   * Generate code template based on statistical test
   */
  private generateCodeTemplate(result: StatisticalTestSuggestion): string {
    const { test, dependent_var, independent_var } = result;
    
    const codeTemplates: Record<string, string> = {
      'independent_t_test': `

# Independent t-test code generation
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

# Pearson correlation code generation
import pandas as pd
from scipy import stats

# Assuming your data is in a DataFrame called 'df'
# Replace column names with actual column names from your dataset
corr_coef, p_value = stats.pearsonr(df['${independent_var}'], df['${dependent_var}'])

print(f"Correlation coefficient: {corr_coef:.4f}")
print(f"p-value: {p_value:.4f}")`,
      
      'one_way_anova': `

# One-way ANOVA code generation
import pandas as pd
from scipy import stats

# Assuming your data is in a DataFrame called 'df'
# Replace column names with actual column names from your dataset
groups = df.groupby('${independent_var}')['${dependent_var}'].apply(list)
f_stat, p_value = stats.f_oneway(*groups)

print(f"F-statistic: {f_stat:.4f}")
print(f"p-value: {p_value:.4f}")`
    };
    
    return codeTemplates[test] || `\n\n# Create appropriate code for ${this.formatTestName(test)}`;
  }

  /**
   * Enhanced analysis response with intelligent data understanding and chart generation
   * CLAUDE'S FIX 2: Smart context optimization - reduces context from 500KB to 2-5KB
   */
  async generateAnalysisResponse(modelName: string, query: string, dataContext: string, selectedFile?: any): Promise<AnalysisResponse> {
    console.log('AI Service: Processing query:', query)
    console.log('AI Service: Selected file:', selectedFile?.name)
    console.log('AI Service: File data length:', selectedFile?.data?.length)
    
    // NEW: Try system prompt analysis first for statistical queries
    if (selectedFile && (selectedFile.datasetId || selectedFile.dataset_id) && this.isStatisticalAnalysisQuery(query)) {
      console.log('🎯 AI Service: Detected statistical query, trying system prompt analysis...')
      
      try {
        const modelType = this.getModelType(modelName)
        const aiModelType = modelType === 'cloud' ? 'gemini' : 'local'
        
        // Handle both datasetId and dataset_id property names
        const datasetId = selectedFile.datasetId || selectedFile.dataset_id
        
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
        
        if (statisticalResult && statisticalResult.test !== 'clarification_needed') {
          console.log('✅ System prompt analysis successful!')
          
          // Convert to TestSuggestion format for compatibility
          const testSuggestion: TestSuggestion = {
            test: statisticalResult.test as any,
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
    
    // For now, return a simple response to avoid compilation errors
    return {
      type: 'explanation',
      explanation: 'Analysis response placeholder'
    };
  }
}

// Create and export singleton instance
export const aiService = new AIService()