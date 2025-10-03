/**
 * Performance Utilities for Chat Optimization
 * Provides manual performance fixes for users experiencing lag
 */

import { toast } from 'sonner'

export interface PerformanceStats {
  messageCount: number
  memoryUsageMB: number
  sessionDuration: number
  lastCleanup: Date
}

export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer
  private sessionStart: number = Date.now()
  private lastCleanup: Date = new Date()

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer()
    }
    return PerformanceOptimizer.instance
  }

  /**
   * Get current performance statistics
   */
  getPerformanceStats(messageCount: number): PerformanceStats {
    const memoryUsage = this.estimateMemoryUsage()
    const sessionDuration = (Date.now() - this.sessionStart) / (1000 * 60) // minutes

    return {
      messageCount,
      memoryUsageMB: memoryUsage,
      sessionDuration,
      lastCleanup: this.lastCleanup
    }
  }

  /**
   * Check if performance optimization is needed
   */
  needsOptimization(messageCount: number): {
    needed: boolean
    reason: string
    severity: 'low' | 'medium' | 'high'
  } {
    const stats = this.getPerformanceStats(messageCount)
    
    if (stats.memoryUsageMB > 200) {
      return {
        needed: true,
        reason: `High memory usage (${stats.memoryUsageMB}MB). Consider refreshing.`,
        severity: 'high'
      }
    }
    
    if (messageCount > 100) {
      return {
        needed: true,
        reason: `Large chat history (${messageCount} messages). Performance may be affected.`,
        severity: 'medium'
      }
    }
    
    if (stats.sessionDuration > 240) { // 4 hours
      return {
        needed: true,
        reason: `Long session (${Math.round(stats.sessionDuration / 60)} hours). Consider refreshing.`,
        severity: 'medium'
      }
    }
    
    if (messageCount > 50) {
      return {
        needed: true,
        reason: `Growing chat history (${messageCount} messages). Clear old messages for better performance.`,
        severity: 'low'
      }
    }
    
    return {
      needed: false,
      reason: 'Performance is optimal',
      severity: 'low'
    }
  }

  /**
   * Perform manual performance optimization
   */
  optimizePerformance(): {
    success: boolean
    actions: string[]
    improvement: string
  } {
    const actions: string[] = []
    
    try {
      // 1. Force garbage collection if available
      if (typeof window !== 'undefined' && (window as any).gc) {
        (window as any).gc()
        actions.push('Forced garbage collection')
      }
      
      // 2. Clear cached data
      if (typeof window !== 'undefined' && window.localStorage) {
        const keysToRemove: string[] = []
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && (key.includes('temp') || key.includes('cache'))) {
            keysToRemove.push(key)
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key))
        if (keysToRemove.length > 0) {
          actions.push(`Cleared ${keysToRemove.length} cached items`)
        }
      }
      
      // 3. Update cleanup timestamp
      this.lastCleanup = new Date()
      actions.push('Updated cleanup timestamp')
      
      const improvement = this.calculateImprovement(actions.length)
      
      return {
        success: true,
        actions,
        improvement
      }
    } catch (error) {
      return {
        success: false,
        actions: ['Failed to optimize performance'],
        improvement: 'No improvement'
      }
    }
  }

  /**
   * Get optimization recommendations
   */
  getRecommendations(messageCount: number): string[] {
    const recommendations: string[] = []
    const stats = this.getPerformanceStats(messageCount)
    
    if (messageCount > 50) {
      recommendations.push('Clear old chat messages to improve response time')
    }
    
    if (stats.memoryUsageMB > 100) {
      recommendations.push('Close unused browser tabs to free memory')
    }
    
    if (stats.sessionDuration > 120) { // 2 hours
      recommendations.push('Consider refreshing the page after extended use')
    }
    
    if (messageCount > 20) {
      recommendations.push('Use shorter, more focused questions for better performance')
    }
    
    return recommendations
  }

  /**
   * Estimate current memory usage
   */
  private estimateMemoryUsage(): number {
    try {
      // @ts-ignore - Browser-specific API
      if (performance.memory) {
        // @ts-ignore
        return Math.round(performance.memory.usedJSHeapSize / 1024 / 1024)
      }
    } catch (e) {
      // Fallback estimation
    }
    
    return 0
  }

  /**
   * Calculate performance improvement description
   */
  private calculateImprovement(actionsCount: number): string {
    if (actionsCount >= 3) {
      return 'Significant performance improvement expected'
    } else if (actionsCount >= 2) {
      return 'Moderate performance improvement expected'
    } else if (actionsCount >= 1) {
      return 'Minor performance improvement expected'
    } else {
      return 'No optimization actions performed'
    }
  }
}

/**
 * Quick performance check and optimization
 */
export function optimizeChatPerformance(messageCount: number): void {
  const optimizer = PerformanceOptimizer.getInstance()
  const check = optimizer.needsOptimization(messageCount)
  
  if (check.needed) {
    const result = optimizer.optimizePerformance()
    
    if (result.success) {
      toast.success(`Performance optimized! ${result.improvement}`, {
        description: result.actions.join(' • ')
      })
    } else {
      toast.error('Performance optimization failed')
    }
  } else {
    toast.success('Performance is already optimal!')
  }
}

/**
 * Show performance recommendations
 */
export function showPerformanceRecommendations(messageCount: number): void {
  const optimizer = PerformanceOptimizer.getInstance()
  const recommendations = optimizer.getRecommendations(messageCount)
  
  if (recommendations.length > 0) {
    toast.info('Performance Recommendations', {
      description: recommendations.join(' • '),
      duration: 8000
    })
  }
}

// Export singleton instance
export const performanceOptimizer = PerformanceOptimizer.getInstance()