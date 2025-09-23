"""
Test Chart Generation System
This demonstrates the automatic chart generation and save functionality.
"""

import pandas as pd
import matplotlib.pyplot as plt
import numpy as np

# Create sample medical data
np.random.seed(42)
n = 200

# Generate sample blood pressure data
systolic_bp = np.random.normal(140, 20, n)
diastolic_bp = np.random.normal(90, 10, n)
age = np.random.normal(65, 12, n)
gender = np.random.choice(['Male', 'Female'], n)

# Create DataFrame
df = pd.DataFrame({
    'systolic_bp': systolic_bp,
    'diastolic_bp': diastolic_bp,
    'age': age,
    'gender': gender
})

print("=== SAMPLE DATA FOR CHART GENERATION ===")
print(f"Dataset shape: {df.shape}")
print(f"Sample data:")
print(df.head())

# Create bar chart of systolic BP and diastolic BP
print("\n=== CREATING BAR CHART OF SYSTOLIC BP VS DIASTOLIC BP ===")

plt.figure(figsize=(12, 8))

# Calculate mean values for comparison
mean_systolic = df['systolic_bp'].mean()
mean_diastolic = df['diastolic_bp'].mean()

# Create comparison bar chart
blood_pressure_types = ['Systolic BP', 'Diastolic BP']
mean_values = [mean_systolic, mean_diastolic]

bars = plt.bar(blood_pressure_types, mean_values, 
               color=['#e74c3c', '#3498db'], 
               alpha=0.8, 
               edgecolor='black',
               width=0.6)

# Add value labels on bars
for bar, value in zip(bars, mean_values):
    height = bar.get_height()
    plt.text(bar.get_x() + bar.get_width()/2., height + height*0.01,
             f'{value:.1f} mmHg', ha='center', va='bottom', 
             fontweight='bold', fontsize=14)

# Customize the plot
plt.title('Average Blood Pressure Comparison\n(Systolic vs Diastolic)', 
          fontsize=18, fontweight='bold', pad=25)
plt.ylabel('Blood Pressure (mmHg)', fontsize=14, fontweight='bold')
plt.xlabel('Blood Pressure Type', fontsize=14, fontweight='bold')

# Add reference lines for normal values
plt.axhline(y=120, color='green', linestyle='--', alpha=0.7, 
            label='Normal Systolic (<120)')
plt.axhline(y=80, color='blue', linestyle='--', alpha=0.7, 
            label='Normal Diastolic (<80)')

# Add grid for better readability
plt.grid(True, alpha=0.3, axis='y')

# Add statistics box
stats_text = f'''Blood Pressure Statistics:
• Systolic: {mean_systolic:.1f} ± {df['systolic_bp'].std():.1f} mmHg
• Diastolic: {mean_diastolic:.1f} ± {df['diastolic_bp'].std():.1f} mmHg
• Sample Size: {len(df)} patients
• Hypertensive (>140/90): {len(df[(df['systolic_bp'] > 140) | (df['diastolic_bp'] > 90)])} patients'''

plt.text(0.02, 0.98, stats_text, transform=plt.gca().transAxes, 
         verticalalignment='top', fontsize=10,
         bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.8))

# Add legend
plt.legend(loc='upper right')

plt.tight_layout()

# Show the plot (this will be captured by the enhanced dashboard)
plt.show()

print("\n=== CHART GENERATION RESULTS ===")
print("✅ Bar chart comparing systolic and diastolic blood pressure created")
print("📊 Chart Type: Comparison Bar Chart")
print("💾 Chart will be available for download in the dashboard")
print("🔍 Clinical Insights:")
print(f"   • Average systolic BP: {mean_systolic:.1f} mmHg")
print(f"   • Average diastolic BP: {mean_diastolic:.1f} mmHg")

# Determine hypertension status
hypertensive_count = len(df[(df['systolic_bp'] >= 140) | (df['diastolic_bp'] >= 90)])
hypertension_rate = (hypertensive_count / len(df)) * 100

print(f"   • Hypertension prevalence: {hypertension_rate:.1f}% ({hypertensive_count}/{len(df)} patients)")

if mean_systolic >= 140 or mean_diastolic >= 90:
    print("   ⚠️  Population shows elevated blood pressure requiring attention")
else:
    print("   ✅ Population shows normal average blood pressure")

print("\n🎯 Usage Instructions:")
print("1. Run this code in the Nemo chat interface")
print("2. Click the 'Visualize' button when it appears")
print("3. View the chart in the dashboard")
print("4. Click 'Save Chart' to download as PNG")
print("5. Try asking: 'create scatter plot of systolic vs diastolic bp'")