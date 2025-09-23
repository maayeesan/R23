"""
Demonstration of Enhanced Visualization System - Dual Output (File + Dashboard)
"""

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np
import os
import base64
import io

def demonstrate_enhanced_visualization():
    """
    This demonstrates the enhanced visualization system that provides both
    file output and base64 encoding for dashboard display
    """
    print("=== Enhanced Visualization System Demo ===")
    print("This version provides dual output for better user experience\n")
    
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
    
    print("Creating enhanced visualization with dual output...")
    
    # Enhanced visualization code that provides both file saving and base64 encoding
    enhanced_code = """
# Enhanced Blood Pressure Changes Over Time Visualization
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np
import os
import base64
import io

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

# Save plot to file and encode for dashboard display
import os
import base64
import io

# Ensure plots directory exists
if not os.path.exists('plots'):
    os.makedirs('plots')

# Save plot to file
plot_path = 'plots/visualization.png'
plt.savefig(plot_path, dpi=300, bbox_inches='tight')

# Encode plot as base64 for dashboard display
buffer = io.BytesIO()
plt.savefig(buffer, format='png', dpi=150, bbox_inches='tight')
buffer.seek(0)
image_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
plt.close()

# Output plot data for dashboard
print("=== PLOT_DATA_START ===")
print(f"data:image/png;base64,{image_base64}")
print("=== PLOT_DATA_END ===")

print("[SUCCESS] Plot saved to plots/visualization.png")
print("[INFO] Visualization ready for dashboard display")
"""
    
    print("Enhanced visualization code with dual output:")
    print(enhanced_code)
    
    print("\n=== Benefits of Enhanced Visualization System ===")
    print("1. 📁 File Output: Plots saved to 'plots' directory for access")
    print("2. 🖥️ Dashboard Display: Base64 encoded images for direct display")
    print("3. 📊 High Resolution: 300 DPI for files, 150 DPI for dashboard")
    print("4. 🔄 Dual Format: Both file access and immediate viewing")
    print("5. 📋 Markers: Special markers for executor to extract plot data")
    
    print("\n=== User Experience ===")
    print("1. Users see confirmation that plot was saved to file")
    print("2. Users can click 'Visualize' button to see plot in dashboard")
    print("3. Users can access plot files directly in 'plots' folder")
    print("4. No need to choose between file access and dashboard viewing")

if __name__ == "__main__":
    demonstrate_enhanced_visualization()