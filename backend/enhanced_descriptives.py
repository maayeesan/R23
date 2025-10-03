"""
Enhanced Descriptive Statistics with Professional Formatting
==========================================================

This module provides comprehensive descriptive statistics with professional
statistical software formatting (SPSS-style output).
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from datetime import datetime
from data_store import get_connection

def generate_professional_descriptives(dataset_id: str, 
                                      columns: Optional[List[str]] = None,
                                      style: str = "professional") -> Dict[str, Any]:
    """
    Generate professional descriptive statistics similar to SPSS output.
    
    Args:
        dataset_id: Dataset identifier
        columns: Specific columns to analyze (optional)
        style: Output style ('professional', 'spss', 'brief')
    
    Returns:
        Dictionary with comprehensive descriptive statistics
    """
    try:
        # Get data from database
        view_name = f"v_{dataset_id.replace('-', '_')}"
        
        if columns:
            col_list = ", ".join(columns)
            query = f"SELECT {col_list} FROM {view_name}"
        else:
            query = f"SELECT * FROM {view_name}"
        
        conn = get_connection()
        try:
            df = conn.execute(query).fetchdf()
        finally:
            conn.close()
            
        if df.empty:
            return {"error": "No data found", "success": False}
        
        # Analyze all variables
        results = {
            "success": True,
            "dataset_info": {
                "total_cases": len(df),
                "total_variables": len(df.columns),
                "analysis_date": datetime.now().isoformat()
            },
            "continuous_variables": {},
            "categorical_variables": {},
            "missing_data_summary": {},
            "professional_summary": ""
        }
        
        # Process continuous variables
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        for col in numeric_cols:
            results["continuous_variables"][col] = _analyze_continuous_variable(df, col)
        
        # Process categorical variables  
        categorical_cols = df.select_dtypes(include=['object', 'category']).columns.tolist()
        for col in categorical_cols:
            if col.lower() not in ['subject_id', 'id', 'patient_id']:  # Skip ID columns
                results["categorical_variables"][col] = _analyze_categorical_variable(df, col)
        
        # Missing data analysis
        results["missing_data_summary"] = _analyze_missing_data(df)
        
        # Generate professional summary based on style
        if style == "spss":
            results["professional_summary"] = _generate_spss_style_output(results, df)
        elif style == "brief":
            results["professional_summary"] = _generate_brief_summary(results, df)
        else:
            results["professional_summary"] = _generate_professional_summary(results, df)
        
        return results
        
    except Exception as e:
        return {
            "error": f"Failed to generate descriptive statistics: {str(e)}",
            "success": False
        }

def _analyze_continuous_variable(df: pd.DataFrame, col: str) -> Dict[str, Any]:
    """Analyze a continuous variable with comprehensive statistics"""
    data = df[col].dropna()
    
    if len(data) == 0:
        return {"error": "No valid data"}
    
    # Basic descriptive statistics
    desc = data.describe()
    
    # Additional statistics
    from scipy import stats
    
    stats_dict = {
        # Basic statistics
        "count": int(len(data)),
        "missing": int(df[col].isnull().sum()),
        "missing_percent": float(df[col].isnull().sum() / len(df) * 100),
        
        # Central tendency
        "mean": float(desc['mean']),
        "median": float(desc['50%']),
        "mode": float(data.mode().iloc[0]) if len(data.mode()) > 0 else None,
        
        # Variability
        "std": float(desc['std']),
        "variance": float(data.var()),
        "range": float(desc['max'] - desc['min']),
        "iqr": float(desc['75%'] - desc['25%']),
        
        # Distribution shape
        "skewness": float(stats.skew(data)),
        "kurtosis": float(stats.kurtosis(data)),
        
        # Quartiles and extremes
        "min": float(desc['min']),
        "q1": float(desc['25%']),
        "q2": float(desc['50%']),
        "q3": float(desc['75%']),
        "max": float(desc['max']),
        
        # Confidence intervals (95%)
        "mean_ci_lower": float(stats.t.interval(0.95, len(data)-1, 
                                               loc=data.mean(), 
                                               scale=stats.sem(data))[0]),
        "mean_ci_upper": float(stats.t.interval(0.95, len(data)-1, 
                                               loc=data.mean(), 
                                               scale=stats.sem(data))[1]),
        
        # Normality assessment
        "shapiro_w": float(stats.shapiro(data.sample(min(5000, len(data))))[0]),
        "shapiro_p": float(stats.shapiro(data.sample(min(5000, len(data))))[1]),
        
        # Interpretation
        "distribution_shape": _interpret_skewness(stats.skew(data)),
        "normality_assessment": "Normal" if stats.shapiro(data.sample(min(5000, len(data))))[1] > 0.05 else "Non-normal"
    }
    
    return stats_dict

def _analyze_categorical_variable(df: pd.DataFrame, col: str) -> Dict[str, Any]:
    """Analyze a categorical variable"""
    data = df[col].dropna()
    
    if len(data) == 0:
        return {"error": "No valid data"}
    
    value_counts = data.value_counts()
    
    stats_dict = {
        "count": int(len(data)),
        "missing": int(df[col].isnull().sum()),
        "missing_percent": float(df[col].isnull().sum() / len(df) * 100),
        "unique_categories": int(data.nunique()),
        "most_frequent": str(value_counts.index[0]),
        "most_frequent_count": int(value_counts.iloc[0]),
        "most_frequent_percent": float(value_counts.iloc[0] / len(data) * 100),
        "categories": {}
    }
    
    # Detailed category breakdown
    for category, count in value_counts.items():
        stats_dict["categories"][str(category)] = {
            "count": int(count),
            "percent": float(count / len(data) * 100),
            "cumulative_percent": float(value_counts[:category].sum() / len(data) * 100)
        }
    
    return stats_dict

def _analyze_missing_data(df: pd.DataFrame) -> Dict[str, Any]:
    """Comprehensive missing data analysis"""
    missing_counts = df.isnull().sum()
    total_cells = len(df) * len(df.columns)
    total_missing = missing_counts.sum()
    
    missing_summary = {
        "total_missing_values": int(total_missing),
        "total_cells": int(total_cells),
        "overall_missing_percent": float(total_missing / total_cells * 100),
        "variables_with_missing": int((missing_counts > 0).sum()),
        "complete_cases": int(len(df.dropna())),
        "complete_cases_percent": float(len(df.dropna()) / len(df) * 100),
        "variable_missing_summary": {}
    }
    
    # Per-variable missing data
    for col in df.columns:
        missing_count = missing_counts[col]
        if missing_count > 0:
            missing_summary["variable_missing_summary"][col] = {
                "missing_count": int(missing_count),
                "missing_percent": float(missing_count / len(df) * 100),
                "severity": "High" if missing_count / len(df) > 0.2 else "Medium" if missing_count / len(df) > 0.05 else "Low"
            }
    
    return missing_summary

def _interpret_skewness(skewness: float) -> str:
    """Interpret skewness value"""
    if abs(skewness) < 0.5:
        return "Approximately symmetric"
    elif abs(skewness) < 1.0:
        return "Moderately skewed"
    else:
        return "Highly skewed"

def _generate_spss_style_output(results: Dict[str, Any], df: pd.DataFrame) -> str:
    """Generate SPSS-style professional output"""
    
    output = f"""
