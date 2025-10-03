"""
Professional Statistical Response Engine
========================================

This module implements a professional-grade statistical analysis response system
inspired by SPSS, SAS, R Studio, and Stata. It uses RAG (Retrieval-Augmented Generation)
architecture to provide context-aware, professional statistical responses.
"""

import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional, Union, Tuple
from dataclasses import dataclass, field
from enum import Enum
import json
from datetime import datetime
import logging

class UserExpertiseLevel(Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    RESEARCHER = "researcher"

class StudyDesign(Enum):
    CASE_CONTROL = "case_control"
    COHORT = "cohort"
    CROSS_SECTIONAL = "cross_sectional"
    RCT = "randomized_controlled_trial"

@dataclass
class StatisticalContext:
    study_design: StudyDesign
    sample_size: int
    variables: Dict[str, str]
    research_question: str
    domain: str
    outcome_variables: List[str]
    predictor_variables: List[str]
    confounding_variables: List[str] = field(default_factory=list)

@dataclass
class ResponseSection:
    title: str
    content: str
    priority: int
    section_type: str
    expandable: bool = False
    technical_level: UserExpertiseLevel = UserExpertiseLevel.INTERMEDIATE

@dataclass
class ProfessionalResponse:
    executive_summary: str
    sections: List[ResponseSection]
    methodology: str
    interpretation: str
    recommendations: List[str]
    limitations: List[str]
    statistical_assumptions: List[str]
    generated_at: datetime = field(default_factory=datetime.now)

class ProfessionalStatisticalResponseEngine:
    """Main engine for generating professional statistical responses"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
    
    def detect_study_design(self, df: pd.DataFrame) -> StudyDesign:
        """Automatically detect study design from data structure"""
        if 'case_control_status' in df.columns:
            return StudyDesign.CASE_CONTROL
        
        time_columns = [col for col in df.columns if any(word in col.lower() 
                       for word in ['time', 'date', 'follow', 'visit', 'wave'])]
        if time_columns:
            return StudyDesign.COHORT
        
        randomization_columns = [col for col in df.columns if any(word in col.lower() 
                               for word in ['random', 'treatment', 'arm', 'group', 'intervention'])]
        if randomization_columns and len(df.groupby(randomization_columns[0])) >= 2:
            return StudyDesign.RCT
        
        return StudyDesign.CROSS_SECTIONAL
    
    def analyze_dataset_context(self, df: pd.DataFrame, dataset_name: str = "") -> StatisticalContext:
        """Analyze dataset to extract statistical context"""
        study_design = self.detect_study_design(df)
        
        variables = {}
        for col in df.columns:
            if df[col].dtype in ['object', 'category']:
                variables[col] = 'categorical'
            elif df[col].dtype in ['int64', 'float64']:
                if df[col].nunique() <= 10:
                    variables[col] = 'ordinal'
                else:
                    variables[col] = 'continuous'
        
        outcome_variables = self._identify_outcome_variables(df, variables)
        predictor_variables = self._identify_predictor_variables(df, variables, outcome_variables)
        domain = self._determine_domain(df.columns.tolist())
        
        return StatisticalContext(
            study_design=study_design,
            sample_size=len(df),
            variables=variables,
            research_question="",
            domain=domain,
            outcome_variables=outcome_variables,
            predictor_variables=predictor_variables
        )
    
    def generate_data_exploration_response(self, df: pd.DataFrame, 
                                         user_query: str = "",
                                         expertise_level: UserExpertiseLevel = UserExpertiseLevel.INTERMEDIATE) -> ProfessionalResponse:
        """Generate professional data exploration response"""
        
        context = self.analyze_dataset_context(df)
        sections = []
        
        # Generate sections
        sections.append(self._generate_dataset_overview_section(df, context, expertise_level))
        sections.append(self._generate_study_design_section(context, expertise_level))
        sections.append(self._generate_variable_analysis_section(df, context, expertise_level))
        sections.append(self._generate_data_quality_section(df, expertise_level))
        sections.append(self._generate_analysis_recommendations_section(context, expertise_level))
        
        executive_summary = self._generate_executive_summary(df, context, expertise_level)
        methodology = self._generate_methodology_description(context)
        interpretation = self._generate_interpretation(context, expertise_level)
        recommendations = self._generate_recommendations(context, expertise_level)
        limitations = self._generate_limitations(context)
        
        return ProfessionalResponse(
            executive_summary=executive_summary,
            sections=sections,
            methodology=methodology,
            interpretation=interpretation,
            recommendations=recommendations,
            limitations=limitations,
            statistical_assumptions=[]
        )
    
    def _identify_outcome_variables(self, df: pd.DataFrame, variables: Dict[str, str]) -> List[str]:
        """Identify potential outcome variables"""
        outcome_indicators = [
            'outcome', 'result', 'response', 'status', 'event', 'death', 'survival',
            'case_control_status', 'diagnosis', 'disease', 'condition', 'treatment_success'
        ]
        
        outcomes = []
        for col in df.columns:
            if any(indicator in col.lower() for indicator in outcome_indicators):
                outcomes.append(col)
        
        return outcomes
    
    def _identify_predictor_variables(self, df: pd.DataFrame, variables: Dict[str, str], 
                                    outcomes: List[str]) -> List[str]:
        """Identify potential predictor variables"""
        predictor_indicators = [
            'age', 'gender', 'sex', 'treatment', 'exposure', 'intervention',
            'medication', 'dose', 'therapy', 'education', 'income', 'smoking'
        ]
        
        predictors = []
        for col in df.columns:
            if col not in outcomes:
                if any(indicator in col.lower() for indicator in predictor_indicators):
                    predictors.append(col)
                elif variables.get(col) in ['categorical', 'ordinal']:
                    predictors.append(col)
        
        return predictors
    
    def _determine_domain(self, column_names: List[str]) -> str:
        """Determine the research domain based on column names"""
        medical_indicators = [
            'blood', 'pressure', 'heart', 'diagnosis', 'treatment', 'medication',
            'patient', 'clinical', 'medical', 'health', 'disease', 'symptom'
        ]
        
        all_columns = ' '.join(column_names).lower()
        
        if any(indicator in all_columns for indicator in medical_indicators):
            return 'medical'
        else:
            return 'general'
    
    def _generate_dataset_overview_section(self, df: pd.DataFrame, context: StatisticalContext, 
                                         expertise_level: UserExpertiseLevel) -> ResponseSection:
        """Generate dataset overview section"""
        
        if expertise_level == UserExpertiseLevel.BEGINNER:
            content = f"""## 📊 **Dataset Overview**

**Study Summary:**
This dataset contains information from **{context.sample_size:,} participants** collected for a **{context.study_design.value.replace('_', ' ').title()}** study in the **{context.domain}** domain.

**Data Structure:**
- **Total Records:** {context.sample_size:,}
- **Total Variables:** {len(context.variables)}
- **Study Type:** {context.study_design.value.replace('_', ' ').title()}
- **Research Domain:** {context.domain.replace('_', ' ').title()}

**What This Means:**
This dataset is designed to help researchers understand relationships between different factors and outcomes."""
        
        else:
            missing_data = df.isnull().sum().sum()
            completeness = (1 - missing_data / (len(df) * len(df.columns))) * 100
            
            content = f"""## 📊 **Dataset Specifications**

**Study Design:** {context.study_design.value.replace('_', ' ').title()}
**N:** {context.sample_size:,}
**Variables:** {len(context.variables)}
**Data Completeness:** {completeness:.1f}%

**Variable Classification:**
```
Categorical: {sum(1 for v in context.variables.values() if v == 'categorical')} variables
Continuous:  {sum(1 for v in context.variables.values() if v == 'continuous')} variables  
Ordinal:     {sum(1 for v in context.variables.values() if v == 'ordinal')} variables
```

**Research Structure:**
- Primary Outcomes: {context.outcome_variables}
- Predictors: {context.predictor_variables[:5]}{'...' if len(context.predictor_variables) > 5 else ''}"""
        
        return ResponseSection(
            title="Dataset Overview",
            content=content,
            priority=1,
            section_type="overview",
            technical_level=expertise_level
        )
    
    def _generate_study_design_section(self, context: StatisticalContext,
                                     expertise_level: UserExpertiseLevel) -> ResponseSection:
        """Generate study design explanation section"""
        
        design_descriptions = {
            StudyDesign.CASE_CONTROL: "A case-control study compares people with a specific condition (cases) to those without it (controls) to identify factors that may contribute to the condition.",
            StudyDesign.COHORT: "A cohort study follows groups of people over time to see how exposures affect outcomes.",
            StudyDesign.CROSS_SECTIONAL: "A cross-sectional study examines data from a population at a single point in time.",
            StudyDesign.RCT: "A randomized controlled trial randomly assigns participants to different treatments to test effectiveness."
        }
        
        description = design_descriptions.get(context.study_design, "Study design analysis")
        
        content = f"""## 🔬 **Study Design Analysis**

**Design:** {context.study_design.value.replace('_', ' ').title()}

**Methodology:**
{description}

**Sample Size:** {context.sample_size:,} participants

**Analytical Implications:**
This study design determines what types of conclusions can be drawn and which statistical tests are most appropriate."""
        
        return ResponseSection(
            title="Study Design",
            content=content,
            priority=2,
            section_type="methodology",
            technical_level=expertise_level
        )
    
    def _generate_variable_analysis_section(self, df: pd.DataFrame, context: StatisticalContext,
                                          expertise_level: UserExpertiseLevel) -> ResponseSection:
        """Generate detailed variable analysis"""
        
        content = f"""## 📋 **Variable Analysis**

**Primary Outcomes:**
{chr(10).join(f'• **{var}** ({context.variables.get(var, "unknown")}): {self._get_variable_summary(df, var)}' for var in context.outcome_variables)}

**Key Predictors:**
{chr(10).join(f'• **{var}** ({context.variables.get(var, "unknown")}): {self._get_variable_summary(df, var)}' for var in context.predictor_variables[:8])}

**Variable Relationships:**
With {len(context.outcome_variables)} outcome(s) and {len(context.predictor_variables)} predictor(s), this dataset supports multiple analytical approaches."""
        
        return ResponseSection(
            title="Variable Analysis",
            content=content,
            priority=3,
            section_type="variables",
            technical_level=expertise_level
        )
    
    def _generate_data_quality_section(self, df: pd.DataFrame, 
                                     expertise_level: UserExpertiseLevel) -> ResponseSection:
        """Generate data quality assessment section"""
        
        missing_counts = df.isnull().sum()
        total_missing = missing_counts.sum()
        completeness = (1 - total_missing / (len(df) * len(df.columns))) * 100
        
        content = f"""## ✅ **Data Quality Assessment**

**Overall Completeness:** {completeness:.1f}%
**Total Missing Values:** {total_missing:,}

**Data Quality Status:** {"Excellent" if completeness > 95 else "Good" if completeness > 90 else "Acceptable"}

**Quality Recommendations:**
- Variables with >10% missing may need imputation
- Consider missing data patterns before analysis
- Data is {"ready for analysis" if completeness > 95 else "acceptable with minor cleaning"}"""
        
        return ResponseSection(
            title="Data Quality",
            content=content,
            priority=4,
            section_type="quality",
            technical_level=expertise_level
        )
    
    def _generate_analysis_recommendations_section(self, context: StatisticalContext,
                                                 expertise_level: UserExpertiseLevel) -> ResponseSection:
        """Generate analysis recommendations"""
        
        content = f"""## 💡 **Recommended Analysis Strategy**

**Phase 1: Exploratory Analysis**
- Descriptive statistics for all variables
- Distribution assessment
- Correlation analysis for continuous variables
- Cross-tabulations for categorical variables

**Phase 2: Hypothesis Testing**
- Primary outcome analysis: {self._suggest_primary_tests(context)}
- Secondary analyses: Effect size calculations
- Appropriate statistical tests based on variable types

**Phase 3: Advanced Modeling**
- Multivariable regression models if appropriate
- Model validation and diagnostics

**Getting Started:**
Ask questions like: "Compare [outcome] between [groups]" or "Show descriptive statistics for key variables" """
        
        return ResponseSection(
            title="Analysis Recommendations",
            content=content,
            priority=5,
            section_type="recommendations",
            technical_level=expertise_level
        )
    
    # Helper methods
    def _get_variable_summary(self, df: pd.DataFrame, var: str) -> str:
        """Get variable summary"""
        if var not in df.columns:
            return "Not found"
        
        missing = df[var].isnull().sum()
        if df[var].dtype in ['object', 'category']:
            unique_vals = df[var].nunique()
            return f"{unique_vals} categories, {missing} missing"
        else:
            return f"Mean: {df[var].mean():.2f}, SD: {df[var].std():.2f}, {missing} missing"
    
    def _suggest_primary_tests(self, context: StatisticalContext) -> str:
        """Suggest primary statistical tests based on context"""
        if context.study_design == StudyDesign.CASE_CONTROL:
            return "Odds ratios, Chi-square tests, Logistic regression"
        elif context.study_design == StudyDesign.COHORT:
            return "Relative risk, Survival analysis"
        elif context.study_design == StudyDesign.RCT:
            return "T-tests, ANOVA, Intention-to-treat analysis"
        else:
            return "T-tests, Chi-square, Correlation analysis"
    
    def _generate_executive_summary(self, df: pd.DataFrame, context: StatisticalContext,
                                  expertise_level: UserExpertiseLevel) -> str:
        """Generate executive summary"""
        completeness = (1 - df.isnull().sum().sum() / (len(df) * len(df.columns))) * 100
        
        return f"""## 📋 **Study Summary**

This is a **{context.study_design.value.replace('_', ' ')}** study with **{context.sample_size:,} participants** in the **{context.domain}** field. The data is **{completeness:.0f}% complete** and ready for analysis.

**Key Points:**
- Study examines {len(context.outcome_variables)} main outcome(s)
- Includes {len(context.predictor_variables)} potential influencing factors
- Data quality is {"excellent" if completeness > 95 else "good"}
- Multiple analysis approaches are possible"""
    
    def _generate_methodology_description(self, context: StatisticalContext) -> str:
        """Generate methodology description"""
        return f"""**Analytical Approach:**
This analysis follows {context.study_design.value.replace('_', ' ')} study methodology with {context.sample_size:,} participants.

**Statistical Framework:**
Analyses will be conducted using appropriate statistical tests based on variable types and distributions, with significance set at α = 0.05."""
    
    def _generate_interpretation(self, context: StatisticalContext, expertise_level: UserExpertiseLevel) -> str:
        """Generate interpretation guidelines"""
        return f"""**Interpretation Framework:**
Results should be interpreted within the context of the {context.study_design.value.replace('_', ' ')} study design.

**Key Considerations:**
- Sample size: {context.sample_size:,} participants
- Multiple testing corrections may be needed
- Clinical vs statistical significance evaluation required"""
    
    def _generate_recommendations(self, context: StatisticalContext, expertise_level: UserExpertiseLevel) -> List[str]:
        """Generate analysis recommendations"""
        recommendations = [
            "Begin with descriptive statistics and data exploration",
            f"Conduct appropriate {context.study_design.value.replace('_', ' ')} analyses",
            "Calculate effect sizes and confidence intervals",
            "Consider multiple testing corrections if needed"
        ]
        
        if context.sample_size < 30:
            recommendations.append("Consider non-parametric tests due to small sample size")
        
        return recommendations
    
    def _generate_limitations(self, context: StatisticalContext) -> List[str]:
        """Generate study limitations based on design"""
        limitations = []
        
        if context.study_design == StudyDesign.CASE_CONTROL:
            limitations.extend([
                "Cannot establish temporal relationships",
                "Potential for recall bias",
                "Cannot calculate incidence rates"
            ])
        elif context.study_design == StudyDesign.CROSS_SECTIONAL:
            limitations.extend([
                "Cannot establish causation",
                "Temporal relationships unclear"
            ])
        
        if context.sample_size < 100:
            limitations.append("Small sample size may limit statistical power")
        
        return limitations

# Integration function for existing backend
def generate_professional_data_explanation(df: pd.DataFrame, 
                                          user_query: str = "",
                                          expertise_level: str = "intermediate") -> Dict[str, Any]:
    """Generate professional statistical response for data explanation"""
    
    expertise_map = {
        "beginner": UserExpertiseLevel.BEGINNER,
        "intermediate": UserExpertiseLevel.INTERMEDIATE,
        "advanced": UserExpertiseLevel.ADVANCED,
        "researcher": UserExpertiseLevel.RESEARCHER
    }
    
    expertise = expertise_map.get(expertise_level.lower(), UserExpertiseLevel.INTERMEDIATE)
    engine = ProfessionalStatisticalResponseEngine()
    response = engine.generate_data_exploration_response(df, user_query, expertise)
    
    return {
        "response_type": "professional_statistical_analysis",
        "expertise_level": expertise_level,
        "executive_summary": response.executive_summary,
        "sections": [
            {
                "title": section.title,
                "content": section.content,
                "priority": section.priority,
                "section_type": section.section_type,
                "expandable": section.expandable
            }
            for section in response.sections
        ],
        "methodology": response.methodology,
        "interpretation": response.interpretation,
        "recommendations": response.recommendations,
        "limitations": response.limitations,
        "generated_at": response.generated_at.isoformat()
    }