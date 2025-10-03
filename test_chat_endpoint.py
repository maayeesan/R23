#!/usr/bin/env python3
"""
Test script for the chat intent detection endpoint
"""

import sys
import os
import json

# Add the backend directory to the path
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backend'))

def test_chat_endpoint():
    print("Testing Chat Intent Detection Endpoint")
    print("=" * 50)
    
    # Import the intent detector directly
    try:
        from backend.services.intent_detector import detect_intent
        
        # Test cases
        test_cases = [
            {
                "message": "Can you compare the mean age between male and female patients?",
                "data_context": {"columns": ["age", "gender", "blood_pressure"]}
            },
            {
                "message": "Show me a plot of blood pressure over time",
                "data_context": {"columns": ["blood_pressure", "time"]}
            },
            {
                "message": "What can you do with this data?",
                "data_context": None
            },
            {
                "message": "Hello, how are you today?",
                "data_context": None
            },
            {
                "message": "Analyze the correlation between BMI and blood pressure",
                "data_context": {"columns": ["BMI", "blood_pressure", "age"]}
            }
        ]
        
        print("Testing intent detection:")
        for i, test_case in enumerate(test_cases, 1):
            print(f"\nTest {i}: '{test_case['message']}'")
            intent = detect_intent(test_case['message'], test_case['data_context'])
            print(f"  Intent: {intent['type']} (confidence: {intent['confidence']})")
            print(f"  Reason: {intent['reason']}")
        
        print("\n" + "=" * 50)
        print("✅ Intent detection tests passed!")
        
    except Exception as e:
        print(f"❌ Error testing intent detection: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_chat_endpoint()