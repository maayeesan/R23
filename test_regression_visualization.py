"""
Test Regression Coefficient Visualization
This script demonstrates how to create regression coefficient visualizations
that will be properly captured and displayed in the Nemo dashboard.
"""

import pandas as pd
import statsmodels.formula.api as smf
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np

# Sample data creation (simulating medical data)
np.random.seed(42)
n = 100

# Create sample dataset with baseline and follow-up blood pressure
baseline_systolic_bp = np.random.normal(140, 20, n)
age = np.random.normal(65, 10, n)
treatment_effect = -0.4 * baseline_systolic_bp + np.random.normal(0, 10, n)
week_12_systolic_bp = baseline_systolic_bp + treatment_effect

# Create DataFrame
df = pd.DataFrame({
    'baseline_systolic_bp': baseline_systolic_bp,
    'week_12_systolic_bp': week_12_systolic_bp,
    'age': age
})

# Calculate change in systolic blood pressure
df['systolic_bp_change'] = df['week_12_systolic_bp'] - df['baseline_systolic_bp']

print("=== REGRESSION ANALYSIS RESULTS ===")
print(f"Dataset Shape: {df.shape}")
print(f"Sample Size: {len(df)} patients")

# Perform linear regression
model = smf.ols('systolic_bp_change ~ baseline_systolic_bp + age', data=df).fit()
print("\n=== MODEL SUMMARY ===")
print(model.summary())

# Extract coefficients for visualization
coefficients = model.params.drop('Intercept')
print(f"\n=== REGRESSION COEFFICIENTS ===")
for var, coeff in coefficients.items():
    print(f"{var}: {coeff:.4f}")

# Create enhanced bar plot of regression coefficients
plt.figure(figsize=(10, 6))
colors = ['darkblue' if coef > 0 else 'darkred' for coef in coefficients.values]
bars = plt.bar(range(len(coefficients)), coefficients.values, color=colors, alpha=0.7, edgecolor='black')

# Customize the plot
plt.xlabel('Predictor Variables', fontsize=12, fontweight='bold')
plt.ylabel('Regression Coefficient (β)', fontsize=12, fontweight='bold')
plt.title('Regression Coefficients for Systolic Blood Pressure Change\n(Clinical Predictors of Treatment Response)', 
          fontsize=14, fontweight='bold', pad=20)

# Format x-axis labels
labels = [var.replace('_', ' ').title() for var in coefficients.index]
plt.xticks(range(len(coefficients)), labels, rotation=45, ha='right')

# Add value labels on bars
for i, (bar, value) in enumerate(zip(bars, coefficients.values)):
    height = bar.get_height()
    plt.text(bar.get_x() + bar.get_width()/2., height + (0.01 if height > 0 else -0.03),
             f'{value:.3f}', ha='center', va='bottom' if height > 0 else 'top', 
             fontweight='bold', fontsize=10)

# Add zero line
plt.axhline(y=0, color='black', linestyle='-', alpha=0.3)

# Add grid for better readability
plt.grid(True, alpha=0.3, axis='y')

# Improve layout
plt.tight_layout()

# Show the plot (this will be captured by our enhanced executor)
plt.show()

print("\n=== CLINICAL INTERPRETATION ===")
print("📊 Coefficient Analysis:")
for var, coeff in coefficients.items():
    direction = "increases" if coeff > 0 else "decreases"
    magnitude = "large" if abs(coeff) > 0.3 else "moderate" if abs(coeff) > 0.1 else "small"
    print(f"• {var.replace('_', ' ').title()}: {magnitude} {direction} in BP change (β = {coeff:.4f})")

print(f"\n📈 Model Performance:")
print(f"• R-squared: {model.rsquared:.3f} ({model.rsquared*100:.1f}% variance explained)")
print(f"• Adjusted R-squared: {model.rsquared_adj:.3f}")
print(f"• F-statistic: {model.fvalue:.3f}")

print("\n🏥 Medical Insights:")
if coefficients['baseline_systolic_bp'] < -0.2:
    print("• Strong evidence: Higher baseline BP predicts greater treatment response")
    print("• Clinical relevance: Patients with severe hypertension benefit most from treatment")
elif coefficients['baseline_systolic_bp'] < 0:
    print("• Moderate evidence: Some association between baseline BP and treatment response")
else:
    print("• Limited evidence: Baseline BP may not predict treatment response")

print("\n✅ VISUALIZATION GENERATED: Regression coefficient bar plot created")
print("📱 Dashboard Integration: Plot will display in the medical statistics dashboard")