## Analysis Plan

**What we're going to do:**

We will perform an independent samples t-test to compare the mean `week_12_systolic_bp` between two distinct `treatment_group`s from the dataset. Additionally, we will conduct a comprehensive blood pressure analysis across all `treatment_group`s, using DuckDB queries to calculate descriptive statistics (means, standard deviations, sample sizes, and pulse pressure) for both `week_12_systolic_bp` and `week_12_diastolic_bp`, and visualize these outcomes with dual bar and box plots.

**Why this analysis matters:**

This analysis is crucial for evaluating the effectiveness of different treatments in a hypertension clinical trial. It helps determine if there is a statistically significant difference in final blood pressure outcomes between treatment groups, informing decisions about treatment efficacy and potential clinical application.

**Statistical methods:**

- Independent samples t-test for comparing two group means.
- Descriptive statistics (mean, standard deviation, sample size, standard error of the mean, pulse pressure).
- Bar charts with error bars (representing standard error of the mean).
- Box plots for visualizing data distribution and outliers.

## Python Code

```python
# df is already loaded - just use it!

import pandas as pd
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt
import seaborn as sns
import duckdb

print("Dataset shape:", df.shape)
print("Dataset columns:", df.columns.tolist())

# --- Data Preprocessing: Convert relevant columns to numeric ---
# The provided sample data shows numerical columns as strings.
# Convert them to appropriate numeric types for calculations.
numeric_cols = [
    'age', 'baseline_systolic_bp', 'baseline_diastolic_bp',
    'week_4_systolic_bp', 'week_4_diastolic_bp',
    'week_8_systolic_bp', 'week_8_diastolic_bp',
    'week_12_systolic_bp', 'week_12_diastolic_bp',
    'baseline_cholesterol', 'final_cholesterol',
    'baseline_bmi', 'final_bmi',
    'baseline_weight_kg', 'baseline_height_cm',
    'biomarker_baseline', 'biomarker_week_12',
    'quality_of_life_baseline', 'quality_of_life_week_12'
]

for col in numeric_cols:
    if col in df.columns:
        # Use errors='coerce' to turn non-numeric values into NaN
        df[col] = pd.to_numeric(df[col], errors='coerce')

# --- Independent T-Test Analysis (using Pandas) ---
# Focusing on comparing week_12_systolic_bp between two treatment groups
group_col = 'treatment_group'
value_col = 'week_12_systolic_bp'

# Ensure the group column is not empty and has at least two unique values
if group_col not in df.columns or df[group_col].nunique() < 2:
    print(f"\nError: '{group_col}' column is not suitable for a two-sample t-test.")
    print("Skipping independent t-test based on Pandas.")
else:
    # Get unique treatment groups
    unique_groups = df[group_col].dropna().unique()

    if len(unique_groups) < 2:
        print(f"\nError: Not enough unique groups in '{group_col}' for a two-sample t-test.")
        print("Skipping independent t-test based on Pandas.")
    else:
        # Select the first two unique groups for the t-test
        group1_name = unique_groups[0]
        group2_name = unique_groups[1]

        group1_data = df[df[group_col] == group1_name][value_col].dropna()
        group2_data = df[df[group_col] == group2_name][value_col].dropna()

        # Check if there's enough data in each group
        if len(group1_data) < 2 or len(group2_data) < 2:
            print(f"\nNot enough data points in at least one of the selected groups ({group1_name} or {group2_name}) to perform a t-test for '{value_col}'.")
            print("Skipping independent t-test based on Pandas.")
        else:
            t_stat, p_value = stats.ttest_ind(group1_data, group2_data, equal_var=False) # Welch's t-test assuming unequal variances

            print(f"\n--- Independent T-Test Results: {value_col} by {group_col} ({group1_name} vs {group2_name}) ---")
            print(f"Comparison: {group1_name} vs {group2_name}")
            print(f"T-statistic: {t_stat:.4f}")
            print(f"P-value: {p_value:.4f}")
            print(f"Significant (p < 0.05): {'Yes' if p_value < 0.05 else 'No'}")

            # Group statistics
            print(f"\nGroup Statistics for {value_col}:")
            print(f"{group1_name} mean: {group1_data.mean():.2f} (n={len(group1_data)})")
            print(f"{group2_name} mean: {group2_data.mean():.2f} (n={len(group2_data)})")

# --- Comprehensive Blood Pressure Analysis and Visualization (using DuckDB) ---
print("\n--- Comprehensive Blood Pressure Analysis (Week 12) by Treatment Group ---")

# DuckDB query to calculate means, standard deviations, sample sizes, and pulse pressure
# The v_user_data view is assumed to be available and contains the active dataset.
duckdb_query = """
SELECT
    treatment_group,
    COUNT(patient_id) AS sample_size,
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

try:
    bp_summary_df = duckdb.query(duckdb_query).fetchdf()
    print("\nSummary Statistics for Week 12 Blood Pressure:")
    print(bp_summary_df.round(2).to_string(index=False))

    # Calculate Standard Error of the Mean (SEM) for plotting
    bp_summary_df['sem_systolic_bp'] = bp_summary_df['std_systolic_bp'] / np.sqrt(bp_summary_df['sample_size'])
    bp_summary_df['sem_diastolic_bp'] = bp_summary_df['std_diastolic_bp'] / np.sqrt(bp_summary_df['sample_size'])
    bp_summary_df['sem_pulse_pressure'] = bp_summary_df['std_pulse_pressure'] / np.sqrt(bp_summary_df['sample_size'])

    # --- Visualization for Week 12 Systolic Blood Pressure ---
    plt.figure(figsize=(15, 6))

    # Subplot 1: Bar chart for Mean Systolic BP
    plt.subplot(1, 2, 1)
    bar_plot = sns.barplot(x='treatment_group', y='mean_systolic_bp', yerr=bp_summary_df['sem_systolic_bp'], data=bp_summary_df, capsize=0.1, palette='viridis')
    plt.title('Mean Week 12 Systolic BP by Treatment Group (with SEM)')
    plt.xlabel('Treatment Group')
    plt.ylabel('Mean Systolic BP (mmHg)')
    plt.grid(axis='y', linestyle='--', alpha=0.7)
    # Add value labels on bars
    for container in bar_plot.containers:
        bar_plot.bar_label(container, fmt='%.1f')

    # Subplot 2: Box plot for Systolic BP distribution (using full df for distribution)
    plt.subplot(1, 2, 2)
    sns.boxplot(data=df, x='treatment_group', y='week_12_systolic_bp', palette='viridis')
    plt.title('Distribution of Week 12 Systolic BP by Treatment Group')
    plt.xlabel('Treatment Group')
    plt.ylabel('Systolic BP (mmHg)')
    plt.grid(axis='y', linestyle='--', alpha=0.7)

    plt.tight_layout()
    plt.show()

    # --- Visualization for Week 12 Diastolic Blood Pressure ---
    plt.figure(figsize=(15, 6))

    # Subplot 1: Bar chart for Mean Diastolic BP
    plt.subplot(1, 2, 1)
    bar_plot_d = sns.barplot(x='treatment_group', y='mean_diastolic_bp', yerr=bp_summary_df['sem_diastolic_bp'], data=bp_summary_df, capsize=0.1, palette='mako')
    plt.title('Mean Week 12 Diastolic BP by Treatment Group (with SEM)')
    plt.xlabel('Treatment Group')
    plt.ylabel('Mean Diastolic BP (mmHg)')
    plt.grid(axis='y', linestyle='--', alpha=0.7)
    # Add value labels on bars
    for container in bar_plot_d.containers:
        bar_plot_d.bar_label(container, fmt='%.1f')

    # Subplot 2: Box plot for Diastolic BP distribution (using full df for distribution)
    plt.subplot(1, 2, 2)
    sns.boxplot(data=df, x='treatment_group', y='week_12_diastolic_bp', palette='mako')
    plt.title('Distribution of Week 12 Diastolic BP by Treatment Group')
    plt.xlabel('Treatment Group')
    plt.ylabel('Diastolic BP (mmHg)')
    plt.grid(axis='y', linestyle='--', alpha=0.7)

    plt.tight_layout()
    plt.show()

    # --- Visualization for Week 12 Pulse Pressure (Bar chart only for brevity) ---
    plt.figure(figsize=(10, 6))
    bar_plot_p = sns.barplot(x='treatment_group', y='mean_pulse_pressure', yerr=bp_summary_df['sem_pulse_pressure'], data=bp_summary_df, capsize=0.1, palette='rocket')
    plt.title('Mean Week 12 Pulse Pressure by Treatment Group (with SEM)')
    plt.xlabel('Treatment Group')
    plt.ylabel('Mean Pulse Pressure (mmHg)')
    plt.grid(axis='y', linestyle='--', alpha=0.7)
    # Add value labels on bars
    for container in bar_plot_p.containers:
        bar_plot_p.bar_label(container, fmt='%.1f')
    plt.tight_layout()
    plt.show()

except duckdb.CatalogException as e:
    print(f"\nError executing DuckDB query. Make sure 'v_user_data' view and required columns exist: {e}")
except Exception as e:
    print(f"\nAn error occurred during DuckDB analysis or visualization: {e}")
```