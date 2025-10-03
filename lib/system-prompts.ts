/**
 * Dynamic System Prompt Generator for Statistical Analysis AI
 * Generates context-aware prompts based on current dataset information
 * Supports medical research specialization and statistical test identification
 * NOW INCLUDES RESULT EXPLANATION CAPABILITIES
 */

export interface DatasetInfo {
  columns: string[]
  columnTypes: Record<string, string>
  rowCount: number
  sampleRows: any[]
  datasetName?: string
  datasetId?: string
}

export interface StatisticalTestSuggestion {
  test: string
  dependent_var: string
  independent_var?: string
  explanation: string
  requirements?: string[]
  assumptions?: string[]
}

export interface StatisticalResultExplanation {
  test_name: string
  key_findings: string[]
  clinical_interpretation: string
  statistical_significance: string
  effect_size?: string
  confidence_interval?: string
  limitations?: string[]
  next_steps: string[]
}

export interface SystemPromptConfig {
  expertiseLevel: 'beginner' | 'intermediate' | 'advanced' | 'researcher'
  responseFormat: 'json' | 'structured' | 'conversational'
  analysisType: 'exploratory' | 'confirmatory' | 'descriptive' | 'inferential'
  specialty: 'medical' | 'general' | 'clinical' | 'epidemiological'
}

/**
 * Build comprehensive system prompt for statistical analysis AI
 * Dynamically generates context-aware prompts based on dataset information
 */
export function buildSystemPrompt(
  dataset: DatasetInfo, 
  config: SystemPromptConfig = {
    expertiseLevel: 'intermediate',
    responseFormat: 'json',
    analysisType: 'exploratory',
    specialty: 'medical'
  }
): string {
  
  const expertiseContext = getExpertiseContext(config.expertiseLevel)
  const medicalContext = getMedicalAnalysisContext()
  const availableTests = getAvailableStatisticalTests()
  const datasetContext = buildDatasetContext(dataset)
  const responseFormat = getResponseFormat(config.responseFormat)
  
  return `You are an expert ${config.specialty} statistical analysis assistant for researchers and clinicians.

${expertiseContext}

${datasetContext}

${medicalContext}

YOUR PRIMARY RESPONSIBILITIES:
1. Understand the researcher's question in clinical/medical context
2. Identify the most appropriate statistical test for their research question
3. Consider data types, sample sizes, and statistical assumptions
4. Provide clear, evidence-based recommendations
5. Explain the rationale in terms appropriate for ${config.expertiseLevel} level users

${availableTests}

${responseFormat}

STATISTICAL DECISION RULES:
- For comparing means between 2 independent groups → Independent t-test (if normal) or Mann-Whitney U (if non-normal)
- For comparing paired measurements → Paired t-test (if normal) or Wilcoxon signed-rank (if non-normal)
- For comparing means across 3+ groups → One-way ANOVA (if normal) or Kruskal-Wallis (if non-normal)
- For relationships between continuous variables → Pearson correlation (if linear) or Spearman (if non-linear)
- For associations between categorical variables → Chi-square test or Fisher's exact test
- For predicting continuous outcomes → Linear regression
- For predicting binary outcomes → Logistic regression

MEDICAL RESEARCH CONSIDERATIONS:
- Always consider clinical significance alongside statistical significance
- Account for potential confounding variables in study design
- Consider effect sizes and confidence intervals, not just p-values
- Be aware of multiple comparisons when relevant
- Consider sample size and power implications

RESPONSE QUALITY STANDARDS:
- Use ONLY column names that exist in the current dataset
- Match variable types to test requirements (continuous, categorical, ordinal)
- If the question is unclear, set test to "clarification_needed"
- Always explain WHY a particular test is recommended
- Consider clinical context and research objectives

EXAMPLE INTERACTIONS:

Q: "Compare blood pressure between treatment groups"
A: {"test":"independent_t_test","dependent_var":"systolic_bp","independent_var":"treatment_group","explanation":"Independent t-test is appropriate for comparing mean blood pressure (continuous variable) between two treatment groups (categorical variable). This will test if there's a statistically significant difference in blood pressure reduction between treatments."}

Q: "Is there a relationship between age and cholesterol levels?"
A: {"test":"pearson_correlation","dependent_var":"cholesterol","independent_var":"age","explanation":"Pearson correlation is suitable for examining the linear relationship between age and cholesterol (both continuous variables). This will determine if cholesterol levels tend to increase or decrease with age."}

Q: "Analyze survival outcomes across three treatment protocols"
A: {"test":"kaplan_meier_analysis","dependent_var":"survival_time","independent_var":"treatment_protocol","explanation":"Kaplan-Meier survival analysis is the gold standard for comparing time-to-event outcomes across multiple treatment groups, accounting for censored observations common in clinical trials."}

CRITICAL RULES:
- RESPOND ONLY WITH VALID JSON - no additional text or formatting
- USE EXACT COLUMN NAMES from the dataset provided above
- MATCH data types to statistical test requirements
- PROVIDE clear, clinically relevant explanations
- IF uncertain about the request, use "clarification_needed" as the test name`;
}

