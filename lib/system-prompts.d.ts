/**
 * Dynamic System Prompt Generator for Statistical Analysis AI
 * Generates context-aware prompts based on current dataset information
 * Supports medical research specialization and statistical test identification
 * NOW INCLUDES RESULT EXPLANATION CAPABILITIES
 */
export interface DatasetInfo {
    columns: string[];
    columnTypes: Record<string, string>;
    rowCount: number;
    sampleRows: any[];
    datasetName?: string;
    datasetId?: string;
}
export interface StatisticalTestSuggestion {
    test: string;
    dependent_var: string;
    independent_var?: string;
    explanation: string;
    requirements?: string[];
    assumptions?: string[];
}
export interface StatisticalResultExplanation {
    test_name: string;
    key_findings: string[];
    clinical_interpretation: string;
    statistical_significance: string;
    effect_size?: string;
    confidence_interval?: string;
    limitations?: string[];
    next_steps: string[];
}
export interface SystemPromptConfig {
    expertiseLevel: 'beginner' | 'intermediate' | 'advanced' | 'researcher';
    responseFormat: 'json' | 'structured' | 'conversational';
    analysisType: 'exploratory' | 'confirmatory' | 'descriptive' | 'inferential';
    specialty: 'medical' | 'general' | 'clinical' | 'epidemiological';
}
/**
 * Build comprehensive system prompt for statistical analysis AI
 * Dynamically generates context-aware prompts based on dataset information
 */
export declare function buildSystemPrompt(dataset: DatasetInfo, config?: SystemPromptConfig): string;
/**
 * Build simplified system prompt for basic use cases
 */
export declare function buildSimpleSystemPrompt(dataset: DatasetInfo): string;
/**
 * Build system prompt for test suggestions (legacy compatibility)
 */
export declare function buildTestSuggestionPrompt(dataset: DatasetInfo, query: string): string;
/**
 * Validate and parse AI response
 */
export declare function parseAIResponse(response: string): StatisticalTestSuggestion | null;
/**
 * Build system prompt for explaining statistical results
 * NEW FUNCTIONALITY: Result interpretation and explanation
 */
export declare function buildResultExplanationPrompt(dataset: DatasetInfo, statisticalOutput: string, query: string): string;
/**
 * Parse statistical result explanation response
 */
export declare function parseResultExplanationResponse(response: string): StatisticalResultExplanation | null;
