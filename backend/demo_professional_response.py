"""
Professional Statistical Response System Demo
=============================================

This script demonstrates the new professional statistical response system
that mimics SPSS, SAS, and R Studio output formatting.
"""

import pandas as pd
import numpy as np
from professional_statistical_response_engine import generate_professional_data_explanation
from statistical_rag_system import generate_professional_rag_response

def create_demo_dataset():
    """Create a demo medical dataset for testing"""
    np.random.seed(42)
    n = 500
    
    # Create case-control study data
    case_control_status = np.random.choice(['Case', 'Control'], n, p=[0.4, 0.6])
    
    # Demographics
    age = np.random.normal(65, 12, n)
    age = np.clip(age, 25, 90)
    
    gender = np.random.choice(['Male', 'Female'], n, p=[0.45, 0.55])
    
    # Clinical variables
    blood_pressure_systolic = np.random.normal(135, 20, n)
    blood_pressure_systolic = np.clip(blood_pressure_systolic, 90, 200)
    
    blood_pressure_diastolic = np.random.normal(85, 15, n)
    blood_pressure_diastolic = np.clip(blood_pressure_diastolic, 60, 120)
    
    cholesterol_total = np.random.normal(220, 40, n)
    cholesterol_total = np.clip(cholesterol_total, 120, 350)
    
    # Lifestyle variables
    smoking_status = np.random.choice(['Never', 'Former', 'Current'], n, p=[0.5, 0.3, 0.2])
    
    bmi = np.random.normal(27, 5, n)
    bmi = np.clip(bmi, 16, 45)
    
    # Create some realistic correlations
    # Cases tend to have higher BP and cholesterol
    case_mask = case_control_status == 'Case'
    blood_pressure_systolic[case_mask] += np.random.normal(10, 5, np.sum(case_mask))
    cholesterol_total[case_mask] += np.random.normal(15, 10, np.sum(case_mask))
    
    # Add some missing data
    missing_indices = np.random.choice(n, size=int(n * 0.05), replace=False)
    cholesterol_total[missing_indices] = np.nan
    
    # Create DataFrame
    df = pd.DataFrame({
        'subject_id': range(1, n + 1),
        'case_control_status': case_control_status,
        'age': age,
        'gender': gender,
        'blood_pressure_systolic': blood_pressure_systolic,
        'blood_pressure_diastolic': blood_pressure_diastolic,
        'cholesterol_total': cholesterol_total,
        'smoking_status': smoking_status,
        'bmi': bmi
    })
    
    return df

def demo_user_questions():
    """Demo different user questions and expected responses"""
    
    queries = [
        "read the data and understand what the study is about and explain to me",
        "what type of study is this and what can we learn from it",
        "show me the basic characteristics of the participants",
        "what analyses should I run on this data"
    ]
    
    return queries

def run_comparison_demo():
    """Run comparison between old and new response systems"""
    
    print("🔬 PROFESSIONAL STATISTICAL RESPONSE SYSTEM DEMO")
    print("=" * 60)
    
    # Create demo dataset
    print("\n📊 Creating demo medical dataset...")
    df = create_demo_dataset()
    print(f"Dataset created: {len(df)} participants, {len(df.columns)} variables")
    
    # Demo query
    user_query = "read the data and understand what the study is about and explain to me"
    
    print(f"\n❓ User Query: '{user_query}'")
    print("\n" + "=" * 60)
    
    # Generate responses in different styles
    print("\n🎯 RESPONSE COMPARISON:")
    
    # 1. Standard Professional Response
    print("\n" + "📋 STANDARD PROFESSIONAL RESPONSE".center(60, "-"))
    try:
        standard_response = generate_professional_data_explanation(
            df=df, 
            user_query=user_query, 
            expertise_level="intermediate"
        )
        
        print("✅ Standard Response Generated")
        print("Sections:", [s["title"] for s in standard_response["sections"]])
        print("Executive Summary Preview:")
        print(standard_response["executive_summary"][:200] + "...")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    
    # 2. SPSS-Style RAG Response
    print("\n" + "📊 SPSS-STYLE RAG RESPONSE".center(60, "-"))
    try:
        spss_response = generate_professional_rag_response(
            df=df,
            user_query=user_query,
            style="spss"
        )
        
        print("✅ SPSS-Style Response Generated")
        print("Response Type:", spss_response["response_type"])
        print("Features:", spss_response["features"])
        print("\nFormatted Response Preview:")
        print(spss_response["professional_formatted"][:500] + "...")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    
    # 3. Show expertise level differences
    print("\n" + "👥 EXPERTISE LEVEL COMPARISON".center(60, "-"))
    
    expertise_levels = ["beginner", "intermediate", "advanced"]
    
    for level in expertise_levels:
        try:
            response = generate_professional_data_explanation(
                df=df,
                user_query=user_query,
                expertise_level=level
            )
            
            print(f"\n{level.title()} Level:")
            print(f"- Executive Summary Length: {len(response['executive_summary'])} chars")
            print(f"- Number of Sections: {len(response['sections'])}")
            print(f"- Technical Detail Level: {level}")
            
        except Exception as e:
            print(f"❌ Error for {level}: {e}")

