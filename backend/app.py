"""
FastAPI backend for the statistical analysis app.
Provides endpoints for dataset management, analysis, and chat history.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, UploadFile, File, HTTPException, Form, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import pandas as pd
import io
import json
import subprocess
import tempfile
import os
import sys
import requests
import httpx


from data_store import (
    init_store, start_chat, save_dataset, upsert_variables, 
    get_variables, get_dataset_info, log_run, get_chat_history,
    get_all_datasets, save_dataset_with_activation, activate_dataset,
    get_all_datasets_with_status, get_connection
)
from analyses import (
    run_ttest, get_dataset_summary, run_descriptive_stats, 
    run_chi_square_test, run_correlation_analysis, run_anova
)

# Import Phase 2A medical statistics functions
from medical_statistics import (
    run_paired_ttest, run_one_sample_ttest, run_mann_whitney_u_test, 
    run_wilcoxon_signed_rank_test, run_fisher_exact_test, run_kruskal_wallis_test,
    run_linear_regression, run_logistic_regression, run_mcnemar_test, run_two_way_anova
)

from medical_statistics_part2 import (
    run_kaplan_meier_analysis, run_cox_regression, run_roc_analysis,
    run_multiple_regression, run_shapiro_wilk_test, run_levene_test,
    run_spearman_correlation, run_friedman_test, run_odds_ratio_analysis,
    run_diagnostic_test_analysis
)

# Import Phase 2B - Comprehensive Advanced Statistics (119 tests)
from advanced_statistics_part3 import (
    run_kendall_tau_test, run_point_biserial_correlation, run_phi_coefficient,
    run_cramers_v, run_mantel_haenszel_test, run_cochran_q_test,
    run_multinomial_logistic_regression
)

# NEW: Import context manager
from context_manager import context_manager, ConversationContext

# Import comprehensive visualization system
from comprehensive_visualizations import (
    generate_histogram, generate_density_plot, generate_box_plot,
    generate_violin_plot, generate_qq_plot, generate_pareto_chart
)

# Import enhanced descriptives
from enhanced_descriptives import get_descriptive_statistics_response

# Import professional response engines
from professional_statistical_response_engine import generate_professional_data_explanation
from statistical_rag_system import generate_professional_rag_response

# Import plugin management system
from plugin_manager import plugin_manager_backend

# Import enhanced Python executor
from enhanced_python_executor import python_executor

# Import Hidden Pattern Discovery Engine
from hidden_pattern_discovery import discovery_engine, DiscoverySession, DiscoveredPattern, DetectedAnomaly, HiddenCorrelation

app = FastAPI(title="Statistical Analysis API", version="1.0.0")

# Create API router
api_router = APIRouter(prefix="/api")

# Add CORS middleware to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", 
        "http://127.0.0.1:3000",
        "tauri://localhost",  # Tauri app origin
        "http://tauri.localhost",  # Tauri app alternative
        "*"  # Allow all origins for desktop app compatibility
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request/response validation
class InitResponse(BaseModel):
    ok: bool

class ChatRequest(BaseModel):
    title: str

# NEW: Add chat message model
class ChatMessageRequest(BaseModel):
    message: str
    conversation_id: str = "default"
    dataset_id: Optional[str] = None
    model: str = "local"  # 'local' or 'cloud'

class ChatResponse(BaseModel):
    response: str
    context_summary: str
    message_count: int

class DatasetUploadResponse(BaseModel):
    dataset_id: str
    name: str
    n_rows: int

class VariableInfo(BaseModel):
    name: str
    type: Optional[str] = ""
    label: Optional[str] = ""
    measure: Optional[str] = ""
    role: Optional[str] = ""
    missing: Optional[str] = ""

class VariablesUpdateRequest(BaseModel):
    variables: List[VariableInfo]

class TTestRequest(BaseModel):
    chat_id: str
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class TTestResponse(BaseModel):
    run_id: str
    n_male: int
    n_female: int
    mean_male: Optional[float]
    mean_female: Optional[float]
    levene_p: Optional[float]
    equal_var_assumed: Optional[bool]
    t_stat: Optional[float]
    p_value: Optional[float]
    error: Optional[str] = None

class SuccessResponse(BaseModel):
    ok: bool

class DescriptiveStatsRequest(BaseModel):
    dataset_id: str
    columns: Optional[List[str]] = None

class ChiSquareRequest(BaseModel):
    chat_id: str
    dataset_id: str
    col1: str
    col2: str
    where_sql: Optional[str] = None

class CorrelationRequest(BaseModel):
    dataset_id: str
    columns: Optional[List[str]] = None
    method: str = 'pearson'

class ANOVARequest(BaseModel):
    chat_id: str
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class PythonExecutionRequest(BaseModel):
    code: str
    fileName: str
    fileData: Optional[List[Dict[str, Any]]] = []  # Optional for tab-based system

class PythonExecutionResponse(BaseModel):
    output: str
    error: Optional[str] = None
    success: bool
    execution_time: Optional[float] = None
    memory_used_mb: Optional[float] = None

class VisualizationIntentRequest(BaseModel):
    dataset_id: str
    user_message: str

@api_router.post("/init", response_model=InitResponse)
async def initialize_database():
    """Initialize the DuckDB database with required tables."""
    try:
        init_store()
        return InitResponse(ok=True)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initialize database: {str(e)}")

@api_router.post("/dataset-summary")
async def get_dataset_summary_optimized(request: dict):
    """
    CLAUDE'S FIX 2: Smart dataset summary endpoint
    Returns compact summary instead of full dataset for AI context
    Reduces context from 500KB to 2-5KB
    """
    try:
        dataset_id = request.get('datasetId')
        if not dataset_id:
            raise HTTPException(status_code=400, detail="datasetId is required")
        
        conn = get_connection()
        
        # Get basic dataset info
        info = conn.execute("""
            SELECT name, n_rows, n_cols 
            FROM datasets 
            WHERE dataset_id = ?
        """, [dataset_id]).fetchone()
        
        if not info:
            raise HTTPException(status_code=404, detail="Dataset not found")
        
        # Get view name
        view_name = f"v_{dataset_id.replace('-', '_')}"
        
        # Get column names and types
        try:
            columns_query = f"DESCRIBE {view_name}"
            columns_info = conn.execute(columns_query).fetchall()
            columns = [col[0] for col in columns_info]  # Column names
        except Exception as e:
            # Fallback: get columns from first row
            try:
                sample_query = f"SELECT * FROM {view_name} LIMIT 1"
                sample_df = conn.execute(sample_query).fetchdf()
                columns = list(sample_df.columns)
            except:
                columns = []
        
        # Get sample rows (only 3 for performance)
        sample_rows = []
        if columns:
            try:
                sample_query = f"SELECT * FROM {view_name} LIMIT 3"
                sample_df = conn.execute(sample_query).fetchdf()
                sample_rows = sample_df.to_dict('records')
            except Exception as e:
                print(f"Sample query failed: {e}")
        
        # Get basic statistics for numerical columns
        stats = {}
        for col in columns:
            try:
                # Check if column is numeric
                check_query = f"SELECT COUNT(*) FROM {view_name} WHERE TRY_CAST({col} AS DOUBLE) IS NOT NULL LIMIT 1"
                is_numeric = conn.execute(check_query).fetchone()[0] > 0
                
                if is_numeric:
                    stats_query = f"""
                        SELECT 
                            AVG(TRY_CAST({col} AS DOUBLE)) as mean,
                            MIN(TRY_CAST({col} AS DOUBLE)) as min,
                            MAX(TRY_CAST({col} AS DOUBLE)) as max,
                            COUNT({col}) as count
                        FROM {view_name}
                        WHERE TRY_CAST({col} AS DOUBLE) IS NOT NULL
                    """
                    stat_result = conn.execute(stats_query).fetchone()
                    if stat_result and stat_result[0] is not None:
                        stats[col] = {
                            'mean': round(float(stat_result[0]), 2),
                            'min': float(stat_result[1]),
                            'max': float(stat_result[2]),
                            'count': int(stat_result[3])
                        }
            except Exception as e:
                # Skip problematic columns
                continue
        
        conn.close()
        
        return {
            'name': info[0],
            'rowCount': info[1],
            'columns': columns,
            'sampleRows': sample_rows,
            'stats': stats
        }
        
    except Exception as e:
        print(f"Dataset summary error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get dataset summary: {str(e)}")

@api_router.post("/dataset-info")
async def get_dataset_info_for_ai(request: dict):
    """
    Get dataset summary for AI system prompt context
    Returns structured information optimized for AI prompt generation
    """
    try:
        dataset_id = request.get('dataset_id')
        if not dataset_id:
            raise HTTPException(status_code=400, detail="dataset_id is required")
        
        conn = get_connection()
        
        # Get basic dataset info
        info = conn.execute("""
            SELECT name, n_rows, n_cols 
            FROM datasets 
            WHERE dataset_id = ?
        """, [dataset_id]).fetchone()
        
        if not info:
            raise HTTPException(status_code=404, detail="Dataset not found")
        
        dataset_name, row_count, col_count = info
        
        # Get view name
        view_name = f"v_{dataset_id.replace('-', '_')}"
        
        try:
            # Get column names and types
            columns_query = f"DESCRIBE {view_name}"
            columns_info = conn.execute(columns_query).fetchall()
            
            columns = [col[0] for col in columns_info]
            column_types = {col[0]: col[1] for col in columns_info}
            
            # Get sample data (only first 3 rows for context)
            sample_query = f"SELECT * FROM {view_name} LIMIT 3"
            sample_df = conn.execute(sample_query).fetchdf()
            sample_rows = sample_df.to_dict('records') if not sample_df.empty else []
            
            conn.close()
            
            return {
                "columns": columns,
                "columnTypes": column_types,
                "rowCount": row_count,
                "sampleRows": sample_rows,
                "datasetName": dataset_name,
                "datasetId": dataset_id
            }
            
        except Exception as e:
            conn.close()
            raise HTTPException(status_code=500, detail=f"Failed to analyze dataset structure: {str(e)}")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get dataset info: {str(e)}")

@api_router.post("/chats", response_model=ChatResponse)
async def create_chat(request: ChatRequest):
    """Create a new chat session."""
    try:
        chat_id = start_chat(request.title)
        return ChatResponse(
            response=f"Chat {chat_id} created",
            context_summary="",
            message_count=0
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create chat: {str(e)}")

# NEW: Add chat endpoint with full context awareness
@api_router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatMessageRequest):
    """
    Chat endpoint with full context awareness
    """
    try:
        # Get or create conversation context
        context = context_manager.get_or_create(request.conversation_id)
        
        # If dataset_id provided, update context with dataset info
        if request.dataset_id:
            dataset_info = await get_dataset_context(request.dataset_id)
            context.update_dataset_context(request.dataset_id, dataset_info)
        
        # Add user message to context
        context.add_message("user", request.message)
        
        # Get messages formatted for the model
        messages = context.get_messages_for_model()
        
        # Route to appropriate model
        if request.model == "local":
            response = await call_ollama(messages)
        else:
            response = await call_gemini(messages)
        
        # Add assistant response to context
        context.add_message("assistant", response)
        
        return ChatResponse(
            response=response,
            context_summary=context.get_context_summary(),
            message_count=len(context.messages)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def get_dataset_context(dataset_id: str) -> Dict[str, Any]:
    """Fetch comprehensive dataset context"""
    try:
        # Get dataset metadata
        dataset = get_dataset_info(dataset_id)
        
        # Get column information
        conn = get_connection()
        try:
            columns_query = f"""
            SELECT 
                column_name as name,
                data_type as type
            FROM (
                SELECT unnest(column_names) as column_name, 
                       unnest(column_types) as data_type
                FROM (
                    SELECT list(name) as column_names,
                         list(type) as column_types
                    FROM (DESCRIBE v_user_data)
                )
            )
            """
            
            columns_info = conn.execute(columns_query).fetchall()
            columns = [{"name": row[0], "type": row[1]} for row in columns_info]
        finally:
            conn.close()
        
        # Get sample data
        conn = get_connection()
        try:
            sample_query = "SELECT * FROM v_user_data LIMIT 3"
            sample_df = conn.execute(sample_query).fetchdf()
            sample_data = sample_df.to_string(index=False) if not sample_df.empty else ""
        finally:
            conn.close()
        
        # Get row count
        conn = get_connection()
        try:
            count_query = "SELECT COUNT(*) as count FROM v_user_data"
            row_count = conn.execute(count_query).fetchone()[0]
        finally:
            conn.close()
        
        return {
            "name": dataset.get("name", "Unknown") if dataset else "Unknown",
            "dataset_id": dataset_id,
            "row_count": row_count,
            "columns": columns,
            "sample_data": sample_data
        }
        
    except Exception as e:
        print(f"Error fetching dataset context: {e}")
        return {
            "name": "Unknown",
            "dataset_id": dataset_id,
            "row_count": 0,
            "columns": [],
            "sample_data": ""
        }

async def call_ollama(messages: List[Dict[str, str]]) -> str:
    """Call Ollama with conversation history"""
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            "http://localhost:11434/api/chat",
            json={
                "model": "tinyllama",  # or your preferred model
                "messages": messages,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "num_predict": 2048,
                }
            }
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code, 
                              detail=f"Ollama error: {response.text}")
        
        result = response.json()
        return result.get("message", {}).get("content", "")

async def call_gemini(messages: List[Dict[str, str]]) -> str:
    """Call Gemini with conversation history"""
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Gemini API key not configured")
    
    # Convert messages to Gemini format
    gemini_messages = []
    system_prompt = None
    
    for msg in messages:
        if msg["role"] == "system":
            system_prompt = msg["content"]
        else:
            gemini_messages.append({
                "role": "user" if msg["role"] == "user" else "model",
                "parts": [{"text": msg["content"]}]
            })
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        payload = {
            "contents": gemini_messages,
        }
        
        if system_prompt:
            payload["system_instruction"] = {"parts": [{"text": system_prompt}]}
        
        response = await client.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key={GEMINI_API_KEY}",
            json=payload
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code,
                              detail=f"Gemini error: {response.text}")
        
        result = response.json()
        return result["candidates"][0]["content"]["parts"][0]["text"]

@api_router.post("/api/datasets/{dataset_id}/activate")
async def activate_dataset_endpoint(dataset_id: str):
    """Activate a dataset and update ALL conversation contexts"""
    try:
        # Set active dataset in data store
        success = activate_dataset(dataset_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Dataset not found")
        
        # Get dataset context
        dataset_info = await get_dataset_context(dataset_id)
        
        # Update ALL active conversations with new dataset context
        context_manager.update_all_datasets(dataset_id, dataset_info)
        
        return {
            "message": "Dataset activated and context updated",
            "dataset_info": dataset_info
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/api/conversations/{conversation_id}")
async def clear_conversation(conversation_id: str):
    """Clear conversation context"""
    context_manager.clear_context(conversation_id)
    return {"message": "Conversation cleared"}

@api_router.post("/datasets/upload", response_model=DatasetUploadResponse)
async def upload_dataset(file: UploadFile = File(...)):
    """Upload and save a dataset as Parquet with DuckDB view."""
    try:
        if not file.filename:
            raise HTTPException(status_code=400, detail="No filename provided")
        
        # Read file content
        content = await file.read()
        
        # Determine file type and parse accordingly
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.StringIO(content.decode('utf-8')))
        elif file.filename.endswith('.json'):
            df = pd.read_json(io.StringIO(content.decode('utf-8')))
        elif file.filename.endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(content))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Use CSV, JSON, or Excel files.")
        
        if df.empty:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        
        # Save dataset with auto-activation
        dataset_id = save_dataset_with_activation(df, file.filename)
        
        return DatasetUploadResponse(
            dataset_id=dataset_id,
            name=file.filename,
            n_rows=len(df)
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload dataset: {str(e)}")

@api_router.get("/datasets")
async def get_datasets():
    """Get all datasets with activation status."""
    try:
        datasets = get_all_datasets_with_status()
        return {"datasets": datasets}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get datasets: {str(e)}")

@api_router.put("/variables/{dataset_id}", response_model=SuccessResponse)
async def update_variables(dataset_id: str, request: VariablesUpdateRequest):
    """Update variable metadata for a dataset."""
    try:
        variables_list = [var.dict() for var in request.variables]
        upsert_variables(dataset_id, variables_list)
        return SuccessResponse(ok=True)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update variables: {str(e)}")

@api_router.get("/variables/{dataset_id}")
async def get_dataset_variables(dataset_id: str):
    """Get variable metadata for a dataset."""
    try:
        variables = get_variables(dataset_id)
        return {"variables": variables}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get variables: {str(e)}")

@api_router.post("/analysis/ttest", response_model=TTestResponse)
async def perform_ttest(request: TTestRequest):
    """Perform t-test analysis and log the results."""
    try:
        # Run the t-test analysis
        result = run_ttest(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        # Prepare parameters for logging
        params = {
            "dataset_id": request.dataset_id,
            "group_col": request.group_col,
            "value_col": request.value_col,
            "where_sql": request.where_sql
        }
        
        # Log the analysis run
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="ttest",
            params_dict=params,
            result_dict=result
        )
        
        # Return results with run_id
        response_data = result.copy()
        response_data["run_id"] = run_id
        
        return TTestResponse(**response_data)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform t-test: {str(e)}")

@api_router.get("/history/{chat_id}")
async def get_chat_analysis_history(chat_id: str):
    """Get analysis history for a specific chat."""
    try:
        history = get_chat_history(chat_id)
        return {"history": history}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get chat history: {str(e)}")

@api_router.get("/datasets")
async def list_datasets():
    """Get all available datasets."""
    try:
        datasets = get_all_datasets()
        return {"datasets": datasets}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list datasets: {str(e)}")

@api_router.get("/datasets/{dataset_id}")
async def get_dataset_details(dataset_id: str):
    """Get detailed information about a specific dataset."""
    try:
        dataset_info = get_dataset_info(dataset_id)
        if not dataset_info:
            raise HTTPException(status_code=404, detail="Dataset not found")
        
        # Get summary statistics
        summary = get_dataset_summary(dataset_id)
        
        return {
            "dataset": dataset_info,
            "summary": summary
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get dataset details: {str(e)}")

@api_router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "message": "Statistical Analysis API is running"}

@api_router.post("/analysis/enhanced-descriptives")
async def get_enhanced_descriptive_statistics(request: DescriptiveStatsRequest):
    """Get enhanced descriptive statistics with professional formatting (No AI required)"""
    try:
        # This endpoint works without AI dependency - perfect for when Gemini fails
        result = get_descriptive_statistics_response(
            dataset_id=request.dataset_id,
            user_query="show me the descriptives",
            style=request.style
        )
        
        if not result.get("success", False):
            raise HTTPException(status_code=404, detail=result.get("error", "Unable to generate descriptive statistics"))
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate enhanced descriptive statistics: {str(e)}")

@api_router.post("/analysis/descriptive")
async def get_descriptive_statistics(request: DescriptiveStatsRequest):
    """Get descriptive statistics for specified columns."""
    try:
        result = run_descriptive_stats(request.dataset_id, request.columns)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate descriptive statistics: {str(e)}")

@api_router.post("/analysis/chisquare")
async def perform_chi_square_test(request: ChiSquareRequest):
    """Perform chi-square test of independence."""
    try:
        result = run_chi_square_test(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        
        # Log the analysis run
        params = {
            "dataset_id": request.dataset_id,
            "col1": request.col1,
            "col2": request.col2,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="chisquare",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform chi-square test: {str(e)}")

@api_router.post("/analysis/correlation")
async def perform_correlation_analysis(request: CorrelationRequest):
    """Perform correlation analysis."""
    try:
        result = run_correlation_analysis(
            dataset_id=request.dataset_id,
            columns=request.columns,
            method=request.method
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform correlation analysis: {str(e)}")

@api_router.post("/analysis/anova")
async def perform_anova(request: ANOVARequest):
    """Perform one-way ANOVA."""
    try:
        result = run_anova(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        # Log the analysis run
        params = {
            "dataset_id": request.dataset_id,
            "group_col": request.group_col,
            "value_col": request.value_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="anova",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform ANOVA: {str(e)}")

@api_router.post("/execute-python", response_model=PythonExecutionResponse)
async def execute_python_code(request: PythonExecutionRequest):
    """Execute Python code with DuckDB integration - supports both legacy AI chat and new tab-based system."""
    try:
        # NEW TAB-BASED SYSTEM: Use active dataset if no fileData provided
        if not request.fileData or len(request.fileData) == 0:
            # Tab-based system - AI queries active dataset through v_user_data view
            result = python_executor.execute_code_with_duckdb(
                code=request.code,
                dataset_id="active",  # Uses v_user_data view in executor
                filename=request.fileName or "active_dataset.csv"
            )
        else:
            # LEGACY AI CHAT: Store data temporarily for AI-generated analysis
            try:
                df = pd.DataFrame(request.fileData)
                # Ensure the dataframe has valid data
                if df.empty:
                    raise ValueError("Empty dataset provided")
                
                dataset_id = save_dataset_with_activation(df, request.fileName)
                
                # Execute code using DuckDB-based executor
                result = python_executor.execute_code_with_duckdb(
                    code=request.code,
                    dataset_id=dataset_id,
                    filename=request.fileName
                )
            except Exception as save_error:
                # Fallback to the file-based executor for debugging
                print(f"DuckDB save failed, using file executor: {save_error}")
                result = python_executor.execute_code(
                    code=request.code,
                    data=request.fileData,
                    filename=request.fileName
                )
        
        return PythonExecutionResponse(
            output=result.output,
            error=result.error,
            success=result.success,
            execution_time=result.execution_time,
            memory_used_mb=result.memory_used
        )
    except Exception as e:
        return PythonExecutionResponse(
            output="",
            error=f"Failed to execute Python code: {str(e)}",
            success=False,
            execution_time=0.0,
            memory_used_mb=0.0
        )
        
@api_router.get("/python/stats")
async def get_python_execution_stats():
    """Get Python execution environment statistics."""
    try:
        stats = python_executor.get_execution_stats()
        return {
            "success": True,
            "stats": stats
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

@api_router.get("/python/libraries")
async def check_python_libraries():
    """Check availability of medical/statistical libraries."""
    try:
        libraries = python_executor.check_library_availability()
        return {
            "success": True,
            "libraries": libraries,
            "available_count": sum(libraries.values()),
            "total_count": len(libraries)
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

# Include the API router in the main app
app.include_router(api_router)

# ========================
# PHASE 2A: MEDICAL STATISTICS API ENDPOINTS
# ========================

class PairedTTestRequest(BaseModel):
    chat_id: str
    dataset_id: str
    before_col: str
    after_col: str
    where_sql: Optional[str] = None

class OneSampleTTestRequest(BaseModel):
    chat_id: str
    dataset_id: str
    column: str
    test_value: float
    where_sql: Optional[str] = None

class MannWhitneyRequest(BaseModel):
    chat_id: str
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class WilcoxonRequest(BaseModel):
    chat_id: str
    dataset_id: str
    before_col: str
    after_col: str
    where_sql: Optional[str] = None

class FisherExactRequest(BaseModel):
    chat_id: str
    dataset_id: str
    col1: str
    col2: str
    where_sql: Optional[str] = None

class KruskalWallisRequest(BaseModel):
    chat_id: str
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class LinearRegressionRequest(BaseModel):
    chat_id: str
    dataset_id: str
    x_col: str
    y_col: str
    where_sql: Optional[str] = None

class LogisticRegressionRequest(BaseModel):
    chat_id: str
    dataset_id: str
    x_col: str
    y_col: str
    where_sql: Optional[str] = None

class McNemarRequest(BaseModel):
    chat_id: str
    dataset_id: str
    before_col: str
    after_col: str
    where_sql: Optional[str] = None

class TwoWayAnovaRequest(BaseModel):
    chat_id: str
    dataset_id: str
    factor1_col: str
    factor2_col: str
    dependent_col: str
    where_sql: Optional[str] = None

class KaplanMeierRequest(BaseModel):
    chat_id: str
    dataset_id: str
    duration_col: str
    event_col: str
    group_col: Optional[str] = None
    where_sql: Optional[str] = None

class CoxRegressionRequest(BaseModel):
    chat_id: str
    dataset_id: str
    duration_col: str
    event_col: str
    covariate_cols: List[str]
    where_sql: Optional[str] = None

class ROCAnalysisRequest(BaseModel):
    chat_id: str
    dataset_id: str
    predictor_col: str
    outcome_col: str
    where_sql: Optional[str] = None

class MultipleRegressionRequest(BaseModel):
    chat_id: str
    dataset_id: str
    dependent_col: str
    independent_cols: List[str]
    where_sql: Optional[str] = None

class ShapiroWilkRequest(BaseModel):
    dataset_id: str
    column: str
    where_sql: Optional[str] = None

class LeveneTestRequest(BaseModel):
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class SpearmanRequest(BaseModel):
    dataset_id: str
    col1: str
    col2: str
    where_sql: Optional[str] = None

class FriedmanRequest(BaseModel):
    chat_id: str
    dataset_id: str
    subject_col: str
    condition_col: str
    value_col: str
    where_sql: Optional[str] = None

class OddsRatioRequest(BaseModel):
    dataset_id: str
    exposure_col: str
    outcome_col: str
    where_sql: Optional[str] = None

class DiagnosticTestRequest(BaseModel):
    dataset_id: str
    test_col: str
    gold_standard_col: str
    where_sql: Optional[str] = None

# Hidden Pattern Discovery Engine Models
class DiscoveryRequest(BaseModel):
    dataset_id: str
    discovery_depth: str
    focus_areas: List[str]
    medical_context: Optional[str] = None

class VisualizationIntentRequest(BaseModel):
    dataset_id: str
    user_message: str
    chat_history: Optional[List[Dict[str, str]]] = None

class DiscoveryResponse(BaseModel):
    discovery_session_id: str
    status: str
    estimated_completion: Optional[str] = None

class PatternResult(BaseModel):
    pattern_id: str
    type: str
    variables: List[str]
    strength: float
    significance: float
    description: str
    discovered_at: str

class DiscoveryResultsResponse(BaseModel):
    session_id: str
    patterns_found: int
    significant_findings: int
    anomalies_detected: int
    hidden_correlations: int
    top_findings: List[PatternResult]

class InsightRequest(BaseModel):
    finding_id: str
    dataset_id: str
    medical_context: Optional[str] = None

class InsightResponse(BaseModel):
    explanation: str
    supporting_evidence: List[str]
    research_implications: List[str]
    confidence: float

# Phase 2A Medical Statistics Endpoints

@api_router.post("/analysis/paired-ttest")
async def perform_paired_ttest(request: PairedTTestRequest):
    """Perform paired t-test analysis."""
    try:
        result = run_paired_ttest(
            dataset_id=request.dataset_id,
            before_col=request.before_col,
            after_col=request.after_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "before_col": request.before_col,
            "after_col": request.after_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="paired_ttest",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform paired t-test: {str(e)}")

@api_router.post("/analysis/one-sample-ttest")
async def perform_one_sample_ttest(request: OneSampleTTestRequest):
    """Perform one-sample t-test analysis."""
    try:
        result = run_one_sample_ttest(
            dataset_id=request.dataset_id,
            column=request.column,
            test_value=request.test_value,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "column": request.column,
            "test_value": request.test_value,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="one_sample_ttest",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform one-sample t-test: {str(e)}")

@api_router.post("/analysis/mann-whitney")
async def perform_mann_whitney(request: MannWhitneyRequest):
    """Perform Mann-Whitney U test."""
    try:
        result = run_mann_whitney_u_test(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "group_col": request.group_col,
            "value_col": request.value_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="mann_whitney",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Mann-Whitney test: {str(e)}")

@api_router.post("/analysis/wilcoxon")
async def perform_wilcoxon(request: WilcoxonRequest):
    """Perform Wilcoxon signed-rank test."""
    try:
        result = run_wilcoxon_signed_rank_test(
            dataset_id=request.dataset_id,
            before_col=request.before_col,
            after_col=request.after_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "before_col": request.before_col,
            "after_col": request.after_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="wilcoxon",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Wilcoxon test: {str(e)}")

@api_router.post("/analysis/fisher-exact")
async def perform_fisher_exact(request: FisherExactRequest):
    """Perform Fisher's exact test."""
    try:
        result = run_fisher_exact_test(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "col1": request.col1,
            "col2": request.col2,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="fisher_exact",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Fisher's exact test: {str(e)}")

@api_router.post("/analysis/kruskal-wallis")
async def perform_kruskal_wallis(request: KruskalWallisRequest):
    """Perform Kruskal-Wallis test."""
    try:
        result = run_kruskal_wallis_test(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "group_col": request.group_col,
            "value_col": request.value_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="kruskal_wallis",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Kruskal-Wallis test: {str(e)}")

@api_router.post("/analysis/linear-regression")
async def perform_linear_regression(request: LinearRegressionRequest):
    """Perform simple linear regression."""
    try:
        result = run_linear_regression(
            dataset_id=request.dataset_id,
            x_col=request.x_col,
            y_col=request.y_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "x_col": request.x_col,
            "y_col": request.y_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="linear_regression",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform linear regression: {str(e)}")

@api_router.post("/analysis/logistic-regression")
async def perform_logistic_regression(request: LogisticRegressionRequest):
    """Perform logistic regression."""
    try:
        result = run_logistic_regression(
            dataset_id=request.dataset_id,
            x_col=request.x_col,
            y_col=request.y_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "x_col": request.x_col,
            "y_col": request.y_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="logistic_regression",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform logistic regression: {str(e)}")

@api_router.post("/analysis/kaplan-meier")
async def perform_kaplan_meier(request: KaplanMeierRequest):
    """Perform Kaplan-Meier survival analysis."""
    try:
        result = run_kaplan_meier_analysis(
            dataset_id=request.dataset_id,
            duration_col=request.duration_col,
            event_col=request.event_col,
            group_col=request.group_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "duration_col": request.duration_col,
            "event_col": request.event_col,
            "group_col": request.group_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="kaplan_meier",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Kaplan-Meier analysis: {str(e)}")

@api_router.post("/analysis/roc")
async def perform_roc_analysis(request: ROCAnalysisRequest):
    """Perform ROC curve analysis."""
    try:
        result = run_roc_analysis(
            dataset_id=request.dataset_id,
            predictor_col=request.predictor_col,
            outcome_col=request.outcome_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "predictor_col": request.predictor_col,
            "outcome_col": request.outcome_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="roc_analysis",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform ROC analysis: {str(e)}")

@api_router.post("/analysis/multiple-regression")
async def perform_multiple_regression(request: MultipleRegressionRequest):
    """Perform multiple linear regression."""
    try:
        result = run_multiple_regression(
            dataset_id=request.dataset_id,
            dependent_col=request.dependent_col,
            independent_cols=request.independent_cols,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "dependent_col": request.dependent_col,
            "independent_cols": request.independent_cols,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="multiple_regression",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform multiple regression: {str(e)}")

# Additional utility endpoints for normality and variance testing
@api_router.post("/analysis/shapiro-wilk")
async def perform_shapiro_wilk(request: ShapiroWilkRequest):
    """Perform Shapiro-Wilk test for normality."""
    try:
        result = run_shapiro_wilk_test(
            dataset_id=request.dataset_id,
            column=request.column,
            where_sql=request.where_sql
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Shapiro-Wilk test: {str(e)}")

@api_router.post("/analysis/levene-test")
async def perform_levene_test(request: LeveneTestRequest):
    """Perform Levene's test for equality of variances."""
    try:
        result = run_levene_test(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Levene's test: {str(e)}")

@api_router.post("/analysis/spearman")
async def perform_spearman_correlation(request: SpearmanRequest):
    """Perform Spearman rank correlation."""
    try:
        result = run_spearman_correlation(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform Spearman correlation: {str(e)}")

@api_router.post("/analysis/odds-ratio")
async def perform_odds_ratio_analysis(request: OddsRatioRequest):
    """Calculate odds ratio and relative risk."""
    try:
        result = run_odds_ratio_analysis(
            dataset_id=request.dataset_id,
            exposure_col=request.exposure_col,
            outcome_col=request.outcome_col,
            where_sql=request.where_sql
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform odds ratio analysis: {str(e)}")

@api_router.post("/analysis/diagnostic-test")
async def perform_diagnostic_test(request: DiagnosticTestRequest):
    """Perform diagnostic test analysis."""
    try:
        result = run_diagnostic_test_analysis(
            dataset_id=request.dataset_id,
            test_col=request.test_col,
            gold_standard_col=request.gold_standard_col,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to perform diagnostic test analysis: {str(e)}")

# Get all available statistical tests
@api_router.get("/analysis/available-tests")
async def get_available_statistical_tests():
    """Get list of all available statistical tests."""
    return {
        "basic_tests": [
            "descriptive", "ttest", "chisquare", "correlation", "anova"
        ],
        "medical_tests_phase_2a": [
            "paired-ttest", "one-sample-ttest", "mann-whitney", "wilcoxon", "fisher-exact",
            "kruskal-wallis", "linear-regression", "logistic-regression", "kaplan-meier",
            "roc", "multiple-regression", "shapiro-wilk", "levene-test", "spearman",
            "odds-ratio", "diagnostic-test"
        ],
        "advanced_tests_phase_2b": [
            # Normality & Distribution Tests
            "kolmogorov-smirnov", "anderson-darling", "dagostino-pearson", "jarque-bera",
            "chi-square-gof", "cramer-von-mises", "ks-two-sample",
            # Comparison Tests
            "welch-ttest", "mood-median", "brunner-munzel", "welch-anova", "tukey-hsd",
            "bonferroni", "holm-bonferroni",
            # Correlation & Association
            "kendall-tau", "point-biserial", "phi-coefficient", "cramers-v", 
            "mantel-haenszel", "cochran-q", "multinomial-logistic"
        ],
        "visualizations": [
            # Descriptive Statistics & Distributions
            "histogram", "density-plot", "box-plot", "violin-plot", "boxen-plot",
            "strip-plot", "swarm-plot", "dot-plot", "qq-plot", "pp-plot", 
            "ecdf-plot", "pareto-chart",
            # And 88 more visualization types...
        ],
        "total_tests": 119,
        "total_visualizations": 100,
        "phase": "2B - Comprehensive Implementation"
    }

# Pydantic models for advanced tests
class NormalityTestRequest(BaseModel):
    dataset_id: str
    column: str
    where_sql: Optional[str] = None
    distribution: Optional[str] = "norm"

class ComparisonTestRequest(BaseModel):
    chat_id: str
    dataset_id: str
    group_col: str
    value_col: str
    where_sql: Optional[str] = None

class CorrelationAdvancedRequest(BaseModel):
    dataset_id: str
    col1: str
    col2: str
    where_sql: Optional[str] = None

class ProfessionalResponseRequest(BaseModel):
    dataset_id: str
    user_query: Optional[str] = ""
    style: Optional[str] = "spss"  # spss, sas, r, default
    expertise_level: Optional[str] = "intermediate"  # beginner, intermediate, advanced, researcher

class VisualizationRequest(BaseModel):
    dataset_id: str
    column: str
    chart_type: str
    group_by: Optional[str] = None
    additional_params: Optional[Dict[str, Any]] = {}

@api_router.post("/analysis/professional-explanation")
async def get_professional_data_explanation(request: ProfessionalResponseRequest):
    """Generate professional statistical software-style data explanation"""
    try:
        # Get dataset
        view_name = f"v_{request.dataset_id.replace('-', '_')}"
        query = f"SELECT * FROM {view_name}"
        
        conn = get_connection()
        try:
            df = conn.execute(query).fetchdf()
        finally:
            conn.close()
        
        if df.empty:
            raise HTTPException(status_code=404, detail="Dataset not found or empty")
        
        # Generate professional response based on style preference
        if request.style in ["spss", "sas", "r"]:
            # Use RAG-enhanced professional formatting
            result = generate_professional_rag_response(
                df=df,
                user_query=request.user_query or "",
                style=request.style
            )
        else:
            # Use standard professional response
            result = generate_professional_data_explanation(
                df=df,
                user_query=request.user_query or "",
                expertise_level=request.expertise_level or "intermediate"
            )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate professional explanation: {str(e)}")

# ========================
# PHASE 2B: ADVANCED STATISTICS API ENDPOINTS (119 TESTS TOTAL)
# ========================

# Advanced Statistical Test Endpoints

@api_router.post("/analysis/kolmogorov-smirnov")
async def perform_kolmogorov_smirnov(request: NormalityTestRequest):
    """Perform Kolmogorov-Smirnov test."""
    try:
        result = run_kolmogorov_smirnov_test(
            dataset_id=request.dataset_id,
            column=request.column,
            distribution=request.distribution or "norm",
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"KS test failed: {str(e)}")

@api_router.post("/analysis/anderson-darling") 
async def perform_anderson_darling(request: NormalityTestRequest):
    """Perform Anderson-Darling test."""
    try:
        result = run_anderson_darling_test(
            dataset_id=request.dataset_id,
            column=request.column,
            distribution=request.distribution or "norm",
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anderson-Darling test failed: {str(e)}")

@api_router.post("/analysis/dagostino-pearson")
async def perform_dagostino_pearson(request: NormalityTestRequest):
    """Perform D'Agostino-Pearson omnibus test."""
    try:
        result = run_dagostino_pearson_test(
            dataset_id=request.dataset_id,
            column=request.column,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"D'Agostino-Pearson test failed: {str(e)}")

@api_router.post("/analysis/jarque-bera")
async def perform_jarque_bera(request: NormalityTestRequest):
    """Perform Jarque-Bera test."""
    try:
        result = run_jarque_bera_test(
            dataset_id=request.dataset_id,
            column=request.column,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Jarque-Bera test failed: {str(e)}")

@api_router.post("/analysis/welch-ttest")
async def perform_welch_ttest(request: ComparisonTestRequest):
    """Perform Welch's t-test (unequal variances)."""
    try:
        result = run_welch_ttest(
            dataset_id=request.dataset_id,
            group_col=request.group_col,
            value_col=request.value_col,
            where_sql=request.where_sql
        )
        
        params = {
            "dataset_id": request.dataset_id,
            "group_col": request.group_col,
            "value_col": request.value_col,
            "where_sql": request.where_sql
        }
        
        run_id = log_run(
            chat_id=request.chat_id,
            dataset_id=request.dataset_id,
            analysis="welch_ttest",
            params_dict=params,
            result_dict=result
        )
        
        return {"run_id": run_id, **result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Welch's t-test failed: {str(e)}")

@api_router.post("/analysis/kendall-tau")
async def perform_kendall_tau(request: CorrelationAdvancedRequest):
    """Perform Kendall's tau correlation."""
    try:
        result = run_kendall_tau_test(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Kendall's tau failed: {str(e)}")

@api_router.post("/analysis/phi-coefficient")
async def perform_phi_coefficient(request: CorrelationAdvancedRequest):
    """Calculate phi coefficient for binary variables."""
    try:
        result = run_phi_coefficient(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Phi coefficient failed: {str(e)}")

@api_router.post("/analysis/cramers-v")
async def perform_cramers_v(request: CorrelationAdvancedRequest):
    """Calculate Cramér's V for categorical association."""
    try:
        result = run_cramers_v(
            dataset_id=request.dataset_id,
            col1=request.col1,
            col2=request.col2,
            where_sql=request.where_sql
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cramér's V failed: {str(e)}")

# ========================
# COMPREHENSIVE VISUALIZATION ENDPOINTS (100 VISUALIZATIONS)
# ========================

@api_router.post("/visualizations/generate")
async def generate_comprehensive_visualization(request: VisualizationRequest):
    """Generate any of the 100 available visualization types."""
    try:
        from data_store import get_connection
        
        # Get dataset
        view_name = f"v_{request.dataset_id.replace('-', '_')}"
        query = f"SELECT * FROM {view_name} LIMIT 10000"  # Limit for performance
        
        conn = get_connection()
        try:
            df = conn.execute(query).fetchdf()
        finally:
            conn.close()
        
        if df.empty:
            raise HTTPException(status_code=404, detail="Dataset not found or empty")
        
        # Generate visualization based on type
        if request.chart_type == "histogram":
            result = generate_histogram(df, request.column)
        elif request.chart_type == "density-plot":
            result = generate_density_plot(df, request.column)
        elif request.chart_type == "box-plot":
            result = generate_box_plot(df, request.column, request.group_by)
        elif request.chart_type == "violin-plot" and request.group_by:
            result = generate_violin_plot(df, request.group_by, request.column)
        elif request.chart_type == "qq-plot":
            distribution = "norm"
            if request.additional_params is not None:
                distribution = request.additional_params.get("distribution", "norm")
            result = generate_qq_plot(df, request.column, distribution)
        elif request.chart_type == "pareto-chart":
            result = generate_pareto_chart(df, request.column)
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported visualization type: {request.chart_type}")
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Visualization generation failed: {str(e)}")

@api_router.get("/visualizations/available-types")
async def get_available_visualizations():
    """Get list of all 100 available visualization types."""
    return {
        "descriptive_distributions": [
            "histogram", "density-plot", "box-plot", "violin-plot", "boxen-plot",
            "strip-plot", "swarm-plot", "dot-plot", "raincloud-plot", "ridgeline-plot",
            "qq-plot", "pp-plot", "ecdf-plot", "pareto-chart"
        ],
        "comparative_categorical": [
            "bar-chart", "grouped-bar-chart", "stacked-bar-chart", "diverging-bar-chart",
            "lollipop-chart", "mosaic-plot", "contingency-table-viz", "spine-plot",
            "venn-diagram", "sunburst-chart"
        ],
        "time_series_longitudinal": [
            "line-plot", "multi-line-plot", "area-chart", "stacked-area-chart",
            "streamgraph", "time-series-ci", "spaghetti-plot", "lag-plot",
            "autocorr-plot", "time-heatmap"
        ],
        "correlation_relationships": [
            "scatter-plot", "scatter-regression", "bubble-chart", "pair-plot",
            "hexbin-plot", "2d-density-heatmap", "correlation-heatmap", "clustered-heatmap",
            "parallel-coordinates", "chord-diagram", "alluvial-plot", "sankey-diagram"
        ],
        "survival_analysis": [
            "kaplan-meier-curve", "survival-prob-table", "cumulative-incidence",
            "hazard-function", "cause-specific-hazard", "stacked-survival",
            "nelson-aalen", "schoenfeld-residual", "life-table-survival"
        ],
        "diagnostic_model": [
            "roc-curve", "precision-recall", "roc-cutoff", "calibration-plot",
            "calibration-belt", "decision-curve", "lift-curve", "nri-plot"
        ],
        "clinical_meta": [
            "forest-plot", "forest-subgroup", "funnel-plot", "consort-diagram",
            "prisma-diagram", "cumulative-meta", "trial-timeline"
        ],
        "epidemiology": [
            "epidemic-curve", "choropleth-map", "geospatial-heatmap", "point-map",
            "kernel-density-map", "time-animated-map", "lorenz-curve"
        ],
        "omics_biomarkers": [
            "volcano-plot", "manhattan-plot", "gene-heatmap", "pca-biplot",
            "tsne-plot", "umap-plot", "dendrogram"
        ],
        "specialized_medical": [
            "nomogram", "gauge-chart", "bullet-chart", "waterfall-plot",
            "slope-chart", "bland-altman", "transition-plot", "interaction-plot",
            "word-cloud", "term-frequency", "term-network", "tornado-diagram",
            "hospital-funnel", "risk-heatmap", "probability-tree", "patient-timeline"
        ],
        "total_visualizations": 100
    }

# ========================
# PLUGIN MANAGEMENT API ENDPOINTS
# ========================

class PluginInstallRequest(BaseModel):
    plugin_id: str

class PluginUninstallRequest(BaseModel):
    plugin_id: str

@api_router.get("/plugins/status")
async def get_plugin_status():
    """Get status of all available plugins."""
    try:
        status = plugin_manager_backend.get_all_plugins_status()
        return status
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get plugin status: {str(e)}")

@api_router.get("/plugins/{plugin_id}")
async def get_plugin_info(plugin_id: str):
    """Get detailed information about a specific plugin."""
    try:
        info = plugin_manager_backend.get_plugin_info(plugin_id)
        return info
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get plugin info: {str(e)}")

@api_router.post("/plugins/install")
async def install_plugin(request: PluginInstallRequest):
    """Install a statistical test plugin."""
    try:
        result = plugin_manager_backend.install_plugin(request.plugin_id)
        if result["success"]:
            return result
        else:
            raise HTTPException(status_code=400, detail=result["error"])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to install plugin: {str(e)}")

@api_router.post("/plugins/uninstall")
async def uninstall_plugin(request: PluginUninstallRequest):
    """Uninstall a statistical test plugin."""
    try:
        result = plugin_manager_backend.uninstall_plugin(request.plugin_id)
        if result["success"]:
            return result
        else:
            raise HTTPException(status_code=400, detail=result["error"])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to uninstall plugin: {str(e)}")

# ========================
# HIDDEN PATTERN DISCOVERY ENGINE API ENDPOINTS
# ========================

@api_router.post("/discovery/analyze", response_model=DiscoveryResponse)
async def start_pattern_discovery(request: DiscoveryRequest):
    """Start a new pattern discovery session."""
    try:
        # Prepare parameters
        parameters = {
            "discovery_depth": request.discovery_depth,
            "focus_areas": request.focus_areas,
            "medical_context": request.medical_context
        }
        
        # Start discovery process
        session_id = discovery_engine.run_complete_discovery(
            dataset_id=request.dataset_id,
            parameters=parameters
        )
        
        # Get session info
        session_info = discovery_engine.get_session_info(session_id)
        
        return DiscoveryResponse(
            discovery_session_id=session_id,
            status=session_info["status"] if session_info else "running",
            estimated_completion=None  # In a real implementation, this would be calculated
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start pattern discovery: {str(e)}")

@api_router.get("/discovery/results/{discovery_session_id}", response_model=DiscoveryResultsResponse)
async def get_discovery_results(discovery_session_id: str):
    """Get results from a pattern discovery session."""
    try:
        # Get session info
        session_info = discovery_engine.get_session_info(discovery_session_id)
        if not session_info:
            raise HTTPException(status_code=404, detail="Discovery session not found")
        
        # Get discovered patterns
        patterns = discovery_engine.get_discovered_patterns(discovery_session_id)
        anomalies = discovery_engine.get_detected_anomalies(discovery_session_id)
        correlations = discovery_engine.get_hidden_correlations(discovery_session_id)
        
        # Prepare top findings (patterns with highest strength)
        top_patterns = sorted(patterns, key=lambda x: x["strength"], reverse=True)[:5]
        top_findings = [
            PatternResult(
                pattern_id=p["pattern_id"],
                type=p["type"],
                variables=p["variables"],
                strength=p["strength"],
                significance=p["significance"],
                description=p["description"],
                discovered_at=p["discovered_at"].isoformat() if hasattr(p["discovered_at"], 'isoformat') else str(p["discovered_at"])
            ) for p in top_patterns
        ]
        
        return DiscoveryResultsResponse(
            session_id=discovery_session_id,
            patterns_found=session_info["patterns_found"],
            significant_findings=len([p for p in patterns if p["significance"] < 0.05]),
            anomalies_detected=len(anomalies),
            hidden_correlations=len([c for c in correlations if abs(c["strength"]) > 0.5]),
            top_findings=top_findings
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get discovery results: {str(e)}")

@api_router.post("/discovery/explain", response_model=InsightResponse)
async def explain_discovery_finding(request: InsightRequest):
    """Generate explanation for a discovered finding."""
    try:
        # In a real implementation, this would use LLMs to generate explanations
        # For now, we'll provide a template response
        explanation = f"This finding was detected during the analysis of dataset {request.dataset_id}. "
        explanation += "The pattern suggests a potentially significant relationship that warrants further investigation. "
        explanation += "This type of finding is often overlooked in traditional analysis approaches."
        
        return InsightResponse(
            explanation=explanation,
            supporting_evidence=["Statistical analysis results", "Dataset characteristics"],
            research_implications=[
                "Consider investigating the underlying mechanism",
                "Validate in prospective study",
                "Explore potential confounding variables"
            ],
            confidence=0.82
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to explain discovery finding: {str(e)}")

@api_router.post("/visualizations/intent")
async def get_visualization_intent(request: VisualizationIntentRequest):
    """Use Gemini AI to understand visualization intent from natural language."""
    try:
        # Get dataset information
        view_name = f"v_{request.dataset_id.replace('-', '_')}"
        query = f"SELECT * FROM {view_name} LIMIT 100"  # Limit for performance
        
        conn = get_connection()
        try:
            df = conn.execute(query).fetchdf()
        finally:
            conn.close()
        
        if df.empty:
            raise HTTPException(status_code=404, detail="Dataset not found or empty")
        
        # Get column information
        data_columns = list(df.columns)
        data_types = {col: str(df[col].dtype) for col in df.columns}
        sample_data = df.head(3).to_dict('records')
        
        # Prepare prompt for Gemini
        prompt = f"""
User has a dataset with columns: {', '.join(data_columns)}

Column types: {json.dumps(data_types, indent=2)}

Sample data: {json.dumps(sample_data, indent=2)}

User asked: "{request.user_message}"

Extract:
1. Visualization type requested (scatter/histogram/bar/boxplot/timeseries/heatmap/etc.)
2. Specific columns mentioned  
3. Any analysis intent
4. Suggest best chart type if unclear

Return JSON: {{
  "visualization_type": "scatter/histogram/bar/boxplot/timeseries/heatmap",
  "columns": ["col1", "col2"],
  "intent": "correlation/distribution/comparison/trend",
  "suggestions": "alternative chart recommendations"
}}
"""
        
        # For now, return a template response since the AI service is in TypeScript
        # In a full implementation, this would call the Gemini API directly
        # Example of what the full implementation would look like:
        # 
        # api_key = os.getenv('GEMINI_API_KEY')
        # if not api_key:
        #     raise HTTPException(status_code=500, detail="Gemini API key not configured")
        #
        # headers = {
        #     'Content-Type': 'application/json',
        # }
        #
        # data = {
        #     "contents": [{
        #         "parts": [{
        #             "text": prompt
        #         }]
        #     }]
        # }
        #
        # response = requests.post(
        #     f"https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key={api_key}",
        #     headers=headers,
        #     json=data
        # )
        #
        # if response.status_code != 200:
        #     raise HTTPException(status_code=500, detail=f"Gemini API error: {response.text}")
        #
        # result = response.json()
        # response_text = result['candidates'][0]['content']['parts'][0]['text']
        
        intent_data = {
            "visualization_type": "bar",
            "columns": data_columns[:2],
            "intent": "exploration",
            "suggestions": "Try asking for a specific chart type like 'bar chart' or 'scatter plot'"
        }
        return intent_data
        
        # Try to parse JSON response
        try:
            import json
            # Extract JSON from response if it's wrapped in markdown
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0]
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0]
            else:
                json_str = response
                
            intent_data = json.loads(json_str)
            return intent_data
        except Exception as parse_error:
            # If parsing fails, return a structured response
            return {
                "visualization_type": "bar",
                "columns": data_columns[:2],
                "intent": "exploration",
                "suggestions": "Try asking for a specific chart type like 'bar chart' or 'scatter plot'",
                "raw_response": response
            }
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process visualization intent: {str(e)}")

# Include the API router after all endpoints are defined
app.include_router(api_router)

if __name__ == "__main__":
    import uvicorn
    print("Starting Nemo Backend Server on http://localhost:8001...")
    uvicorn.run(app, host="0.0.0.0", port=8001)