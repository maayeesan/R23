#!/usr/bin/env python3
"""
Debug Box Plot Generation Issue
Isolated test to identify the exact source of the string subtraction error
"""

import sys
import pandas as pd
import numpy as np
import requests
import json

def test_box_plot_generation():
    """Test box plot generation with controlled data"""
    print("🔍 DEBUG: Box Plot Generation Issue")
    print("=" * 50)
    
    # Create simple numeric test data
    test_data = pd.DataFrame({
        'values': [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0],
        'category': ['A', 'A', 'B', 'B', 'A', 'B', 'A', 'B', 'A', 'B']
    })
    
    print("✅ Test data created:")
    print(test_data)
    print(f"Values column type: {test_data['values'].dtype}")
    print(f"Category column type: {test_data['category'].dtype}")
    
    # Try to generate box plot directly
    try:
        from backend.comprehensive_visualizations import generate_box_plot
        
        print("\n🧪 Testing direct box plot generation...")
        result = generate_box_plot(test_data, column='values', groupby='category')
        
        if 'image' in result and result['image'].startswith('data:image/png;base64'):
            print("✅ Box plot generated successfully!")
            print(f"Statistics: {result.get('statistics', {})}")
            return True
        else:
            print("❌ Box plot generation failed - no valid image returned")
            return False
            
    except Exception as e:
        print(f"❌ Box plot generation failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_box_plot_generation()
    sys.exit(0 if success else 1)