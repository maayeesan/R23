from typing import List, Dict, Optional, Any
from dataclasses import dataclass, field
from datetime import datetime
import json

@dataclass
class Message:
    role: str  # 'system', 'user', 'assistant'
    content: str
    timestamp: datetime = field(default_factory=datetime.now)
    metadata: Dict[str, Any] = field(default_factory=dict)

@dataclass
class ConversationContext:
    conversation_id: str
    dataset_id: Optional[str] = None
    dataset_info: Optional[Dict[str, Any]] = None
    messages: List[Message] = field(default_factory=list)
    system_prompt: Optional[str] = None
    max_history: int = 20  # Keep last 20 messages
    
    def add_message(self, role: str, content: str, metadata: Optional[Dict] = None):
        """Add a message to conversation history"""
        msg = Message(role=role, content=content, metadata=metadata or {})
        self.messages.append(msg)
        
        # Trim old messages but ALWAYS keep system prompt
        if len(self.messages) > self.max_history:
            system_msgs = [m for m in self.messages if m.role == 'system']
            other_msgs = [m for m in self.messages if m.role != 'system']
            self.messages = system_msgs + other_msgs[-(self.max_history - len(system_msgs)):]
    
    def update_dataset_context(self, dataset_id: str, dataset_info: Dict[str, Any]):
        """Update the active dataset context"""
        self.dataset_id = dataset_id
        self.dataset_info = dataset_info
        
        # Regenerate system prompt with new dataset context
        self.system_prompt = self._generate_system_prompt()
        
        # Update or add system message at the start
        system_msgs = [m for m in self.messages if m.role == 'system']
        if system_msgs:
            system_msgs[0].content = self.system_prompt
            system_msgs[0].timestamp = datetime.now()
        else:
            self.messages.insert(0, Message(role='system', content=self.system_prompt))
    
    def _generate_system_prompt(self) -> str:
        """Generate context-aware system prompt"""
        if not self.dataset_info:
            return """You are Nemo, an expert statistical analysis assistant.
You help users analyze data, perform statistical tests, and interpret results.
Be precise, clear, and always explain your reasoning."""
        
        columns_info = "\n".join([
            f"  - {col['name']} ({col['type']}): {col.get('description', 'No description')}"
            for col in self.dataset_info.get('columns', [])
        ])
        
        sample_data = self.dataset_info.get('sample_data', '')
        row_count = self.dataset_info.get('row_count', 'Unknown')
        
        return f"""You are Nemo, an expert statistical analysis assistant with deep knowledge of the current dataset.

**ACTIVE DATASET CONTEXT:**
Dataset: {self.dataset_info.get('name', 'Unknown')}
Rows: {row_count}
Columns:
{columns_info}

Sample Data (first 3 rows):
{sample_data}

**YOUR CAPABILITIES:**
1. Statistical Analysis: t-tests, ANOVA, chi-square, correlation, regression
2. Data Exploration: descriptive statistics, distributions, outliers
3. Visualization: charts, plots, statistical diagrams
4. Code Generation: Python code for data analysis using pandas, scipy, statsmodels

**CRITICAL RULES:**
1. ALWAYS reference the actual column names from the dataset above
2. When user asks about "the data", they mean THIS specific dataset
3. Suggest appropriate tests based on the column types present
4. Generate executable Python code that works with the current v_user_data view
5. Explain statistical concepts clearly for non-experts
6. If asked about columns not in the dataset, politely clarify what columns are available

**REMEMBER:** You have access to the ENTIRE dataset through the v_user_data DuckDB view. Use it!"""
    
    def get_messages_for_model(self) -> List[Dict[str, str]]:
        """Convert messages to format expected by LLM APIs"""
        return [
            {"role": msg.role, "content": msg.content}
            for msg in self.messages
        ]
    
    def get_context_summary(self) -> str:
        """Get a summary of the current context for debugging"""
        return f"""
Conversation ID: {self.conversation_id}
Dataset: {self.dataset_id or 'None'}
Message Count: {len(self.messages)}
Has System Prompt: {bool(self.system_prompt)}
Recent Topics: {self._extract_recent_topics()}
"""
    
    def _extract_recent_topics(self) -> str:
        """Extract keywords from recent messages"""
        recent = [m.content for m in self.messages[-5:] if m.role == 'user']
        return ", ".join(recent[:3]) if recent else "No recent messages"


class ContextManager:
    """Manages multiple conversation contexts"""
    
    def __init__(self):
        self.contexts: Dict[str, ConversationContext] = {}
    
    def get_or_create(self, conversation_id: str) -> ConversationContext:
        """Get existing context or create new one"""
        if conversation_id not in self.contexts:
            self.contexts[conversation_id] = ConversationContext(
                conversation_id=conversation_id
            )
        return self.contexts[conversation_id]
    
    def clear_context(self, conversation_id: str):
        """Clear a conversation context"""
        if conversation_id in self.contexts:
            del self.contexts[conversation_id]
    
    def update_all_datasets(self, dataset_id: str, dataset_info: Dict[str, Any]):
        """Update dataset context for all active conversations"""
        for context in self.contexts.values():
            context.update_dataset_context(dataset_id, dataset_info)

# Global instance
context_manager = ContextManager()