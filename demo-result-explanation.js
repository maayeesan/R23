// Demo: Using the new result explanation functionality
const { buildResultExplanationPrompt, parseResultExplanationResponse } = require('./lib/system-prompts.js');

// Example dataset information
const exampleDataset = {
  columns: ['patient_id', 'age', 'treatment_group', 'baseline_bp', 'followup_bp', 'reduction'],
  columnTypes: {
    patient_id: 'integer',
    age: 'integer',
    treatment_group: 'string',
    baseline_bp: 'float',
    followup_bp: 'float',
    reduction: 'float'
  },
  rowCount: 120,
  sampleRows: [
    { patient_id: 1, age: 45, treatment_group: 'A', baseline_bp: 145.2, followup_bp: 132.1, reduction: 13.1 },
    { patient_id: 2, age: 52, treatment_group: 'B', baseline_bp: 152.7, followup_bp: 138.4, reduction: 14.3 },
    { patient_id: 3, age: 38, treatment_group: 'A', baseline_bp: 138.9, followup_bp: 129.8, reduction: 9.1 }
  ],
  datasetName: 'Blood Pressure Study'
};

// Example statistical output (what the AI would receive from a statistical test)
const statisticalOutput = `
Independent Samples T-Test Results:
t-statistic: 2.34
degrees of freedom: 118
p-value: 0.021
Mean reduction in Group A: 12.4 mmHg
Mean reduction in Group B: 9.8 mmHg
Difference: 2.6 mmHg
95% CI for difference: [0.4, 4.8]
Cohen's d: 0.43
`;

// Original query from user
const originalQuery = "Compare blood pressure reduction between treatment groups";

// Build the prompt for result explanation
const explanationPrompt = buildResultExplanationPrompt(exampleDataset, statisticalOutput, originalQuery);

console.log("=== RESULT EXPLANATION PROMPT ===");
console.log(explanationPrompt);
console.log("\n=== EXPECTED AI RESPONSE FORMAT ===");
console.log(`{
  "test_name": "independent_t_test",
  "key_findings": [
    "Significant difference in blood pressure reduction between treatment groups (p=0.021)",
    "Group A showed greater reduction (12.4 mmHg) compared to Group B (9.8 mmHg)",
    "Mean difference of 2.6 mmHg with 95% confidence interval [0.4, 4.8]"
  ],
  "clinical_interpretation": "The results suggest that Treatment A is more effective than Treatment B in reducing blood pressure, with a modest but statistically significant difference. Patients on Treatment A achieved approximately 2.6 mmHg greater reduction in blood pressure compared to those on Treatment B.",
  "statistical_significance": "The p-value of 0.021 indicates statistical significance at the conventional alpha=0.05 level, suggesting the observed difference is unlikely due to chance alone.",
  "effect_size": "Cohen's d of 0.43 represents a small to moderate effect size, indicating the clinical relevance of the difference between treatments.",
  "confidence_interval": "We are 95% confident that the true difference in blood pressure reduction between treatments lies between 0.4 and 4.8 mmHg.",
  "limitations": [
    "Post-hoc power analysis was not conducted",
    "Potential confounding variables were not controlled for",
    "Generalizability may be limited to similar patient populations"
  ],
  "next_steps": [
    "Consider cost-effectiveness analysis between treatments",
    "Evaluate long-term outcomes and sustainability of blood pressure reduction",
    "Investigate potential side effects or adherence differences between groups"
  ]
}`);

// Example of parsing a response
const aiResponse = `{
  "test_name": "independent_t_test",
  "key_findings": [
    "Significant difference in blood pressure reduction between treatment groups (p=0.021)",
    "Group A showed greater reduction (12.4 mmHg) compared to Group B (9.8 mmHg)",
    "Mean difference of 2.6 mmHg with 95% confidence interval [0.4, 4.8]"
  ],
  "clinical_interpretation": "The results suggest that Treatment A is more effective than Treatment B in reducing blood pressure, with a modest but statistically significant difference. Patients on Treatment A achieved approximately 2.6 mmHg greater reduction in blood pressure compared to those on Treatment B.",
  "statistical_significance": "The p-value of 0.021 indicates statistical significance at the conventional alpha=0.05 level, suggesting the observed difference is unlikely due to chance alone.",
  "effect_size": "Cohen's d of 0.43 represents a small to moderate effect size, indicating the clinical relevance of the difference between treatments.",
  "confidence_interval": "We are 95% confident that the true difference in blood pressure reduction between treatments lies between 0.4 and 4.8 mmHg.",
  "limitations": [
    "Post-hoc power analysis was not conducted",
    "Potential confounding variables were not controlled for",
    "Generalizability may be limited to similar patient populations"
  ],
  "next_steps": [
    "Consider cost-effectiveness analysis between treatments",
    "Evaluate long-term outcomes and sustainability of blood pressure reduction",
    "Investigate potential side effects or adherence differences between groups"
  ]
}`;

const parsedResponse = parseResultExplanationResponse(aiResponse);
console.log("\n=== PARSED RESPONSE ===");
console.log(JSON.stringify(parsedResponse, null, 2));