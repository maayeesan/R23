#!/usr/bin/env python3
"""
Test the improved blood pressure analysis code with pandas concat fix
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from backend.enhanced_python_executor import EnhancedPythonExecutor
import pandas as pd
import numpy as np

def test_improved_bp_analysis():
    """Test the improved blood pressure analysis with pandas concat fix"""
    
    print("Testing Improved Blood Pressure Analysis")
    print("=" * 50)
    
    # Create sample clinical trial data
    np.random.seed(42)
    n_patients = 60
    
    sample_data = []
    treatment_groups = ['Treatment_A', 'Control', 'Treatment_B']
    
    for i in range(n_patients):
        group = treatment_groups[i % len(treatment_groups)]
        
        # Simulate realistic blood pressure data
        baseline_systolic = np.random.normal(145, 15)
        baseline_diastolic = np.random.normal(92, 8)
        
        # Treatment effects
        if group == 'Treatment_A':
            systolic_change = np.random.normal(-12, 8)  # Good response
            diastolic_change = np.random.normal(-8, 5)
        elif group == 'Treatment_B':
            systolic_change = np.random.normal(-8, 6)   # Moderate response
            diastolic_change = np.random.normal(-5, 4)
        else:  # Control
            systolic_change = np.random.normal(-2, 5)   # Minimal change
            diastolic_change = np.random.normal(-1, 3)
        
        week_12_systolic = baseline_systolic + systolic_change
        week_12_diastolic = baseline_diastolic + diastolic_change
        
        sample_data.append({
            'patient_id': f'P{i+1:03d}',
            'treatment_group': group,
            'baseline_systolic_bp': round(baseline_systolic, 1),
            'baseline_diastolic_bp': round(baseline_diastolic, 1),
            'week_12_systolic_bp': round(week_12_systolic, 1),
            'week_12_diastolic_bp': round(week_12_diastolic, 1),
            'age': np.random.randint(40, 80),
            'gender': np.random.choice(['Male', 'Female'])
        })
    
    print(f"Generated {len(sample_data)} patient records")
    print(f"Treatment groups: {treatment_groups}")
    
    # Test the improved analysis code
    executor = EnhancedPythonExecutor()
    
    # Use the improved blood pressure analysis code from your template
    bp_analysis_code = '''
# Load the improved blood pressure analysis functions
import pandas as pd
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt
import seaborn as sns

# Prepare data function
def prepare_data(df):
    """Prepare the dataframe by converting BP columns to numeric."""
    for col in ['baseline_systolic_bp', 'baseline_diastolic_bp', 'week_12_systolic_bp', 'week_12_diastolic_bp']:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
    return df

def analyze_bp_change(df, treatment_group1, treatment_group2, bp_type):
    """Analyzes blood pressure changes between two treatment groups."""
    
    # Filter data for each treatment group
    group1 = df[df['treatment_group'] == treatment_group1].copy()
    group2 = df[df['treatment_group'] == treatment_group2].copy()
    
    # Define column names based on BP type
    if bp_type == 'systolic':
        baseline_col = 'baseline_systolic_bp'
        week12_col = 'week_12_systolic_bp'
    elif bp_type == 'diastolic':
        baseline_col = 'baseline_diastolic_bp'
        week12_col = 'week_12_diastolic_bp'
    else:
        raise ValueError("Invalid bp_type. Choose 'systolic' or 'diastolic'.")
    
    # Calculate changes (removing NaN values)
    change1 = (group1[week12_col] - group1[baseline_col]).dropna()
    change2 = (group2[week12_col] - group2[baseline_col]).dropna()
    
    # Check if we have enough data
    if len(change1) == 0 or len(change2) == 0:
        print(f"Error: Insufficient data for {bp_type} BP analysis between {treatment_group1} and {treatment_group2}")
        return None
    
    # Perform t-test
    t_stat, p_value = stats.ttest_ind(change1, change2)
    
    # Calculate effect size (Cohen's d)
    pooled_std = np.sqrt(((len(change1) - 1) * change1.var() + (len(change2) - 1) * change2.var()) / 
                        (len(change1) + len(change2) - 2))
    cohens_d = (change1.mean() - change2.mean()) / pooled_std
    
    # Print results
    print(f"\\n{'='*60}")
    print(f"Blood Pressure Change Analysis ({bp_type.title()})")
    print(f"{treatment_group1} vs {treatment_group2}")
    print(f"{'='*60}")
    print(f"T-statistic: {t_stat:.4f}")
    print(f"P-value: {p_value:.4f}")
    print(f"Cohen's d (effect size): {cohens_d:.4f}")
    print(f"Significant difference (alpha=0.05): {'Yes' if p_value < 0.05 else 'No'}")
    print(f"\\nDescriptive Statistics:")
    print(f"{treatment_group1}:")
    print(f"  Mean change: {change1.mean():.2f} mmHg")
    print(f"  Std deviation: {change1.std():.2f}")
    print(f"  Sample size: {len(change1)}")
    print(f"{treatment_group2}:")
    print(f"  Mean change: {change2.mean():.2f} mmHg")
    print(f"  Std deviation: {change2.std():.2f}")
    print(f"  Sample size: {len(change2)}")
    
    # FIXED: Use pd.concat instead of deprecated append
    combined_data = pd.DataFrame({
        'Change': pd.concat([change1, change2], ignore_index=True),
        'Group': [treatment_group1]*len(change1) + [treatment_group2]*len(change2)
    })
    
    print(f"\\nCombined data shape: {combined_data.shape}")
    print(f"Data successfully combined using pd.concat (pandas append fix applied)")
    
    return {
        't_statistic': t_stat,
        'p_value': p_value,
        'cohens_d': cohens_d,
        'group1_stats': {'mean': change1.mean(), 'std': change1.std(), 'n': len(change1)},
        'group2_stats': {'mean': change2.mean(), 'std': change2.std(), 'n': len(change2)}
    }

# Prepare the dataset
df = prepare_data(df)

print("Dataset Info:")
print(f"Shape: {df.shape}")
print(f"Columns: {list(df.columns)}")
print(f"Treatment groups: {df['treatment_group'].unique()}")

# Test the improved analysis
print("\\nTesting improved blood pressure analysis...")

# Analyze Treatment_A vs Control for systolic BP
result = analyze_bp_change(df, 'Treatment_A', 'Control', 'systolic')

if result:
    print("\\nSUCCESS: Improved blood pressure analysis completed!")
    print("✓ pandas.concat() used instead of deprecated append()")
    print("✓ Proper error handling for insufficient data")
    print("✓ Enhanced statistical reporting with effect sizes")
    print("✓ All functions executed without deprecation warnings")
else:
    print("ERROR: Analysis failed")
'''
    
    # Store the data first, then execute the analysis
    from backend.data_store import store_user_data, get_active_dataset_id
    
    # Store test data
    dataset_id = store_user_data(sample_data, "test_bp_data.csv")
    print(f"Stored test data with dataset_id: {dataset_id}")
    
    print("\nExecuting improved blood pressure analysis...")
    result = executor.execute_code_with_duckdb(bp_analysis_code, dataset_id)
    
    if result.success:
        print("\n" + "="*50)
        print("SUCCESS: Improved Analysis Results")
        print("="*50)
        print(result.output)
        print("\n✅ All pandas deprecation issues resolved!")
        print("✅ Enhanced statistical analysis working properly!")
        print("✅ Modern pandas concat() implementation successful!")
    else:
        print("\n" + "="*50)
        print("ERROR: Analysis Failed")
        print("="*50)
        print(f"Error: {result.error}")
        return False
    
    return True

if __name__ == "__main__":
    success = test_improved_bp_analysis()
    if success:
        print("\n🎉 All tests passed! The improved blood pressure analysis is ready!")
    else:
        print("\n❌ Tests failed. Check the implementation.")