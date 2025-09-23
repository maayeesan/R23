"""
Improved Blood Pressure Analysis Template - Fixed pandas append() deprecation
This template provides robust statistical analysis for clinical trial blood pressure data
with proper error handling and modern pandas compatibility.
"""

import pandas as pd
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt
import seaborn as sns

# Convert relevant columns to numeric
def prepare_data(df):
    """Prepare the dataframe by converting BP columns to numeric."""
    for col in ['baseline_systolic_bp', 'baseline_diastolic_bp', 'week_12_systolic_bp', 'week_12_diastolic_bp']:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
    return df

def analyze_bp_change(df, treatment_group1, treatment_group2, bp_type):
    """Analyzes and visualizes blood pressure changes between two treatment groups."""
    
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
        return
    
    # Perform t-test
    t_stat, p_value = stats.ttest_ind(change1, change2)
    
    # Calculate effect size (Cohen's d)
    pooled_std = np.sqrt(((len(change1) - 1) * change1.var() + (len(change2) - 1) * change2.var()) / 
                        (len(change1) + len(change2) - 2))
    cohens_d = (change1.mean() - change2.mean()) / pooled_std
    
    # Print results
    print(f"\n{'='*60}")
    print(f"Blood Pressure Change Analysis ({bp_type.title()})")
    print(f"{treatment_group1} vs {treatment_group2}")
    print(f"{'='*60}")
    print(f"T-statistic: {t_stat:.4f}")
    print(f"P-value: {p_value:.4f}")
    print(f"Cohen's d (effect size): {cohens_d:.4f}")
    print(f"Significant difference (alpha=0.05): {'Yes' if p_value < 0.05 else 'No'}")
    print(f"\nDescriptive Statistics:")
    print(f"{treatment_group1}:")
    print(f"  Mean change: {change1.mean():.2f} mmHg")
    print(f"  Std deviation: {change1.std():.2f}")
    print(f"  Sample size: {len(change1)}")
    print(f"{treatment_group2}:")
    print(f"  Mean change: {change2.mean():.2f} mmHg")
    print(f"  Std deviation: {change2.std():.2f}")
    print(f"  Sample size: {len(change2)}")
    
    # Create visualization
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))
    
    # Box plot
    # FIXED: Use pd.concat instead of deprecated append
    combined_data = pd.DataFrame({
        'Change': pd.concat([change1, change2], ignore_index=True),
        'Group': [treatment_group1]*len(change1) + [treatment_group2]*len(change2)
    })
    
    sns.boxplot(data=combined_data, x='Group', y='Change', ax=ax1)
    ax1.set_title(f'{bp_type.title()} BP Change: Box Plot')
    ax1.set_ylabel('BP Change (mmHg)')
    ax1.axhline(y=0, color='red', linestyle='--', alpha=0.7, label='No change')
    ax1.legend()
    
    # Bar chart with error bars
    means = [change1.mean(), change2.mean()]
    stds = [change1.std(), change2.std()]
    colors = ['skyblue', 'lightcoral']
    
    bars = ax2.bar([treatment_group1, treatment_group2], means, yerr=stds, 
                   capsize=5, color=colors, alpha=0.7, edgecolor='black')
    ax2.set_title(f'{bp_type.title()} BP Change: Mean Comparison')
    ax2.set_ylabel('Mean BP Change (mmHg)')
    ax2.axhline(y=0, color='red', linestyle='--', alpha=0.7, label='No change')
    
    # Add value labels on bars
    for i, (bar, mean, std) in enumerate(zip(bars, means, stds)):
        height = bar.get_height()
        ax2.text(bar.get_x() + bar.get_width()/2., height + (std if height > 0 else -std),
                f'{mean:.1f}', ha='center', va='bottom' if height > 0 else 'top')
    
    ax2.legend()
    plt.tight_layout()
    plt.show()
    
    return {
        't_statistic': t_stat,
        'p_value': p_value,
        'cohens_d': cohens_d,
        'group1_stats': {'mean': change1.mean(), 'std': change1.std(), 'n': len(change1)},
        'group2_stats': {'mean': change2.mean(), 'std': change2.std(), 'n': len(change2)}
    }

def comprehensive_bp_analysis(df, treatment_groups=None):
    """Perform comprehensive blood pressure analysis for all treatment groups."""
    
    # Prepare data
    df = prepare_data(df)
    
    # Get unique treatment groups if not specified
    if treatment_groups is None:
        treatment_groups = df['treatment_group'].unique()
    
    print("COMPREHENSIVE BLOOD PRESSURE ANALYSIS")
    print("="*60)
    
    results = {}
    
    # Compare each treatment with control (if available)
    if 'Control' in treatment_groups:
        control_group = 'Control'
        other_groups = [g for g in treatment_groups if g != 'Control']
        
        for group in other_groups:
            for bp_type in ['systolic', 'diastolic']:
                comparison_key = f"{group}_vs_{control_group}_{bp_type}"
                results[comparison_key] = analyze_bp_change(df, group, control_group, bp_type)
    
    # If no control group, compare first two groups
    elif len(treatment_groups) >= 2:
        group1, group2 = treatment_groups[0], treatment_groups[1]
        for bp_type in ['systolic', 'diastolic']:
            comparison_key = f"{group1}_vs_{group2}_{bp_type}"
            results[comparison_key] = analyze_bp_change(df, group1, group2, bp_type)
    
    return results

# Example usage:
# Assuming 'df' is your dataframe with the clinical trial data

# For specific comparisons:
# analyze_bp_change(df, 'Treatment_A', 'Control', 'systolic')
# analyze_bp_change(df, 'Treatment_A', 'Control', 'diastolic')

# For comprehensive analysis:
# results = comprehensive_bp_analysis(df)

# You can also specify which groups to compare:
# results = comprehensive_bp_analysis(df, treatment_groups=['Treatment_A', 'Treatment_B', 'Control'])