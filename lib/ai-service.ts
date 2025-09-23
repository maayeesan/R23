/**
 * AI Service that handles both local (Ollama) and cloud (Gemini) models
 * Now includes memory optimization and intelligent model selection
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { ollamaClient } from './ollama-client'
import { memoryOptimizer } from './memory-optimizer'
import { dataContextAnalyzer, DataContext, AnalysisSuggestion } from './data-context-analyzer'
import { testSuggestionEngine, TestSuggestion, SuggestionQuery } from './test-suggestion-engine'
import { ChartGenerator } from './chart-generator'

export type ModelType = 'local' | 'cloud'

export interface AIMessage {
  role: 'user' | 'assistant'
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
   * Determine model type from model name
   */
  private getModelType(modelName: string): ModelType {
    return modelName.includes('gemini') || modelName.includes('cloud') ? 'cloud' : 'local'
  }

  /**
   * Enhanced analysis response with intelligent data understanding and chart generation
   */
  async generateAnalysisResponse(modelName: string, query: string, dataContext: string, selectedFile?: any): Promise<AnalysisResponse> {
    console.log('AI Service: Processing query:', query)
    console.log('AI Service: Selected file:', selectedFile?.name)
    console.log('AI Service: File data length:', selectedFile?.data?.length)
    
    // Check if user is requesting a chart/visualization - but still use AI for understanding
    const isChartRequest = this.isChartRequest(query)
    if (isChartRequest && selectedFile) {
      console.log('AI Service: Detected chart request, checking if it\'s a suggestion request...')
      
      // Check if user is asking for visualization suggestions
      const isSuggestionOnlyRequest = this.isVisualizationSuggestionRequest(query)
      
      if (isSuggestionOnlyRequest) {
        console.log('AI Service: Detected visualization suggestion request, generating suggestions...')
        // Generate visualization suggestions instead of direct code
        try {
          const suggestions = await this.generateVisualizationSuggestions(modelName, query, dataContext, selectedFile)
          return {
            type: 'suggestions',
            suggestions: suggestions,
            explanation: 'I\'ve analyzed your data and here are visualization options you can create. Please select one to generate the code.'
          }
        } catch (error) {
          console.warn('AI visualization suggestion generation failed:', error)
          // Fallback to template-based suggestions
          const templateSuggestions = this.generateTemplateVisualizationSuggestions(selectedFile, query)
          if (templateSuggestions.length > 0) {
            return {
              type: 'suggestions',
              suggestions: templateSuggestions,
              explanation: 'Here are visualization options based on your data structure. Please select one to generate the code.'
            }
          }
        }
      }
      
      // Use AI to understand the specific request and generate appropriate code
      try {
        const code = await this.generateAnalysisCode(modelName, query, dataContext)
        return {
          type: 'code',
          code: code,
          explanation: 'Generated chart code based on your specific request using AI analysis.'
        }
      } catch (error) {
        console.warn('AI chart generation failed, falling back to template generator:', error)
        // Only fall back to template generator if AI fails
        const availableColumns = selectedFile.data.length > 0 ? Object.keys(selectedFile.data[0]) : []
        const chartData = ChartGenerator.generateChartFromRequest(query, availableColumns)
        
        if (chartData) {
          console.log('AI Service: Generated chart code using fallback template')
          return {
            type: 'code',
            code: chartData.code,
            explanation: `## ${chartData.chartType} Generated (Fallback)

${chartData.description}

The chart will be automatically displayed in the dashboard with a save button once you run this code.`
          }
        }
      }
    }
    
    // First-time data analysis: explain the dataset
    const isExplorationQuery = selectedFile && this.isDataExplorationQuery(query)
    console.log('AI Service: Is data exploration query?', isExplorationQuery)
    
    if (isExplorationQuery) {
      console.log('AI Service: Detected data exploration query, analyzing dataset...')
      try {
        console.log('AI Service: Starting data context analysis...')
        const context = dataContextAnalyzer.analyzeDataset(selectedFile.data, selectedFile.name)
        console.log('AI Service: Data context generated:', context)
        
        console.log('AI Service: Generating explanation...')
        const explanation = dataContextAnalyzer.generateDataExplanation(context)
        console.log('AI Service: Generating suggestions...')
        const suggestions = dataContextAnalyzer.generateDetailedAnalysisSuggestions(context)
        
        console.log('AI Service: Generated data explanation successfully')
        console.log('AI Service: Explanation length:', explanation.length)
        console.log('AI Service: Number of suggestions:', suggestions.length)
        
        return {
          type: 'explanation',
          explanation: explanation + "\n\n**What would you like to analyze?** Please let me know your specific research question, and I'll help you choose the appropriate analysis method.",
          dataContext: context,
          analysisSuggestions: suggestions
        }
      } catch (error) {
        console.error('ERROR AI Service: Data context analysis failed:', error)
        console.error('ERROR AI Service: Error details:', error.stack)
        // Still try to provide a basic explanation
        const basicExplanation = `## Dataset Overview: ${selectedFile.name}

This dataset contains **${selectedFile.data.length} records** with **${Object.keys(selectedFile.data[0] || {}).length} variables**.

Columns: ${Object.keys(selectedFile.data[0] || {}).join(', ')}

**What would you like to analyze?**`
        console.log('AI Service: Using fallback explanation')
        return {
          type: 'explanation',
          explanation: basicExplanation
        }
      }
    }
    
    // Try to suggest appropriate statistical tests
    if (selectedFile && this.shouldSuggestTests(query)) {
      try {
        const suggestionQuery: SuggestionQuery = {
          query: query,
          dataContext: {
            columns: selectedFile.data.length > 0 ? Object.keys(selectedFile.data[0]) : [],
            sampleData: selectedFile.data.slice(0, 5),
            rowCount: selectedFile.data.length
          }
        }
        
        const suggestions = await testSuggestionEngine.suggestTests(suggestionQuery)
        
        if (suggestions.length > 0) {
          return {
            type: 'suggestions',
            suggestions: suggestions.slice(0, 3), // Show top 3 suggestions
            explanation: `I found ${suggestions.length} statistical tests that might help with your analysis. Please select the one that best fits your research question.`
          }
        }
      } catch (error) {
        console.warn('Test suggestion failed, falling back to code generation:', error)
      }
    }
    
    // Fallback to direct code generation
    const code = await this.generateAnalysisCode(modelName, query, dataContext)
    return {
      type: 'code',
      code: code,
      explanation: 'Here\'s the analysis code for your query:'
    }
  }

  /**
   * Generate specific code for a selected test
   */
  async generateTestCode(selectedTest: TestSuggestion, modelName: string, query: string, dataContext: string): Promise<string> {
    // Use the pre-generated template with some AI enhancement
    const baseCode = selectedTest.codeTemplate + '\n\n' + selectedTest.visualizationCode
    
    // Optional: enhance with AI if needed
    const enhancementPrompt = `Enhance this statistical analysis code for the query "${query}":

${baseCode}

Make it more specific to the user's request while keeping the core analysis intact.`
    
    try {
      const modelType = this.getModelType(modelName)
      if (modelType === 'local') {
        return await this.generateWithLocalModel(modelName, enhancementPrompt, dataContext)
      } else {
        return await this.generateWithGemini(enhancementPrompt, dataContext)
      }
    } catch (error) {
      // Fallback to template if AI enhancement fails
      console.warn('AI enhancement failed, using template:', error)
      return baseCode
    }
  }

  /**
   * Legacy method for backward compatibility
   */
  async generateAnalysisCode(modelName: string, query: string, dataContext: string): Promise<string> {
    const modelType = this.getModelType(modelName)
    
    // Optimize prompt based on memory constraints
    const optimizedDataContext = await memoryOptimizer.optimizePrompt(dataContext, modelName)
    
    // Preload model if memory allows
    if (modelType === 'local') {
      await memoryOptimizer.preloadModel(modelName)
    }
    
    if (modelType === 'local') {
      return this.generateWithLocalModel(modelName, query, optimizedDataContext)
    } else {
      return this.generateWithGemini(query, optimizedDataContext)
    }
  }

  /**
   * Generate response using local Ollama model
   */
  private async generateWithLocalModel(modelName: string, query: string, dataContext: string): Promise<string> {
    try {
      const prompt = this.buildAnalysisPrompt(query, dataContext)
      return await ollamaClient.query(modelName, prompt)
    } catch (error) {
      throw new Error(`Local model error: ${error}`)
    }
  }

  /**
   * Generate response using Google Gemini
   */
  private async generateWithGemini(query: string, dataContext: string): Promise<string> {
    if (!this.geminiClient) {
      throw new Error('Gemini API key not configured. Please set NEXT_PUBLIC_GEMINI_API_KEY in your environment.')
    }

    try {
      const model = this.geminiClient.getGenerativeModel({ model: 'gemini-1.5-flash' })
      const prompt = this.buildAnalysisPrompt(query, dataContext)
      
      const result = await model.generateContent(prompt)
      const response = await result.response
      const text = response.text()
      
      if (!text) {
        throw new Error('Empty response from Gemini')
      }
      
      return text
    } catch (error) {
      throw new Error(`Gemini API error: ${error}`)
    }
  }

  /**
   * Build analysis prompt for medical data
   */
  private buildAnalysisPrompt(userQuery: string, dataContext: string): string {
    return `You are a medical data analysis assistant. Before generating any code, FIRST provide a clear explanation of what analysis you will perform and why.

Start your response with a brief explanation section like this:
## Analysis Plan

**What we're going to do:**
[Explain the specific analysis in 2-3 sentences]

**Why this analysis matters:**
[Medical/clinical relevance in 1-2 sentences]

**Statistical methods:**
[Brief list of statistical tests or visualizations]

Then provide the Python code.

## Important Implementation Details:

### Data Access:
- The dataset is already loaded as 'df' variable - DO NOT try to load CSV files
- Use df directly for all analysis
- For DuckDB queries, the database connection and v_user_data view are available

### Blood Pressure Analysis:
- When creating blood pressure charts, use direct DuckDB queries to avoid encoding issues
- Use v_user_data view which contains the active dataset
- Calculate means and standard errors using SQL for better performance
- Create dual plots: bar charts + box plots for comprehensive visualization
- Include statistical summaries: means, standard deviations, sample sizes, pulse pressure

### Code Requirements:
- Use matplotlib.pyplot as plt and seaborn for visualizations
- Set figure size to (12, 8) or (15, 6) for dual plots
- Include proper titles, labels, and legends
- Add value labels on bars when appropriate
- Use plt.show() to display charts
- Print summary statistics and key findings
- DO NOT use Unicode/emoji characters in print statements (Windows compatibility)
- Use plain ASCII text only in all print statements

EXAMPLE CORRECT RESPONSE FORMAT:
## Analysis Plan

**What we're going to do:**
We'll compare blood pressure changes between treatment groups using t-tests and visualizations to assess treatment effectiveness.

**Why this analysis matters:**
This helps determine if the new treatment significantly reduces blood pressure compared to standard care, which is crucial for regulatory approval.

**Statistical tests we'll use:**
- Independent samples t-test for group comparisons
- Descriptive statistics for baseline characteristics
- Box plots for visual comparison

## Python Code

\`\`\`python
# df is already loaded - just use it!
print("Dataset shape:", df.shape)
# ... rest of analysis code
\`\`\`

User Query: ${userQuery}

Data Context:
${dataContext}

Python Code:`
  }

  /**
   * Chat with the AI model using conversation history with memory optimization
   */
  async chat(modelName: string, messages: AIMessage[], dataContext?: string): Promise<string> {
    const modelType = this.getModelType(modelName)
    
    // Build conversation context
    const conversationText = messages.map(msg => 
      `${msg.role.toUpperCase()}: ${msg.content}`
    ).join('\n\n')
    
    const contextualPrompt = dataContext 
      ? `${dataContext}

Conversation:
${conversationText}

ASSISTANT:`
      : `${conversationText}\n\nASSISTANT:`
    
    // Optimize prompt for memory efficiency
    const optimizedPrompt = await memoryOptimizer.optimizePrompt(contextualPrompt, modelName)
    
    // Preload model if local and memory allows
    if (modelType === 'local') {
      await memoryOptimizer.preloadModel(modelName)
    }
    
    if (modelType === 'local') {
      return await ollamaClient.query(modelName, optimizedPrompt)
    } else {
      return this.generateWithGemini(conversationText, dataContext || '')
    }
  }

  /**
   * Check if a model is available
   */
  async isModelAvailable(modelName: string): Promise<boolean> {
    const modelType = this.getModelType(modelName)
    
    if (modelType === 'local') {
      try {
        const installedModels = await ollamaClient.listInstalledModels()
        return installedModels.some(m => m.includes(modelName.split(':')[0]))
      } catch {
        return false
      }
    } else {
      // For cloud models, check if API key is configured
      return !!this.geminiClient
    }
  }

  /**
   * Get available models with memory optimization recommendations
   */
  async getAvailableModels(): Promise<Array<{id: string, name: string, type: ModelType, available: boolean, recommended?: boolean, memoryOptimal?: boolean}>> {
    const models = []
    
    // Get memory profile for optimization
    const memoryProfile = await memoryOptimizer.getMemoryProfile()
    
    // Add local models
    try {
      const installedModels = await ollamaClient.listInstalledModels()
      for (const model of installedModels) {
        const isRecommended = model === memoryProfile.recommendedModel
        const isMemoryOptimal = await this.isModelMemoryOptimal(model)
        
        models.push({
          id: model,
          name: model,
          type: 'local' as ModelType,
          available: true,
          recommended: isRecommended,
          memoryOptimal: isMemoryOptimal
        })
      }
    } catch (error) {
      console.warn('Failed to get local models:', error)
    }
    
    // Add cloud models
    const isGeminiOptimal = memoryProfile.recommendedModel === 'gemini-1.5-flash'
    models.push({
      id: 'gemini-1.5-flash',
      name: 'Google Gemini (Cloud)',
      type: 'cloud' as ModelType,
      available: !!this.geminiClient,
      recommended: isGeminiOptimal,
      memoryOptimal: true // Cloud models don't use local memory
    })
    
    return models
  }

  /**
   * Check if a model is memory optimal for current system
   */
  private async isModelMemoryOptimal(modelName: string): Promise<boolean> {
    try {
      const memoryProfile = await memoryOptimizer.getMemoryProfile()
      return memoryProfile.recommendedModel === modelName
    } catch {
      return false
    }
  }

  /**
   * Get intelligent model recommendation based on query complexity
   */
  async getModelRecommendation(query: string, complexity?: 'low' | 'medium' | 'high'): Promise<{
    modelName: string
    reasoning: string
    fallback?: string
    memoryEfficient: boolean
  }> {
    // Determine complexity if not provided
    if (!complexity) {
      complexity = this.determineQueryComplexity(query)
    }
    
    const recommendation = await memoryOptimizer.getOptimalModelForQuery(query.length, complexity)
    
    return {
      modelName: recommendation.modelName,
      reasoning: recommendation.reasoning,
      fallback: recommendation.fallback,
      memoryEfficient: recommendation.modelName !== 'biomistral:7b' // 7B models use more memory
    }
  }

  /**
   * Determine query complexity based on content
   */
  private determineQueryComplexity(query: string): 'low' | 'medium' | 'high' {
    const lowerQuery = query.toLowerCase()
    
    // High complexity indicators
    if (lowerQuery.includes('machine learning') ||
        lowerQuery.includes('deep analysis') ||
        lowerQuery.includes('regression') ||
        lowerQuery.includes('correlation matrix') ||
        lowerQuery.includes('statistical modeling')) {
      return 'high'
    }
    
    // Medium complexity indicators
    if (lowerQuery.includes('analysis') ||
        lowerQuery.includes('compare') ||
        lowerQuery.includes('visualization') ||
        lowerQuery.includes('statistics')) {
      return 'medium'
    }
    
    // Default to low complexity
    return 'low'
  }

  /**
   * Determine if query should trigger test suggestions
   */
  /**
   * Check if query is requesting a chart/visualization
   */
  private isChartRequest(query: string): boolean {
    const chartKeywords = [
      'create', 'generate', 'make', 'show', 'plot', 'chart', 'graph', 'visualize',
      'bar chart', 'line chart', 'scatter plot', 'histogram', 'box plot', 'pie chart',
      'visualization', 'visualisation', 'display', 'render', 'draw', 'suggest',
      'suggest visualization', 'suggest visualisation'
    ]
    
    const lowerQuery = query.toLowerCase()
    
    // Check for explicit chart requests
    const hasChartKeyword = chartKeywords.some(keyword => lowerQuery.includes(keyword))
    const hasVisualizationContext = lowerQuery.includes('chart') || lowerQuery.includes('plot') || 
                                   lowerQuery.includes('graph') || lowerQuery.includes('visualize') ||
                                   lowerQuery.includes('visualization') || lowerQuery.includes('visualisation') ||
                                   lowerQuery.includes('visual')
    
    // Special case for blood pressure visualization requests
    const isBloodPressureChart = (lowerQuery.includes('systolic') && lowerQuery.includes('diastolic')) ||
                                (lowerQuery.includes('blood pressure') && hasChartKeyword) ||
                                (lowerQuery.includes('blood pressure') && lowerQuery.includes('over time')) ||
                                (lowerQuery.includes('bp') && lowerQuery.includes('changes')) ||
                                lowerQuery.includes('blood pressure changes')
    
    // Special case for time series/changes over time requests
    const isTimeSeriesChart = (lowerQuery.includes('over time') && 
                              (lowerQuery.includes('change') || lowerQuery.includes('trend') || 
                               lowerQuery.includes('progress') || lowerQuery.includes('evolution'))) ||
                             (lowerQuery.includes('time series') || lowerQuery.includes('timeline')) ||
                             (lowerQuery.includes('changes') && lowerQuery.includes('over time'))
    
    // Special case for suggestion requests
    const isSuggestionRequest = (lowerQuery.includes('suggest') && 
                               (lowerQuery.includes('visual') || lowerQuery.includes('chart') || 
                                lowerQuery.includes('plot') || lowerQuery.includes('graph') ||
                                lowerQuery.includes('visualization') || lowerQuery.includes('visualisation'))) ||
                               lowerQuery.includes('can you suggest') ||
                               lowerQuery.includes('what visualization') ||
                               lowerQuery.includes('what visualisation')
    
    // Additional special cases for common phrasing
    const isShowAndSuggest = (lowerQuery.includes('show') && lowerQuery.includes('suggest')) ||
                            (lowerQuery.includes('show') && (lowerQuery.includes('visualization') || lowerQuery.includes('visualisation')))
    
    return (hasChartKeyword && hasVisualizationContext) || isBloodPressureChart || isTimeSeriesChart || isSuggestionRequest || isShowAndSuggest
  }

  /**
   * Check if user is asking for visualization suggestions only
   */
  private isVisualizationSuggestionRequest(query: string): boolean {
    const suggestionKeywords = [
      'suggest visualization', 'suggest visualisation', 'what visualization', 'what visualisation',
      'can you suggest', 'suggest chart', 'suggest plot', 'suggest graph',
      'what charts can', 'what plots can', 'what graphs can',
      'visualization options', 'visualisation options', 'chart options', 'plot options'
    ]
    
    const lowerQuery = query.toLowerCase()
    
    // Check for explicit suggestion requests
    const hasSuggestionKeyword = suggestionKeywords.some(keyword => lowerQuery.includes(keyword))
    
    // Special case for "show ... suggest" patterns
    const isShowAndSuggest = lowerQuery.includes('show') && lowerQuery.includes('suggest')
    
    // Special case for "suggest visualization" without specific details
    const isGeneralSuggestion = lowerQuery.includes('suggest') && 
                               (lowerQuery.includes('visual') || lowerQuery.includes('chart') || 
                                lowerQuery.includes('plot') || lowerQuery.includes('graph')) &&
                               !lowerQuery.includes('blood pressure') &&
                               !lowerQuery.includes('bp') &&
                               !lowerQuery.includes('over time')
    
    return hasSuggestionKeyword || isShowAndSuggest || isGeneralSuggestion
  }

  /**
   * Generate visualization suggestions using AI
   */
  private async generateVisualizationSuggestions(modelName: string, query: string, dataContext: string, selectedFile: any): Promise<TestSuggestion[]> {
    const modelType = this.getModelType(modelName)
    
    // Build prompt for visualization suggestions
    const availableColumns = selectedFile.data.length > 0 ? Object.keys(selectedFile.data[0]) : []
    
    const suggestionPrompt = `Based on this medical dataset with columns: ${availableColumns.join(', ')}, 
please suggest 3-5 appropriate visualizations that could be created. 

For each suggestion, provide:
1. A clear name
2. A brief description of what the visualization shows
3. What insights it would provide
4. Simple Python code template using matplotlib/seaborn

User's specific request: ${query}

Format each suggestion as:
- Name: [Visualization Name]
- Description: [Brief description]
- Insights: [What insights this provides]
- Code: [Python code template]

Focus on medical data visualization best practices.`
    
    let aiResponse: string
    
    if (modelType === 'local') {
      aiResponse = await this.generateWithLocalModel(modelName, suggestionPrompt, dataContext)
    } else {
      aiResponse = await this.generateWithGemini(suggestionPrompt, dataContext)
    }
    
    // Parse AI response into TestSuggestion format
    return this.parseVisualizationSuggestions(aiResponse, availableColumns)
  }

  /**
   * Parse AI-generated visualization suggestions into TestSuggestion format
   */
  private parseVisualizationSuggestions(aiResponse: string, availableColumns: string[]): TestSuggestion[] {
    // This is a simplified parser - in practice, you might want more robust parsing
    const suggestions: TestSuggestion[] = []
    
    // Try to parse structured response first
    const sections = aiResponse.split(/- Name:|\n\n/).filter(s => s.trim().length > 0)
    
    // If we have well-structured sections, parse them
    if (sections.length > 1 && sections.some(s => s.includes('Name:') && s.includes('Description:'))) {
      for (let i = 0; i < Math.min(sections.length, 5); i++) {
        const section = sections[i].trim()
        if (!section) continue
        
        // Extract information from section
        const lines = section.split('\n').filter(l => l.trim().length > 0)
        
        const nameMatch = section.match(/Name:\s*(.+)/i)
        const descMatch = section.match(/Description:\s*(.+)/i)
        const insightsMatch = section.match(/Insights:\s*(.+)/i)
        
        const name = nameMatch ? nameMatch[1].trim() : `Visualization Suggestion ${i+1}`
        const description = descMatch ? descMatch[1].trim() : 'A useful visualization for your data'
        const insights = insightsMatch ? insightsMatch[1].trim() : 'Provides insights into your data patterns'
        
        // Extract code block
        const codeMatch = section.match(/```python([\s\S]*?)```|```([\s\S]*?)```/i)
        const code = codeMatch ? (codeMatch[1] || codeMatch[2] || '# Visualization code will be generated here') : '# Visualization code will be generated here'
        
        suggestions.push({
          test: {
            id: `viz_${i+1}`,
            name: name,
            description: description,
            category: 'descriptive',
            dataRequirements: {
              minSampleSize: 1,
              groupTypes: ['continuous'],
              assumptions: ['None']
            },
            useCases: [insights],
            visualizations: [name],
            confidenceScore: 0.9
          },
          reasoning: insights,
          codeTemplate: code,
          visualizationCode: code
        })
      }
    } else {
      // If AI response is not well-structured, create meaningful suggestions based on the content
      // Check if this is a blood pressure request
      const isBloodPressureRequest = aiResponse.toLowerCase().includes('blood pressure') || 
                                   aiResponse.toLowerCase().includes('systolic') || 
                                   aiResponse.toLowerCase().includes('diastolic') ||
                                   aiResponse.toLowerCase().includes('bp')
      
      if (isBloodPressureRequest) {
        // Create specific blood pressure visualization suggestions
        suggestions.push({
          test: {
            id: 'bp_time_series',
            name: 'Blood Pressure Changes Over Time',
            description: 'Line chart showing systolic and diastolic blood pressure changes across different time points',
            category: 'descriptive',
            dataRequirements: {
              minSampleSize: 10,
              groupTypes: ['continuous'],
              assumptions: ['None']
            },
            useCases: ['Track treatment effectiveness over time'],
            visualizations: ['Line Chart'],
            confidenceScore: 0.95
          },
          reasoning: 'This visualization shows how blood pressure changes over time for different treatment groups, helping to assess treatment effectiveness.',
          codeTemplate: `# Blood Pressure Changes Over Time
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data with time point columns
# Modify column names as needed
time_points = ['baseline', 'week_4', 'week_8', 'week_12']
systolic_cols = ['baseline_systolic_bp', 'week_4_systolic_bp', 'week_8_systolic_bp', 'week_12_systolic_bp']
diastolic_cols = ['baseline_diastolic_bp', 'week_4_diastolic_bp', 'week_8_diastolic_bp', 'week_12_diastolic_bp']

# Calculate mean blood pressure at each time point
mean_systolic = [df[col].mean() for col in systolic_cols]
mean_diastolic = [df[col].mean() for col in diastolic_cols]

# Create time series plot
plt.figure(figsize=(12, 8))
plt.plot(time_points, mean_systolic, marker='o', linewidth=2, label='Systolic BP', color='red')
plt.plot(time_points, mean_diastolic, marker='s', linewidth=2, label='Diastolic BP', color='blue')
plt.xlabel('Time Points')
plt.ylabel('Blood Pressure (mmHg)')
plt.title('Average Blood Pressure Changes Over Time')
plt.legend()
plt.grid(True, alpha=0.3)
plt.show()`,
          visualizationCode: `# Blood Pressure Changes Over Time
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data with time point columns
# Modify column names as needed
time_points = ['baseline', 'week_4', 'week_8', 'week_12']
systolic_cols = ['baseline_systolic_bp', 'week_4_systolic_bp', 'week_8_systolic_bp', 'week_12_systolic_bp']
diastolic_cols = ['baseline_diastolic_bp', 'week_4_diastolic_bp', 'week_8_diastolic_bp', 'week_12_diastolic_bp']

# Calculate mean blood pressure at each time point
mean_systolic = [df[col].mean() for col in systolic_cols]
mean_diastolic = [df[col].mean() for col in diastolic_cols]

# Create time series plot
plt.figure(figsize=(12, 8))
plt.plot(time_points, mean_systolic, marker='o', linewidth=2, label='Systolic BP', color='red')
plt.plot(time_points, mean_diastolic, marker='s', linewidth=2, label='Diastolic BP', color='blue')
plt.xlabel('Time Points')
plt.ylabel('Blood Pressure (mmHg)')
plt.title('Average Blood Pressure Changes Over Time')
plt.legend()
plt.grid(True, alpha=0.3)
plt.show()`
        })
        
        suggestions.push({
          test: {
            id: 'bp_comparison_by_group',
            name: 'Blood Pressure Comparison by Treatment Group',
            description: 'Bar charts and box plots comparing blood pressure changes between different treatment groups',
            category: 'descriptive',
            dataRequirements: {
              minSampleSize: 10,
              groupTypes: ['continuous'],
              assumptions: ['None']
            },
            useCases: ['Compare treatment effectiveness'],
            visualizations: ['Bar Chart', 'Box Plot'],
            confidenceScore: 0.9
          },
          reasoning: 'This visualization compares blood pressure changes between treatment groups to evaluate which treatment is most effective.',
          codeTemplate: `# Blood Pressure Comparison by Treatment Group
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Calculate blood pressure changes
# Modify column names as needed
df['systolic_change'] = df['week_12_systolic_bp'] - df['baseline_systolic_bp']
df['diastolic_change'] = df['week_12_diastolic_bp'] - df['baseline_diastolic_bp']

# Create comparison plots
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Bar chart comparison
sns.barplot(data=df, x='treatment_group', y='systolic_change', ax=ax1, ci=68)
ax1.set_title('Systolic BP Change by Treatment Group')
ax1.set_ylabel('Change in BP (mmHg)')

# Box plot comparison
sns.boxplot(data=df, x='treatment_group', y='diastolic_change', ax=ax2)
ax2.set_title('Diastolic BP Change by Treatment Group')
ax2.set_ylabel('Change in BP (mmHg)')

plt.tight_layout()
plt.show()`,
          visualizationCode: `# Blood Pressure Comparison by Treatment Group
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Calculate blood pressure changes
# Modify column names as needed
df['systolic_change'] = df['week_12_systolic_bp'] - df['baseline_systolic_bp']
df['diastolic_change'] = df['week_12_diastolic_bp'] - df['baseline_diastolic_bp']

# Create comparison plots
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Bar chart comparison
sns.barplot(data=df, x='treatment_group', y='systolic_change', ax=ax1, ci=68)
ax1.set_title('Systolic BP Change by Treatment Group')
ax1.set_ylabel('Change in BP (mmHg)')

# Box plot comparison
sns.boxplot(data=df, x='treatment_group', y='diastolic_change', ax=ax2)
ax2.set_title('Diastolic BP Change by Treatment Group')
ax2.set_ylabel('Change in BP (mmHg)')

plt.tight_layout()
plt.show()`
        })
      } else {
        // Create general data visualization suggestions
        suggestions.push({
          test: {
            id: 'distribution_viz',
            name: 'Data Distribution Visualization',
            description: 'Histogram and box plot showing the distribution of your data variables',
            category: 'descriptive',
            dataRequirements: {
              minSampleSize: 1,
              groupTypes: ['continuous'],
              assumptions: ['None']
            },
            useCases: ['Understand data distribution'],
            visualizations: ['Histogram', 'Box Plot'],
            confidenceScore: 0.85
          },
          reasoning: 'Understanding the distribution of your data is fundamental for any analysis. This visualization shows how your data is distributed.',
          codeTemplate: `# Data Distribution Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column name as needed
column_to_plot = '${availableColumns[0] || 'data_column'}'

# Create distribution plots
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Histogram
ax1.hist(df[column_to_plot].dropna(), bins=30, alpha=0.7, color='skyblue', edgecolor='black')
ax1.set_xlabel(column_to_plot)
ax1.set_ylabel('Frequency')
ax1.set_title(f'Distribution of {column_to_plot}')

# Box plot
ax2.boxplot(df[column_to_plot].dropna())
ax2.set_ylabel(column_to_plot)
ax2.set_title(f'Box Plot of {column_to_plot}')

plt.tight_layout()
plt.show()`,
          visualizationCode: `# Data Distribution Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column name as needed
column_to_plot = '${availableColumns[0] || 'data_column'}'

# Create distribution plots
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Histogram
ax1.hist(df[column_to_plot].dropna(), bins=30, alpha=0.7, color='skyblue', edgecolor='black')
ax1.set_xlabel(column_to_plot)
ax1.set_ylabel('Frequency')
ax1.set_title(f'Distribution of {column_to_plot}')

# Box plot
ax2.boxplot(df[column_to_plot].dropna())
ax2.set_ylabel(column_to_plot)
ax2.set_title(f'Box Plot of {column_to_plot}')

plt.tight_layout()
plt.show()`
        })
        
        if (availableColumns.length > 1) {
          suggestions.push({
            test: {
              id: 'correlation_viz',
              name: 'Correlation Matrix',
              description: 'Heatmap showing correlations between different variables in your dataset',
              category: 'association',
              dataRequirements: {
                minSampleSize: 20,
                groupTypes: ['continuous'],
                assumptions: ['None']
              },
              useCases: ['Identify variable relationships'],
              visualizations: ['Heatmap'],
              confidenceScore: 0.8
            },
            reasoning: 'Understanding correlations between variables can reveal important relationships in your data.',
            codeTemplate: `# Correlation Matrix Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data
# Select numeric columns
numeric_columns = df.select_dtypes(include=[np.number]).columns

# Calculate correlation matrix
corr_matrix = df[numeric_columns].corr()

# Create heatmap
plt.figure(figsize=(10, 8))
sns.heatmap(corr_matrix, annot=True, cmap='coolwarm', center=0, 
            square=True, linewidths=0.5)
plt.title('Correlation Matrix')
plt.tight_layout()
plt.show()`,
            visualizationCode: `# Correlation Matrix Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data
# Select numeric columns
numeric_columns = df.select_dtypes(include=[np.number]).columns

# Calculate correlation matrix
corr_matrix = df[numeric_columns].corr()

# Create heatmap
plt.figure(figsize=(10, 8))
sns.heatmap(corr_matrix, annot=True, cmap='coolwarm', center=0, 
            square=True, linewidths=0.5)
plt.title('Correlation Matrix')
plt.tight_layout()
plt.show()`
          })
        }
      }
    }
    
    return suggestions
  }

  /**
   * Generate template-based visualization suggestions
   */
  private generateTemplateVisualizationSuggestions(selectedFile: any, query: string = ''): TestSuggestion[] {
    const availableColumns = selectedFile.data.length > 0 ? Object.keys(selectedFile.data[0]) : []
    
    if (availableColumns.length === 0) {
      return []
    }
    
    const suggestions: TestSuggestion[] = []
    
    // Check for blood pressure data
    const hasBloodPressure = availableColumns.some(col => 
      col.toLowerCase().includes('bp') || 
      col.toLowerCase().includes('blood pressure') ||
      col.toLowerCase().includes('systolic') ||
      col.toLowerCase().includes('diastolic')
    )
    
    if (hasBloodPressure) {
      suggestions.push({
        test: {
          id: 'bp_comparison',
          name: 'Blood Pressure Comparison Chart',
          description: 'Compare systolic and diastolic blood pressure readings',
          category: 'descriptive',
          dataRequirements: {
            minSampleSize: 10,
            groupTypes: ['continuous'],
            assumptions: ['None']
          },
          useCases: ['Compare systolic vs diastolic readings'],
          visualizations: ['Bar Chart', 'Box Plot'],
          confidenceScore: 0.95
        },
        reasoning: 'This visualization helps compare systolic and diastolic blood pressure readings to identify patterns and potential hypertension cases.',
        codeTemplate: `# Blood Pressure Comparison
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column names as needed
systolic_col = '${availableColumns.find(c => c.toLowerCase().includes('systolic')) || availableColumns[0]}'
diastolic_col = '${availableColumns.find(c => c.toLowerCase().includes('diastolic')) || availableColumns[1]}'

# Create comparison chart
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Bar chart comparison
bp_means = [df[systolic_col].mean(), df[diastolic_col].mean()]
bp_labels = ['Systolic', 'Diastolic']
ax1.bar(bp_labels, bp_means, color=['red', 'blue'], alpha=0.7)
ax1.set_ylabel('Blood Pressure (mmHg)')
ax1.set_title('Average Blood Pressure Comparison')

# Box plot comparison
bp_data = pd.DataFrame({
    'Systolic': df[systolic_col],
    'Diastolic': df[diastolic_col]
})
bp_data.boxplot(ax=ax2)
ax2.set_ylabel('Blood Pressure (mmHg)')
ax2.set_title('Blood Pressure Distribution')

plt.tight_layout()
plt.show()`,
        visualizationCode: `# Blood Pressure Comparison
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column names as needed
systolic_col = '${availableColumns.find(c => c.toLowerCase().includes('systolic')) || availableColumns[0]}'
diastolic_col = '${availableColumns.find(c => c.toLowerCase().includes('diastolic')) || availableColumns[1]}'

# Create comparison chart
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Bar chart comparison
bp_means = [df[systolic_col].mean(), df[diastolic_col].mean()]
bp_labels = ['Systolic', 'Diastolic']
ax1.bar(bp_labels, bp_means, color=['red', 'blue'], alpha=0.7)
ax1.set_ylabel('Blood Pressure (mmHg)')
ax1.set_title('Average Blood Pressure Comparison')

# Box plot comparison
bp_data = pd.DataFrame({
    'Systolic': df[systolic_col],
    'Diastolic': df[diastolic_col]
})
bp_data.boxplot(ax=ax2)
ax2.set_ylabel('Blood Pressure (mmHg)')
ax2.set_title('Blood Pressure Distribution')

plt.tight_layout()
plt.show()`
      })
    }
    
    // General distribution chart
    suggestions.push({
      test: {
        id: 'distribution_chart',
        name: 'Data Distribution Chart',
        description: 'Visualize the distribution of your data variables',
        category: 'descriptive',
        dataRequirements: {
          minSampleSize: 1,
          groupTypes: ['continuous'],
          assumptions: ['None']
        },
        useCases: ['Understand data distribution patterns'],
        visualizations: ['Histogram', 'Box Plot'],
        confidenceScore: 0.8
      },
      reasoning: 'Understanding the distribution of your data is fundamental for any analysis. This visualization shows how your data is distributed.',
      codeTemplate: `# Data Distribution Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column names as needed
column_to_plot = '${availableColumns[0]}'

# Create distribution chart
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Histogram
ax1.hist(df[column_to_plot].dropna(), bins=30, alpha=0.7, color='skyblue', edgecolor='black')
ax1.set_xlabel(column_to_plot)
ax1.set_ylabel('Frequency')
ax1.set_title(f'Distribution of {column_to_plot}')

# Box plot
ax2.boxplot(df[column_to_plot].dropna())
ax2.set_ylabel(column_to_plot)
ax2.set_title(f'Box Plot of {column_to_plot}')

plt.tight_layout()
plt.show()`,
      visualizationCode: `# Data Distribution Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

# Assuming df contains your data
# Modify column names as needed
column_to_plot = '${availableColumns[0]}'

# Create distribution chart
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Histogram
ax1.hist(df[column_to_plot].dropna(), bins=30, alpha=0.7, color='skyblue', edgecolor='black')
ax1.set_xlabel(column_to_plot)
ax1.set_ylabel('Frequency')
ax1.set_title(f'Distribution of {column_to_plot}')

# Box plot
ax2.boxplot(df[column_to_plot].dropna())
ax2.set_ylabel(column_to_plot)
ax2.set_title(f'Box Plot of {column_to_plot}')

plt.tight_layout()
plt.show()`
    })
    
    // Correlation chart if we have multiple numeric columns
    if (availableColumns.length > 1) {
      suggestions.push({
        test: {
          id: 'correlation_chart',
          name: 'Correlation Matrix',
          description: 'Show relationships between different variables',
          category: 'association',
          dataRequirements: {
            minSampleSize: 20,
            groupTypes: ['continuous'],
            assumptions: ['None']
          },
          useCases: ['Identify variable relationships'],
          visualizations: ['Heatmap', 'Scatter Plot'],
          confidenceScore: 0.85
        },
        reasoning: 'Understanding correlations between variables can reveal important relationships in your data.',
        codeTemplate: `# Correlation Matrix
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data
# Select numeric columns for correlation
numeric_columns = df.select_dtypes(include=[np.number]).columns

# Calculate correlation matrix
corr_matrix = df[numeric_columns].corr()

# Create heatmap
plt.figure(figsize=(10, 8))
sns.heatmap(corr_matrix, annot=True, cmap='coolwarm', center=0, 
            square=True, linewidths=0.5)
plt.title('Correlation Matrix')
plt.tight_layout()
plt.show()`,
        visualizationCode: `# Correlation Matrix
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Assuming df contains your data
# Select numeric columns for correlation
numeric_columns = df.select_dtypes(include=[np.number]).columns

# Calculate correlation matrix
corr_matrix = df[numeric_columns].corr()

# Create heatmap
plt.figure(figsize=(10, 8))
sns.heatmap(corr_matrix, annot=True, cmap='coolwarm', center=0, 
            square=True, linewidths=0.5)
plt.title('Correlation Matrix')
plt.tight_layout()
plt.show()`
      })
    }
    
    return suggestions
  }

  /**
   * Check if user is asking for data exploration/explanation
   */
  private isDataExplorationQuery(query: string): boolean {
    const explorationKeywords = [
      'explain the data', 'describe the data', 'what is this data',
      'data overview', 'dataset summary', 'show me the data',
      'what do we have', 'data exploration', 'understand the data',
      'tell me about', 'overview of', 'summary of', 'explain data',
      'can you explain', 'what does this', 'describe this',
      'what kind of data', 'analyze the data', 'look at the data',
      'suggest me what i can analyze', 'what can i analyze',
      'suggest analysis', 'analysis suggestions', 'what should i analyze',
      'analysis options', 'what analyses', 'analysis recommendations',
      // Additional variations for better detection
      'what the data about', 'what is the data about', 'whats the data about',
      'explain what the data', 'what the data is about', 'about the data',
      'data about', 'this data about', 'information about data',
      'data content', 'data description', 'dataset description'
    ]
    
    const lowerQuery = query.toLowerCase().trim()
    console.log('Query Detection: Input query:', `"${query}"`)
    console.log('Query Detection: Normalized query:', `"${lowerQuery}"`)
    
    let matchedKeyword = null
    const isExploration = explorationKeywords.some(keyword => {
      const matches = lowerQuery.includes(keyword)
      if (matches) {
        matchedKeyword = keyword
      }
      return matches
    })
    
    console.log('Query Detection: Matched keyword:', matchedKeyword)
    console.log('Query Detection: Is data exploration query:', isExploration)
    
    // Additional exact phrase matching for debugging
    if (!isExploration) {
      console.log('Query Detection: Testing exact phrases...')
      const exactPhrases = ['explain the data', 'describe the data', 'can you explain', 'suggest me what i can analyze']
      exactPhrases.forEach(phrase => {
        const exactMatch = lowerQuery === phrase
        console.log(`Query Detection: "${lowerQuery}" === "${phrase}"?`, exactMatch)
      })
    }
    
    return isExploration
  }

  /**
   * Check if query should trigger test suggestions
   */
  private shouldSuggestTests(query: string): boolean {
    const lowerQuery = query.toLowerCase()
    const suggestionTriggers = [
      'compare', 'vs', 'versus', 'between', 'difference',
      'relationship', 'correlation', 'associated', 'related',
      'analyze', 'analysis', 'test', 'statistical',
      'vaccinated', 'unvaccinated', 'treatment', 'control',
      'male', 'female', 'gender', 'group'
    ]
    
    return suggestionTriggers.some(trigger => lowerQuery.includes(trigger))
  }
}

// Export singleton instance
export const aiService = new AIService()