"""
RAG-based Statistical Response System
===================================
Professional statistical software response formatting with knowledge retrieval.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List
from datetime import datetime

class StatisticalRAG:
    """RAG system for professional statistical responses"""
    
    def __init__(self):
        self.knowledge_base = {
            "spss_style": {
                "header": "📊 STATISTICAL ANALYSIS RESULTS",
                "sections": ["Dataset Summary", "Descriptive Statistics", "Recommendations"]
            },
            "study_designs": {
                "case_control": {
                    "description": "Compares cases (with condition) to controls (without condition)",
                    "analyses": ["Odds ratios", "Chi-square tests", "Logistic regression"]
                },
                "cohort": {
                    "description": "Follows participants over time to observe outcomes", 
                    "analyses": ["Relative risk", "Survival analysis", "Cox regression"]
                }
            }
        }
    
    def format_professional_response(self, df: pd.DataFrame, style: str = "spss") -> str:
        """Generate professional statistical response"""
        
        # Basic statistics
        n_obs = len(df)
        n_vars = len(df.columns)
        missing_pct = (df.isnull().sum().sum() / (n_obs * n_vars)) * 100
        
        # Detect study design
        study_design = self._detect_study_design(df)
        design_info = self.knowledge_base["study_designs"].get(study_design, {})
        
        if style == "spss":
            return self._format_spss_style(df, n_obs, n_vars, missing_pct, study_design, design_info)
        else:
            return self._format_default_style(df, n_obs, n_vars, missing_pct, study_design, design_info)
    
    def _detect_study_design(self, df: pd.DataFrame) -> str:
        """Detect study design from data"""
        if 'case_control_status' in df.columns:
            return "case_control"
        elif any(col for col in df.columns if 'time' in col.lower() or 'follow' in col.lower()):
            return "cohort"
        else:
            return "cross_sectional"
    
    def _format_spss_style(self, df: pd.DataFrame, n_obs: int, n_vars: int, 
                          missing_pct: float, study_design: str, design_info: Dict) -> str:
        """Format in SPSS professional style"""
        
        # Get variable summaries
        continuous_vars = df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_vars = df.select_dtypes(include=['object', 'category']).columns.tolist()
        
        response = f"""
## 📊 STATISTICAL ANALYSIS RESULTS

### DATASET INFORMATION
```
Dataset Name: Study Dataset
Cases Processed: {n_obs:,}
Variables: {n_vars}
Study Design: {study_design.replace('_', ' ').title()}
Data Quality: {100-missing_pct:.1f}% Complete
```

### STUDY DESIGN ASSESSMENT

**Design Type:** {study_design.replace('_', ' ').title()}

**Description:** {design_info.get('description', 'Standard observational study')}

**Recommended Analyses:** {', '.join(design_info.get('analyses', ['Descriptive statistics']))}

### VARIABLE SUMMARY

**Continuous Variables ({len(continuous_vars)}):**
{self._format_continuous_summary(df, continuous_vars)}

**Categorical Variables ({len(categorical_vars)}):**
{self._format_categorical_summary(df, categorical_vars)}

### ANALYSIS RECOMMENDATIONS

**Phase 1: Data Exploration**
- Descriptive statistics for all variables
- Missing data assessment
- Distribution analysis

**Phase 2: Statistical Testing**
- {design_info.get('analyses', ['Appropriate statistical tests'])[0] if design_info.get('analyses') else 'Appropriate statistical tests'}
- Effect size calculations
- Confidence interval estimation

**Phase 3: Interpretation**
- Clinical significance evaluation
- Study limitation assessment
- Result generalizability

### QUALITY ASSESSMENT
- **Data Completeness:** {100-missing_pct:.1f}%
- **Sample Size:** {n_obs:,} participants
- **Analysis Readiness:** {"Ready" if missing_pct < 10 else "Requires cleaning"}

---
*Professional Statistical Analysis Report*  
*Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*
"""
        return response
    
    def _format_default_style(self, df: pd.DataFrame, n_obs: int, n_vars: int,
                            missing_pct: float, study_design: str, design_info: Dict) -> str:
        """Format in default professional style"""
        return self._format_spss_style(df, n_obs, n_vars, missing_pct, study_design, design_info)
    
    def _format_continuous_summary(self, df: pd.DataFrame, vars_list: List[str]) -> str:
        """Format continuous variable summary"""
        if not vars_list:
            return "None found"
        
        summary = "| Variable | N | Mean | SD | Range |\n"
        summary += "|----------|---|------|----|---------|\n"
        
        for var in vars_list[:5]:  # Show top 5
            if var in df.columns:
                data = df[var].dropna()
                summary += f"| {var} | {len(data)} | {data.mean():.2f} | {data.std():.2f} | {data.min():.1f} - {data.max():.1f} |\n"
        
        if len(vars_list) > 5:
            summary += f"\n*... and {len(vars_list) - 5} more variables*"
        
        return summary
    
    def _format_categorical_summary(self, df: pd.DataFrame, vars_list: List[str]) -> str:
        """Format categorical variable summary"""
        if not vars_list:
            return "None found"
        
        summary = ""
        for var in vars_list[:3]:  # Show top 3
            if var in df.columns:
                value_counts = df[var].value_counts()
                summary += f"\n**{var}:**\n"
                for val, count in value_counts.head(3).items():
                    pct = (count / len(df)) * 100
                    summary += f"- {val}: {count} ({pct:.1f}%)\n"
        
        if len(vars_list) > 3:
            summary += f"\n*... and {len(vars_list) - 3} more variables*"
        
        return summary

# Integration function
def generate_professional_rag_response(df: pd.DataFrame, user_query: str = "", 
                                     style: str = "spss") -> Dict[str, Any]:
    """Generate professional RAG-enhanced response"""
    
    # Initialize RAG system
    rag = StatisticalRAG()
    
    # Generate professional response
    professional_response = rag.format_professional_response(df, style)
    
    # Combine with base analysis
    from professional_statistical_response_engine import generate_professional_data_explanation
    base_response = generate_professional_data_explanation(df, user_query, "intermediate")
    
    # Enhanced response
    return {
        "response_type": "rag_enhanced_professional",
        "professional_formatted": professional_response,
        "base_analysis": base_response,
        "style": style,
        "generated_at": datetime.now().isoformat(),
        "features": [
            "Professional statistical software formatting",
            "Study design detection and recommendations", 
            "Knowledge-based analysis suggestions",
            "Industry-standard reporting structure"
        ]
    }

def _get_variable_type(series: pd.Series) -> str:
    """Get variable type"""
    if series.dtype in ['object', 'category']:
        return 'categorical'
    elif series.nunique() <= 10:
        return 'ordinal'
    else:
        return 'continuous'