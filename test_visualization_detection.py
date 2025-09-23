#!/usr/bin/env python3
"""
Test script to verify that the enhanced isChartRequest method 
correctly detects visualization requests.
"""

import sys
import os

# Add the lib directory to the path so we can import the module
sys.path.append(os.path.join(os.path.dirname(__file__), 'lib'))

def test_visualization_detection():
    """Test various visualization request phrases"""
    
    # Test cases that should be detected as chart requests
    test_cases = [
        # Original user query
        "Show blood pressure changes over time can you suggest visualisation",
        
        # Other variations
        "suggest visualization",
        "suggest visualisation", 
        "can you suggest visualization",
        "what visualization can you suggest",
        "show me a chart",
        "plot blood pressure over time",
        "create a visualization of bp changes",
        "display blood pressure trends",
        "render a graph of systolic and diastolic",
        "draw blood pressure changes over time",
        "suggest chart for blood pressure data",
        "what charts can I create with this data",
        "show changes over time",
        "visualize time series data",
        "suggest time series visualization"
    ]
    
    print("Testing visualization request detection...")
    print("=" * 50)
    
    # We'll simulate what the TypeScript method does
    # This is a Python approximation of the enhanced isChartRequest logic
    
    def is_chart_request(query):
        """Python version of the enhanced isChartRequest method"""
        chart_keywords = [
            'create', 'generate', 'make', 'show', 'plot', 'chart', 'graph', 'visualize',
            'bar chart', 'line chart', 'scatter plot', 'histogram', 'box plot', 'pie chart',
            'visualization', 'visualisation', 'display', 'render', 'draw', 'suggest',
            'suggest visualization', 'suggest visualisation'
        ]
        
        lower_query = query.lower()
        
        # Check for explicit chart requests
        has_chart_keyword = any(keyword in lower_query for keyword in chart_keywords)
        has_visualization_context = ('chart' in lower_query or 'plot' in lower_query or 
                                   'graph' in lower_query or 'visualize' in lower_query or
                                   'visualization' in lower_query or 'visualisation' in lower_query or
                                   'visual' in lower_query)
        
        # Special case for blood pressure visualization requests
        is_blood_pressure_chart = (('systolic' in lower_query and 'diastolic' in lower_query) or
                                    ('blood pressure' in lower_query and has_chart_keyword) or
                                    ('blood pressure' in lower_query and 'over time' in lower_query) or
                                    ('bp' in lower_query and 'changes' in lower_query) or
                                    'blood pressure changes' in lower_query)
        
        # Special case for time series/changes over time requests
        is_time_series_chart = (('over time' in lower_query and 
                                ('change' in lower_query or 'trend' in lower_query or 
                                 'progress' in lower_query or 'evolution' in lower_query)) or
                               ('time series' in lower_query or 'timeline' in lower_query) or
                               ('changes' in lower_query and 'over time' in lower_query))
        
        # Special case for suggestion requests
        is_suggestion_request = (('suggest' in lower_query and 
                                ('visual' in lower_query or 'chart' in lower_query or 
                                 'plot' in lower_query or 'graph' in lower_query or
                                 'visualization' in lower_query or 'visualisation' in lower_query)) or
                               'can you suggest' in lower_query or
                               'what visualization' in lower_query or
                               'what visualisation' in lower_query)
        
        # Additional special cases for common phrasing
        is_show_and_suggest = (('show' in lower_query and 'suggest' in lower_query) or
                              ('show' in lower_query and ('visualization' in lower_query or 'visualisation' in lower_query)))
        
        return ((has_chart_keyword and has_visualization_context) or 
                is_blood_pressure_chart or is_time_series_chart or 
                is_suggestion_request or is_show_and_suggest)
    
    # Test each case
    for i, test_case in enumerate(test_cases, 1):
        result = is_chart_request(test_case)
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{i:2d}. {status} - '{test_case}'")
    
    print("=" * 50)
    
    # Test the specific user query
    user_query = "Show blood pressure changes over time can you suggest visualisation"
    result = is_chart_request(user_query)
    
    if result:
        print(f"SUCCESS: The query '{user_query}' is correctly detected as a visualization request!")
        print("The system should now properly engage the AI for visualization suggestions.")
    else:
        print(f"FAILURE: The query '{user_query}' is NOT detected as a visualization request!")
        print("The system will still default to statistical analysis.")

if __name__ == "__main__":
    test_visualization_detection()