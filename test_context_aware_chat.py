import requests
import json

# Test the context-aware chat endpoint
url = "http://localhost:8001/api/chat"

# First message
payload1 = {
    "message": "What is the capital of France?",
    "conversation_id": "test_context_123",
    "model": "local"
}

# Second message in the same conversation
payload2 = {
    "message": "What about Germany?",
    "conversation_id": "test_context_123",
    "model": "local"
}

headers = {
    "Content-Type": "application/json"
}

try:
    print("Sending first message...")
    response1 = requests.post(url, data=json.dumps(payload1), headers=headers)
    print(f"First message status code: {response1.status_code}")
    print(f"First message response: {response1.json()}")
    
    print("\nSending second message...")
    response2 = requests.post(url, data=json.dumps(payload2), headers=headers)
    print(f"Second message status code: {response2.status_code}")
    print(f"Second message response: {response2.json()}")
    
    # Check if context is maintained
    context_summary = response2.json().get('context_summary', '')
    message_count = response2.json().get('message_count', 0)
    
    print(f"\nContext summary: {context_summary}")
    print(f"Message count: {message_count}")
    
    if message_count >= 2:
        print("✓ Context is being maintained correctly!")
    else:
        print("✗ Context may not be maintained properly.")
        
except Exception as e:
    print(f"Error: {e}")