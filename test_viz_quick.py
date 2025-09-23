#!/usr/bin/env python3
"""
Quick visualization test to check if our comprehensive visualization system is working
"""

import pandas as pd
import numpy as np
import sys
import os

# Add backend to path
sys.path.append('backend')

from comprehensive_visualizations import generate_histogram, generate_box_plot

def test_visualizations():
    """Test basic visualization functionality"""
    print("=== Testing Comprehensive Visualization System ===")
    
    # Create sample medical data
    np.random.seed(42)
    n_patients = 100
    
    data = pd.DataFrame({
        'patient_id': range(1, n_patients + 1),
        'age': np.random.normal(65, 15, n_patients),
        'blood_pressure_systolic': np.random.normal(140, 20, n_patients),
        'blood_pressure_diastolic': np.random.normal(90, 15, n_patients),
        'cholesterol': np.random.normal(200, 40, n_patients),
        'gender': np.random.choice(['Male', 'Female'], n_patients),
        'treatment_group': np.random.choice(['Control', 'Treatment'], n_patients)
    })
    
    print(f"✓ Generated test dataset with {len(data)} patients")
    print(f"  Columns: {list(data.columns)}")
    
    try:
        # Test histogram
        print("\n1. Testing Histogram...")
        hist_result = generate_histogram(data, 'age')
        print(f"   ✓ Histogram generated successfully")
        print(f"   - Statistics: Mean={hist_result['statistics']['mean']:.1f}, SD={hist_result['statistics']['std']:.1f}")
        
        # Test box plot
        print("\n2. Testing Box Plot...")
        box_result = generate_box_plot(data, 'blood_pressure_systolic')
        print(f"   ✓ Box plot generated successfully")
        print(f"   - Median: {box_result['statistics']['median']:.1f}")
        print(f"   - Outliers: {box_result['statistics']['n_outliers']} ({box_result['statistics']['outlier_percentage']:.1f}%)")
        
        # Test grouped box plot
        print("\n3. Testing Grouped Box Plot...")
        grouped_box_result = generate_box_plot(data, 'cholesterol', groupby='gender')
        print(f"   ✓ Grouped box plot generated successfully")
        
        print("\n=== ALL VISUALIZATION TESTS PASSED! ===")
        print("🎉 The visualization system is working perfectly!")
        return True
        
    except Exception as e:
        print(f"\n❌ Visualization test failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_visualizations()
    sys.exit(0 if success else 1)