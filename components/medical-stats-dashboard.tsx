'use client'

import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, AlertTriangle, CheckCircle, Info, X, Download, Share2, Users, Target, Activity, Eye, Brain, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface ParsedStatResults {
  treatmentGroups: Array<{
    name: string
    change: number
    count: number
    std: number
    color: string
    status: string
  }>
  correlations: Array<{
    var1: string
    var2: string
    correlation: number
    strength: string
    interpretation: string
  }>
  errors: Array<{
    type: string
    message: string
    suggestion: string
  }>
  keyFindings: Array<{
    title: string
    value: string
    detail: string
    icon: React.ComponentType<any>
    severity: 'success' | 'warning' | 'error' | 'info'
  }>
  dataQuality?: Array<{
    name: string
    missing: number
    total: number
  }>
  frequencyData?: Array<{
    variable: string
    categories: Array<{
      name: string
      count: number
      percentage: number
    }>
  }>
  testType?: string
}

interface MedicalStatsDashboardProps {
  isOpen: boolean
  onClose: () => void
  pythonResults: string
  analysisType?: string
}

// Enhanced parser function to detect different statistical test types
const parseStatisticalResults = (pythonOutput: string): ParsedStatResults => {
  const lines = pythonOutput.split('\n')
  
  // Debug logging
  console.log('🔍 Dashboard: Parsing Python output:', pythonOutput.substring(0, 200))
  
  // Detect the type of statistical test being performed
  const testType = detectStatisticalTestType(pythonOutput)
  console.log('📊 Dashboard: Detected test type:', testType)
  
  // Parse based on detected test type
  switch (testType) {
    case 't-test':
      return parseTTestResults(pythonOutput, lines)
    case 'paired-t-test':
      return parsePairedTTestResults(pythonOutput, lines)
    case 'anova':
      return parseAnovaResults(pythonOutput, lines)
    case 'correlation':
      return parseCorrelationResults(pythonOutput, lines)
    case 'chi-square':
      return parseChiSquareResults(pythonOutput, lines)
    case 'regression':
      return parseRegressionResults(pythonOutput, lines)
    case 'frequency':
      return parseFrequencyResults(pythonOutput, lines)
    case 'descriptive':
      return parseDescriptiveResults(pythonOutput, lines)
    default:
      return parseGenericResults(pythonOutput, lines)
  }
}

// Function to detect what type of statistical test was performed
const detectStatisticalTestType = (output: string): string => {
  const lowerOutput = output.toLowerCase()
  
  // Check for specific test patterns
  if (lowerOutput.includes('paired t-test') || lowerOutput.includes('paired-samples')) {
    return 'paired-t-test'
  }
  if (lowerOutput.includes('independent t-test') || (lowerOutput.includes('t-test') && lowerOutput.includes('two-sample'))) {
    return 't-test'
  }
  if (lowerOutput.includes('t-statistic') || lowerOutput.includes('t_statistic')) {
    return 't-test'
  }
  if (lowerOutput.includes('anova') || lowerOutput.includes('f-statistic') || lowerOutput.includes('f_statistic')) {
    return 'anova'
  }
  if (lowerOutput.includes('correlation') && (lowerOutput.includes('pearson') || lowerOutput.includes('spearman'))) {
    return 'correlation'
  }
  if (lowerOutput.includes('chi-square') || lowerOutput.includes('chi2')) {
    return 'chi-square'
  }
  if (lowerOutput.includes('regression') || lowerOutput.includes('r-squared')) {
    return 'regression'
  }
  if (lowerOutput.includes('frequency') || lowerOutput.includes('value_counts') || lowerOutput.includes('missing values')) {
    return 'frequency'
  }
  if (lowerOutput.includes('describe') || lowerOutput.includes('descriptive statistics')) {
    return 'descriptive'
  }
  
  return 'generic'
}

