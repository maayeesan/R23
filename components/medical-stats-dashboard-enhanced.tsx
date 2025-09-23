'use client'

import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, AlertTriangle, CheckCircle, Info, X, Download, Share2, Target, Activity, Brain, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ParsedStatResults {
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

// Enhanced test detection
const detectStatisticalTestType = (output: string): string => {
  const lowerOutput = output.toLowerCase()
  
  if (lowerOutput.includes('paired t-test')) return 'paired-t-test'
  if (lowerOutput.includes('t-test') || lowerOutput.includes('t-statistic')) return 't-test'
  if (lowerOutput.includes('anova') || lowerOutput.includes('f-statistic')) return 'anova'
  if (lowerOutput.includes('correlation')) return 'correlation'
  if (lowerOutput.includes('frequency') || lowerOutput.includes('value_counts') || lowerOutput.includes('missing values')) return 'frequency'
  if (lowerOutput.includes('describe')) return 'descriptive'
  
  return 'generic'
}

// Enhanced frequency parser
const parseFrequencyResults = (pythonOutput: string): ParsedStatResults => {
  const lines = pythonOutput.split('\n')
  const dataQuality: Array<{name: string, missing: number, total: number}> = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  let totalRows = 0
  
  // Extract dataset size
  const shapeMatch = pythonOutput.match(/\((\d+),\s*\d+\)/)
  if (shapeMatch) {
    totalRows = parseInt(shapeMatch[1])
  }
  
  // Enhanced missing value detection
  lines.forEach(line => {
    const missingPatterns = [
      /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s+(\d+)\s*$/,
      /([a-zA-Z_][a-zA-Z0-9_]*).*?(\d+)\s*missing/i,
    ]
    
    for (const pattern of missingPatterns) {
      const match = line.match(pattern)
      if (match && !line.includes('detected') && !line.includes('Numeric columns')) {
        const varName = match[1]
        const missingCount = parseInt(match[2])
        
        if (!['patient', 'id', 'index', 'dtype'].some(skip => 
            varName.toLowerCase().includes(skip.toLowerCase()))) {
          
          const cleanName = varName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
          
          if (!dataQuality.find(d => d.name === cleanName)) {
            dataQuality.push({
              name: cleanName,
              missing: missingCount,
              total: totalRows || 100
            })
          }
        }
        break
      }
    }
  })
  
  // Generate key findings
  const numColsMatch = pythonOutput.match(/Numeric columns detected:\s*(\d+)/)
  if (numColsMatch) {
    keyFindings.push({
      title: "Dataset Structure",
      value: `${numColsMatch[1]} numeric columns`,
      detail: totalRows ? `${totalRows} total observations` : "Structure analyzed",
      icon: BarChart3,
      severity: 'info'
    })
  }
  
  if (dataQuality.length > 0) {
    const completeVars = dataQuality.filter(d => d.missing === 0).length
    const completenessRate = Math.round((completeVars / dataQuality.length) * 100)
    
    keyFindings.push({
      title: "Data Completeness",
      value: `${completenessRate}% complete`,
      detail: `${completeVars}/${dataQuality.length} variables are complete`,
      icon: completenessRate >= 90 ? CheckCircle : AlertTriangle,
      severity: completenessRate >= 90 ? 'success' : 'warning'
    })
  }
  
  // Fallback findings
  if (keyFindings.length === 0) {
    keyFindings.push({
      title: "Frequency Analysis Complete",
      value: "Data processed",
      detail: "Frequency analysis has been performed on the dataset",
      icon: CheckCircle,
      severity: 'info'
    })
    
    // Extract any numeric patterns
    const numberMatches = pythonOutput.match(/\d+/g)
    if (numberMatches && numberMatches.length > 0) {
      keyFindings.push({
        title: "Numerical Data Found",
        value: `${numberMatches.length} numeric values`,
        detail: "Quantitative data detected in analysis results",
        icon: Target,
        severity: 'info'
      })
    }
  }
  
  return { 
    keyFindings, 
    dataQuality,
    testType: 'frequency' 
  }
}

// T-Test parser
const parseTTestResults = (pythonOutput: string): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  const tStatMatch = pythonOutput.match(/t-statistic[:\s]*([-\d.]+)/i)
  const pValueMatch = pythonOutput.match(/p-value[:\s]*([\d.e-]+)/i)
  
  if (tStatMatch && pValueMatch) {
    const tStat = parseFloat(tStatMatch[1])
    const pValue = parseFloat(pValueMatch[1])
    const isSignificant = pValue < 0.05
    
    keyFindings.push({
      title: "T-Test Results",
      value: isSignificant ? "Significant Difference" : "No Significant Difference",
      detail: `t = ${tStat.toFixed(3)}, p = ${pValue < 0.001 ? '<0.001' : pValue.toFixed(4)}`,
      icon: isSignificant ? CheckCircle : AlertTriangle,
      severity: isSignificant ? 'success' : 'warning'
    })
    
    keyFindings.push({
      title: "Clinical Interpretation",
      value: isSignificant ? "Clinically Relevant" : "Further Investigation Needed",
      detail: isSignificant ? "Results show statistically significant difference" : "Consider clinical context and sample size",
      icon: Activity,
      severity: isSignificant ? 'success' : 'info'
    })
  }
  
  return { keyFindings, testType: 't-test' }
}

