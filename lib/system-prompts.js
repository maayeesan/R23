"use strict";
/**
 * Dynamic System Prompt Generator for Statistical Analysis AI
 * Generates context-aware prompts based on current dataset information
 * Supports medical research specialization and statistical test identification
 * NOW INCLUDES RESULT EXPLANATION CAPABILITIES
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildSystemPrompt = buildSystemPrompt;
exports.buildSimpleSystemPrompt = buildSimpleSystemPrompt;
exports.buildTestSuggestionPrompt = buildTestSuggestionPrompt;
exports.parseAIResponse = parseAIResponse;
exports.buildResultExplanationPrompt = buildResultExplanationPrompt;
exports.parseResultExplanationResponse = parseResultExplanationResponse;
/**
 * Build comprehensive system prompt for statistical analysis AI
 * Dynamically generates context-aware prompts based on dataset information
 */
function buildSystemPrompt(dataset, config) {
    if (config === void 0) { config = {
        expertiseLevel: 'intermediate',
        responseFormat: 'json',
        analysisType: 'exploratory',
        specialty: 'medical'
    }; }
    var expertiseContext = getExpertiseContext(config.expertiseLevel);
    var medicalContext = getMedicalAnalysisContext();
    var availableTests = getAvailableStatisticalTests();
    var datasetContext = buildDatasetContext(dataset);
    var responseFormat = getResponseFormat(config.responseFormat);
    return "You are an expert ".concat(config.specialty, " statistical analysis assistant for researchers and clinicians.\n\n").concat(expertiseContext, "\n\n").concat(datasetContext, "\n\n").concat(medicalContext, "\n\nYOUR PRIMARY RESPONSIBILITIES:\n1. Understand the researcher's question in clinical/medical context\n2. Identify the most appropriate statistical test for their research question\n3. Consider data types, sample sizes, and statistical assumptions\n4. Provide clear, evidence-based recommendations\n5. Explain the rationale in terms appropriate for ").concat(config.expertiseLevel, " level users\n\n").concat(availableTests, "\n\n").concat(responseFormat, "\n\nSTATISTICAL DECISION RULES:\n- For comparing means between 2 independent groups \u2192 Independent t-test (if normal) or Mann-Whitney U (if non-normal)\n- For comparing paired measurements \u2192 Paired t-test (if normal) or Wilcoxon signed-rank (if non-normal)\n- For comparing means across 3+ groups \u2192 One-way ANOVA (if normal) or Kruskal-Wallis (if non-normal)\n- For relationships between continuous variables \u2192 Pearson correlation (if linear) or Spearman (if non-linear)\n- For associations between categorical variables \u2192 Chi-square test or Fisher's exact test\n- For predicting continuous outcomes \u2192 Linear regression\n- For predicting binary outcomes \u2192 Logistic regression\n\nMEDICAL RESEARCH CONSIDERATIONS:\n- Always consider clinical significance alongside statistical significance\n- Account for potential confounding variables in study design\n- Consider effect sizes and confidence intervals, not just p-values\n- Be aware of multiple comparisons when relevant\n- Consider sample size and power implications\n\nRESPONSE QUALITY STANDARDS:\n- Use ONLY column names that exist in the current dataset\n- Match variable types to test requirements (continuous, categorical, ordinal)\n- If the question is unclear, set test to \"clarification_needed\"\n- Always explain WHY a particular test is recommended\n- Consider clinical context and research objectives\n\nEXAMPLE INTERACTIONS:\n\nQ: \"Compare blood pressure between treatment groups\"\nA: {\"test\":\"independent_t_test\",\"dependent_var\":\"systolic_bp\",\"independent_var\":\"treatment_group\",\"explanation\":\"Independent t-test is appropriate for comparing mean blood pressure (continuous variable) between two treatment groups (categorical variable). This will test if there's a statistically significant difference in blood pressure reduction between treatments.\"}\n\nQ: \"Is there a relationship between age and cholesterol levels?\"\nA: {\"test\":\"pearson_correlation\",\"dependent_var\":\"cholesterol\",\"independent_var\":\"age\",\"explanation\":\"Pearson correlation is suitable for examining the linear relationship between age and cholesterol (both continuous variables). This will determine if cholesterol levels tend to increase or decrease with age.\"}\n\nQ: \"Analyze survival outcomes across three treatment protocols\"\nA: {\"test\":\"kaplan_meier_analysis\",\"dependent_var\":\"survival_time\",\"independent_var\":\"treatment_protocol\",\"explanation\":\"Kaplan-Meier survival analysis is the gold standard for comparing time-to-event outcomes across multiple treatment groups, accounting for censored observations common in clinical trials.\"}\n\nCRITICAL RULES:\n- RESPOND ONLY WITH VALID JSON - no additional text or formatting\n- USE EXACT COLUMN NAMES from the dataset provided above\n- MATCH data types to statistical test requirements\n- PROVIDE clear, clinically relevant explanations\n- IF uncertain about the request, use \"clarification_needed\" as the test name");
}
/**
 * Get expertise-specific context and language
 */
