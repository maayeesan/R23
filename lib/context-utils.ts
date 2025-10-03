/**
 * Context Utilities for AI Service
 * Manages conversation history, pinned messages, and dataset context
 */

import { AIMessage } from './ai-service';

// Types for message metadata
interface MessageMetadata {
  pinned?: boolean;
  summary?: boolean;
  timestamp: Date;
  tokens?: number;
}

export interface ContextMessage extends AIMessage {
  meta?: MessageMetadata;
}

/**
 * Estimate token count for a string (approximation)
 * Based on https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them
 */
export function estimateTokens(text: string): number {
  // Simple approximation: 1 token ~= 4 characters in English
  return Math.ceil(text.length / 4);
}

/**
 * Get pinned messages for a user
 * In a real implementation, this would fetch from a database
 */
export async function getPinnedMessages(userId: string): Promise<ContextMessage[]> {
  // For now, return empty array
  // In a real implementation:
  // 1. Query database for pinned messages for this user
  // 2. Return messages with meta.pinned = true
  return [];
}

/**
 * Get recent messages for a user
 */
export async function getRecentMessages(
  userId: string, 
  options: { maxMessages?: number; maxTokens?: number }
): Promise<ContextMessage[]> {
  const { maxMessages = 6, maxTokens = 2048 } = options;
  
  // For now, return empty array
  // In a real implementation:
  // 1. Query database for recent messages for this user
  // 2. Apply limits based on maxMessages and maxTokens
  // 3. Return filtered messages
  
  return [];
}

/**
 * Get dataset context block for a user
 * This should return a structured, compact representation of the dataset
 */
export async function getDatasetContextBlock(userId: string): Promise<string> {
  // For now, return a template
  // In a real implementation:
  // 1. Get active dataset for user
  // 2. Extract schema, sample rows, and summary stats
  // 3. Format as a compact string block
  
  return `[DATASET CONTEXT]
name: customers_2025.parquet
rows: 1,254, columns: 12
columns:
  - id: int
  - signup_date: datetime
  - age: int (0-100)
  - income: float
  - churn: bool
  - purchase_amount: float
sample_rows:
  - {id: 1, signup_date: "2023-01-01", age: 28, income: 42000, churn: false, purchase_amount: 120.50}
  - {id: 2, signup_date: "2023-02-10", age: 45, income: 80000, churn: true, purchase_amount: 300.00}
summary_stats:
  - age: mean 38.5 sd 12.0 min 18 max 85 missing 2
  - income: mean 54000 median 45000 missing 12
recommended_tests: "t-test, logistic regression for churn, Mann-Whitney if non-normal"`;
}

/**
 * Summarize older messages to reduce token count
 */
export async function summarizeMessages(messages: ContextMessage[]): Promise<ContextMessage> {
  // In a real implementation, this would:
  // 1. Send messages to a summarization model
  // 2. Generate a concise summary
  // 3. Return as a new message with meta.summary = true
  
  const content = messages.map(m => `${m.role}: ${m.content}`).join('\n');
  
  return {
    role: 'assistant',
    content: `<<SUMMARY>> Previous conversation history has been condensed: ${content.substring(0, 200)}...`,
    meta: {
      summary: true,
      timestamp: new Date()
    }
  };
}

/**
 * Maintain conversation memory by trimming older messages
 */
export async function maintainMemory(
  userId: string,
  messages: ContextMessage[],
  tokenLimit: number = 4096
): Promise<ContextMessage[]> {
  // Calculate total tokens
  const totalTokens = messages.reduce((sum, msg) => {
    return sum + (msg.meta?.tokens || estimateTokens(msg.content));
  }, 0);
  
  // If within limit, return as is
  if (totalTokens <= tokenLimit) {
    return messages;
  }
  
  // Keep pinned messages
  const pinned = messages.filter(m => m.meta?.pinned);
  
  // Keep last N messages (recent context)
  const recentCount = Math.min(6, messages.length);
  const recent = messages.slice(-recentCount);
  
  // Summarize the middle chunk (older messages that aren't pinned)
  const middle = messages.slice(0, -recentCount).filter(m => !m.meta?.pinned);
  
  if (middle.length > 0) {
    const summary = await summarizeMessages(middle);
    return [...pinned, summary, ...recent];
  }
  
  return [...pinned, ...recent];
}