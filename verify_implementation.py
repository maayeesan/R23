#!/usr/bin/env python3
"""
Verification script for the complete context management implementation
"""

import sys
import os

def verify_implementation():
    print("Verifying Context Management Implementation")
    print("=" * 50)
    
    # Check if required files exist
    required_files = [
        "backend/context_manager.py",
        "lib/ai-service-enhanced.ts",
        "test_context_manager.py",
        "test_context_aware_chat.py",
        "test_api_endpoint.py",
        "IMPLEMENTATION_SUMMARY.md",
        "FINAL_IMPLEMENTATION_SUMMARY.md"
    ]
    
    all_files_exist = True
    for file_path in required_files:
        full_path = os.path.join("c:\\Users\\jeep\\Desktop\\R22\\R22", file_path)
        if os.path.exists(full_path):
            print(f"✅ {file_path} - EXISTS")
        else:
            print(f"❌ {file_path} - MISSING")
            all_files_exist = False
    
    if all_files_exist:
        print("\n✅ All required files have been created successfully!")
        
        # Run the context manager test
        print("\nRunning context manager tests...")
        try:
            import subprocess
            result = subprocess.run([
                sys.executable, 
                "c:\\Users\\jeep\\Desktop\\R22\\R22\\test_context_manager.py"
            ], capture_output=True, text=True, cwd="c:\\Users\\jeep\\Desktop\\R22\\R22")
            
            if result.returncode == 0:
                print("✅ Context manager tests passed!")
                print(result.stdout)
            else:
                print("❌ Context manager tests failed:")
                print(result.stderr)
        except Exception as e:
            print(f"Error running tests: {e}")
    else:
        print("\n❌ Some required files are missing!")
    
    print("\n" + "=" * 50)
    print("Implementation Verification Complete")
    print("=" * 50)

if __name__ == "__main__":
    verify_implementation()