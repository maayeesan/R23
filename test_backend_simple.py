"""
Simple test to verify the backend is working after the syntax fix
"""

import requests
import json

def test_backend_health():
    """Test if backend is running and responsive"""
    try:
        response = requests.get("http://localhost:8001/api/health", timeout=5)
        if response.status_code == 200:
            print("✅ Backend is running and healthy")
            return True
        else:
            print(f"❌ Backend health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Backend connection failed: {e}")
        return False

def test_simple_execution():
    """Test simple Python execution"""
    try:
        # Simple test data
        test_data = [
            {"baseline_systolic_bp": 140, "baseline_diastolic_bp": 90},
            {"baseline_systolic_bp": 135, "baseline_diastolic_bp": 85},
            {"baseline_systolic_bp": 150, "baseline_diastolic_bp": 95}
        ]
        
        # Simple test code
        test_code = """
print("Testing blood pressure analysis...")
print(f"Dataset shape: {df.shape}")
print(f"Systolic BP mean: {df['baseline_systolic_bp'].mean():.1f}")
print(f"Diastolic BP mean: {df['baseline_diastolic_bp'].mean():.1f}")
print("Test completed successfully!")
"""
        
        payload = {
            "code": test_code,
            "fileName": "test_data.csv",
            "fileData": test_data
        }
        
        print("🧪 Testing Python execution...")
        response = requests.post(
            "http://localhost:8001/api/execute-python", 
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            if result.get("success"):
                print("✅ Python execution successful!")
                print(f"Output: {result.get('output', 'No output')}")
                return True
            else:
                print(f"❌ Python execution failed: {result.get('error', 'Unknown error')}")
                return False
        else:
            print(f"❌ HTTP error: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Test execution failed: {e}")
        return False

if __name__ == "__main__":
    print("=== Backend Syntax Fix Verification ===")
    print()
    
    # Test 1: Health check
    health_ok = test_backend_health()
    
    if health_ok:
        # Test 2: Simple execution
        execution_ok = test_simple_execution()
        
        if execution_ok:
            print("\n🎉 All tests passed! Backend syntax fix is working.")
            print("You can now try your blood pressure chart request again.")
        else:
            print("\n⚠️ Backend is running but execution failed.")
    else:
        print("\n❌ Backend is not running. Please check the backend startup.")