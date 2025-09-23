/**
 * Data Context Analyzer - Intelligent data understanding system
 * Analyzes datasets and provides context-aware responses
 */

export interface DataColumn {
  name: string
  type: 'numeric' | 'categorical' | 'datetime' | 'text'
  uniqueValues?: number
  nullCount?: number
  sampleValues?: any[]
  medicalContext?: string
  statisticalRole?: 'outcome' | 'predictor' | 'demographic' | 'temporal'
}

export interface DataContext {
  fileName: string
  rowCount: number
  columnCount: number
  columns: DataColumn[]
  datasetType: 'clinical_trial' | 'survey' | 'longitudinal' | 'cross_sectional' | 'unknown'
  medicalDomain?: string
  timePoints?: string[]
  primaryOutcomes?: string[]
  potentialAnalyses: string[]
  dataQualityIssues: string[]
}

export interface AnalysisSuggestion {
  name: string
  description: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  requiredColumns: string[]
  medicalRelevance: string
  expectedOutput: string
}

export class DataContextAnalyzer {
  private medicalTerms = {
    bloodPressure: ['bp', 'blood_pressure', 'systolic', 'diastolic', 'hypertension'],
    demographics: ['age', 'gender', 'sex', 'ethnicity', 'race', 'height', 'weight', 'bmi'],
    cardiac: ['ecg', 'heart_rate', 'cardiac', 'cardiovascular', 'cholesterol'],
    clinical: ['treatment', 'drug', 'medication', 'dose', 'intervention'],
    outcomes: ['outcome', 'response', 'efficacy', 'adverse', 'side_effect'],
    temporal: ['baseline', 'week', 'month', 'follow_up', 'visit', 'day'],
    biomarkers: ['biomarker', 'lab', 'glucose', 'hba1c', 'creatinine', 'ldl', 'hdl'],
    quality: ['quality_of_life', 'qol', 'satisfaction', 'pain', 'function']
  }

  analyzeDataset(data: any[], fileName: string): DataContext {
    if (!data || data.length === 0) {
      throw new Error('No data provided for analysis')
    }

    const columns = this.analyzeColumns(data)
    const datasetType = this.inferDatasetType(columns, fileName)
    const medicalDomain = this.identifyMedicalDomain(columns)
    const timePoints = this.extractTimePoints(columns)
    const primaryOutcomes = this.identifyPrimaryOutcomes(columns)
    const potentialAnalyses = this.generateColumnBasedAnalysisSuggestions(columns, datasetType)
    const dataQualityIssues = this.assessDataQuality(data, columns)

    return {
      fileName,
      rowCount: data.length,
      columnCount: columns.length,
      columns,
      datasetType,
      medicalDomain,
      timePoints,
      primaryOutcomes,
      potentialAnalyses,
      dataQualityIssues
    }
  }

  private analyzeColumns(data: any[]): DataColumn[] {
    const firstRow = data[0]
    if (!firstRow) return []

    return Object.keys(firstRow).map(columnName => {
      const column: DataColumn = {
        name: columnName,
        type: this.inferColumnType(data, columnName),
        uniqueValues: this.countUniqueValues(data, columnName),
        nullCount: this.countNullValues(data, columnName),
        sampleValues: this.getSampleValues(data, columnName),
        medicalContext: this.identifyMedicalContext(columnName),
        statisticalRole: this.inferStatisticalRole(columnName)
      }
      
      return column
    })
  }

  private inferColumnType(data: any[], columnName: string): 'numeric' | 'categorical' | 'datetime' | 'text' {
    const values = data.map(row => row[columnName]).filter(v => v !== null && v !== undefined && v !== '')
    
    if (values.length === 0) return 'text'

    // Check for numeric
    const numericValues = values.filter(v => !isNaN(parseFloat(v)))
    if (numericValues.length > values.length * 0.8) return 'numeric'

    // Check for datetime
    const datePattern = /\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}/
    if (values.some(v => datePattern.test(String(v)))) return 'datetime'

    // Check for categorical (limited unique values)
    const uniqueCount = new Set(values).size
    if (uniqueCount <= Math.min(20, values.length * 0.1)) return 'categorical'

