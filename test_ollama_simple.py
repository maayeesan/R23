import requests
import json

# Test the Ollama API directly with a simple generate request
url = "http://localhost:11434/api/generate"
payload = {
    "model": "phi3:mini",
    "prompt": "Hello, how are you?",
    "stream": False
}
headers = {
    "Content-Type": "application/json"
}

try:
    response = requests.post(url, data=json.dumps(payload), headers=headers)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")