// T-Test specific parser
const parseTTestResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const treatmentGroups: ParsedStatResults['treatmentGroups'] = []
  const correlations: ParsedStatResults['correlations'] = []
  const errors: ParsedStatResults['errors'] = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  // Extract t-test statistics
  const tStatMatch = pythonOutput.match(/t-statistic[:\s]*([\-0-9.]+)/i)
  const pValueMatch = pythonOutput.match(/p-value[:\s]*([0-9.]+)/i)
  const group1Match = pythonOutput.match(/group\s*1\s*mean[:\s]*([0-9.]+)/i)
  const group2Match = pythonOutput.match(/group\s*2\s*mean[:\s]*([0-9.]+)/i)
  
  if (tStatMatch && pValueMatch) {
    const tStat = parseFloat(tStatMatch[1])
    const pValue = parseFloat(pValueMatch[1])
    const isSignificant = pValue < 0.05
    
    keyFindings.push({
      title: "T-Test Results",
      value: isSignificant ? "Significant Difference" : "No Significant Difference",
      detail: `t = ${tStat.toFixed(3)}, p = ${pValue.toFixed(4)}`,
      icon: isSignificant ? CheckCircle : AlertTriangle,
      severity: isSignificant ? 'success' : 'warning'
    })
    
    if (group1Match && group2Match) {
      const mean1 = parseFloat(group1Match[1])
      const mean2 = parseFloat(group2Match[1])
      const effectSize = Math.abs(mean1 - mean2)
      
      keyFindings.push({
        title: "Effect Size",
        value: effectSize > 10 ? "Large Effect" : effectSize > 5 ? "Medium Effect" : "Small Effect",
        detail: `Mean difference: ${Math.abs(mean1 - mean2).toFixed(2)}`,
        icon: Target,
        severity: 'info'
      })
    }
  }
  
  return { treatmentGroups, correlations, errors, keyFindings, testType: 't-test' }
}

// Paired T-Test specific parser
const parsePairedTTestResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  // Similar to t-test but for paired samples
  return parseTTestResults(pythonOutput, lines)
}

// ANOVA specific parser
const parseAnovaResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const treatmentGroups: ParsedStatResults['treatmentGroups'] = []
  const correlations: ParsedStatResults['correlations'] = []
  const errors: ParsedStatResults['errors'] = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  // Extract ANOVA statistics
  const fStatMatch = pythonOutput.match(/f-statistic[:\s]*([0-9.]+)/i)
  const pValueMatch = pythonOutput.match(/p-value[:\s]*([0-9.]+)/i)
  
  if (fStatMatch && pValueMatch) {
    const fStat = parseFloat(fStatMatch[1])
    const pValue = parseFloat(pValueMatch[1])
    const isSignificant = pValue < 0.05
    
    keyFindings.push({
      title: "ANOVA Results",
      value: isSignificant ? "Significant Group Differences" : "No Group Differences",
      detail: `F = ${fStat.toFixed(3)}, p = ${pValue.toFixed(4)}`,
      icon: isSignificant ? CheckCircle : AlertTriangle,
      severity: isSignificant ? 'success' : 'warning'
    })
  }
  
  return { treatmentGroups, correlations, errors, keyFindings, testType: 'anova' }
}

// Correlation specific parser
const parseCorrelationResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const treatmentGroups: ParsedStatResults['treatmentGroups'] = []
  const correlations: ParsedStatResults['correlations'] = []
  const errors: ParsedStatResults['errors'] = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  // Extract correlation coefficients
  const corrMatch = pythonOutput.match(/correlation[:\s]*([\-0-9.]+)/i)
  const pValueMatch = pythonOutput.match(/p-value[:\s]*([0-9.]+)/i)
  
  if (corrMatch) {
    const corrValue = parseFloat(corrMatch[1])
    const strength = Math.abs(corrValue) > 0.8 ? 'Very Strong' : 
                    Math.abs(corrValue) > 0.6 ? 'Strong' :
                    Math.abs(corrValue) > 0.4 ? 'Moderate' : 'Weak'
    
    correlations.push({
      var1: 'Variable 1',
      var2: 'Variable 2',
      correlation: corrValue,
      strength: strength,
      interpretation: `${strength} ${corrValue > 0 ? 'positive' : 'negative'} correlation`
    })
    
    keyFindings.push({
      title: "Correlation Strength",
      value: strength,
      detail: `r = ${corrValue.toFixed(3)}`,
      icon: Activity,
      severity: Math.abs(corrValue) > 0.5 ? 'success' : 'info'
    })
  }
  
  return { treatmentGroups, correlations, errors, keyFindings, testType: 'correlation' }
}