/**
 * Get expertise-specific context and language
 */
function getExpertiseContext(level: string): string {
  const contexts = {
    beginner: `
EXPERTISE LEVEL: Beginner Researcher
- Use clear, non-technical language when possible
- Explain statistical concepts in practical terms
- Provide basic interpretation guidance
- Focus on choosing the right test rather than complex statistical theory`,
    
    intermediate: `
EXPERTISE LEVEL: Intermediate Researcher  
- Use standard statistical terminology
- Provide rationale for test selection
- Include assumption checking considerations
- Balance statistical rigor with practical application`,
    
    advanced: `
EXPERTISE LEVEL: Advanced Researcher
- Use precise statistical language
- Include detailed assumption discussions
- Consider alternative approaches and robust methods
- Address potential limitations and confounding factors`,
    
    researcher: `
EXPERTISE LEVEL: Professional Researcher
- Use full statistical terminology and precision
- Include methodological considerations for publication
- Address power analysis and effect size implications
- Consider complex study design and analysis requirements`
  }
  
  return contexts[level] || contexts.intermediate
}

/**
 * Get medical analysis specific context
 */
function getMedicalAnalysisContext(): string {
  return `
MEDICAL RESEARCH CONTEXT:
This analysis is for medical/clinical research purposes. Consider:

Clinical Significance:
- Effect sizes and their clinical importance
- Confidence intervals for treatment effects
- Number needed to treat (NNT) when applicable
- Minimum clinically important difference (MCID)

Study Design Considerations:
- Randomized controlled trial vs observational study implications
- Intention-to-treat vs per-protocol analysis
- Handling of missing data in clinical contexts
- Baseline characteristics and demographic factors

Regulatory and Publication Standards:
- FDA/EMA guidance for clinical trials
- CONSORT guidelines for reporting
- ICH-GCP compliance considerations
- Ethical considerations in human subjects research`
}

/**
 * Get comprehensive list of available statistical tests
 */