// Enhanced regression parser
const parseRegressionResults = (pythonOutput: string): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  const lines = pythonOutput.split('\n')
  
  // Look for regression coefficients and statistics
  let coefficientFound = false
  let rSquared: number | undefined
  let pValues: string[] = []
  
  // Extract R-squared
  const rSquaredMatch = pythonOutput.match(/R-squared.*?([0-9.]+)/i)
  if (rSquaredMatch) {
    rSquared = parseFloat(rSquaredMatch[1])
  }
  
  // Extract coefficient information
  const coeffMatches = pythonOutput.match(/baseline_systolic_bp\s*([\-0-9.]+)/)
  if (coeffMatches) {
    const coeff = parseFloat(coeffMatches[1])
    coefficientFound = true
    
    keyFindings.push({
      title: "Regression Coefficient",
      value: coeff > 0 ? "Positive Association" : "Negative Association",
      detail: `β = ${coeff.toFixed(4)} (baseline systolic BP effect)`,
      icon: coeff > 0 ? TrendingUp : Target,
      severity: Math.abs(coeff) > 0.1 ? 'info' : 'warning'
    })
    
    // Clinical interpretation
    const effect = Math.abs(coeff)
    let interpretation = ''
    if (effect < 0.1) interpretation = 'Minimal clinical effect'
    else if (effect < 0.3) interpretation = 'Small clinical effect' 
    else if (effect < 0.5) interpretation = 'Moderate clinical effect'
    else interpretation = 'Large clinical effect'
    
    keyFindings.push({
      title: "Clinical Significance",
      value: interpretation,
      detail: `Effect size: ${effect.toFixed(3)}`,
      icon: Activity,
      severity: effect > 0.3 ? 'success' : 'info'
    })
  }
  
  // Model fit assessment
  if (rSquared !== undefined) {
    const fit = rSquared > 0.7 ? 'Excellent' : rSquared > 0.5 ? 'Good' : rSquared > 0.3 ? 'Moderate' : 'Poor'
    keyFindings.push({
      title: "Model Fit",
      value: `${fit} (R² = ${rSquared.toFixed(3)})`,
      detail: `${Math.round(rSquared * 100)}% of variance explained`,
      icon: rSquared > 0.5 ? CheckCircle : AlertTriangle,
      severity: rSquared > 0.5 ? 'success' : 'warning'
    })
  }
  
  // General regression analysis indicator
  if (pythonOutput.includes('smf.ols') || pythonOutput.includes('statsmodels') || coefficientFound) {
    keyFindings.push({
      title: "Analysis Type",
      value: "Linear Regression Complete",
      detail: "Regression coefficients analyzed for predictive relationships",
      icon: BarChart3,
      severity: 'info'
    })
  }
  
  // Visualization detected
  if (pythonOutput.includes('barplot') || pythonOutput.includes('bar chart') || pythonOutput.includes('plt.show') || pythonOutput.includes('VISUALIZATION GENERATED')) {
    keyFindings.push({
      title: "Visualization Created",
      value: "Coefficient Bar Plot",
      detail: "Bar plot showing regression coefficient magnitudes and directions",
      icon: BarChart3,
      severity: 'success'
    })
  }
  
  return { 
    keyFindings,
    testType: 'regression'
  }
}

