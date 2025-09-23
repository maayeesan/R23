"""
Debug script to check the exact Python code being generated
This will help identify the syntax error location
"""

def debug_python_script_generation():
    """Debug the Python script generation to find syntax errors"""
    
    # Simulate the script parts generation
    python_script_parts = [
        "import pandas as pd",
        "import pandas  # Also make 'pandas' available directly",
        "import numpy as np", 
        "import matplotlib",
        "matplotlib.use('Agg')",
        "import matplotlib.pyplot as plt",
        "import seaborn as sns",
        "import duckdb",
        "import sys",
        "import warnings",
        "from scipy import stats",
        "import traceback",
        "",
        "warnings.filterwarnings('ignore')",
        "",
        "# Load data from DuckDB",
        "try:",
        "    conn = duckdb.connect(r'db_path')",
        "    df = conn.execute('SELECT * FROM v_user_data').fetchdf()",
        "    conn.close()",
        "    print(f'Dataset loaded: {df.shape[0]} rows, {df.shape[1]} columns')",
        "    ",
        "    # Ensure proper data types for medical analysis",
        "    import pandas as pd",
        "    import numpy as np",
        "    ",
        "    # Convert numeric columns that might be stored as strings",
        "    for col in df.columns:",
        "        if col not in ['patient_id', 'gender', 'race', 'enrollment_date', 'treatment_group', ",
        "                       'diabetes', 'hypertension', 'smoking_status', 'cardiovascular_history',",
        "                       'primary_outcome', 'adverse_events', 'study_completion']:",
        "            try:",
        "                df[col] = pd.to_numeric(df[col], errors='coerce')",
        "            except:",
        "                pass",
        "    ",
        "    # Special handling for blood pressure columns (convert string data to numeric)",
        "    bp_columns = [col for col in df.columns if 'bp' in col.lower() or 'blood' in col.lower() or 'systolic' in col.lower() or 'diastolic' in col.lower()]",
        "    for col in bp_columns:",
        "        try:",
        "            df[col] = pd.to_numeric(df[col], errors='coerce')",
        "            print(f'Converted {col} to numeric format')",  # THIS LINE MAY BE THE ISSUE
        "        except Exception as e:",
        "            print(f'Could not convert {col}: {str(e)}')",
        "    ",
        "    # Verify data types",
        "    numeric_cols = df.select_dtypes(include=[np.number]).columns",
        "    print(f'Numeric columns detected: {len(numeric_cols)}')",
        "    ",
        "    # Make DuckDB connection available for advanced queries",
        "    # You can use: conn = duckdb.connect(r'db_path') for custom SQL queries",
        "    # Available view: v_user_data contains the active dataset",
        "except Exception as e:",
        "    print(f'EXECUTION_ERROR: Data loading failed: {str(e)}')",
        "    sys.exit(1)",
        "",
        "# Execute user code",
        "try:",
    ]
    
    # Join and check for syntax issues
    python_script = '\n'.join(python_script_parts)
    
    print("Generated Python Script:")
    print("=" * 50)
    
    # Print with line numbers to identify issue
    lines = python_script.split('\n')
    for i, line in enumerate(lines, 1):
        if i >= 35 and i <= 45:  # Focus on the problem area
            print(f"{i:2d}: {repr(line)}")
    
    print("=" * 50)
    
    # Check for syntax issues around line 42
    print("Checking syntax around line 42...")
    problem_lines = lines[40:45]  # Lines 41-45
    
    for i, line in enumerate(problem_lines, 41):
        print(f"Line {i}: {repr(line)}")
        
    return python_script

if __name__ == "__main__":
    debug_python_script_generation()