/**
 * Demo showing what the system prompt actually looks like for a sample dataset
 * This demonstrates how the system prompt provides structured context to the AI
 */

import { buildSystemPrompt, DatasetInfo } from './lib/system-prompts';

// Example dataset that might be uploaded by a medical researcher
const hypertensionStudy: DatasetInfo = {
  columns: ['patient_id', 'age', 'gender', 'systolic_bp', 'diastolic_bp', 'treatment_group', 'baseline_bp', 'outcome'],
  columnTypes: {
    'patient_id': 'INTEGER',
    'age': 'INTEGER', 
    'gender': 'VARCHAR',
    'systolic_bp': 'DOUBLE',
    'diastolic_bp': 'DOUBLE',
    'treatment_group': 'VARCHAR',
    'baseline_bp': 'DOUBLE',
    'outcome': 'VARCHAR'
  },
  rowCount: 150,
  sampleRows: [
    {
      patient_id: 1001,
      age: 45,
      gender: 'male',
      systolic_bp: 145,
      diastolic_bp: 92,
      treatment_group: 'drug_a',
      baseline_bp: 150,
      outcome: 'improved'
    },
    {
      patient_id: 1002, 
      age: 52,
      gender: 'female',
      systolic_bp: 138,
      diastolic_bp: 88,
      treatment_group: 'drug_b',
      baseline_bp: 142,
      outcome: 'improved'
    },
    {
      patient_id: 1003,
      age: 38,
      gender: 'male', 
      systolic_bp: 155,
      diastolic_bp: 98,
      treatment_group: 'placebo',
      baseline_bp: 158,
      outcome: 'no_change'
    }
  ],
  datasetName: 'Hypertension Drug Trial',
  datasetId: 'dataset-hypertension-001'
};

// Generate the system prompt that would be sent to the AI
const systemPrompt = buildSystemPrompt(hypertensionStudy, {
  expertiseLevel: 'intermediate',
  responseFormat: 'json',
  analysisType: 'confirmatory', 
  specialty: 'medical'
});

console.log('🧪 SYSTEM PROMPT FOR HYPERTENSION STUDY');
console.log('='.repeat(60));
console.log('\nThis is what the AI actually receives as context:\n');

// Show key sections of the system prompt
const sections = systemPrompt.split('\n\n');
console.log('📋 ROLE DEFINITION:');
console.log(sections[0]);
console.log('\n📊 DATASET CONTEXT:');
console.log(sections[1] + '\n' + sections[2]);
console.log('\n⚕️ MEDICAL CONTEXT:');
console.log(sections[3].substring(0, 300) + '...');
console.log('\n📋 AVAILABLE TESTS (partial):');
console.log(sections[4].substring(0, 500) + '...');
console.log('\n📄 RESPONSE FORMAT:');
console.log(sections[5]);
console.log('\n⚖️ DECISION RULES:');
console.log(sections[6]);

// Example user queries and what the AI would be expected to return
console.log('\n\n' + '='.repeat(60));
console.log('💬 EXAMPLE USER QUERIES & EXPECTED AI RESPONSES');
console.log('='.repeat(60));

const exampleQueries = [
  {
    query: "Compare systolic blood pressure between treatment groups",
    expectedResponse: `{
  "test": "independent_t_test",
  "dependent_var": "systolic_bp",
  "independent_var": "treatment_group",
  "explanation": "Independent t-test is appropriate for comparing mean systolic blood pressure between the three treatment groups. This will test if there are statistically significant differences in blood pressure reduction between Drug A, Drug B, and placebo.",
  "assumptions": [
    "Normal distribution of systolic_bp within each group",
    "Equal variances across groups (can be tested with Levene's test)",
    "Independent observations"
  ],
  "alternative_tests": [
    "mann_whitney_u (if normality assumption violated)",
    "one_way_anova (for overall group comparison)"
  ]
}`
  },
  {
    query: "Is there a correlation between age and baseline blood pressure?",
    expectedResponse: `{
  "test": "pearson_correlation", 
  "dependent_var": "baseline_bp",
  "independent_var": "age",
  "explanation": "Pearson correlation coefficient is suitable for examining the linear relationship between age (continuous) and baseline blood pressure (continuous). This will determine if older patients tend to have higher baseline blood pressure.",
  "assumptions": [
    "Both variables are continuous",
    "Linear relationship between variables",
    "Bivariate normal distribution",
    "No significant outliers"
  ],
  "alternative_tests": [
    "spearman_correlation (if relationship is monotonic but not linear)",
    "kendall_tau (for small samples or many tied ranks)"
  ]
}`
  },
  {
    query: "Analyze the association between gender and treatment outcome",
    expectedResponse: `{
  "test": "chi_square",
  "dependent_var": "outcome", 
  "independent_var": "gender",
  "explanation": "Chi-square test of independence is appropriate for examining the association between two categorical variables: gender (male/female) and treatment outcome (improved/no_change). This will test if treatment effectiveness differs by gender.",
  "assumptions": [
    "Categorical variables",
    "Expected frequency in each cell ≥ 5",
    "Independent observations",
    "Mutually exclusive categories"
  ],
  "alternative_tests": [
    "fisher_exact_test (if expected frequencies < 5)",
    "mcnemar_test (if paired/matched data)"
  ]
}`
  }
];

