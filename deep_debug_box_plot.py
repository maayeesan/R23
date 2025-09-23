#!/usr/bin/env python3
"""
Deep Debug of Box Plot API Issue
Test what actual data is being retrieved from DuckDB and processed
"""

import sys
import pandas as pd
import numpy as np
import requests
import json
from typing import Dict, Any

def test_data_retrieval_and_processing():
    """Test the exact data flow that the API uses"""
    print("🔍 DEEP DEBUG: Box Plot API Data Flow")
    print("=" * 60)
    
    # Simulate the exact API endpoint process
    try:
        # Step 1: Get dataset ID from test upload (simulate)
        backend_url = "http://127.0.0.1:8001"
        
        # Upload test data first
        test_data = [
            {"systolic_bp": 120, "gender": "Male"},
            {"systolic_bp": 130, "gender": "Female"},
            {"systolic_bp": 140, "gender": "Male"},
            {"systolic_bp": 125, "gender": "Female"},
            {"systolic_bp": 135, "gender": "Male"}
        ]
        
        import tempfile
        import csv
        import os
        
        # Create temporary CSV
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False, newline='') as f:
            writer = csv.DictWriter(f, fieldnames=['systolic_bp', 'gender'])
            writer.writeheader()
            writer.writerows(test_data)
            temp_file = f.name
        
        # Upload dataset
        with open(temp_file, 'rb') as f:
            upload_response = requests.post(
                f"{backend_url}/datasets/upload",
                files={'file': ('test_data.csv', f, 'text/csv')},
                timeout=30
            )
        
        os.unlink(temp_file)  # Clean up
        
        if upload_response.status_code != 200:
            print(f"❌ Upload failed: {upload_response.status_code}")
            return False
        
        dataset_id = upload_response.json()['dataset_id']
        print(f"✅ Dataset uploaded with ID: {dataset_id}")
        
        # Step 2: Test data retrieval exactly like the API does
        print("\\n🔍 Step 2: Testing data retrieval from DuckDB...")
        
        # Import the data store module to test retrieval
        sys.path.append('backend')
        from data_store import get_connection
        
        view_name = f"v_{dataset_id.replace('-', '_')}"
        query = f"SELECT * FROM {view_name} LIMIT 10000"
        
        conn = get_connection()
        try:
            df = conn.execute(query).fetchdf()
        finally:
            conn.close()
        
        print(f"✅ Retrieved DataFrame: {df.shape}")
        print("Data types:")
        for col, dtype in df.dtypes.items():
            print(f"  {col}: {dtype}")
        
        print("\\nFirst few rows:")
        print(df.head())
        
        # Step 3: Test the exact box plot generation that fails
        print("\\n🔍 Step 3: Testing box plot generation with retrieved data...")
        
        column = "systolic_bp"
        groupby = "gender"
        
        print(f"Column '{column}' values: {df[column].tolist()}")
        print(f"Column '{column}' dtype: {df[column].dtype}")
        
        # Check if column contains string data
        sample_values = df[column].head(3).tolist()
        print(f"Sample values: {sample_values}")
        for i, val in enumerate(sample_values):
            print(f"  Value {i}: {repr(val)} (type: {type(val)})")
        
        # Step 4: Test our box plot function
        print("\\n🔍 Step 4: Testing generate_box_plot function...")
        
        from comprehensive_visualizations import generate_box_plot
        
        try:
            result = generate_box_plot(df, column, groupby)
            print("✅ Box plot generated successfully!")
            return True
        except Exception as e:
            print(f"❌ Box plot generation failed: {e}")
            import traceback
            traceback.print_exc()
            return False
            
    except Exception as e:
        print(f"❌ Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_data_retrieval_and_processing()
    sys.exit(0 if success else 1)