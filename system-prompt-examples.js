/**
 * Examples showing the difference between human/researcher-style AI responses
 * and random text vomit with code
 */

console.log('🤖 SYSTEM PROMPT EXAMPLES - HUMAN VS RANDOM');
console.log('='.repeat(60));

// Example 1: What a researcher-friendly system prompt looks like
console.log('\n📋 RESEARCHER-FRIENDLY SYSTEM PROMPT');
console.log('-'.repeat(40));

const researcherPrompt = `You are an expert medical statistical assistant for researchers and clinicians.

EXPERTISE LEVEL: Intermediate Researcher
- Use standard statistical terminology
- Provide rationale for test selection
- Include assumption checking considerations
- Balance statistical rigor with practical application

CURRENT DATASET INFORMATION:
Dataset Name: Hypertension Drug Trial
Total Observations: 150
Total Variables: 8

VARIABLES BY TYPE:
Continuous/Numeric Variables: patient_id, age, systolic_bp, diastolic_bp, baseline_bp
Categorical Variables: gender, treatment_group, outcome
Date/Time Variables: None

ALL COLUMNS: patient_id, age, gender, systolic_bp, diastolic_bp, treatment_group, baseline_bp, outcome

COLUMN DATA TYPES:
{
  "patient_id": "INTEGER",
  "age": "INTEGER",
  "gender": "VARCHAR",
  "systolic_bp": "DOUBLE",
  "diastolic_bp": "DOUBLE",
  "treatment_group": "VARCHAR",
  "baseline_bp": "DOUBLE",
  "outcome": "VARCHAR"
}

SAMPLE DATA (first 3 observations):
[
  {
    "patient_id": 1001,
    "age": 45,
    "gender": "male",
    "systolic_bp": 145,
    "diastolic_bp": 92,
    "treatment_group": "drug_a",
    "baseline_bp": 150,
    "outcome": "improved"
  }
]

MEDICAL RESEARCH CONTEXT:
This analysis is for medical/clinical research purposes. Consider:
Clinical Significance:
- Effect sizes and their clinical importance
- Confidence intervals for treatment effects
- Number needed to treat (NNT) when applicable

AVAILABLE STATISTICAL TESTS:
1. independent_t_test - Compare means between 2 independent groups
2. paired_t_test - Compare means of same subjects at 2 time points
3. one_way_anova - Compare means across 3+ independent groups
4. chi_square - Association between 2 categorical variables
5. pearson_correlation - Linear relationship between 2 continuous variables
6. linear_regression - Predict continuous outcome from predictor(s)

RESPONSE FORMAT - RETURN ONLY VALID JSON:
{
  "test": "name_of_recommended_test",
  "dependent_var": "exact_column_name",
  "independent_var": "exact_column_name_or_null",
  "explanation": "clear_clinical_rationale_for_test_selection"
}`;

console.log(researcherPrompt.substring(0, 800) + '...');

// Example 2: What a random text vomit prompt might look like
console.log('\n\n📋 RANDOM TEXT VOMIT PROMPT');
console.log('-'.repeat(40));

const randomPrompt = `You are a helpful assistant. Do statistics stuff.
Dataset has columns: patient_id, age, gender, systolic_bp, diastolic_bp, 
treatment_group, baseline_bp, outcome. Rows: 150.

User wants to compare blood pressure between groups. 
Maybe use t-test? Or ANOVA? Not sure. Do some analysis.
Return results in whatever format you want.`;

console.log(randomPrompt);

// Example 3: Researcher-friendly AI response
console.log('\n\n👨‍⚕️ RESEARCHER-FRIENDLY AI RESPONSE');
console.log('-'.repeat(40));

const researcherResponse = `{
  "test": "independent_t_test",
  "dependent_var": "systolic_bp",
  "independent_var": "treatment_group",
  "explanation": "Independent t-test is appropriate for comparing mean systolic blood pressure between treatment groups. This test will determine if there are statistically significant differences in blood pressure reduction between Drug A, Drug B, and placebo groups.",
  "assumptions": [
    "Normal distribution of systolic_bp within each treatment group",
    "Equal variances across groups (homoscedasticity)",
    "Independent observations"
  ],
  "alternative_tests": [
    "mann_whitney_u (if normality assumption is violated)",
    "one_way_anova (for overall comparison across all three groups)"
  ]
}`;

