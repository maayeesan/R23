'use client'

import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, AlertTriangle, CheckCircle, Info, X, Download, Share2, Users, Target, Activity, Eye, Brain } from 'lucide-react'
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

// Function to detect what type of statistical test was performed
const detectStatisticalTestType = (output: string): string => {
  const lowerOutput = output.toLowerCase()
  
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
const parseTTestResults = (pythonOutput: string): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  // Extract t-test statistics
  const tStatMatch = pythonOutput.match(/t-statistic[:\\s]*([\\-0-9.]+)/i)
  const pValueMatch = pythonOutput.match(/p-value[:\\s]*([0-9.]+)/i)
  
  if (tStatMatch && pValueMatch) {
    const tStat = parseFloat(tStatMatch[1])
    const pValue = parseFloat(pValueMatch[1])
    const isSignificant = pValue < 0.05
    
    keyFindings.push({
      title: \"T-Test Results\",
      value: isSignificant ? \"Significant Difference\" : \"No Significant Difference\",
      detail: `t = ${tStat.toFixed(3)}, p = ${pValue.toFixed(4)}`,
      icon: isSignificant ? CheckCircle : AlertTriangle,
      severity: isSignificant ? 'success' : 'warning'
    })
    
    keyFindings.push({
      title: \"Statistical Power\",
      value: isSignificant ? \"Strong Evidence\" : \"Insufficient Evidence\",
      detail: `Alpha level: 0.05`,
      icon: Target,
      severity: 'info'
    })
  }
  
  return { 
    treatmentGroups: [], 
    correlations: [], 
    errors: [], 
    keyFindings, 
    testType: 't-test' 
  }
}

// Frequency analysis specific parser
const parseFrequencyResults = (pythonOutput: string): ParsedStatResults => {
  const lines = pythonOutput.split('\n')
  const dataQuality: Array<{name: string, missing: number, total: number}> = []
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  lines.forEach(line => {
    const missingMatch = line.match(/^\\s*([a-zA-Z_]+)\\s+(\\d+)\\s*$/)
    if (missingMatch && !line.includes('detected') && !line.includes('Missing')) {
      const varName = missingMatch[1]
      const missingCount = parseInt(missingMatch[2])
      
      if (!['patient', 'id'].some(skip => varName.includes(skip))) {
        dataQuality.push({
          name: varName.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase()),
          missing: missingCount,
          total: 100
        })
      }
    }
  })
  
  const numColsMatch = pythonOutput.match(/Numeric columns detected:\\s+(\\d+)/)
  if (numColsMatch) {
    keyFindings.push({
      title: \"Dataset Overview\",
      value: `${numColsMatch[1]} numeric columns`,
      detail: \"Data structure analysis completed\",
      icon: Target,
      severity: 'info'
    })
  }
  
  if (dataQuality.length > 0) {
    const completeVars = dataQuality.filter(d => d.missing === 0).length
    keyFindings.push({
      title: \"Data Quality\",
      value: `${completeVars}/${dataQuality.length} variables complete`,
      detail: `${Math.round((completeVars / dataQuality.length) * 100)}% data completeness`,
      icon: completeVars === dataQuality.length ? CheckCircle : AlertTriangle,
      severity: completeVars === dataQuality.length ? 'success' : 'warning'
    })
  }
  
  return { 
    treatmentGroups: [], 
    correlations: [], 
    errors: [], 
    keyFindings, 
    dataQuality, 
    testType: 'frequency' 
  }
}

// Generic fallback parser
const parseGenericResults = (pythonOutput: string): ParsedStatResults => {
  const keyFindings: ParsedStatResults['keyFindings'] = []
  
  keyFindings.push({
    title: \"Analysis Complete\",
    value: \"Results Available\",
    detail: \"Statistical analysis has been performed\",
    icon: CheckCircle,
    severity: 'info'
  })
  
  return { 
    treatmentGroups: [], 
    correlations: [], 
    errors: [], 
    keyFindings, 
    testType: 'generic' 
  }
}

