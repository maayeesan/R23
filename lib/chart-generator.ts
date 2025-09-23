/**
 * Intelligent Chart Generator
 * Automatically generates Python code for requested visualizations
 */

interface ChartRequest {
  type: 'bar' | 'line' | 'scatter' | 'box' | 'histogram' | 'pie'
  variables: string[]
  title?: string
  groupBy?: string
}

interface ChartData {
  code: string
  description: string
  chartType: string
}

export class ChartGenerator {
  
  /**
   * Parse user request and generate appropriate chart code
   */
  static generateChartFromRequest(request: string, availableColumns: string[]): ChartData | null {
    const lowerRequest = request.toLowerCase()
    
    // Detect chart type
    let chartType = 'bar'
    if (lowerRequest.includes('line chart') || lowerRequest.includes('line plot')) chartType = 'line'
    else if (lowerRequest.includes('scatter plot') || lowerRequest.includes('scatter')) chartType = 'scatter'
    else if (lowerRequest.includes('box plot') || lowerRequest.includes('boxplot')) chartType = 'box'
    else if (lowerRequest.includes('histogram')) chartType = 'histogram'
    else if (lowerRequest.includes('pie chart') || lowerRequest.includes('pie')) chartType = 'pie'
    else if (lowerRequest.includes('bar chart') || lowerRequest.includes('bar plot') || lowerRequest.includes('bar')) chartType = 'bar'
    
    // Extract variables mentioned in request
    const variables = this.extractVariables(request, availableColumns)
    
    if (variables.length === 0) {
      return null
    }
    
    // Generate chart code based on type and variables
    return this.generateChartCode(chartType as any, variables, request)
  }
  
  /**
   * Extract variable names from user request
   */
  private static extractVariables(request: string, availableColumns: string[]): string[] {
    const foundVariables: string[] = []
    const lowerRequest = request.toLowerCase()
    
    // Special handling for blood pressure requests
    if (lowerRequest.includes('systolic') && lowerRequest.includes('diastolic')) {
      // Look for blood pressure columns
      const bpColumns = availableColumns.filter(col => {
        const lowerCol = col.toLowerCase()
        return (lowerCol.includes('systolic') && lowerCol.includes('bp')) ||
               (lowerCol.includes('diastolic') && lowerCol.includes('bp')) ||
               lowerCol.includes('baseline_systolic') ||
               lowerCol.includes('baseline_diastolic') ||
               lowerCol.includes('week_12_systolic') ||
               lowerCol.includes('week_12_diastolic')
      })
      foundVariables.push(...bpColumns)
    }
    
    // Check each available column for general matches
    for (const column of availableColumns) {
      const lowerColumn = column.toLowerCase()
      const variations = [
        lowerColumn,
        lowerColumn.replace(/_/g, ' '),
        lowerColumn.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
      ]
      
      for (const variation of variations) {
        if (lowerRequest.includes(variation) && !foundVariables.includes(column)) {
          foundVariables.push(column)
          break
        }
      }
    }
    
    return [...new Set(foundVariables)] // Remove duplicates
  }
  
  /**
   * Generate Python code for specific chart type
   */
  private static generateChartCode(type: ChartRequest['type'], variables: string[], originalRequest: string): ChartData {
    const primaryVar = variables[0]
    const secondaryVar = variables[1]
    
    switch (type) {
      case 'bar':
        return this.generateBarChart(primaryVar, secondaryVar, originalRequest)
      case 'line':
        return this.generateLineChart(primaryVar, secondaryVar, originalRequest)
      case 'scatter':
        return this.generateScatterPlot(primaryVar, secondaryVar, originalRequest)
      case 'box':
        return this.generateBoxPlot(primaryVar, secondaryVar, originalRequest)
      case 'histogram':
        return this.generateHistogram(primaryVar, originalRequest)
      case 'pie':
        return this.generatePieChart(primaryVar, originalRequest)
      default:
        return this.generateBarChart(primaryVar, secondaryVar, originalRequest)
    }
  }
  
