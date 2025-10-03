#!/usr/bin/env python3
"""
Test script for the intent detector
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Test the intent detector
from backend.services.intent_detector import detect_intent, generate_helpful_response

def test_intent_detector():
    print("Testing Intent Detector")
    print("=" * 50)
    
    # Test cases
    test_cases = [
        ("Can you compare the mean age between male and female patients?", 
         {"columns": ["age", "gender", "blood_pressure"]}),
        ("Show me a plot of blood pressure over time", 
         {"columns": ["blood_pressure", "time"]}),
        ("What can you do with this data?", None),
        ("Hello, how are you today?", None),
        ("Thanks for the help!", None),
        ("Analyze the correlation between BMI and blood pressure",
         {"columns": ["BMI", "blood_pressure", "age"]}),
    ]
    
    for i, (message, context) in enumerate(test_cases, 1):
        print(f"\nTest {i}: '{message}'")
        intent = detect_intent(message, context)
        print(f"  Intent: {intent['type']} (confidence: {intent['confidence']})")
        print(f"  Reason: {intent['reason']}")
        
        if intent['type'] == 'clarification':
            response = generate_helpful_response(message, context)
            print(f"  Response: {response[:100]}...")
    
    print("\n" + "=" * 50)
    print("Intent detector test completed!")

if __name__ == "__main__":
    test_intent_detector()