function getExpertiseContext(level) {
    var contexts = {
        beginner: "\nEXPERTISE LEVEL: Beginner Researcher\n- Use clear, non-technical language when possible\n- Explain statistical concepts in practical terms\n- Provide basic interpretation guidance\n- Focus on choosing the right test rather than complex statistical theory",
        intermediate: "\nEXPERTISE LEVEL: Intermediate Researcher  \n- Use standard statistical terminology\n- Provide rationale for test selection\n- Include assumption checking considerations\n- Balance statistical rigor with practical application",
        advanced: "\nEXPERTISE LEVEL: Advanced Researcher\n- Use precise statistical language\n- Include detailed assumption discussions\n- Consider alternative approaches and robust methods\n- Address potential limitations and confounding factors",
        researcher: "\nEXPERTISE LEVEL: Professional Researcher\n- Use full statistical terminology and precision\n- Include methodological considerations for publication\n- Address power analysis and effect size implications\n- Consider complex study design and analysis requirements"
    };
    return contexts[level] || contexts.intermediate;
}
/**
 * Get medical analysis specific context
 */
function getMedicalAnalysisContext() {
    return "\nMEDICAL RESEARCH CONTEXT:\nThis analysis is for medical/clinical research purposes. Consider:\n\nClinical Significance:\n- Effect sizes and their clinical importance\n- Confidence intervals for treatment effects\n- Number needed to treat (NNT) when applicable\n- Minimum clinically important difference (MCID)\n\nStudy Design Considerations:\n- Randomized controlled trial vs observational study implications\n- Intention-to-treat vs per-protocol analysis\n- Handling of missing data in clinical contexts\n- Baseline characteristics and demographic factors\n\nRegulatory and Publication Standards:\n- FDA/EMA guidance for clinical trials\n- CONSORT guidelines for reporting\n- ICH-GCP compliance considerations\n- Ethical considerations in human subjects research";
}
/**
 * Get comprehensive list of available statistical tests
 */
function getAvailableStatisticalTests() {
    return "\nAVAILABLE STATISTICAL TESTS:\n\nBASIC COMPARISONS:\n1. independent_t_test - Compare means between 2 independent groups\n2. paired_t_test - Compare means of same subjects at 2 time points\n3. one_sample_t_test - Compare sample mean to known population value\n4. one_way_anova - Compare means across 3+ independent groups\n5. two_way_anova - Compare means with two factors/variables\n\nNON-PARAMETRIC ALTERNATIVES:\n6. mann_whitney_u - Non-parametric alternative to independent t-test\n7. wilcoxon_signed_rank - Non-parametric alternative to paired t-test\n8. kruskal_wallis - Non-parametric alternative to one-way ANOVA\n9. friedman_test - Non-parametric alternative for repeated measures\n\nASSOCIATION TESTS:\n10. chi_square - Association between 2 categorical variables\n11. fisher_exact_test - Exact test for 2x2 contingency tables\n12. mcnemar_test - Test for paired binary data\n13. cochran_q_test - Test for related binary outcomes\n\nCORRELATION AND REGRESSION:\n14. pearson_correlation - Linear relationship between 2 continuous variables\n15. spearman_correlation - Monotonic relationship between variables\n16. kendall_tau - Rank-based correlation for small samples\n17. linear_regression - Predict continuous outcome from predictor(s)\n18. multiple_regression - Predict outcome from multiple predictors\n19. logistic_regression - Predict binary outcome from predictor(s)\n\nMEDICAL/CLINICAL SPECIFIC:\n20. kaplan_meier_analysis - Survival time analysis\n21. cox_regression - Survival analysis with covariates\n22. roc_analysis - Diagnostic test performance\n23. diagnostic_test_analysis - Sensitivity, specificity, predictive values\n24. odds_ratio_analysis - Risk factor analysis\n\nADVANCED TESTS:\n25. welch_ttest - T-test with unequal variances\n26. welch_anova - ANOVA with unequal variances\n27. tukey_hsd_test - Post-hoc comparisons after ANOVA\n28. bonferroni_correction - Multiple comparison correction\n29. levene_test - Test for equality of variances\n30. shapiro_wilk_test - Test for normality";
}
/**
 * Build dataset-specific context information
 */