// Chi-Square specific parser
const parseChiSquareResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  keyFindings.push({
    title: "Chi-Square Test",
    value: "Association Analysis",
    detail: "Testing independence between categorical variables",
    icon: CheckCircle,
    severity: 'info'
  })
  
  return { treatmentGroups: [], correlations: [], errors: [], keyFindings, testType: 'chi-square' }
}

// Regression specific parser
const parseRegressionResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  const r2Match = pythonOutput.match(/r-squared[:\s]*([0-9.]+)/i)
  if (r2Match) {
    const r2 = parseFloat(r2Match[1])
    keyFindings.push({
      title: "Model Fit",
      value: `${(r2 * 100).toFixed(1)}% Variance Explained`,
      detail: `R² = ${r2.toFixed(3)}`,
      icon: Target,
      severity: r2 > 0.5 ? 'success' : 'info'
    })
  }
  
  return { treatmentGroups: [], correlations: [], errors: [], keyFindings, testType: 'regression' }
}

// Frequency analysis specific parser
const parseFrequencyResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const dataQuality: Array<{name: string, missing: number, total: number}> = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  lines.forEach(line => {
    const missingMatch = line.match(/^\s*([a-zA-Z_]+)\s+(\d+)\s*$/)
    if (missingMatch && !line.includes('detected') && !line.includes('Missing')) {
      const varName = missingMatch[1]
      const missingCount = parseInt(missingMatch[2])
      
      if (!['patient', 'id'].some(skip => varName.includes(skip))) {
        dataQuality.push({
          name: varName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          missing: missingCount,
          total: 100
        })
      }
    }
  })
  
  const numColsMatch = pythonOutput.match(/Numeric columns detected:\s+(\d+)/)
  if (numColsMatch) {
    keyFindings.push({
      title: "Dataset Overview",
      value: `${numColsMatch[1]} numeric columns`,
      detail: "Data structure analysis completed",
      icon: Target,
      severity: 'info'
    })
  }
  
  if (dataQuality.length > 0) {
    const completeVars = dataQuality.filter(d => d.missing === 0).length
    keyFindings.push({
      title: "Data Quality",
      value: `${completeVars}/${dataQuality.length} variables complete`,
      detail: `${Math.round((completeVars / dataQuality.length) * 100)}% data completeness`,
      icon: completeVars === dataQuality.length ? CheckCircle : AlertTriangle,
      severity: completeVars === dataQuality.length ? 'success' : 'warning'
    })
  }
  
  return { treatmentGroups: [], correlations: [], errors: [], keyFindings, dataQuality, testType: 'frequency' }
}

// Descriptive statistics parser
const parseDescriptiveResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  return parseFrequencyResults(pythonOutput, lines) // Similar to frequency for now
}

// Generic fallback parser
const parseGenericResults = (pythonOutput: string, lines: string[]): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  keyFindings.push({
    title: "Analysis Complete",
    value: "Results Available",
    detail: "Statistical analysis has been performed",
    icon: CheckCircle,
    severity: 'info'
  })
  
  return { treatmentGroups: [], correlations: [], errors: [], keyFindings, testType: 'generic' }
}