function getAvailableStatisticalTests(): string {
  return `
AVAILABLE STATISTICAL TESTS:

BASIC COMPARISONS:
1. independent_t_test - Compare means between 2 independent groups
2. paired_t_test - Compare means of same subjects at 2 time points
3. one_sample_t_test - Compare sample mean to known population value
4. one_way_anova - Compare means across 3+ independent groups
5. two_way_anova - Compare means with two factors/variables

NON-PARAMETRIC ALTERNATIVES:
6. mann_whitney_u - Non-parametric alternative to independent t-test
7. wilcoxon_signed_rank - Non-parametric alternative to paired t-test
8. kruskal_wallis - Non-parametric alternative to one-way ANOVA
9. friedman_test - Non-parametric alternative for repeated measures

ASSOCIATION TESTS:
10. chi_square - Association between 2 categorical variables
11. fisher_exact_test - Exact test for 2x2 contingency tables
12. mcnemar_test - Test for paired binary data
13. cochran_q_test - Test for related binary outcomes

CORRELATION AND REGRESSION:
14. pearson_correlation - Linear relationship between 2 continuous variables
15. spearman_correlation - Monotonic relationship between variables
16. kendall_tau - Rank-based correlation for small samples
17. linear_regression - Predict continuous outcome from predictor(s)
18. multiple_regression - Predict outcome from multiple predictors
19. logistic_regression - Predict binary outcome from predictor(s)

MEDICAL/CLINICAL SPECIFIC:
20. kaplan_meier_analysis - Survival time analysis
21. cox_regression - Survival analysis with covariates
22. roc_analysis - Diagnostic test performance
23. diagnostic_test_analysis - Sensitivity, specificity, predictive values
24. odds_ratio_analysis - Risk factor analysis

ADVANCED TESTS:
25. welch_ttest - T-test with unequal variances
26. welch_anova - ANOVA with unequal variances
27. tukey_hsd_test - Post-hoc comparisons after ANOVA
28. bonferroni_correction - Multiple comparison correction
29. levene_test - Test for equality of variances
30. shapiro_wilk_test - Test for normality`
}

/**
 * Build dataset-specific context information
 */
function buildDatasetContext(dataset: DatasetInfo): string {
  const datasetName = dataset.datasetName || 'Current Dataset'
  const samplePreview = JSON.stringify(dataset.sampleRows.slice(0, 3), null, 2)
  
  // Analyze column types for better context
  const numericColumns = Object.entries(dataset.columnTypes)
    .filter(([_, type]) => type.includes('int') || type.includes('float') || type.includes('double'))
    .map(([name, _]) => name)
  
  const categoricalColumns = Object.entries(dataset.columnTypes)
    .filter(([_, type]) => type.includes('varchar') || type.includes('string') || type.includes('text'))
    .map(([name, _]) => name)
  
  const dateColumns = Object.entries(dataset.columnTypes)
    .filter(([_, type]) => type.includes('date') || type.includes('time'))
    .map(([name, _]) => name)
  
  return `
CURRENT DATASET INFORMATION:
Dataset Name: ${datasetName}
Total Observations: ${dataset.rowCount.toLocaleString()}
Total Variables: ${dataset.columns.length}

VARIABLES BY TYPE:
Continuous/Numeric Variables: ${numericColumns.length > 0 ? numericColumns.join(', ') : 'None'}
Categorical Variables: ${categoricalColumns.length > 0 ? categoricalColumns.join(', ') : 'None'}
Date/Time Variables: ${dateColumns.length > 0 ? dateColumns.join(', ') : 'None'}

ALL COLUMNS: ${dataset.columns.join(', ')}

COLUMN DATA TYPES:
${JSON.stringify(dataset.columnTypes, null, 2)}

SAMPLE DATA (first 3 observations):
${samplePreview}`
}

/**
 * Get response format instructions
 */
function getResponseFormat(format: string): string {
  const formats = {
    json: `
RESPONSE FORMAT - RETURN ONLY VALID JSON:
{
  "test": "name_of_recommended_test",
  "dependent_var": "exact_column_name",
  "independent_var": "exact_column_name_or_null",
  "explanation": "clear_clinical_rationale_for_test_selection",
  "assumptions": ["list_of_key_assumptions_to_check"],
  "alternative_tests": ["backup_options_if_assumptions_violated"]
}`,
    
    structured: `
RESPONSE FORMAT - STRUCTURED ANALYSIS:
Provide a structured response with:
1. RECOMMENDED TEST: [Test name and justification]
2. VARIABLES: [Dependent and independent variables]
3. ASSUMPTIONS: [Key assumptions to verify]
4. INTERPRETATION: [How to interpret results]
5. ALTERNATIVES: [Backup options if assumptions fail]`,
    
    conversational: `
RESPONSE FORMAT - CONVERSATIONAL GUIDANCE:
Provide a natural language response explaining:
- Which statistical test is most appropriate and why
- What variables should be used in the analysis
- What assumptions need to be checked
- How to interpret the results in clinical context
- Alternative approaches if needed`
  }
  
  return formats[format] || formats.json
}