## 📊 DESCRIPTIVE STATISTICS

### CASE PROCESSING SUMMARY
```
Total Cases: {results['dataset_info']['total_cases']:,}
Variables: {results['dataset_info']['total_variables']}
Complete Cases: {results['missing_data_summary']['complete_cases']:,} ({results['missing_data_summary']['complete_cases_percent']:.1f}%)
Missing Data: {results['missing_data_summary']['total_missing_values']:,} values ({results['missing_data_summary']['overall_missing_percent']:.1f}%)
```

### CONTINUOUS VARIABLES SUMMARY
"""
    
    if results["continuous_variables"]:
        output += "\n| Variable | N | Mean | SD | Min | Max | Skewness | Normality |\n"
        output += "|----------|---|------|----|----|-----|----------|------------|\n"
        
        for var, stats in results["continuous_variables"].items():
            if "error" not in stats:
                output += f"| {var} | {stats['count']} | {stats['mean']:.2f} | {stats['std']:.2f} | {stats['min']:.2f} | {stats['max']:.2f} | {stats['skewness']:.2f} | {stats['normality_assessment']} |\n"
    else:
        output += "\nNo continuous variables found.\n"
    
    output += "\n### CATEGORICAL VARIABLES SUMMARY\n"
    
    if results["categorical_variables"]:
        for var, stats in results["categorical_variables"].items():
            if "error" not in stats:
                output += f"\n**{var}** (N = {stats['count']}, Missing = {stats['missing']})\n"
                output += "| Category | Count | Percent |\n"
                output += "|----------|-------|----------|\n"
                
                for cat, cat_stats in list(stats["categories"].items())[:5]:  # Top 5 categories
                    output += f"| {cat} | {cat_stats['count']} | {cat_stats['percent']:.1f}% |\n"
                
                if len(stats["categories"]) > 5:
                    output += f"| ... ({len(stats['categories']) - 5} more) | ... | ... |\n"
    else:
        output += "\nNo categorical variables found.\n"
    
    if results["missing_data_summary"]["variables_with_missing"] > 0:
        output += "\n### MISSING DATA ANALYSIS\n"
        output += "| Variable | Missing Count | Missing % | Severity |\n"
        output += "|----------|---------------|-----------|----------|\n"
        
        for var, missing_info in results["missing_data_summary"]["variable_missing_summary"].items():
            output += f"| {var} | {missing_info['missing_count']} | {missing_info['missing_percent']:.1f}% | {missing_info['severity']} |\n"
    
    output += f"""