console.log(researcherResponse);

// Example 4: Random text vomit AI response
console.log('\n\n💩 RANDOM TEXT VOMIT AI RESPONSE');
console.log('-'.repeat(40));

const randomResponse = `Well I think you should do like a t test or maybe ANOVA? 
The data has blood pressure and treatment groups so yeah t test sounds good.
Here's some code that might work:

ttest(df['bp'], df['groups'])
# or maybe
anova(df$bp ~ df$groups)

Not sure if this is right but try it and see what happens!`;

console.log(randomResponse);

// Example 5: What the researcher actually sees in the UI
console.log('\n\n🖥️ WHAT RESEARCHER SEES IN UI');
console.log('-'.repeat(40));

console.log(`Dataset: Hypertension Drug Trial (150 patients)
Query: "Compare systolic blood pressure between treatment groups"

🤖 AI Analysis Results:
┌─────────────────────────────────────────┐
│ RECOMMENDED TEST: Independent t-test    │
│ VARIABLES:                              │
│   Dependent: systolic_bp                │
│   Independent: treatment_group          │
│ RATIONALE:                              │
│   Comparing continuous BP measurements  │
│   between 3 treatment groups            │
└─────────────────────────────────────────┘

📋 Assumptions to Check:
• Normal distribution within groups
• Equal variances (Levene's test)
• Independent observations

🧪 Generated Analysis Code:
# Independent t-test analysis
import scipy.stats as stats
import pandas as pd

# Compare blood pressure between treatment groups
drug_a = df[df['treatment_group'] == 'drug_a']['systolic_bp']
drug_b = df[df['treatment_group'] == 'drug_b']['systolic_bp']

t_stat, p_value = stats.ttest_ind(drug_a, drug_b)
print(f"T-statistic: {t_stat:.4f}")
print(f"P-value: {p_value:.4f}")

📊 Descriptive Statistics:
Drug A: Mean = 138.2 (SD = 12.4), N = 50
Drug B: Mean = 142.1 (SD = 11.8), N = 50
Placebo: Mean = 148.7 (SD = 13.2), N = 50`);

// Example 6: What researcher sees with random response
console.log('\n\n🖥️ WHAT RESEARCHER SEES WITH RANDOM RESPONSE');
console.log('-'.repeat(40));

console.log(`Dataset: Hypertension Drug Trial (150 patients)
Query: "Compare blood pressure between treatment groups"

🤖 AI Analysis Results:
"Use t-test or ANOVA, not sure which. Try this code:"

# Confusing code that might not work
ttest(df['bp'], df['groups'])  # ❌ Column names wrong
# or maybe
anova(df$bp ~ df$groups)       # ❌ Mixed syntax

⚠️ Issues with this response:
• Wrong column names (no 'bp' or 'groups' columns)
• Mixed Python/R syntax
• No explanation of methodology
• No assumptions checking
• Not actionable for researcher`);

console.log('\n\n' + '='.repeat(60));
console.log('🎯 KEY DIFFERENCES');
console.log('='.repeat(60));

console.log('\n✅ RESEARCHER-FRIENDLY (WITH SYSTEM PROMPTS):');
console.log('   • Uses exact column names from dataset');
console.log('   • Provides clear medical rationale');
console.log('   • Lists assumptions to check');
console.log('   • Suggests alternatives if needed');
console.log('   • Generates actionable code');
console.log('   • Follows consistent JSON format');

console.log('\n❌ RANDOM TEXT VOMIT (WITHOUT SYSTEM PROMPTS):');
console.log('   • Generic, vague instructions');
console.log('   • Wrong column names');
console.log('   • Mixed programming syntax');
console.log('   • No medical context');
console.log('   • Not reproducible');
console.log('   • Confusing for researchers');

console.log('\n📊 RESULT: System prompts transform AI from');
console.log('   "I dunno, try this random code?"');
console.log('   to');
console.log('   "Here\'s the best statistical test for your specific dataset,');
console.log('   with proper methodology and actionable code."');

console.log('\n🚀 This is why system prompts are essential for');
console.log('   medical research applications!');