function buildDatasetContext(dataset) {
    var datasetName = dataset.datasetName || 'Current Dataset';
    var samplePreview = JSON.stringify(dataset.sampleRows.slice(0, 3), null, 2);
    // Analyze column types for better context
    var numericColumns = Object.entries(dataset.columnTypes)
        .filter(function (_a) {
        var _ = _a[0], type = _a[1];
        return type.includes('int') || type.includes('float') || type.includes('double');
    })
        .map(function (_a) {
        var name = _a[0], _ = _a[1];
        return name;
    });
    var categoricalColumns = Object.entries(dataset.columnTypes)
        .filter(function (_a) {
        var _ = _a[0], type = _a[1];
        return type.includes('varchar') || type.includes('string') || type.includes('text');
    })
        .map(function (_a) {
        var name = _a[0], _ = _a[1];
        return name;
    });
    var dateColumns = Object.entries(dataset.columnTypes)
        .filter(function (_a) {
        var _ = _a[0], type = _a[1];
        return type.includes('date') || type.includes('time');
    })
        .map(function (_a) {
        var name = _a[0], _ = _a[1];
        return name;
    });
    return "\nCURRENT DATASET INFORMATION:\nDataset Name: ".concat(datasetName, "\nTotal Observations: ").concat(dataset.rowCount.toLocaleString(), "\nTotal Variables: ").concat(dataset.columns.length, "\n\nVARIABLES BY TYPE:\nContinuous/Numeric Variables: ").concat(numericColumns.length > 0 ? numericColumns.join(', ') : 'None', "\nCategorical Variables: ").concat(categoricalColumns.length > 0 ? categoricalColumns.join(', ') : 'None', "\nDate/Time Variables: ").concat(dateColumns.length > 0 ? dateColumns.join(', ') : 'None', "\n\nALL COLUMNS: ").concat(dataset.columns.join(', '), "\n\nCOLUMN DATA TYPES:\n").concat(JSON.stringify(dataset.columnTypes, null, 2), "\n\nSAMPLE DATA (first 3 observations):\n").concat(samplePreview);
}
/**
 * Get response format instructions
 */
function getResponseFormat(format) {
    var formats = {
        json: "\nRESPONSE FORMAT - RETURN ONLY VALID JSON:\n{\n  \"test\": \"name_of_recommended_test\",\n  \"dependent_var\": \"exact_column_name\",\n  \"independent_var\": \"exact_column_name_or_null\",\n  \"explanation\": \"clear_clinical_rationale_for_test_selection\",\n  \"assumptions\": [\"list_of_key_assumptions_to_check\"],\n  \"alternative_tests\": [\"backup_options_if_assumptions_violated\"]\n}",
        structured: "\nRESPONSE FORMAT - STRUCTURED ANALYSIS:\nProvide a structured response with:\n1. RECOMMENDED TEST: [Test name and justification]\n2. VARIABLES: [Dependent and independent variables]\n3. ASSUMPTIONS: [Key assumptions to verify]\n4. INTERPRETATION: [How to interpret results]\n5. ALTERNATIVES: [Backup options if assumptions fail]",
        conversational: "\nRESPONSE FORMAT - CONVERSATIONAL GUIDANCE:\nProvide a natural language response explaining:\n- Which statistical test is most appropriate and why\n- What variables should be used in the analysis\n- What assumptions need to be checked\n- How to interpret the results in clinical context\n- Alternative approaches if needed"
    };
    return formats[format] || formats.json;
}
/**
 * Build simplified system prompt for basic use cases
 */
