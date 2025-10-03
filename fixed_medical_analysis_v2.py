#!/usr/bin/env python3
"""
Medical Data Analysis Script
============================

This script performs statistical analysis on medical data with a clear separation 
between the analysis plan and implementation.
"""

# ## Analysis Plan
# 
# **What we're going to do:**
# We will perform an independent samples t-test to compare the mean `week_12_systolic_bp` 
# between two distinct `treatment_group`s from the dataset. Additionally, we will conduct 
# a comprehensive blood pressure analysis across all `treatment_group`s, using DuckDB 
# queries to calculate descriptive statistics (means, standard deviations, sample sizes, 
# and pulse pressure) for both `week_12_systolic_bp` and `week_12_diastolic_bp`, and 
# visualize these outcomes with dual bar and box plots.
# 
# **Why this analysis matters:**
# This analysis is crucial for evaluating the effectiveness of different treatments in a 
# hypertension clinical trial. It helps determine if there is a statistically significant 
# difference in final blood pressure outcomes between treatment groups, informing decisions 
# about treatment efficacy and potential clinical application.
# 
# **Statistical methods:**
# - Independent samples t-test for comparing two group means.
# - Descriptive statistics (mean, standard deviation, sample size, standard error of the mean, pulse pressure).
# - Bar charts with error bars (representing standard error of the mean).
# - Box plots for visualizing data distribution and outliers.

import pandas as pd
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt
import seaborn as sns
import duckdb
import os
import sys

def create_sample_data():
    """Create sample clinical trial data for analysis"""
    np.random.seed(42)
    n_patients = 200
    
    # Generate treatment groups
    treatment_group = np.random.choice(['Control', 'Treatment A', 'Treatment B'], n_patients)
    
    # Generate patient data with treatment effects
    data = {
        'patient_id': range(1, n_patients + 1),
        'treatment_group': treatment_group,
        'age': np.random.normal(62, 12, n_patients).clip(30, 85),
        'baseline_systolic_bp': np.random.normal(145, 18, n_patients).clip(120, 200),
        'baseline_diastolic_bp': np.random.normal(92, 12, n_patients).clip(70, 120),
        'week_4_systolic_bp': np.random.normal(140, 17, n_patients).clip(115, 190),
        'week_4_diastolic_bp': np.random.normal(88, 11, n_patients).clip(65, 115),
        'week_8_systolic_bp': np.random.normal(135, 16, n_patients).clip(110, 180),
        'week_8_diastolic_bp': np.random.normal(85, 10, n_patients).clip(60, 110),
        'week_12_systolic_bp': np.random.normal(130, 15, n_patients).clip(105, 170),
        'week_12_diastolic_bp': np.random.normal(82, 9, n_patients).clip(55, 105),
    }
    
    # Apply treatment effects
    df = pd.DataFrame(data)
    
    # Treatment A gets better outcomes than Treatment B, which is better than Control
    treatment_effect = np.where(df['treatment_group'] == 'Treatment A', -20, 
                              np.where(df['treatment_group'] == 'Treatment B', -10, 0))
    
    # Add noise
    noise = np.random.normal(0, 5, n_patients)
    
    # Apply treatment effects to week 12 BP
    df['week_12_systolic_bp'] = df['week_12_systolic_bp'] + treatment_effect + noise
    df['week_12_diastolic_bp'] = df['week_12_diastolic_bp'] + treatment_effect * 0.6 + noise * 0.5
    
    return df

def initialize_duckdb_connection():
    """Initialize DuckDB connection and create view"""
    try:
        # Create connection
        con = duckdb.connect()
        
        # Load data
        df = create_sample_data()
        print("✅ Created sample dataset with", len(df), "patients")
        print("📋 Treatment groups:", df['treatment_group'].value_counts().to_dict())
        
        # Register DataFrame as view
        con.register('v_user_data', df)
        
        return con, df
    except Exception as e:
        print(f"❌ Error initializing DuckDB: {e}")
        return None, None

