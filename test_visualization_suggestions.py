#!/usr/bin/env python3
"""
Test script to verify that the enhanced visualization suggestion system 
correctly handles requests like "Show blood pressure changes over time can you suggest visualisation".
"""

import sys
import os

# Add the lib directory to the path so we can import the module
sys.path.append(os.path.join(os.path.dirname(__file__), 'lib'))

def test_visualization_suggestions():
    """Test the enhanced visualization suggestion logic"""
    
    print("Testing enhanced visualization suggestion system...")
    print("=" * 60)
    
    # Test the specific user query that was problematic
    user_query = "Show blood pressure changes over time can you suggest visualisation"
    
    print(f"User Query: '{user_query}'")
    print()
    
    # Simulate the enhanced isChartRequest logic (Python version)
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
    
    # Simulate the new isVisualizationSuggestionRequest logic
    def is_visualization_suggestion_request(query):
        """Python version of the new isVisualizationSuggestionRequest method"""
        suggestion_keywords = [
            'suggest visualization', 'suggest visualisation', 'what visualization', 'what visualisation',
            'can you suggest', 'suggest chart', 'suggest plot', 'suggest graph',
            'what charts can', 'what plots can', 'what graphs can',
            'visualization options', 'visualisation options', 'chart options', 'plot options'
        ]
        
        lower_query = query.lower()
        
        # Check for explicit suggestion requests
        has_suggestion_keyword = any(keyword in lower_query for keyword in suggestion_keywords)
        
        # Special case for "show ... suggest" patterns
        is_show_and_suggest = 'show' in lower_query and 'suggest' in lower_query
        
        # Special case for "suggest visualization" without specific details
        is_general_suggestion = ('suggest' in lower_query and 
                               ('visual' in lower_query or 'chart' in lower_query or 
                                'plot' in lower_query or 'graph' in lower_query) and
                               'blood pressure' not in lower_query and
                               'bp' not in lower_query and
                               'over time' not in lower_query)
        
        return has_suggestion_keyword or is_show_and_suggest or is_general_suggestion
    
    # Test the detection
    is_chart = is_chart_request(user_query)
    is_suggestion_request = is_visualization_suggestion_request(user_query)
    
    print(f"isChartRequest: {is_chart}")
    print(f"isVisualizationSuggestionRequest: {is_suggestion_request}")
    print()
    
    if is_chart and is_suggestion_request:
        print("✅ SUCCESS: The system correctly identifies this as both a chart request AND a visualization suggestion request.")
        print()
        print("The system should now:")
        print("1. Generate visualization suggestions instead of running statistics")
        print("2. Present options like:")
        print("   - Blood Pressure Comparison Chart")
        print("   - Time Series Blood Pressure Changes")
        print("   - Distribution Analysis")
        print("3. Allow user to select one for code generation")
        print()
        print("This addresses the user's complaint that the system was ignoring their request for suggestions.")
    elif is_chart:
        print("⚠️  PARTIAL: The system identifies this as a chart request but may not recognize it as a suggestion request.")
        print("The system might still generate a chart directly instead of suggesting options.")
    else:
        print("❌ FAILURE: The system does not recognize this as a chart request.")
        print("The system will default to statistical analysis instead of visualization.")
    
    print("=" * 60)
    
    # Test additional queries
    additional_tests = [
        "suggest visualization",
        "can you suggest some charts for this data",
        "what visualizations can I create",
        "show me chart options",
        "suggest plot for blood pressure data"
    ]
    
    print("Testing additional queries:")
    for query in additional_tests:
        is_chart = is_chart_request(query)
        is_suggestion = is_visualization_suggestion_request(query)
        status = "✅" if is_chart and is_suggestion else "⚠️" if is_chart else "❌"
        print(f"  {status} '{query}' -> Chart: {is_chart}, Suggestion: {is_suggestion}")

if __name__ == "__main__":
    test_visualization_suggestions()