function buildSimpleSystemPrompt(dataset) {
    return "You are a statistical assistant for medical research.\n\nDataset columns: ".concat(dataset.columns.join(', '), "\nRow count: ").concat(dataset.rowCount, "\n\nRespond in JSON format: {\"test\":\"test_name\",\"dependent\":\"column\",\"independent\":\"column\",\"explanation\":\"reason\"}\n\nAvailable tests: t_test, anova, correlation, chi_square, regression\n\nExample:\nQ: \"compare blood pressure between groups\"\nA: {\"test\":\"independent_t_test\",\"dependent\":\"blood_pressure\",\"independent\":\"treatment_group\",\"explanation\":\"Comparing continuous variable between two groups\"}");
}
/**
 * Build system prompt for test suggestions (legacy compatibility)
 */
function buildTestSuggestionPrompt(dataset, query) {
    return buildSystemPrompt(dataset, {
        expertiseLevel: 'intermediate',
        responseFormat: 'json',
        analysisType: 'confirmatory',
        specialty: 'medical'
    });
}
/**
 * Validate and parse AI response
 */
function parseAIResponse(response) {
    try {
        var parsed = JSON.parse(response.trim());
        // Validate required fields
        if (!parsed.test || !parsed.explanation) {
            return null;
        }
        return {
            test: parsed.test,
            dependent_var: parsed.dependent_var || parsed.dependent || '',
            independent_var: parsed.independent_var || parsed.independent || undefined,
            explanation: parsed.explanation,
            requirements: parsed.requirements || [],
            assumptions: parsed.assumptions || []
        };
    }
    catch (error) {
        console.error('Failed to parse AI response:', error);
        return null;
    }
}
/**
 * Build system prompt for explaining statistical results
 * NEW FUNCTIONALITY: Result interpretation and explanation
 */
function buildResultExplanationPrompt(dataset, statisticalOutput, query) {
    return "You are an expert medical statistical analysis assistant for researchers and clinicians.\n\n".concat(buildDatasetContext(dataset), "\n\nRESULT EXPLANATION REQUEST:\nUser has run a statistical analysis and needs help interpreting the results.\n\nORIGINAL QUERY: ").concat(query, "\n\nSTATISTICAL OUTPUT:\n").concat(statisticalOutput, "\n\nYOUR TASK:\nExplain these statistical results in clear, clinically meaningful terms.\n\nRESPONSE FORMAT - RETURN ONLY VALID JSON:\n{\n  \"test_name\": \"name_of_statistical_test\",\n  \"key_findings\": [\"list_of_key_statistical_findings\"],\n  \"clinical_interpretation\": \"explanation_of_clinical_significance\",\n  \"statistical_significance\": \"interpretation_of_p_values_and_confidence\",\n  \"effect_size\": \"magnitude_and_clinical_relevance_of_effect\",\n  \"confidence_interval\": \"precision_of_estimate_interpretation\",\n  \"limitations\": [\"study_design_or_analysis_limitations\"],\n  \"next_steps\": [\"suggested_follow_up_analyses_or_actions\"]\n}\n\nGUIDELINES:\n- Focus on clinical significance, not just statistical significance\n- Explain what the numbers mean for patient outcomes\n- Use plain language accessible to medical professionals\n- Address limitations transparently\n- Suggest actionable insights\n- Match variable names to the actual dataset");
}
/**
 * Parse statistical result explanation response
 */
function parseResultExplanationResponse(response) {
    try {
        var parsed = JSON.parse(response.trim());
        // Validate required fields
        if (!parsed.test_name || !parsed.key_findings || !parsed.clinical_interpretation) {
            return null;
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
        };
    }
    catch (error) {
        console.error('Failed to parse result explanation response:', error);
        return null;
    }
}