def run_analysis():
    """Run the complete analysis with proper error handling"""
    print("🏥 MEDICAL DATA ANALYSIS")
    print("=" * 50)
    
    # Initialize DuckDB
    con, df = initialize_duckdb_connection()
    if con is None or df is None:
        print("❌ Failed to initialize database connection")
        return
    
    try:
        # --- Independent T-Test Analysis ---
        print("\n1️⃣ INDEPENDENT T-TEST ANALYSIS")
        print("-" * 40)
        
        group_col = 'treatment_group'
        value_col = 'week_12_systolic_bp'
        
        # Get unique treatment groups
        unique_groups = df[group_col].dropna().unique()
        
        if len(unique_groups) >= 2:
            # Select the first two unique groups for the t-test
            group1_name = unique_groups[0]
            group2_name = unique_groups[1]
            
            group1_data = df[df[group_col] == group1_name][value_col].dropna()
            group2_data = df[df[group_col] == group2_name][value_col].dropna()
            
            # Check if there's enough data in each group
            if len(group1_data) >= 2 and len(group2_data) >= 2:
                # Welch's t-test assuming unequal variances
                t_stat, p_value = stats.ttest_ind(group1_data, group2_data, equal_var=False)
                
                print(f"📊 T-Test Results: {value_col} by {group_col}")
                print(f"   Comparison: {group1_name} vs {group2_name}")
                print(f"   T-statistic: {t_stat:.4f}")
                print(f"   P-value: {p_value:.4f}")
                print(f"   Significant (p < 0.05): {'Yes' if p_value < 0.05 else 'No'}")
                
                # Group statistics
                print(f"\n📈 Group Statistics for {value_col}:")
                print(f"   {group1_name}: {group1_data.mean():.2f} ± {group1_data.std():.2f} (n={len(group1_data)})")
                print(f"   {group2_name}: {group2_data.mean():.2f} ± {group2_data.std():.2f} (n={len(group2_data)})")
            else:
                print("❌ Not enough data points in treatment groups for t-test")
        else:
            print("❌ Not enough unique treatment groups for comparison")
        
        # --- Comprehensive Blood Pressure Analysis ---
        print("\n2️⃣ COMPREHENSIVE BLOOD PRESSURE ANALYSIS")
        print("-" * 40)
        
        # DuckDB query to calculate means, standard deviations, sample sizes, and pulse pressure
        duckdb_query = """
        SELECT
            treatment_group,
            COUNT(*) AS sample_size,
            AVG(week_12_systolic_bp) AS mean_systolic_bp,
            STDDEV(week_12_systolic_bp) AS std_systolic_bp,
            AVG(week_12_diastolic_bp) AS mean_diastolic_bp,
            STDDEV(week_12_diastolic_bp) AS std_diastolic_bp,
            AVG(week_12_systolic_bp - week_12_diastolic_bp) AS mean_pulse_pressure,
            STDDEV(week_12_systolic_bp - week_12_diastolic_bp) AS std_pulse_pressure
        FROM
            v_user_data
        WHERE
            week_12_systolic_bp IS NOT NULL AND week_12_diastolic_bp IS NOT NULL
        GROUP BY
            treatment_group
        ORDER BY
            treatment_group;
        """
        
        bp_summary_df = con.execute(duckdb_query).fetchdf()
        print("\n📋 Summary Statistics for Week 12 Blood Pressure:")
        print(bp_summary_df.round(2).to_string(index=False))
        
        # Calculate Standard Error of the Mean (SEM) for plotting
        bp_summary_df['sem_systolic_bp'] = bp_summary_df['std_systolic_bp'] / np.sqrt(bp_summary_df['sample_size'])
        bp_summary_df['sem_diastolic_bp'] = bp_summary_df['std_diastolic_bp'] / np.sqrt(bp_summary_df['sample_size'])
        bp_summary_df['sem_pulse_pressure'] = bp_summary_df['std_pulse_pressure'] / np.sqrt(bp_summary_df['sample_size'])
        
        # --- Visualization ---
        print("\n3️⃣ CREATING VISUALIZATIONS")
        print("-" * 40)
        
        # Set style
        plt.style.use('default')
        sns.set_palette("Set2")
        
        # Visualization for Week 12 Systolic Blood Pressure
        fig, axes = plt.subplots(2, 2, figsize=(15, 12))
        
        # Subplot 1: Bar chart for Mean Systolic BP
        x_pos = range(len(bp_summary_df))
        axes[0,0].bar(x_pos, bp_summary_df['mean_systolic_bp'], 
                     yerr=bp_summary_df['sem_systolic_bp'], capsize=5, 
                     color=sns.color_palette("viridis", len(bp_summary_df)))
        axes[0,0].set_xticks(x_pos)
        axes[0,0].set_xticklabels(bp_summary_df['treatment_group'], rotation=45)
        axes[0,0].set_title('Mean Week 12 Systolic BP by Treatment Group (with SEM)')
        axes[0,0].set_xlabel('Treatment Group')
        axes[0,0].set_ylabel('Mean Systolic BP (mmHg)')
        axes[0,0].grid(axis='y', linestyle='--', alpha=0.7)
        
        # Add value labels on bars
        for i, (mean_val, sem_val) in enumerate(zip(bp_summary_df['mean_systolic_bp'], bp_summary_df['sem_systolic_bp'])):
            axes[0,0].text(i, mean_val + sem_val + 1, f'{mean_val:.1f}', 
                          ha='center', va='bottom')
        
        # Subplot 2: Box plot for Systolic BP distribution
        sns.boxplot(ax=axes[0,1], data=df, x='treatment_group', y='week_12_systolic_bp', palette='viridis')
        axes[0,1].set_title('Distribution of Week 12 Systolic BP by Treatment Group')
        axes[0,1].set_xlabel('Treatment Group')
        axes[0,1].set_ylabel('Systolic BP (mmHg)')
        axes[0,1].tick_params(axis='x', rotation=45)
        axes[0,1].grid(axis='y', linestyle='--', alpha=0.7)
        
        # Subplot 3: Bar chart for Mean Diastolic BP
        axes[1,0].bar(x_pos, bp_summary_df['mean_diastolic_bp'], 
                     yerr=bp_summary_df['sem_diastolic_bp'], capsize=5, 
                     color=sns.color_palette("mako", len(bp_summary_df)))
        axes[1,0].set_xticks(x_pos)
        axes[1,0].set_xticklabels(bp_summary_df['treatment_group'], rotation=45)
        axes[1,0].set_title('Mean Week 12 Diastolic BP by Treatment Group (with SEM)')
        axes[1,0].set_xlabel('Treatment Group')
        axes[1,0].set_ylabel('Mean Diastolic BP (mmHg)')
        axes[1,0].grid(axis='y', linestyle='--', alpha=0.7)
        
        # Add value labels on bars
        for i, (mean_val, sem_val) in enumerate(zip(bp_summary_df['mean_diastolic_bp'], bp_summary_df['sem_diastolic_bp'])):
            axes[1,0].text(i, mean_val + sem_val + 1, f'{mean_val:.1f}', 
                          ha='center', va='bottom')
        
        # Subplot 4: Bar chart for Pulse Pressure
        axes[1,1].bar(x_pos, bp_summary_df['mean_pulse_pressure'], 
                     yerr=bp_summary_df['sem_pulse_pressure'], capsize=5, 
                     color=sns.color_palette("rocket", len(bp_summary_df)))
        axes[1,1].set_xticks(x_pos)
        axes[1,1].set_xticklabels(bp_summary_df['treatment_group'], rotation=45)
        axes[1,1].set_title('Mean Week 12 Pulse Pressure by Treatment Group (with SEM)')
        axes[1,1].set_xlabel('Treatment Group')
        axes[1,1].set_ylabel('Mean Pulse Pressure (mmHg)')
        axes[1,1].grid(axis='y', linestyle='--', alpha=0.7)
        
        # Add value labels on bars
        for i, (mean_val, sem_val) in enumerate(zip(bp_summary_df['mean_pulse_pressure'], bp_summary_df['sem_pulse_pressure'])):
            axes[1,1].text(i, mean_val + sem_val + 0.5, f'{mean_val:.1f}', 
                          ha='center', va='bottom')
        
        plt.tight_layout()
        plt.savefig('blood_pressure_analysis.png', dpi=300, bbox_inches='tight')
        print("✅ Visualizations saved as 'blood_pressure_analysis.png'")
        plt.show()
        
        print("\n✅ Analysis completed successfully!")
        
    except Exception as e:
        print(f"❌ Error during analysis: {e}")
        import traceback
        traceback.print_exc()
    finally:
        # Close DuckDB connection
        if con:
            con.close()

if __name__ == "__main__":
    run_analysis()
    input("\nPress Enter to exit...")