  private static generateBarChart(var1: string, var2?: string, request?: string): ChartData {
    const title = this.extractTitle(request) || `${var1}${var2 ? ` vs ${var2}` : ''} Analysis`
    
    // Special handling for blood pressure variables
    const isBloodPressure = (var1.toLowerCase().includes('bp') || var1.toLowerCase().includes('blood') ||
                           var1.toLowerCase().includes('systolic') || var1.toLowerCase().includes('diastolic')) &&
                          (var2 && (var2.toLowerCase().includes('bp') || var2.toLowerCase().includes('blood') ||
                           var2.toLowerCase().includes('systolic') || var2.toLowerCase().includes('diastolic')))
    
    if (var2 && isBloodPressure) {
      // Blood pressure comparison bar chart
      return {
        code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Create blood pressure comparison bar chart
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))

# Left plot - Direct comparison of means
data_for_plot = df[['${var1}', '${var2}']].dropna()

# Calculate statistics
systolic_mean = data_for_plot['${var1}'].mean()
diastolic_mean = data_for_plot['${var2}'].mean()
systolic_std = data_for_plot['${var1}'].std()
diastolic_std = data_for_plot['${var2}'].std()

# Plot 1: Mean comparison with error bars
variables = ['Systolic BP', 'Diastolic BP']
means = [systolic_mean, diastolic_mean]
stds = [systolic_std, diastolic_std]

bars1 = ax1.bar(variables, means, yerr=stds, capsize=5, 
               color=['#e74c3c', '#3498db'], alpha=0.8, edgecolor='black')

# Add value labels on bars
for bar, mean, std in zip(bars1, means, stds):
    height = bar.get_height()
    ax1.text(bar.get_x() + bar.get_width()/2., height + std + 2,
             f'{mean:.1f}+/-{std:.1f}', ha='center', va='bottom', 
             fontweight='bold', fontsize=12)

ax1.set_title('Blood Pressure Comparison (Mean +/- SD)', fontsize=14, fontweight='bold')
ax1.set_ylabel('Blood Pressure (mmHg)', fontsize=12, fontweight='bold')
ax1.grid(True, alpha=0.3, axis='y')

# Plot 2: Distribution comparison with box plots
bp_data = pd.DataFrame({
    'Blood Pressure': list(data_for_plot['${var1}']) + list(data_for_plot['${var2}']),
    'Type': ['Systolic'] * len(data_for_plot) + ['Diastolic'] * len(data_for_plot)
})

sns.boxplot(data=bp_data, x='Type', y='Blood Pressure', ax=ax2, palette=['#e74c3c', '#3498db'])
ax2.set_title('Blood Pressure Distribution', fontsize=14, fontweight='bold')
ax2.set_ylabel('Blood Pressure (mmHg)', fontsize=12, fontweight='bold')
ax2.grid(True, alpha=0.3, axis='y')

# Add statistical information
fig.suptitle('${title}', fontsize=16, fontweight='bold', y=1.02)

# Add text box with statistics
stats_text = f"""Statistical Summary:
Systolic: {systolic_mean:.1f} +/- {systolic_std:.1f} mmHg
Diastolic: {diastolic_mean:.1f} +/- {diastolic_std:.1f} mmHg
Sample Size: {len(data_for_plot)} patients
Pulse Pressure: {systolic_mean - diastolic_mean:.1f} mmHg"""

fig.text(0.02, 0.02, stats_text, fontsize=10, 
         bbox=dict(boxstyle='round', facecolor='lightblue', alpha=0.8))

plt.tight_layout()
plt.show()

print("Blood pressure bar chart created successfully!")
print(f"Comparing Systolic ({systolic_mean:.1f} mmHg) vs Diastolic ({diastolic_mean:.1f} mmHg)")
print(f"Pulse Pressure: {systolic_mean - diastolic_mean:.1f} mmHg")
print(f"Sample size: {len(data_for_plot)} patients")
`,
        description: `Blood pressure comparison chart showing systolic vs diastolic BP with statistical analysis`,
        chartType: 'Blood Pressure Comparison Chart'
      }
    }
    
    if (var2) {
      // Two variables - comparison bar chart
      return {
        code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Create comparison bar chart
plt.figure(figsize=(12, 8))

# Calculate mean values for comparison
data_for_plot = df[['${var1}', '${var2}']].dropna()

# Create comparison bar chart
variables = ['${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', 
             '${var2.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}']
values = [data_for_plot['${var1}'].mean(), data_for_plot['${var2}'].mean()]

bars = plt.bar(variables, values, color=['#3498db', '#e74c3c'], alpha=0.8, edgecolor='black')

# Add value labels on bars
for bar, value in zip(bars, values):
    height = bar.get_height()
    plt.text(bar.get_x() + bar.get_width()/2., height + height*0.01,
             f'{value:.1f}', ha='center', va='bottom', fontweight='bold', fontsize=12)

plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.ylabel('Mean Value', fontsize=12, fontweight='bold')
plt.xlabel('Variables', fontsize=12, fontweight='bold')
plt.grid(True, alpha=0.3, axis='y')

# Add statistics
plt.text(0.02, 0.98, f'${var1}: Mean={data_for_plot["${var1}"].mean():.1f}, SD={data_for_plot["${var1}"].std():.1f}\\n${var2}: Mean={data_for_plot["${var2}"].mean():.1f}, SD={data_for_plot["${var2}"].std():.1f}', 
         transform=plt.gca().transAxes, verticalalignment='top',
         bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.8), fontsize=10)

plt.tight_layout()
plt.show()

print("Chart created successfully!")
print(f"Comparing {variables[0]} vs {variables[1]}")
print(f"${var1} mean: {data_for_plot['${var1}'].mean():.2f}")
print(f"${var2} mean: {data_for_plot['${var2}'].mean():.2f}")
`,
        description: `Comparison bar chart showing mean values of ${var1} and ${var2}`,
        chartType: 'Comparison Bar Chart'
      }
    } else {
      // Single variable - distribution bar chart
      return {
        code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Create distribution bar chart for ${var1}
plt.figure(figsize=(12, 8))

# Check if variable is categorical or continuous
if df['${var1}'].dtype == 'object' or df['${var1}'].nunique() < 20:
    # Categorical - value counts
    value_counts = df['${var1}'].value_counts().head(10)
    bars = plt.bar(range(len(value_counts)), value_counts.values, 
                   color='#3498db', alpha=0.8, edgecolor='black')
    
    plt.xticks(range(len(value_counts)), value_counts.index, rotation=45, ha='right')
    plt.ylabel('Count', fontsize=12, fontweight='bold')
    
    # Add value labels
    for bar, value in zip(bars, value_counts.values):
        height = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., height + height*0.01,
                 f'{value}', ha='center', va='bottom', fontweight='bold')
    
    print(f"Categorical distribution of ${var1}")
    print(f"Most common: {value_counts.index[0]} ({value_counts.iloc[0]} cases)")
    
else:
    # Continuous - binned histogram as bar chart
    bins = min(20, int(df['${var1}'].nunique()/2))
    counts, bin_edges = np.histogram(df['${var1}'].dropna(), bins=bins)
    bin_centers = (bin_edges[:-1] + bin_edges[1:]) / 2
    
    bars = plt.bar(bin_centers, counts, width=bin_edges[1]-bin_edges[0], 
                   color='#3498db', alpha=0.8, edgecolor='black')
    
    plt.ylabel('Frequency', fontsize=12, fontweight='bold')
    
    print(f"Distribution of ${var1}")
    print(f"Mean: {df['${var1}'].mean():.2f}")
    print(f"Range: {df['${var1}'].min():.2f} - {df['${var1}'].max():.2f}")

plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.xlabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
plt.grid(True, alpha=0.3, axis='y')
plt.tight_layout()
plt.show()

print("Chart created successfully!")
`,
        description: `Distribution bar chart of ${var1}`,
        chartType: 'Distribution Bar Chart'
      }
    }
  }
  
  private static generateLineChart(var1: string, var2?: string, request?: string): ChartData {
    const title = this.extractTitle(request) || `${var1}${var2 ? ` vs ${var2}` : ' Over Time'} Trend`
    
    return {
      code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

plt.figure(figsize=(12, 8))

${var2 ? `
# Line chart with two variables
if 'patient_id' in df.columns:
    # Group by patient if available
    for patient in df['patient_id'].unique()[:10]:  # Show first 10 patients
        patient_data = df[df['patient_id'] == patient].sort_values('${var1}')
        plt.plot(patient_data['${var1}'], patient_data['${var2}'], alpha=0.6, marker='o', markersize=4)
    
    plt.xlabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
    plt.ylabel('${var2.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
else:
    # Simple relationship line
    sorted_data = df.sort_values('${var1}')
    plt.plot(sorted_data['${var1}'], sorted_data['${var2}'], marker='o', alpha=0.7, linewidth=2)
    plt.xlabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
    plt.ylabel('${var2.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
` : `
# Single variable trend over index
plt.plot(df.index, df['${var1}'], marker='o', alpha=0.7, linewidth=2, color='#3498db')
plt.xlabel('Observation Index', fontsize=12, fontweight='bold')
plt.ylabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
`}

plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.show()

print("Chart created successfully!")
`,
      description: `Line chart showing trend of ${var1}${var2 ? ` vs ${var2}` : ''}`,
      chartType: 'Line Chart'
    }
  }
  
  private static generateScatterPlot(var1: string, var2?: string, request?: string): ChartData {
    if (!var2) {
      return this.generateHistogram(var1, request)
    }
    
    const title = this.extractTitle(request) || `${var1} vs ${var2} Relationship`
    
    return {
      code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np
from scipy import stats

plt.figure(figsize=(12, 8))

# Create scatter plot
plt.scatter(df['${var1}'], df['${var2}'], alpha=0.6, s=50, color='#3498db', edgecolors='black')

# Add trend line
z = np.polyfit(df['${var1}'].dropna(), df['${var2}'].dropna(), 1)
p = np.poly1d(z)
plt.plot(df['${var1}'].sort_values(), p(df['${var1}'].sort_values()), "r--", alpha=0.8, linewidth=2)

# Calculate correlation
correlation = df['${var1}'].corr(df['${var2}'])

plt.xlabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
plt.ylabel('${var2.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
plt.title('${title}', fontsize=16, fontweight='bold', pad=20)

# Add correlation info
plt.text(0.05, 0.95, f'Correlation: {correlation:.3f}', transform=plt.gca().transAxes,
         bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.8), fontsize=12, fontweight='bold')

plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.show()

print("Chart created successfully!")
print(f"Correlation between ${var1} and ${var2}: {correlation:.3f}")
`,
      description: `Scatter plot showing relationship between ${var1} and ${var2}`,
      chartType: 'Scatter Plot'
    }
  }
  
  private static generateBoxPlot(var1: string, var2?: string, request?: string): ChartData {
    const title = this.extractTitle(request) || `${var1} Distribution${var2 ? ` by ${var2}` : ''}`
    
    return {
      code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

plt.figure(figsize=(12, 8))

${var2 ? `
# Box plot grouped by second variable
sns.boxplot(data=df, x='${var2}', y='${var1}', palette='Set2')
plt.xticks(rotation=45, ha='right')
` : `
# Single variable box plot
sns.boxplot(y=df['${var1}'], color='#3498db')
`}

plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.ylabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
${var2 ? `plt.xlabel('${var2.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')` : ''}
plt.grid(True, alpha=0.3, axis='y')
plt.tight_layout()
plt.show()

print("Chart created successfully!")
`,
      description: `Box plot showing distribution of ${var1}${var2 ? ` by ${var2}` : ''}`,
      chartType: 'Box Plot'
    }
  }
  
  private static generateHistogram(var1: string, request?: string): ChartData {
    const title = this.extractTitle(request) || `${var1} Distribution`
    
    return {
      code: `
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

plt.figure(figsize=(12, 8))

# Create histogram with density curve
plt.hist(df['${var1}'].dropna(), bins=30, alpha=0.7, color='#3498db', edgecolor='black', density=True)

# Add density curve
df['${var1}'].dropna().plot(kind='density', color='red', linewidth=2)

plt.xlabel('${var1.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}', fontsize=12, fontweight='bold')
plt.ylabel('Density', fontsize=12, fontweight='bold')
plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.grid(True, alpha=0.3)

# Add statistics
mean_val = df['${var1}'].mean()
std_val = df['${var1}'].std()
plt.axvline(mean_val, color='red', linestyle='--', linewidth=2, label=f'Mean: {mean_val:.2f}')
plt.axvline(mean_val + std_val, color='orange', linestyle='--', alpha=0.7, label=f'±1 SD')
plt.axvline(mean_val - std_val, color='orange', linestyle='--', alpha=0.7)
plt.legend()

plt.tight_layout()
plt.show()

print("Chart created successfully!")
print(f"${var1} statistics:")
print(f"   Mean: {mean_val:.2f}")
print(f"   Std Dev: {std_val:.2f}")
print(f"   Min: {df['${var1}'].min():.2f}")
print(f"   Max: {df['${var1}'].max():.2f}")
`,
      description: `Histogram showing distribution of ${var1}`,
      chartType: 'Histogram'
    }
  }
  
  private static generatePieChart(var1: string, request?: string): ChartData {
    const title = this.extractTitle(request) || `${var1} Distribution`
    
    return {
      code: `
import matplotlib.pyplot as plt
import pandas as pd

plt.figure(figsize=(10, 10))

# Get value counts for pie chart
value_counts = df['${var1}'].value_counts().head(8)  # Top 8 categories

# Create pie chart
colors = plt.cm.Set3(range(len(value_counts)))
wedges, texts, autotexts = plt.pie(value_counts.values, labels=value_counts.index, 
                                   autopct='%1.1f%%', colors=colors, startangle=90)

# Enhance text
for autotext in autotexts:
    autotext.set_color('black')
    autotext.set_fontweight('bold')

plt.title('${title}', fontsize=16, fontweight='bold', pad=20)
plt.axis('equal')
plt.tight_layout()
plt.show()

print("Pie chart created successfully!")
print(f"${var1} distribution:")
for category, count in value_counts.items():
    percentage = (count / value_counts.sum()) * 100
    print(f"   {category}: {count} ({percentage:.1f}%)")
`,
      description: `Pie chart showing distribution of ${var1}`,
      chartType: 'Pie Chart'
    }
  }
  
  private static extractTitle(request?: string): string | null {
    if (!request) return null
    
    // Look for title patterns like "title: ..." or "called ..." 
    const titlePatterns = [
      /title[:\s]+([^,.\n]+)/i,
      /called[:\s]+([^,.\n]+)/i,
      /named[:\s]+([^,.\n]+)/i
    ]
    
    for (const pattern of titlePatterns) {
      const match = request.match(pattern)
      if (match) {
        return match[1].trim()
      }
    }
    
    return null
  }
}