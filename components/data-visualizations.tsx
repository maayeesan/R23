'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import { TrendingUp, BarChart3, PieChart as PieChartIcon, Heart, Stethoscope, Download } from 'lucide-react'
import { MedicalVisualizations } from './medical-visualizations'
import { downloadNearestChart } from '@/lib/chart-download'
import React, { useRef } from 'react'

interface DataVisualizationsProps {
  data: any[]
  fileName: string
  analysisResults?: any
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export function DataVisualizations({ data, fileName, analysisResults }: DataVisualizationsProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground">No data to visualize</p>
        </CardContent>
      </Card>
    )
  }

  const columns = Object.keys(data[0])
  const numericColumns = getNumericColumns(data, columns)
  const categoricalColumns = getCategoricalColumns(data, columns)
  const isMedicalData = detectMedicalData(columns)

  return (
    <div className="space-y-6">
      <Tabs defaultValue={isMedicalData ? "medical" : "standard"} className="space-y-4">
        <TabsList>
          {isMedicalData && (
            <TabsTrigger value="medical" className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4" />
              Medical Analysis
            </TabsTrigger>
          )}
          <TabsTrigger value="standard" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Standard Charts
          </TabsTrigger>
        </TabsList>

        {isMedicalData && (
          <TabsContent value="medical">
            <MedicalVisualizations data={data} fileName={fileName} analysisResults={analysisResults} />
          </TabsContent>
        )}

        <TabsContent value="standard">
          <StandardVisualizations 
            data={data} 
            fileName={fileName} 
            columns={columns}
            numericColumns={numericColumns}
            categoricalColumns={categoricalColumns}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StandardVisualizations({ data, fileName, columns, numericColumns, categoricalColumns }: {
  data: any[], fileName: string, columns: string[], numericColumns: string[], categoricalColumns: string[]
}) {
  const numericChartRef = useRef<HTMLDivElement>(null)
  const pieChartRefs = useRef<(HTMLDivElement | null)[]>([])
  const timeSeriesChartRef = useRef<HTMLDivElement>(null)

  const handleDownloadChart = async (chartRef: React.RefObject<HTMLDivElement>, chartType: string, context?: string) => {
    if (chartRef.current) {
      await downloadNearestChart(chartRef.current, chartType, context || fileName)
    }
  }

  return (
    <div className="space-y-6">
      {/* Numeric Data Charts */}
      {numericColumns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Numeric Data Distribution
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadChart(numericChartRef, 'numeric_distribution', fileName)}
                title="Download chart as PNG"
              >
                <Download className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div ref={numericChartRef} className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.slice(0, 20)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey={columns[0]} />
                  <YAxis />
                  <Tooltip />
                  {numericColumns.slice(0, 3).map((column, index) => (
                    <Bar key={column} dataKey={column} fill={COLORS[index]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Categorical Data Charts */}
      {categoricalColumns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieChartIcon className="h-4 w-4" />
                Categorical Data Distribution
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Download all pie charts
                  pieChartRefs.current.forEach((ref, index) => {
                    if (ref) {
                      const context = `${fileName}_${categoricalColumns[index] || `category_${index}`}`
                      downloadNearestChart(ref, 'categorical_distribution', context)
                    }
                  })
                }}
                title="Download all categorical charts as PNG"
              >
                <Download className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoricalColumns.slice(0, 2).map((column, index) => {
              const distribution = getCategoricalDistribution(data, column)
              return (
                <div key={column} className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium">{column}</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const ref = pieChartRefs.current[index]
                        if (ref) {
                          const context = `${fileName}_${column}`
                          downloadNearestChart(ref, 'pie_chart', context)
                        }
                      }}
                      title="Download this chart as PNG"
                    >
                      <Download className="h-3 w-3" />
                    </Button>
                  </div>
                  <div 
                    ref={(el) => {
                      if (pieChartRefs.current) {
                        pieChartRefs.current[index] = el
                      }
                    }}
                    className="h-64"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={distribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {distribution.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* Time Series (if date column exists) */}
      {hasDateColumn(data, columns) && numericColumns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Time Series Analysis</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadChart(timeSeriesChartRef, 'time_series', fileName)}
                title="Download chart as PNG"
              >
                <Download className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div ref={timeSeriesChartRef} className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.slice(0, 50)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey={getDateColumn(data, columns)} />
                  <YAxis />
                  <Tooltip />
                  {numericColumns.slice(0, 2).map((column, index) => (
                    <Line 
                      key={column} 
                      type="monotone" 
                      dataKey={column} 
                      stroke={COLORS[index]} 
                      strokeWidth={2}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Helper function to detect medical data
function detectMedicalData(columns: string[]): boolean {
  const medicalKeywords = [
    'age', 'gender', 'sex', 'patient', 'diagnosis', 'symptom', 'treatment',
    'bp', 'blood_pressure', 'heart_rate', 'hr', 'temperature', 'temp',
    'weight', 'height', 'bmi', 'glucose', 'cholesterol', 'medication',
    'hospital', 'admission', 'discharge', 'outcome', 'mortality', 'survival'
  ]
  
  return columns.some(col => 
    medicalKeywords.some(keyword => 
      col.toLowerCase().includes(keyword)
    )
  )
}

function getNumericColumns(data: any[], columns: string[]): string[] {
  return columns.filter(column => {
    const values = data.slice(0, 100).map(row => row[column])
    const numericValues = values.filter(val => !isNaN(parseFloat(val)) && isFinite(val))
    return numericValues.length > values.length * 0.5
  })
}

function getCategoricalColumns(data: any[], columns: string[]): string[] {
  return columns.filter(column => {
    const values = data.slice(0, 100).map(row => row[column])
    const uniqueValues = new Set(values)
    return uniqueValues.size < values.length * 0.5 && uniqueValues.size < 20
  })
}

function getCategoricalDistribution(data: any[], column: string) {
  const distribution: { [key: string]: number } = {}
  
  data.forEach(row => {
    const value = String(row[column] || 'Unknown')
    distribution[value] = (distribution[value] || 0) + 1
  })

  return Object.entries(distribution)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10) // Top 10 categories
}

function hasDateColumn(data: any[], columns: string[]): boolean {
  return columns.some(column => {
    const sampleValues = data.slice(0, 10).map(row => row[column])
    return sampleValues.some(value => {
      const date = new Date(value)
      return !isNaN(date.getTime()) && value !== null && value !== undefined
    })
  })
}

function getDateColumn(data: any[], columns: string[]): string {
  return columns.find(column => {
    const sampleValues = data.slice(0, 10).map(row => row[column])
    return sampleValues.some(value => {
      const date = new Date(value)
      return !isNaN(date.getTime()) && value !== null && value !== undefined
    })
  }) || columns[0]
}