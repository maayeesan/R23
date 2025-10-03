#!/usr/bin/env python3
"""
Test script for the chat intent detection endpoint
"""

import sys
import os
import requests
import json

# Test the chat intent endpoint
def test_chat_intent():
    print("Testing Chat Intent Detection Endpoint")
    print("=" * 50)
    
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
        }
    ]
    
    # Test the intent detector directly first
    print("1. Testing Intent Detector Directly:")
    sys.path.append(os.path.dirname(os.path.abspath(__file__)))
    from backend.services.intent_detector import detect_intent, generate_helpful_response
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\nTest {i}: '{test_case['message']}'")
        intent = detect_intent(test_case['message'], test_case['data_context'])
        print(f"  Intent: {intent['type']} (confidence: {intent['confidence']})")
        print(f"  Reason: {intent['reason']}")
    
    print("\n" + "=" * 50)
    print("Direct intent detector test completed!")

if __name__ == "__main__":
    test_chat_intent()