### ANALYSIS SUMMARY
- **Data Quality:** {results['missing_data_summary']['complete_cases_percent']:.1f}% complete cases
- **Sample Size:** {results['dataset_info']['total_cases']:,} observations
- **Analysis Readiness:** {"Ready for analysis" if results['missing_data_summary']['complete_cases_percent'] > 95 else "Consider missing data treatment"}

---
*Professional Descriptive Statistics Report*  
*Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*
"""
    
    return output

def _generate_brief_summary(results: Dict[str, Any], df: pd.DataFrame) -> str:
    """Generate brief summary for quick overview"""
    
    n_continuous = len(results["continuous_variables"])
    n_categorical = len(results["categorical_variables"])
    
    return f"""
## 📋 **Quick Summary**

**Dataset:** {results['dataset_info']['total_cases']:,} cases, {results['dataset_info']['total_variables']} variables
**Data Quality:** {results['missing_data_summary']['complete_cases_percent']:.1f}% complete
**Variable Types:** {n_continuous} continuous, {n_categorical} categorical

**Key Statistics:**
{_get_key_stats_summary(results)}

**Status:** {"✅ Ready for analysis" if results['missing_data_summary']['complete_cases_percent'] > 95 else "⚠️ Review missing data"}
"""

def _generate_professional_summary(results: Dict[str, Any], df: pd.DataFrame) -> str:
    """Generate comprehensive professional summary"""
    return _generate_spss_style_output(results, df)

def _get_key_stats_summary(results: Dict[str, Any]) -> str:
    """Get key statistics summary"""
    summary_lines = []
    
    # Highlight key continuous variables
    for var, stats in list(results["continuous_variables"].items())[:3]:
        if "error" not in stats:
            summary_lines.append(f"• **{var}**: Mean = {stats['mean']:.2f} (SD = {stats['std']:.2f})")
    
    # Highlight key categorical variables
    for var, stats in list(results["categorical_variables"].items())[:2]:
        if "error" not in stats:
            most_freq = stats['most_frequent']
            most_freq_pct = stats['most_frequent_percent']
            summary_lines.append(f"• **{var}**: Most common = {most_freq} ({most_freq_pct:.1f}%)")
    
    return "\n".join(summary_lines) if summary_lines else "No summary statistics available"

# API integration function
def get_descriptive_statistics_response(dataset_id: str, 
                                      user_query: str = "show me the descriptives",
                                      style: str = "spss") -> Dict[str, Any]:
    """
    Generate descriptive statistics response that bypasses AI dependency.
    This function provides immediate results without requiring AI services.
    """
    
    # Generate professional descriptive statistics
    descriptives = generate_professional_descriptives(dataset_id, style=style)
    
    if not descriptives.get("success", False):
        return {
            "success": False,
            "error": descriptives.get("error", "Unknown error"),
            "fallback_message": "Unable to generate descriptive statistics. Please check your dataset."
        }
    
    # Format response for consistent API structure
    response = {
        "success": True,
        "response_type": "descriptive_statistics",
        "analysis_type": "Professional Descriptive Analysis",
        "formatted_output": descriptives["professional_summary"],
        "detailed_results": {
            "continuous_variables": descriptives["continuous_variables"],
            "categorical_variables": descriptives["categorical_variables"],
            "missing_data": descriptives["missing_data_summary"],
            "dataset_info": descriptives["dataset_info"]
        },
        "executive_summary": f"""
## 📊 **Descriptive Statistics Summary**

**Dataset Overview:** {descriptives['dataset_info']['total_cases']:,} observations across {descriptives['dataset_info']['total_variables']} variables

**Data Quality:** {descriptives['missing_data_summary']['complete_cases_percent']:.1f}% complete cases

**Variable Distribution:**
- Continuous Variables: {len(descriptives['continuous_variables'])}
- Categorical Variables: {len(descriptives['categorical_variables'])}

**Analysis Status:** {"Ready for statistical testing" if descriptives['missing_data_summary']['complete_cases_percent'] > 90 else "Consider data cleaning before analysis"}
""",
        "generated_at": datetime.now().isoformat(),
        "no_ai_required": True  # Flag indicating this bypasses AI services
    }
    
    return response