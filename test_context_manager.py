#!/usr/bin/env python3
"""
Test script for the context manager
"""

import sys
import os
import json

# Add the backend directory to the path
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backend'))

def test_context_manager():
    print("Testing Context Manager")
    print("=" * 50)
    
    # Import the context manager
    try:
        from backend.context_manager import context_manager, ConversationContext
        
        # Test creating a conversation context
        conversation_id = "test_conv_123"
        context = context_manager.get_or_create(conversation_id)
        
        print(f"Created conversation context: {conversation_id}")
        print(f"Initial message count: {len(context.messages)}")
        
        # Test adding messages
        context.add_message("user", "Hello, can you help me analyze my data?")
        context.add_message("assistant", "Of course! Please tell me more about your dataset.")
        context.add_message("user", "I have a dataset with patient information including age, blood pressure, and treatment groups.")
        
        print(f"Message count after adding 3 messages: {len(context.messages)}")
        
        # Test updating dataset context
        sample_dataset_info = {
            "name": "Patient Data",
            "dataset_id": "dataset_456",
            "row_count": 1000,
            "columns": [
                {"name": "patient_id", "type": "INTEGER"},
                {"name": "age", "type": "INTEGER"},
                {"name": "blood_pressure", "type": "FLOAT"},
                {"name": "treatment_group", "type": "VARCHAR"}
            ],
            "sample_data": "patient_id  age  blood_pressure  treatment_group\n1          45   120.5           A\n2          67   140.2           B"
        }
        
        context.update_dataset_context("dataset_456", sample_dataset_info)
        
        print(f"Message count after dataset update: {len(context.messages)}")
        print(f"Has system prompt: {bool(context.system_prompt)}")
        
        # Test getting messages for model
        messages = context.get_messages_for_model()
        print(f"Messages for model: {len(messages)}")
        for i, msg in enumerate(messages):
            print(f"  {i+1}. {msg['role']}: {msg['content'][:50]}...")
        
        # Test context summary
        summary = context.get_context_summary()
        print(f"Context summary: {summary}")
        
        # Test clearing context
        context_manager.clear_context(conversation_id)
        print(f"Context cleared. Remaining contexts: {len(context_manager.contexts)}")
        
        print("\n" + "=" * 50)
        print("[PASS] Context manager tests passed!")
        
    except Exception as e:
        print(f"[FAIL] Error testing context manager: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_context_manager()