// Generic fallback parser
const parseGenericResults = (pythonOutput: string): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  const hasStatistics = pythonOutput.match(/\b(mean|median|std|correlation|p-value|statistic)\b/gi)
  
  if (hasStatistics) {
    keyFindings.push({
      title: "Statistical Analysis Detected",
      value: `${hasStatistics.length} statistical measures`,
      detail: "Multiple statistical computations identified",
      icon: Activity,
      severity: 'info'
    })
  }
  
  keyFindings.push({
    title: "Analysis Complete",
    value: "Results Available",
    detail: "Statistical computation has been completed successfully",
    icon: CheckCircle,
    severity: 'success'
  })
  
  return { keyFindings, testType: 'generic' }
}

// Main parser
const parseStatisticalResults = (pythonOutput: string): ParsedStatResults => {
  const testType = detectStatisticalTestType(pythonOutput)
  
  switch (testType) {
    case 't-test':
    case 'paired-t-test':
      return parseTTestResults(pythonOutput)
    case 'regression':
      return parseRegressionResults(pythonOutput)
    case 'frequency':
    case 'descriptive':
      return parseFrequencyResults(pythonOutput)
    default:
      return parseGenericResults(pythonOutput)
  }
}

export function MedicalStatsDashboard({ isOpen, onClose, pythonResults }: MedicalStatsDashboardProps) {
  const [activeTab, setActiveTab] = useState('summary')
  
  if (!isOpen) return null

  const parsedData = parseStatisticalResults(pythonResults)
  
  const tabs = [
    { id: 'summary', label: 'Summary', icon: TrendingUp },
    { id: 'dataQuality', label: 'Data Quality', icon: CheckCircle },
    { id: 'rawOutput', label: 'Raw Output', icon: Info }
  ]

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
        <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Brain className="h-6 w-6 text-blue-600" />
                Enhanced Medical Statistics Dashboard
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {parsedData.testType ? 
                  `${parsedData.testType.replace('-', ' ').toUpperCase()} Analysis` : 
                  'Statistical Analysis'
                } - Dynamic Intelligence & Clinical Insights
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm"><Download className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm"><Share2 className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm" onClick={onClose}><X className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>

        <div className="border-b bg-white">
          <div className="px-6">
            <div className="flex gap-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 border-b-2 transition-colors font-medium ${
                    activeTab === tab.id 
                      ? 'border-blue-500 text-blue-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span className="text-sm">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'summary' && (
            <div className="space-y-6">
              <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold text-blue-800 mb-3 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    {parsedData.testType?.replace('-', ' ').toUpperCase() || 'STATISTICAL'} Analysis Results
                  </h3>
                  <p className="text-blue-700 leading-relaxed">
                    Advanced statistical analysis with dynamic content interpretation based on your specific test type.
                  </p>
                </CardContent>
              </Card>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {parsedData.keyFindings.map((finding, index) => {
                  const colors = getSeverityColors(finding.severity)
                  return (
                    <Card key={index} className={`${colors.bg} ${colors.border} border-l-4 hover:shadow-md transition-shadow`}>
                      <CardContent className="p-4">
                        <div className="flex items-center mb-3">
                          <finding.icon className={`h-5 w-5 ${colors.icon} mr-2`} />
                          <h3 className={`text-sm font-semibold ${colors.text}`}>
                            {finding.title}
                          </h3>
                        </div>
                        <p className={`text-lg font-bold ${colors.text} mb-2`}>
                          {finding.value}
                        </p>
                        <p className={`text-xs ${colors.text} opacity-90 leading-relaxed`}>
                          {finding.detail}
                        </p>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {activeTab === 'dataQuality' && parsedData.dataQuality && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    Data Quality Assessment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {parsedData.dataQuality.map((item, index) => {
                      const completeness = ((item.total - item.missing) / item.total) * 100
                      return (
                        <div key={index} className={`p-4 border rounded-lg ${
                          item.missing === 0 ? 'bg-green-50 border-green-200' : 
                          completeness > 80 ? 'bg-yellow-50 border-yellow-200' :
                          'bg-red-50 border-red-200'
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
                            {item.missing === 0 ? 'Complete' : `${Math.round(completeness)}% complete`}
                          </div>
                          <div className="text-xs text-gray-600">
                            {item.missing === 0 ? 'No missing values detected' : 
                             `${item.missing}/${item.total} missing values`}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'rawOutput' && (
            <Card>
              <CardHeader>
                <CardTitle>Complete Python Output</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-50 rounded-lg p-4">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono overflow-x-auto">
                    {pythonResults}
                  </pre>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}