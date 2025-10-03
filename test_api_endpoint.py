#!/usr/bin/env python3
"""
Test script for the API endpoint
"""

import sys
import os
import json
import asyncio
import httpx

async def test_api_endpoint():
    print("Testing API Endpoint")
    print("=" * 50)
    
    base_url = "http://localhost:8001"
    
    try:
        # Test chat endpoint
        async with httpx.AsyncClient() as client:
            # Test message
            chat_data = {
                "message": "Hello, what can you help me with?",
                "conversation_id": "test_conv_123",
                "model": "local"
            }
            
            response = await client.post(
                f"{base_url}/api/chat",
                json=chat_data
            )
            
            if response.status_code == 200:
                result = response.json()
                print("✅ API endpoint test successful")
                print(f"   Response: {result['response'][:200]}...")
                print(f"   Message count: {result['message_count']}")
                print(f"   Context summary: {result['context_summary']}")
            else:
                print(f"❌ API endpoint test failed: {response.status_code}")
                print(f"   Error: {response.text}")
                return
                
        print("\n" + "=" * 50)
        print("✅ API endpoint tests passed!")
        
    except Exception as e:
        print(f"❌ Error testing API endpoint: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_api_endpoint())