    return 'text'
  }

  private countUniqueValues(data: any[], columnName: string): number {
    const values = data.map(row => row[columnName]).filter(v => v !== null && v !== undefined)
    return new Set(values).size
  }

  private countNullValues(data: any[], columnName: string): number {
    return data.filter(row => {
      const value = row[columnName]
      return value === null || value === undefined || value === ''
    }).length
  }

  private getSampleValues(data: any[], columnName: string): any[] {
    const values = data.map(row => row[columnName])
      .filter(v => v !== null && v !== undefined && v !== '')
      .slice(0, 5)
    return values
  }

  private identifyMedicalContext(columnName: string): string {
    const lowerName = columnName.toLowerCase()
    
    for (const [category, terms] of Object.entries(this.medicalTerms)) {
      if (terms.some(term => lowerName.includes(term))) {
        return category
      }
    }
    
    return 'general'
  }

  private inferStatisticalRole(columnName: string): 'outcome' | 'predictor' | 'demographic' | 'temporal' {
    const lowerName = columnName.toLowerCase()
    
    if (lowerName.includes('outcome') || lowerName.includes('response') || 
        lowerName.includes('change') || lowerName.includes('final')) {
      return 'outcome'
    }
    
    if (lowerName.includes('baseline') || lowerName.includes('week') || 
        lowerName.includes('visit') || lowerName.includes('time')) {
      return 'temporal'
    }
    
    if (['age', 'gender', 'sex', 'ethnicity', 'height', 'weight', 'bmi'].some(demo => 
        lowerName.includes(demo))) {
      return 'demographic'
    }
    
    return 'predictor'
  }

  private inferDatasetType(columns: DataColumn[], fileName: string): DataContext['datasetType'] {
    const columnNames = columns.map(c => c.name.toLowerCase()).join(' ')
    const fileNameLower = fileName.toLowerCase()
    
    if (fileNameLower.includes('clinical_trial') || 
        columnNames.includes('treatment') || 
        columnNames.includes('intervention')) {
      return 'clinical_trial'
    }
    
    if (columnNames.includes('baseline') && 
        (columnNames.includes('week') || columnNames.includes('follow'))) {
      return 'longitudinal'
    }
    
    if (fileNameLower.includes('survey') || 
        columnNames.includes('satisfaction') || 
        columnNames.includes('rating')) {
      return 'survey'
    }
    
    return 'cross_sectional'
  }

  private identifyMedicalDomain(columns: DataColumn[]): string {
    const contexts = columns.map(c => c.medicalContext || 'general')
    
    const contextCounts = contexts.reduce((acc, context) => {
      acc[context] = (acc[context] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    
    const dominantContext = Object.entries(contextCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0]
    
    const domainMap: Record<string, string> = {
      bloodPressure: 'Cardiology/Hypertension',
      cardiac: 'Cardiology',
      biomarkers: 'Laboratory Medicine',
      quality: 'Patient-Reported Outcomes',
      clinical: 'Clinical Research',
      demographics: 'Population Health'
    }
    
    return domainMap[dominantContext] || 'General Medicine'
  }

  private extractTimePoints(columns: DataColumn[]): string[] {
    const timePoints = new Set<string>()
    
    columns.forEach(column => {
      const name = column.name.toLowerCase()
      
      // Extract time points like "baseline", "week_4", "month_3"
      const timePatterns = [
        /baseline/,
        /week[_\s]*(\d+)/,
        /month[_\s]*(\d+)/,
        /day[_\s]*(\d+)/,
        /visit[_\s]*(\d+)/,
        /follow[_\s]*up/
      ]
      
      timePatterns.forEach(pattern => {
        const match = name.match(pattern)
        if (match) {
          timePoints.add(match[0])
        }
      })
    })
    
    return Array.from(timePoints).sort()
  }

  private identifyPrimaryOutcomes(columns: DataColumn[]): string[] {
    return columns
      .filter(col => 
        col.statisticalRole === 'outcome' || 
        col.name.toLowerCase().includes('change') ||
        col.name.toLowerCase().includes('final')
      )
      .map(col => col.name)
  }

  private generateColumnBasedAnalysisSuggestions(columns: DataColumn[], datasetType: DataContext['datasetType']): string[] {
    const suggestions: string[] = []
    
    // Basic descriptive analyses
    suggestions.push('Descriptive statistics and data summary')
    suggestions.push('Data quality assessment and missing value analysis')
    
    // Based on dataset type
    if (datasetType === 'clinical_trial') {
      suggestions.push('Treatment group comparison')
      suggestions.push('Efficacy analysis')
      suggestions.push('Safety profile assessment')
    }
    
    if (datasetType === 'longitudinal') {
      suggestions.push('Change over time analysis')
      suggestions.push('Trajectory modeling')
    }
    
    // Based on available columns
    const hasOutcomes = columns.some(c => c.statisticalRole === 'outcome')
    const hasDemographics = columns.some(c => c.statisticalRole === 'demographic')
    const hasTreatment = columns.some(c => c.name.toLowerCase().includes('treatment'))
    
    if (hasOutcomes && hasTreatment) {
      suggestions.push('Treatment effect analysis')
    }
    
    if (hasDemographics) {
      suggestions.push('Subgroup analysis by demographics')
    }
    
    // Medical domain specific
    const medicalContexts = columns.map(c => c.medicalContext)
    if (medicalContexts.includes('bloodPressure')) {
      suggestions.push('Blood pressure control analysis')
      suggestions.push('Hypertension management assessment')
    }
    
    return suggestions
  }

  private assessDataQuality(data: any[], columns: DataColumn[]): string[] {
    const issues: string[] = []
    
    // Check for high missing data
    columns.forEach(column => {
      const missingPercentage = (column.nullCount! / data.length) * 100
      if (missingPercentage > 20) {
        issues.push(`High missing data in ${column.name} (${missingPercentage.toFixed(1)}%)`)
      }
    })
    
    // Check for potential data entry errors
    const numericColumns = columns.filter(c => c.type === 'numeric')
    numericColumns.forEach(column => {
      // This would need actual data analysis, simplified here
      if (column.name.toLowerCase().includes('age')) {
        // Check for unrealistic age values
        const ages = data.map(row => row[column.name]).filter(age => !isNaN(age))
        if (ages.some(age => age < 0 || age > 120)) {
          issues.push(`Potential data entry errors in ${column.name} (unrealistic values)`)
        }
      }
    })
    
    return issues
  }

  generateDataExplanation(context: DataContext): string {
    let explanation = `# 📊 **Dataset Overview: ${context.fileName}**\n\n`
    
    // Enhanced introduction with specific dataset information
    explanation += `## 🔍 **What's This Data About?**\n\n`
    
    // Determine study type and participant count
    const participantDescription = context.rowCount === 1 ? 'participant' : 'participants';
    const studyType = context.datasetType === 'clinical_trial' ? '**clinical trial**' : 
                     context.datasetType === 'longitudinal' ? '**longitudinal study**' :
                     context.datasetType === 'survey' ? '**survey**' : '**research study**';
    
    explanation += `This is a **${context.medicalDomain}** dataset containing information from **${context.rowCount} ${participantDescription}** who participated in a ${studyType}.\n\n`
    
    // Add specific information based on dataset characteristics
    if (context.datasetType === 'clinical_trial') {
      explanation += `🏥 **Clinical Trial Context**: This study investigates treatment effects and health outcomes, with data collected at multiple time points to assess how participants respond to different interventions over time.\n\n`
    }
    
    if (context.datasetType === 'longitudinal') {
      explanation += `⏱️ **Longitudinal Study**: This research follows participants over time to observe changes and trends in their health outcomes, allowing us to understand how conditions develop or improve.\n\n`
    }
    
    // Dataset Summary Box
    explanation += `## 📈 **Dataset Summary**\n\n`
    explanation += `| **Metric** | **Value** |\n`
    explanation += `|------------|-----------|\n`
    explanation += `| **Total Participants** | ${context.rowCount} |\n`
    explanation += `| **Variables Measured** | ${context.columnCount} |\n`
    explanation += `| **Study Type** | ${context.datasetType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} |\n`
    explanation += `| **Medical Domain** | ${context.medicalDomain} |\n\n`
    
    if (context.timePoints && context.timePoints.length > 0) {
      explanation += `## ⏱️ **Study Timeline**\n\n`
      explanation += `**Time Points Measured**: ${context.timePoints.join(', ')}\n\n`
      explanation += `This study collected data at ${context.timePoints.length} different time points, allowing researchers to track changes over time.\n\n`
    }
    
    if (context.primaryOutcomes && context.primaryOutcomes.length > 0) {
      explanation += `## 🎯 **Primary Outcomes**\n\n`
      explanation += `The main variables being studied are:\n`
      explanation += context.primaryOutcomes.map(outcome => `- **${outcome}**`).join('\n') + '\n\n'
    }
    
    // Group columns by medical context with better formatting
    const groupedColumns = this.groupColumnsByContext(context.columns)
    
    explanation += `## 📋 **What Data is Available?**\n\n`
    explanation += `Your dataset contains the following types of information:\n\n`
    
    Object.entries(groupedColumns).forEach(([category, cols]) => {
      if (cols.length > 0) {
        const categoryName = this.formatCategoryName(category)
        explanation += `### ${categoryName} (${cols.length} variables)\n\n`
        
        // List first 5 variables with their types
        cols.slice(0, 5).forEach(col => {
          const typeIcon = col.type === 'numeric' ? '🔢' : col.type === 'categorical' ? '🏷️' : '📝'
          explanation += `- ${typeIcon} **${col.name}** (${col.type})\n`
        })
        
        if (cols.length > 5) {
          explanation += `- ... and ${cols.length - 5} more variables\n`
        }
        explanation += '\n'
      }
    })
    
    if (context.dataQualityIssues.length > 0) {
      explanation += `## ⚠️ **Data Quality Notes**\n\n`
      explanation += context.dataQualityIssues.map(issue => `- ⚠️ ${issue}`).join('\n') + '\n\n'
    } else {
      explanation += `## ✅ **Data Quality**\n\n`
      explanation += `Great news! No major data quality issues detected. Your dataset appears to be clean and ready for analysis.\n\n`
    }
    
    explanation += `## 🔬 **What You Can Analyze**\n\n`
    explanation += `Based on your data structure and medical domain, here are the **key research questions** you can explore:\n\n`
    
    // Add specific analysis suggestions with explanations
    if (context.datasetType === 'clinical_trial') {
      explanation += `### 🏥 **Clinical Trial Analyses**\n\n`
      explanation += `- **Treatment Effectiveness**: "Which treatment works better?" - Compare outcomes between treatment groups to assess drug efficacy\n`
      explanation += `- **Safety Profile**: "Are there any concerning side effects?" - Analyze adverse events and side effects across different treatments\n`
      explanation += `- **Dose-Response**: "Does more medication = better results?" - Examine if higher doses lead to better outcomes\n`
      explanation += `- **Time-to-Effect**: "How quickly do treatments work?" - Track how quickly treatments show measurable improvements\n\n`
    }
    
    // Blood pressure specific analyses
    const bpColumns = context.columns.filter(c => c.medicalContext === 'bloodPressure')
    if (bpColumns.length >= 2) {
      explanation += `### 💓 **Blood Pressure & Cardiovascular Analysis**\n\n`
      explanation += `- **BP Control Analysis**: "How many patients reached target blood pressure?" - Measure success rates (<140/90 mmHg)\n`
      explanation += `- **Treatment Response**: "Which treatment reduced BP the most?" - Calculate average BP reduction for each treatment group\n`
      explanation += `- **Risk Stratification**: "Who needs intensive management?" - Identify high-risk patients requiring closer monitoring\n`
      explanation += `- **Cardiovascular Outcomes**: "Did BP improvements help heart health?" - Link BP changes to overall cardiovascular health\n\n`
    }
    
    // Demographics analyses
    const demographics = context.columns.filter(c => c.medicalContext === 'demographics')
    if (demographics.length > 0) {
      explanation += `### 👥 **Population & Demographics Analysis**\n\n`
      explanation += `- **Subgroup Analysis**: "Do treatments work differently for different groups?" - Compare effects across age, gender, ethnicity\n`
      explanation += `- **Baseline Characteristics**: "Who participated in this study?" - Describe your study population demographics\n`
      explanation += `- **Health Disparities**: "Are there differences in outcomes between groups?" - Identify if certain populations respond differently\n\n`
    }
    
    // Statistical tests suggestions with examples
    explanation += `### 📊 **Statistical Tests You Can Run**\n\n`
    explanation += `**Comparison Tests:**\n`
    explanation += `- **T-tests**: "Is there a difference between two groups?" (e.g., treatment vs placebo)\n`
    explanation += `- **ANOVA**: "Are there differences between multiple groups?" (e.g., comparing 3+ treatments)\n`
    explanation += `- **Chi-square tests**: "Are categorical outcomes different?" (e.g., success rates, side effect frequencies)\n\n`
    
    explanation += `**Relationship Tests:**\n`
    explanation += `- **Correlation analysis**: "Do two variables move together?" (e.g., age vs blood pressure)\n`
    explanation += `- **Regression modeling**: "What predicts outcomes?" (e.g., which factors predict treatment success)\n\n`
    
    explanation += `## 💡 **Ready to Start? Try These Questions:**\n\n`
    explanation += `Simply ask me natural language questions like:\n\n`
    explanation += `**Treatment Questions:**\n`
    explanation += `- "Compare blood pressure between treatment groups"\n`
    explanation += `- "Which treatment works best for older patients?"\n`
    explanation += `- "Are there any safety concerns with the new drug?"\n\n`
    
    explanation += `**Population Questions:**\n`
    explanation += `- "Show me the demographics of study participants"\n`
    explanation += `- "How do men and women respond differently?"\n`
    explanation += `- "What's the average age of participants?"\n\n`
    
    explanation += `**Outcome Questions:**\n`
    explanation += `- "How much did blood pressure improve?"\n`
    explanation += `- "What percentage of patients reached target BP?"\n`
    explanation += `- "Which factors predict treatment success?"\n\n`
    
    explanation += `---\n\n`
    explanation += `**🚀 What would you like to explore first?** Just ask me your research question in plain English!`
    
    return explanation
  }

  private groupColumnsByContext(columns: DataColumn[]): Record<string, DataColumn[]> {
    return columns.reduce((groups, column) => {
      const context = column.medicalContext || 'general'
      if (!groups[context]) groups[context] = []
      groups[context].push(column)
      return groups
    }, {} as Record<string, DataColumn[]>)
  }

  private formatCategoryName(category: string): string {
    const nameMap: Record<string, string> = {
      bloodPressure: 'Blood Pressure & Cardiovascular',
      demographics: 'Demographics & Baseline Characteristics',
      cardiac: 'Cardiac Measurements',
      clinical: 'Clinical Interventions',
      outcomes: 'Clinical Outcomes',
      temporal: 'Time-based Measurements',
      biomarkers: 'Laboratory Biomarkers',
      quality: 'Quality of Life & Patient-Reported Outcomes',
      general: 'General Variables'
    }
    
    return nameMap[category] || category
  }

  generateDetailedAnalysisSuggestions(context: DataContext): AnalysisSuggestion[] {
    const suggestions: AnalysisSuggestion[] = []
    
    // Always include basic exploration
    suggestions.push({
      name: 'Data Exploration & Summary',
      description: 'Get an overview of your data with descriptive statistics, distributions, and data quality assessment',
      complexity: 'basic',
      requiredColumns: [],
      medicalRelevance: 'Essential first step to understand your dataset before any analysis',
      expectedOutput: 'Summary tables, histograms, missing data patterns'
    })
    
    // Treatment comparison (for clinical trials)
    if (context.datasetType === 'clinical_trial') {
      const treatmentCol = context.columns.find(c => c.name.toLowerCase().includes('treatment'))
      const outcomeCol = context.primaryOutcomes[0]
      
      if (treatmentCol && outcomeCol) {
        suggestions.push({
          name: 'Treatment Group Comparison',
          description: `Compare outcomes between treatment groups using statistical tests`,
          complexity: 'intermediate',
          requiredColumns: [treatmentCol.name, outcomeCol],
          medicalRelevance: 'Assess treatment efficacy and statistical significance',
          expectedOutput: 'Statistical test results, group comparison charts, effect sizes'
        })
      }
    }
    
    // Longitudinal analysis
    if (context.timePoints && context.timePoints.length > 1) {
      suggestions.push({
        name: 'Change Over Time Analysis',
        description: 'Analyze how variables change across different time points',
        complexity: 'intermediate',
        requiredColumns: context.timePoints,
        medicalRelevance: 'Track treatment response and disease progression over time',
        expectedOutput: 'Time series plots, change calculations, trend analysis'
      })
    }
    
    // Blood pressure specific analysis
    const bpColumns = context.columns.filter(c => c.medicalContext === 'bloodPressure')
    if (bpColumns.length >= 2) {
      suggestions.push({
        name: 'Blood Pressure Control Analysis',
        description: 'Analyze blood pressure control, target achievement, and cardiovascular risk',
        complexity: 'advanced',
        requiredColumns: bpColumns.map(c => c.name),
        medicalRelevance: 'Assess hypertension management and cardiovascular outcomes',
        expectedOutput: 'BP control rates, risk stratification, clinical target achievement'
      })
    }
    
    return suggestions
  }
}

// Export singleton instance
export const dataContextAnalyzer = new DataContextAnalyzer()