exampleQueries.forEach((example, index) => {
  console.log(`\n${index + 1}. USER: "${example.query}"`);
  console.log('   AI RESPONSE (structured JSON):');
  console.log('   ' + example.expectedResponse.split('\n').join('\n   '));
});

// Show what a researcher would see in the UI
console.log('\n\n' + '='.repeat(60));
console.log('👨‍⚕️ WHAT THE RESEARCHER SEES IN THE UI');
console.log('='.repeat(60));

console.log('\n📊 Dataset: Hypertension Drug Trial');
console.log('   Rows: 150 patients | Columns: 8 variables');
console.log('\n📋 Available Columns:');
console.log('   • patient_id (INTEGER) • age (INTEGER)');
console.log('   • gender (VARCHAR) • systolic_bp (DOUBLE)');
console.log('   • diastolic_bp (DOUBLE) • treatment_group (VARCHAR)');
console.log('   • baseline_bp (DOUBLE) • outcome (VARCHAR)');
console.log('\n💬 User Query: "Compare systolic blood pressure between treatment groups"');
console.log('\n🤖 AI Analysis:');
console.log('   RECOMMENDED TEST: Independent t-test');
console.log('   VARIABLES: systolic_bp (dependent) vs treatment_group (independent)');
console.log('   RATIONALE: Comparing continuous blood pressure measurements between treatment groups');
console.log('   ASSUMPTIONS: Normal distribution, equal variances, independent observations');
console.log('\n📄 Generated Code Template:');
console.log(`   # Independent t-test for treatment group comparison
   import scipy.stats as stats
   import pandas as pd
   
   # Separate data by treatment group
   drug_a_bp = df[df['treatment_group'] == 'drug_a']['systolic_bp']
   drug_b_bp = df[df['treatment_group'] == 'drug_b']['systolic_bp']
   placebo_bp = df[df['treatment_group'] == 'placebo']['systolic_bp']
   
   # Perform t-test
   t_stat, p_value = stats.ttest_ind(drug_a_bp, drug_b_bp)
   
   print(f"T-statistic: {t_stat:.4f}")
   print(f"P-value: {p_value:.4f}")
   print(f"Significant: {'Yes' if p_value < 0.05 else 'No'}")`);

console.log('\n\n' + '='.repeat(60));
console.log('🎯 KEY DIFFERENCES FROM "RANDOM TEXT VOMIT"');
console.log('='.repeat(60));

console.log('\n❌ WITHOUT SYSTEM PROMPTS (Random Text Vomit):');
console.log('   "Well, you could do a t-test or maybe ANOVA or correlation...');
console.log('   Or perhaps regression? I\'m not sure. Here\'s some code:');
console.log('   stats.test(df) # This might work?"');

console.log('\n✅ WITH SYSTEM PROMPTS (Researcher-Friendly):');
console.log('   "Based on your dataset with columns: patient_id, age, gender,');
console.log('   systolic_bp, diastolic_bp, treatment_group, baseline_bp, outcome');
console.log('   For comparing blood pressure between treatment groups:');
console.log('   RECOMMENDATION: Independent t-test');
console.log('   VARIABLES: systolic_bp (dependent) vs treatment_group (independent)');
console.log('   RATIONALE: Appropriate for comparing continuous measurements between groups"');

console.log('\n📋 STRUCTURED OUTPUT BENEFITS:');
console.log('   • Exact column names from dataset (no typos)');
console.log('   • Medically relevant test selection');
console.log('   • Clear assumptions and alternatives');
console.log('   • Actionable code templates');
console.log('   • Professional, consistent formatting');

// Run the demo
if (require.main === module) {
  // This will output to console when run directly
  console.log('\n\n🚀 SYSTEM PROMPT DEMO COMPLETE');
}