"""
Enhanced Visualization Demo - Showing how to save and display plots
"""

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np
import os

def create_enhanced_blood_pressure_visualization():
    """
    This demonstrates an enhanced version of the visualization that saves plots
    and provides better feedback for display in the chat interface
    """
    print("=== Enhanced Blood Pressure Visualization ===")
    print("This version saves plots to files for better display\n")
    
    # Sample data
    sample_data = [
        {'patient_id': 'P001', 'baseline_systolic_bp': 145, 'baseline_diastolic_bp': 92, 
         'week_4_systolic_bp': 138, 'week_4_diastolic_bp': 85, 
         'week_8_systolic_bp': 135, 'week_8_diastolic_bp': 82, 
         'week_12_systolic_bp': 132, 'week_12_diastolic_bp': 80,
         'treatment_group': 'Treatment_A'},
        {'patient_id': 'P002', 'baseline_systolic_bp': 160, 'baseline_diastolic_bp': 95, 
         'week_4_systolic_bp': 155, 'week_4_diastolic_bp': 90, 
         'week_8_systolic_bp': 150, 'week_8_diastolic_bp': 88, 
         'week_12_systolic_bp': 148, 'week_12_diastolic_bp': 85,
         'treatment_group': 'Treatment_B'},
        {'patient_id': 'P003', 'baseline_systolic_bp': 142, 'baseline_diastolic_bp': 88, 
         'week_4_systolic_bp': 140, 'week_4_diastolic_bp': 87, 
         'week_8_systolic_bp': 139, 'week_8_diastolic_bp': 86, 
         'week_12_systolic_bp': 141, 'week_12_diastolic_bp': 89,
         'treatment_group': 'Control'}
    ]
    
    # Create DataFrame
    df = pd.DataFrame(sample_data)
    
    print("Creating enhanced visualization with file output...")
    
    # Enhanced visualization code that saves plots
    enhanced_code = """
# Enhanced Blood Pressure Changes Over Time Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np
import os

# Ensure plots directory exists
if not os.path.exists('plots'):
    os.makedirs('plots')

# Assuming df contains your data with time point columns
time_points = ['baseline', 'week_4', 'week_8', 'week_12']
systolic_cols = ['baseline_systolic_bp', 'week_4_systolic_bp', 'week_8_systolic_bp', 'week_12_systolic_bp']
diastolic_cols = ['baseline_diastolic_bp', 'week_4_diastolic_bp', 'week_8_diastolic_bp', 'week_12_diastolic_bp']

# Calculate mean blood pressure at each time point
mean_systolic = [df[col].mean() for col in systolic_cols]
mean_diastolic = [df[col].mean() for col in diastolic_cols]

# Create time series plot
plt.figure(figsize=(12, 8))
plt.plot(time_points, mean_systolic, marker='o', linewidth=2, label='Systolic BP', color='red')
plt.plot(time_points, mean_diastolic, marker='s', linewidth=2, label='Diastolic BP', color='blue')
plt.xlabel('Time Points')
plt.ylabel('Blood Pressure (mmHg)')
plt.title('Average Blood Pressure Changes Over Time')
plt.legend()
plt.grid(True, alpha=0.3)

# Save plot to file
plot_path = 'plots/blood_pressure_changes.png'
plt.savefig(plot_path, dpi=300, bbox_inches='tight')
plt.show()

print(f"[SUCCESS] Plot saved to: {plot_path}")
print("[INFO] You can view this plot in the file system or through a file viewer")
"""
    
    print("Enhanced visualization code:")
    print(enhanced_code)
    
    print("\n=== Benefits of Enhanced Visualization ===")
    print("1. Plots are saved to the 'plots' directory")
    print("2. High-resolution images (300 DPI) for better quality")
    print("3. Proper file naming for easy identification")
    print("4. Feedback message confirming successful save")
    print("5. Files can be viewed outside the chat interface")
    
    print("\n=== Future Enhancement Ideas ===")
    print("1. Add a file viewer component to the chat interface")
    print("2. Implement inline image display in the chat")
    print("3. Create a gallery view for multiple plots")
    print("4. Add plot customization options")

if __name__ == "__main__":
    create_enhanced_blood_pressure_visualization()