# Visualization Suggestion Fix

## Problem
The system was not properly handling user requests for visualization suggestions. When users asked questions like "Show blood pressure changes over time can you suggest visualisation", the system was:
1. Correctly detecting it as a chart request
2. But then defaulting to statistical analysis instead of providing visualization suggestions
3. Not allowing users to select from visualization options before generating code

## Solution
We enhanced the AI service with three new methods to properly handle visualization suggestion requests:

### 1. Enhanced Chart Request Detection
Updated the [isChartRequest](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L508-L541) method to better detect visualization requests including:
- Time series requests ("over time", "changes over time")
- Blood pressure specific requests
- Suggestion requests ("suggest visualization", "can you suggest")

### 2. New Visualization Suggestion Detection
Added [isVisualizationSuggestionRequest](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L544-L564) method to specifically identify when users want suggestions rather than direct visualization generation.

### 3. Visualization Suggestion Generation
Added methods to generate and present visualization options:
- [generateVisualizationSuggestions](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L566-L592): Uses AI to suggest appropriate visualizations
- [generateTemplateVisualizationSuggestions](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L623-L756): Template-based fallback suggestions
- [parseVisualizationSuggestions](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L594-L621): Parses AI responses into suggestion format

## How It Works Now
When a user asks "Show blood pressure changes over time can you suggest visualisation":

1. [isChartRequest](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L508-L541) detects this as a chart request (✅)
2. [isVisualizationSuggestionRequest](file://c:\Users\madmax\Desktop\R22\lib\ai-service.ts#L544-L564) detects this as a suggestion request (✅)
3. System generates visualization suggestions instead of running statistics
4. User can select from options like:
   - Blood Pressure Comparison Chart
   - Time Series Blood Pressure Changes
   - Distribution Analysis
5. Upon selection, system generates the specific visualization code

## Test Results
The test confirms that the query "Show blood pressure changes over time can you suggest visualisation" is now correctly identified as both a chart request AND a visualization suggestion request, which will trigger the new suggestion workflow instead of defaulting to statistical analysis.

## Benefits
- Users get what they asked for: visualization suggestions
- System provides multiple options for users to choose from
- Maintains fallback options if AI fails
- Preserves existing functionality for direct visualization requests
- Better user experience aligned with expectations