export function MedicalStatsDashboard({ isOpen, onClose, pythonResults, analysisType }: MedicalStatsDashboardProps) {
  const [activeTab, setActiveTab] = useState('summary')
  
  if (!isOpen) return null

  const parsedData = parseStatisticalResults(pythonResults)
  
  // Dynamic tab generation based on test type
  const getTabsForTestType = (testType?: string) => {
    const baseTabs = [
      { id: 'summary', label: 'Summary', icon: TrendingUp }
    ]
    
    switch (testType) {
      case 't-test':
      case 'paired-t-test':
        return [
          ...baseTabs,
          { id: 'comparison', label: 'Group Comparison', icon: Users },
          { id: 'interpretation', label: 'Clinical Interpretation', icon: Activity },
          { id: 'errors', label: 'Issues', icon: AlertTriangle }
        ]
      case 'anova':
        return [
          ...baseTabs,
          { id: 'groups', label: 'All Groups', icon: Users },
          { id: 'posthoc', label: 'Post-hoc Tests', icon: Activity },
          { id: 'errors', label: 'Issues', icon: AlertTriangle }
        ]
      case 'correlation':
        return [
          ...baseTabs,
          { id: 'correlations', label: 'Correlations', icon: Activity },
          { id: 'interpretation', label: 'Interpretation', icon: Target },
          { id: 'errors', label: 'Issues', icon: AlertTriangle }
        ]
      case 'frequency':
        return [
          ...baseTabs,
          { id: 'dataQuality', label: 'Data Quality', icon: CheckCircle },
          { id: 'frequencies', label: 'Frequencies', icon: BarChart3 },
          { id: 'errors', label: 'Issues', icon: AlertTriangle }
        ]
      default:
        return [
          ...baseTabs,
          { id: 'dataQuality', label: 'Data Quality', icon: CheckCircle },
          { id: 'correlations', label: 'Correlations', icon: Activity },
          { id: 'comparison', label: 'Comparison', icon: Users },
          { id: 'errors', label: 'Issues', icon: AlertTriangle }
        ]
    }
  }

  const tabs = getTabsForTestType(parsedData.testType)

  const getSeverityColors = (severity: string) => {
    switch (severity) {
      case 'success':
        return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-600' }
      case 'warning':
        return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', icon: 'text-yellow-600' }
      case 'error':
        return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-600' }
      default:
        return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-600' }
    }
  }

  return (
    <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden border">
        {/* Header */}
        <div className="p-6 border-b bg-slate-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Brain className="h-6 w-6 text-blue-600" />
                Medical Statistical Analysis Dashboard
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {parsedData.testType ? `${parsedData.testType.toUpperCase()} Analysis` : analysisType || 'Statistical Analysis'} - Visual Intelligence Summary
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <Download className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Share2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Dynamic Tab Navigation */}
        <div className="border-b bg-white">
          <div className="px-6">
            <div className="flex gap-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 border-b-2 transition-colors ${
                    activeTab === tab.id 
                      ? 'border-blue-500 text-blue-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Content based on test type */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'summary' && (
            <div className="space-y-6">
              {/* Test-specific summary header */}
              {parsedData.testType && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="p-4">
                    <h3 className="text-lg font-semibold text-blue-800 mb-2">
                      📊 {parsedData.testType.replace('-', ' ').toUpperCase()} Analysis
                    </h3>
                    <p className="text-sm text-blue-700">
                      {getTestDescription(parsedData.testType)}
                    </p>
                  </CardContent>
                </Card>
              )}
              
              {/* Key Findings Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {parsedData.keyFindings.map((finding, index) => {
                  const colors = getSeverityColors(finding.severity)
                  return (
                    <Card key={index} className={`${colors.bg} ${colors.border} border-l-4`}>
                      <CardContent className="p-4">
                        <div className="flex items-center mb-2">
                          <finding.icon className={`h-5 w-5 ${colors.icon} mr-2`} />
                          <h3 className={`text-sm font-medium ${colors.text}`}>
                            {finding.title}
                          </h3>
                        </div>
                        <p className={`text-lg font-bold ${colors.text} mb-1`}>
                          {finding.value}
                        </p>
                        <p className={`text-xs ${colors.text} opacity-80`}>
                          {finding.detail}
                        </p>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              {/* Test-specific visualizations */}
              {parsedData.testType === 't-test' && parsedData.treatmentGroups.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Group Comparison</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* T-test specific chart */}
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={parsedData.treatmentGroups}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="change" fill="#8884d8" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Raw output fallback when no specific parsing is available */}
          {parsedData.keyFindings.length === 0 && (
            <div className="text-center py-8">
              <Info className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p className="text-lg font-medium mb-2">Analysis Results</p>
              <div className="bg-slate-50 rounded-lg p-4 max-w-4xl mx-auto">
                <div className="text-left">
                  <h4 className="font-medium mb-2">Python Output:</h4>
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">
                    {pythonResults}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dataQuality' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Data Quality Assessment</CardTitle>
                </CardHeader>
                <CardContent>
                  {parsedData.dataQuality && parsedData.dataQuality.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {parsedData.dataQuality.map((variable, index) => (
                          <div key={index} className="p-4 border rounded-lg bg-slate-50">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-sm">{variable.name}</h4>
                              <Badge variant={variable.missing === 0 ? 'default' : 'destructive'}>
                                {variable.missing === 0 ? 'Complete' : `${variable.missing} missing`}
                              </Badge>
                            </div>
                            <div className="text-xs text-gray-600">
                              Data completeness: {variable.missing === 0 ? '100%' : `${((variable.total - variable.missing) / variable.total * 100).toFixed(1)}%`}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Summary */}
                      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium text-blue-800 mb-2">Quality Summary</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-blue-600">Total Variables</div>
                            <div className="font-semibold text-lg">{parsedData.dataQuality.length}</div>
                          </div>
                          <div>
                            <div className="text-blue-600">Complete Variables</div>
                            <div className="font-semibold text-lg">
                              {parsedData.dataQuality.filter(d => d.missing === 0).length}
                            </div>
                          </div>
                          <div>
                            <div className="text-blue-600">Variables with Missing</div>
                            <div className="font-semibold text-lg">
                              {parsedData.dataQuality.filter(d => d.missing > 0).length}
                            </div>
                          </div>
                          <div>
                            <div className="text-blue-600">Overall Quality</div>
                            <div className="font-semibold text-lg">
                              {(parsedData.dataQuality.filter(d => d.missing === 0).length / parsedData.dataQuality.length * 100).toFixed(0)}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="text-gray-500 mb-4">
                        <Info className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                        <p className="text-lg font-medium">Data Analysis Results</p>
                        <p className="text-sm">Your frequency analysis results show:</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-4 max-w-2xl mx-auto">
                        <div className="text-left">
                          <h4 className="font-medium mb-2">Python Output Summary:</h4>
                          <div className="text-sm space-y-1 text-gray-700">
                            {pythonResults.split('\n').slice(0, 15).map((line, i) => (
                              <div key={i} className="font-mono text-xs">{line}</div>
                            ))}
                            {pythonResults.split('\n').length > 15 && (
                              <div className="text-xs text-gray-500 mt-2">... and {pythonResults.split('\n').length - 15} more lines</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'correlations' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Variable Correlations</CardTitle>
                </CardHeader>
                <CardContent>
                  {parsedData.correlations.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {parsedData.correlations.map((corr, index) => (
                        <div key={index} className="p-4 border rounded-lg bg-slate-50">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">
                              {corr.var1} ↔ {corr.var2}
                            </span>
                            <Badge variant={Math.abs(corr.correlation) > 0.8 ? 'destructive' : 'secondary'}>
                              {corr.strength}
                            </Badge>
                          </div>
                          <div className="text-2xl font-bold mb-2">
                            r = {corr.correlation.toFixed(3)}
                          </div>
                          <div className="text-sm text-gray-600">
                            {corr.interpretation}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No correlation data detected in results
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'dataQuality' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Data Quality Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  {parsedData.dataQuality && parsedData.dataQuality.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {parsedData.dataQuality.map((item, index) => (
                          <div key={index} className={`p-4 border rounded-lg ${
                            item.missing === 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-sm">{item.name}</h4>
                              {item.missing === 0 ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                              )}
                            </div>
                            <div className="text-lg font-bold mb-1">
                              {item.missing === 0 ? 'Complete' : `${item.missing} missing`}
                            </div>
                            <div className="text-xs text-gray-600">
                              {item.missing === 0 ? 'No missing values' : `${((item.missing / item.total) * 100).toFixed(1)}% missing`}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="font-medium text-blue-800 mb-2">📊 Data Quality Summary</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-blue-600 mb-1">Total Variables</div>
                            <div className="font-semibold text-lg">{parsedData.dataQuality.length}</div>
                          </div>
                          <div>
                            <div className="text-blue-600 mb-1">Complete Variables</div>
                            <div className="font-semibold text-lg">
                              {parsedData.dataQuality.filter(d => d.missing === 0).length}
                            </div>
                          </div>
                          <div>
                            <div className="text-blue-600 mb-1">Variables with Missing</div>
                            <div className="font-semibold text-lg">
                              {parsedData.dataQuality.filter(d => d.missing > 0).length}
                            </div>
                          </div>
                          <div>
                            <div className="text-blue-600 mb-1">Data Completeness</div>
                            <div className="font-semibold text-lg">
                              {Math.round((parsedData.dataQuality.filter(d => d.missing === 0).length / parsedData.dataQuality.length) * 100)}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Info className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No data quality information available</p>
                      <p className="text-sm">Run data profiling analysis to see missing value patterns</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'comparison' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Treatment Group Comparison</CardTitle>
                </CardHeader>
                <CardContent>
                  {parsedData.treatmentGroups.length > 0 ? (
                    <div className="space-y-4">
                      {parsedData.treatmentGroups.map((group, index) => (
                        <div key={index} className="border rounded-lg p-4 bg-slate-50">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-lg font-semibold">{group.name}</h4>
                            <Badge 
                              variant={group.status === 'Highly Effective' ? 'default' : 'secondary'}
                              className={group.status === 'Highly Effective' ? 'bg-green-100 text-green-800' : ''}
                            >
                              {group.status}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <div className="text-gray-600 mb-1">Mean Change</div>
                              <div className="font-semibold text-lg">
                                {group.change > 0 ? '+' : ''}{group.change.toFixed(1)} mmHg
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600 mb-1">Sample Size</div>
                              <div className="font-semibold text-lg">{group.count} patients</div>
                            </div>
                            <div>
                              <div className="text-gray-600 mb-1">Std Deviation</div>
                              <div className="font-semibold text-lg">{group.std.toFixed(2)}</div>
                            </div>
                            <div>
                              <div className="text-gray-600 mb-1">Consistency</div>
                              <div className="font-semibold text-lg">
                                {group.std < 2 ? 'High' : group.std < 3 ? 'Moderate' : 'Variable'}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No treatment group data detected in results
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'errors' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-red-600">Analysis Issues Detected</CardTitle>
                </CardHeader>
                <CardContent>
                  {parsedData.errors.length > 0 ? (
                    <div className="space-y-4">
                      {parsedData.errors.map((error, index) => (
                        <div key={index} className="p-4 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-start">
                            <AlertTriangle className="h-5 w-5 text-red-600 mr-3 mt-0.5" />
                            <div>
                              <h4 className="font-medium text-red-800 mb-2">
                                {error.type.replace('_', ' ').toUpperCase()}
                              </h4>
                              <p className="text-sm text-red-700 mb-2">
                                <strong>Error:</strong> {error.message}
                              </p>
                              <p className="text-sm text-red-700">
                                <strong>Suggestion:</strong> {error.suggestion}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                      <p className="text-green-700 font-medium">No analysis issues detected</p>
                      <p className="text-sm text-gray-600">Your statistical analysis ran successfully</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Helper function to get test descriptions
const getTestDescription = (testType: string): string => {
  switch (testType) {
    case 't-test':
      return 'Comparing means between two independent groups to test for significant differences.'
    case 'paired-t-test':
      return 'Comparing paired observations (before/after, matched samples) for significant changes.'
    case 'anova':
      return 'Analyzing variance across multiple groups to test for significant differences between group means.'
    case 'correlation':
      return 'Measuring the strength and direction of linear relationships between variables.'
    case 'frequency':
      return 'Analyzing data distribution, missing values, and variable frequencies.'
    case 'chi-square':
      return 'Testing for independence or association between categorical variables.'
    case 'regression':
      return 'Modeling relationships between dependent and independent variables.'
    default:
      return 'Statistical analysis completed with interpretable results.'
  }
}