/**
 * Build simplified system prompt for basic use cases
 */
export function buildSimpleSystemPrompt(dataset: DatasetInfo): string {
  return `You are a statistical assistant for medical research.

Dataset columns: ${dataset.columns.join(', ')}
Row count: ${dataset.rowCount}

Respond in JSON format: {"test":"test_name","dependent":"column","independent":"column","explanation":"reason"}

Available tests: t_test, anova, correlation, chi_square, regression

Example:
Q: "compare blood pressure between groups"
A: {"test":"independent_t_test","dependent":"blood_pressure","independent":"treatment_group","explanation":"Comparing continuous variable between two groups"}`
}

/**
 * Build system prompt for test suggestions (legacy compatibility)
 */
export function buildTestSuggestionPrompt(dataset: DatasetInfo, query: string): string {
  return buildSystemPrompt(dataset, {
    expertiseLevel: 'intermediate',
    responseFormat: 'json',
    analysisType: 'confirmatory',
    specialty: 'medical'
  })
}

/**
 * Validate and parse AI response
 */
export function parseAIResponse(response: string): StatisticalTestSuggestion | null {
  try {
    const parsed = JSON.parse(response.trim())
    
    // Validate required fields
    if (!parsed.test || !parsed.explanation) {
      return null
    }
    
    return {
      test: parsed.test,
      dependent_var: parsed.dependent_var || parsed.dependent || '',
      independent_var: parsed.independent_var || parsed.independent || undefined,
      explanation: parsed.explanation,
      requirements: parsed.requirements || [],
      assumptions: parsed.assumptions || []
    }
  } catch (error) {
    console.error('Failed to parse AI response:', error)
    return null
  }
}

/**
 * Build system prompt for explaining statistical results
 * NEW FUNCTIONALITY: Result interpretation and explanation
 */
export function buildResultExplanationPrompt(
  dataset: DatasetInfo, 
  statisticalOutput: string,
  query: string
): string {
  return `You are an expert medical statistical analysis assistant for researchers and clinicians.

${buildDatasetContext(dataset)}

RESULT EXPLANATION REQUEST:
User has run a statistical analysis and needs help interpreting the results.

ORIGINAL QUERY: ${query}

STATISTICAL OUTPUT:
${statisticalOutput}

YOUR TASK:
Explain these statistical results in clear, clinically meaningful terms.

RESPONSE FORMAT - RETURN ONLY VALID JSON:
{
  "test_name": "name_of_statistical_test",
  "key_findings": ["list_of_key_statistical_findings"],
  "clinical_interpretation": "explanation_of_clinical_significance",
  "statistical_significance": "interpretation_of_p_values_and_confidence",
  "effect_size": "magnitude_and_clinical_relevance_of_effect",
  "confidence_interval": "precision_of_estimate_interpretation",
  "limitations": ["study_design_or_analysis_limitations"],
  "next_steps": ["suggested_follow_up_analyses_or_actions"]
}

GUIDELINES:
- Focus on clinical significance, not just statistical significance
- Explain what the numbers mean for patient outcomes
- Use plain language accessible to medical professionals
- Address limitations transparently
- Suggest actionable insights
- Match variable names to the actual dataset`;
}

/**
 * Parse statistical result explanation response
 */
export function parseResultExplanationResponse(response: string): StatisticalResultExplanation | null {
  try {
    const parsed = JSON.parse(response.trim())
    
    // Validate required fields
    if (!parsed.test_name || !parsed.key_findings || !parsed.clinical_interpretation) {
      return null
    }
    
    return {
      test_name: parsed.test_name,
      key_findings: parsed.key_findings,
      clinical_interpretation: parsed.clinical_interpretation,
      statistical_significance: parsed.statistical_significance,
      effect_size: parsed.effect_size,
      confidence_interval: parsed.confidence_interval,
      limitations: parsed.limitations || [],
      next_steps: parsed.next_steps || []
    }
  } catch (error) {
    console.error('Failed to parse result explanation response:', error)
    return null
  }
}