import requests
import json

# Test the chat endpoint
url = "http://localhost:8001/api/chat"
payload = {
    "message": "Hello, how are you?",
    "conversation_id": "test123",
    "model": "local"
}
headers = {
    "Content-Type": "application/json"
}

try:
    response = requests.post(url, data=json.dumps(payload), headers=headers)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")