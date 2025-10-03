"""
Intent Detection Service
Determines what the user wants to do based on their message and data context
"""

from typing import Dict, Any, List, Optional
import re

def detect_intent(user_message: str, data_context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Determines what the user wants to do
    Returns: {
        'type': 'conversation' | 'analysis' | 'visualization' | 'clarification',
        'confidence': float,
        'reason': str
    }
    """
    message_lower = user_message.lower().strip()
    
    # Keywords that indicate they want analysis
    analysis_keywords = [
        'analyze', 'test', 'calculate', 'compare', 'correlation',
        'regression', 'anova', 't-test', 'chi-square', 'mean', 'median',
        'significant', 'p-value', 'confidence', 'difference', 'relationship',
        'association', 'predict', 'model', 'variance', 'statistical'
    ]
    
    # Keywords that indicate they want visualization
    viz_keywords = [
        'plot', 'graph', 'chart', 'visualize', 'show me', 'draw', 'display',
        'bar chart', 'line chart', 'scatter plot', 'histogram', 'box plot', 
        'pie chart', 'visualization', 'visualisation'
    ]
    
    # Questions that need clarification
    unclear_keywords = [
        'what can you do', 'help', 'how do i', 'what is', 'explain',
        'what are you', 'who are you', 'capabilities', 'functions',
        'how does this work', 'how to use'
    ]
    
    # Check if user is asking about specific columns
    has_column_reference = False
    if data_context and 'columns' in data_context:
        columns = data_context.get('columns', [])
        has_column_reference = any(col.lower() in message_lower 
                                   for col in columns)
    
    # Check for conversational patterns
    conversational_patterns = [
        'hello', 'hi ', 'hey ', 'good morning', 'good afternoon', 'good evening',
        'thanks', 'thank you', 'please', 'sorry', 'how are you',
        'that\'s helpful', 'great', 'awesome', 'cool', 'nice'
    ]
    is_conversational = any(pattern in message_lower for pattern in conversational_patterns)
    
    # Determine intent
    if any(keyword in message_lower for keyword in analysis_keywords) and has_column_reference:
        return {
            'type': 'analysis', 
            'confidence': 0.9,
            'reason': 'Contains analysis keywords and references dataset columns'
        }
    
    elif any(keyword in message_lower for keyword in viz_keywords):
        return {
            'type': 'visualization', 
            'confidence': 0.8,
            'reason': 'Contains visualization keywords'
        }
    
    elif any(keyword in message_lower for keyword in unclear_keywords):
        return {
            'type': 'clarification', 
            'confidence': 0.7,
            'reason': 'Contains clarification keywords'
        }
    
    elif is_conversational and not has_column_reference:
        return {
            'type': 'conversation', 
            'confidence': 0.8,
            'reason': 'Conversational pattern without data references'
        }
    
    elif not has_column_reference and data_context:
        return {
            'type': 'clarification', 
            'confidence': 0.6, 
            'reason': 'No column reference in message with available data context'
        }
    
    else:
        # Default to conversation for ambiguous cases
        return {
            'type': 'conversation', 
            'confidence': 0.5,
            'reason': 'Default fallback - ambiguous intent'
        }

def generate_helpful_response(message: str, data_context: Optional[Dict[str, Any]] = None) -> str:
    """
    Generate helpful response when user is unclear
    """
    if not data_context:
        return """I don't have any data loaded yet. Please upload a dataset first, 
then I can help you analyze it. I can perform statistical tests, create 
visualizations, and explain your data."""
    
    columns = data_context.get('columns', [])
    sample_data = data_context.get('sample_data', [])
    
    response = f"""I'm not sure what you'd like me to do. Here's what I can help with:

Your dataset has these columns: {', '.join(columns[:10])}{'...' if len(columns) > 10 else ''}

I can:
- Analyze relationships between variables (e.g., "compare age and income")
- Run statistical tests (t-test, ANOVA, correlation, etc.)
- Create visualizations (e.g., "plot distribution of age")
- Calculate descriptive statistics

Could you be more specific about what you'd like to analyze?"""
    
    if sample_data:
        response += f"\n\nSample data: {str(sample_data[0]) if sample_data else 'No sample available'}"
    
    return response

def get_system_prompt(intent_type: str, data_context: Optional[Dict[str, Any]] = None) -> str:
    """
    Different prompts based on what user wants
    """
    if intent_type == 'conversation':
        context_summary = ""
        if data_context:
            columns = data_context.get('columns', [])
            context_summary = f"Dataset info: {len(columns)} columns ({', '.join(columns[:5])})"
        
        return f"""You are a helpful statistical assistant. Answer the user's question 
conversationally. Do NOT generate code unless they specifically ask for analysis.

{context_summary}"""
    
    elif intent_type == 'analysis':
        if not data_context:
            return "You are a statistical analyst. The user wants analysis but no data context is available."
        
        columns = data_context.get('columns', [])
        dtypes = data_context.get('dtypes', {})
        row_count = data_context.get('row_count', 0)
        
        return f"""You are a statistical analyst. Generate Python code using pandas, 
scipy, statsmodels to analyze the data.

Available columns: {columns}
Data types: {dtypes}
Row count: {row_count}

Generate executable Python code only."""
    
    elif intent_type == 'clarification':
        columns = data_context.get('columns', []) if data_context else []
        return f"""You are a helpful guide. The user seems unclear about what they want. 
Help them understand what's possible with their data.

Dataset columns: {columns}"""
    
    else:  # visualization
        columns = data_context.get('columns', []) if data_context else []
        return f"""You are a data visualization expert. Generate Python code for creating 
charts and graphs using matplotlib and seaborn.

Available columns: {columns}

Generate visualization code only."""

# Test the intent detector
if __name__ == "__main__":
    # Test cases
    test_cases = [
        ("Can you compare the mean age between male and female patients?", 
         {"columns": ["age", "gender", "blood_pressure"]}),
        ("Show me a plot of blood pressure over time", 
         {"columns": ["blood_pressure", "time"]}),
        ("What can you do with this data?", None),
        ("Hello, how are you today?", None),
        ("Thanks for the help!", None),
    ]
    
    for message, context in test_cases:
        intent = detect_intent(message, context)
        print(f"Message: '{message}'")
        print(f"Intent: {intent['type']} (confidence: {intent['confidence']})")
        print(f"Reason: {intent['reason']}")
        print("-" * 50)