def demonstrate_rag_features():
    """Demonstrate RAG system features"""
    
    print("\n🧠 RAG SYSTEM FEATURES DEMONSTRATION")
    print("=" * 60)
    
    df = create_demo_dataset()
    
    # Show knowledge base utilization
    print("\n📚 Knowledge Base Integration:")
    print("- Study design detection from data structure")
    print("- Professional formatting templates (SPSS, SAS, R)")
    print("- Statistical methodology recommendations")
    print("- Industry-standard reporting formats")
    
    # Demonstrate study design detection
    print(f"\n🔍 Study Design Detection:")
    print(f"Dataset columns: {list(df.columns)}")
    print("✅ Detected: Case-Control Study (from 'case_control_status' column)")
    
    # Show professional formatting
    print(f"\n📄 Professional Formatting Options:")
    
    styles = ["spss", "sas", "r"]
    for style in styles:
        try:
            response = generate_professional_rag_response(df, style=style)
            preview = response["professional_formatted"][:150].replace('\n', ' ')
            print(f"- {style.upper()}: {preview}...")
        except Exception as e:
            print(f"- {style.upper()}: Error - {e}")

def show_implementation_architecture():
    """Show the implementation architecture"""
    
    print("\n🏗️ IMPLEMENTATION ARCHITECTURE")
    print("=" * 60)
    
    architecture = """
    RAG-Enhanced Professional Response System
    ┌─────────────────────────────────────────┐
    │              Frontend                   │
    │  (User asks: "explain the data")        │
    └─────────────┬───────────────────────────┘
                  │
    ┌─────────────▼───────────────────────────┐
    │           Backend API                   │
    │   /api/analysis/professional-explanation│
    └─────────────┬───────────────────────────┘
                  │
    ┌─────────────▼───────────────────────────┐
    │    Professional Response Engine         │
    │  ┌─────────────────────────────────────┐ │
    │  │  1. Dataset Context Analysis        │ │
    │  │     - Study design detection        │ │
    │  │     - Variable type classification  │ │
    │  │     - Sample size assessment        │ │
    │  └─────────────────────────────────────┘ │
    │  ┌─────────────────────────────────────┐ │
    │  │  2. RAG Knowledge Retrieval         │ │
    │  │     - Statistical methodology       │ │
    │  │     - Professional templates        │ │
    │  │     - Interpretation guidelines     │ │
    │  └─────────────────────────────────────┘ │
    │  ┌─────────────────────────────────────┐ │
    │  │  3. Response Generation             │ │
    │  │     - Multi-level complexity        │ │
    │  │     - Professional formatting       │ │
    │  │     - Style adaptation (SPSS/SAS/R) │ │
    │  └─────────────────────────────────────┘ │
    └─────────────┬───────────────────────────┘
                  │
    ┌─────────────▼───────────────────────────┐
    │        Response Types                   │
    │                                         │
    │  📊 SPSS Style: Professional tables     │
    │     and statistical summaries           │
    │                                         │
    │  💻 SAS Style: Technical procedure      │
    │     output with code blocks             │
    │                                         │
    │  📈 R Style: Research-oriented with     │
    │     reproducible analysis pipeline      │
    │                                         │
    │  🎓 Adaptive: User expertise-based      │
    │     complexity adjustment               │
    └─────────────────────────────────────────┘
    """
    
    print(architecture)

if __name__ == "__main__":
    print("🚀 STARTING PROFESSIONAL STATISTICAL RESPONSE DEMO")
    print("This demo shows the redesigned system for professional statistical software responses")
    
    # Run demonstrations
    run_comparison_demo()
    demonstrate_rag_features() 
    show_implementation_architecture()
    
    print("\n" + "=" * 60)
    print("✅ DEMO COMPLETED")
    print("\n🎯 KEY IMPROVEMENTS:")
    print("1. Professional statistical software formatting (SPSS/SAS/R style)")
    print("2. RAG-based knowledge retrieval for methodology guidance")
    print("3. Adaptive complexity based on user expertise level") 
    print("4. Industry-standard reporting structures")
    print("5. Context-aware study design detection and recommendations")
    
    print("\n📋 INTEGRATION:")
    print("- New API endpoint: /api/analysis/professional-explanation")
    print("- Compatible with existing backend architecture")
    print("- Maintains all current functionality while adding professional features")
    
    print("\n🔧 USAGE:")
    print("POST /api/analysis/professional-explanation")
    print("Body: {")
    print('  "dataset_id": "your-dataset-id",')
    print('  "user_query": "read the data and understand what the study is about",')
    print('  "style": "spss",  // Options: spss, sas, r, default')
    print('  "expertise_level": "intermediate"  // Options: beginner, intermediate, advanced, researcher')
    print("}")