// Enhanced parser function to detect different statistical test types
const parseStatisticalResults = (pythonOutput: string): ParsedStatResults => {
  console.log('🔍 Dashboard: Parsing Python output:', pythonOutput.substring(0, 200))
  
  // Detect the type of statistical test being performed
  const testType = detectStatisticalTestType(pythonOutput)
  console.log('📊 Dashboard: Detected test type:', testType)
  
  // Parse based on detected test type
  switch (testType) {
    case 't-test':
    case 'paired-t-test':
      return parseTTestResults(pythonOutput)
    case 'frequency':
    case 'descriptive':
      return parseFrequencyResults(pythonOutput)
    default:
      return parseGenericResults(pythonOutput)
  }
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
          { id: 'interpretation', label: 'Clinical Interpretation', icon: Activity },
          { id: 'assumptions', label: 'Test Assumptions', icon: AlertTriangle }
        ]
      case 'frequency':
        return [
          ...baseTabs,
          { id: 'dataQuality', label: 'Data Quality', icon: CheckCircle },
          { id: 'patterns', label: 'Data Patterns', icon: Activity }
        ]
      default:
        return [
          ...baseTabs,
          { id: 'details', label: 'Details', icon: Info },
          { id: 'rawOutput', label: 'Raw Output', icon: Activity }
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
    <div className=\"fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4\">
      <div className=\"bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden border\">
        {/* Header */}
        <div className=\"p-6 border-b bg-slate-50\">
          <div className=\"flex items-center justify-between\">
            <div>
              <h2 className=\"text-2xl font-bold text-gray-900 flex items-center gap-2\">
                <Brain className=\"h-6 w-6 text-blue-600\" />
                Medical Statistical Analysis Dashboard
              </h2>
              <p className=\"text-sm text-gray-600 mt-1\">
                {parsedData.testType ? `${parsedData.testType.replace('-', ' ').toUpperCase()} Analysis` : analysisType || 'Statistical Analysis'} - Dynamic Intelligence Summary
              </p>
            </div>
            <div className=\"flex items-center gap-2\">
              <Button variant=\"ghost\" size=\"sm\">
                <Download className=\"h-4 w-4\" />
              </Button>
              <Button variant=\"ghost\" size=\"sm\">
                <Share2 className=\"h-4 w-4\" />
              </Button>
              <Button variant=\"ghost\" size=\"sm\" onClick={onClose}>
                <X className=\"h-4 w-4\" />
              </Button>
            </div>
          </div>
        </div>

        {/* Dynamic Tab Navigation */}
        <div className=\"border-b bg-white\">
          <div className=\"px-6\">
            <div className=\"flex gap-8\">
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
                  <tab.icon className=\"h-4 w-4\" />
                  <span className=\"text-sm font-medium\">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Content */}
        <div className=\"p-6 overflow-y-auto max-h-[calc(90vh-200px)]\">
          {activeTab === 'summary' && (
            <div className=\"space-y-6\">
              {/* Test-specific summary header */}
              {parsedData.testType && (
                <Card className=\"bg-blue-50 border-blue-200\">
                  <CardContent className=\"p-4\">
                    <h3 className=\"text-lg font-semibold text-blue-800 mb-2\">
                      📊 {parsedData.testType.replace('-', ' ').toUpperCase()} Analysis
                    </h3>
                    <p className=\"text-sm text-blue-700\">
                      {getTestDescription(parsedData.testType)}
                    </p>
                  </CardContent>
                </Card>
              )}
              
              {/* Key Findings Cards */}
              <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4\">
                {parsedData.keyFindings.map((finding, index) => {
                  const colors = getSeverityColors(finding.severity)
                  return (
                    <Card key={index} className={`${colors.bg} ${colors.border} border-l-4`}>
                      <CardContent className=\"p-4\">
                        <div className=\"flex items-center mb-2\">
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
            </div>
          )}

          {activeTab === 'dataQuality' && parsedData.dataQuality && (
            <div className=\"space-y-6\">
              <Card>
                <CardHeader>
                  <CardTitle>Data Quality Assessment</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4\">
                    {parsedData.dataQuality.map((item, index) => (
                      <div key={index} className={`p-4 border rounded-lg ${
                        item.missing === 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
                      }`}>
                        <div className=\"flex items-center justify-between mb-2\">
                          <h4 className=\"font-medium text-sm\">{item.name}</h4>
                          {item.missing === 0 ? (
                            <CheckCircle className=\"h-4 w-4 text-green-600\" />
                          ) : (
                            <AlertTriangle className=\"h-4 w-4 text-yellow-600\" />
                          )}
                        </div>
                        <div className=\"text-lg font-bold mb-1\">
                          {item.missing === 0 ? 'Complete' : `${item.missing} missing`}
                        </div>
                        <div className=\"text-xs text-gray-600\">
                          {item.missing === 0 ? 'No missing values' : 'Requires attention'}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'rawOutput' && (
            <div className=\"space-y-6\">
              <Card>
                <CardHeader>
                  <CardTitle>Complete Python Output</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className=\"bg-slate-50 rounded-lg p-4\">
                    <pre className=\"text-sm text-gray-700 whitespace-pre-wrap font-mono overflow-x-auto\">
                      {pythonResults}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Fallback when no specific content is available */}
          {activeTab !== 'summary' && activeTab !== 'dataQuality' && activeTab !== 'rawOutput' && (
            <div className=\"text-center py-8\">
              <Info className=\"h-12 w-12 mx-auto mb-3 text-gray-400\" />
              <p className=\"text-lg font-medium mb-2\">{parsedData.testType ? `${parsedData.testType.toUpperCase()} Analysis` : 'Analysis'} Details</p>
              <p className=\"text-sm text-gray-600\">This section will show {activeTab} information when available.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}