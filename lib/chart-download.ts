/**
 * Chart Download Utility
 * Provides functionality to download Recharts components as PNG images
 */

import { toast } from 'sonner'

export interface ChartDownloadOptions {
  filename?: string
  quality?: number
  backgroundColor?: string
  scale?: number
}

/**
 * Download a chart element as PNG image
 */
export function downloadChartAsPNG(
  chartElement: HTMLElement | null, 
  options: ChartDownloadOptions = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!chartElement) {
      toast.error('Chart not found for download')
      resolve(false)
      return
    }

    try {
      // Find the SVG element within the chart
      const svgElement = chartElement.querySelector('svg')
      if (!svgElement) {
        toast.error('No chart SVG found')
        resolve(false)
        return
      }

      const {
        filename = 'chart',
        quality = 1.0,
        backgroundColor = '#ffffff',
        scale = 2
      } = options

      // Get SVG dimensions
      const svgRect = svgElement.getBoundingClientRect()
      const width = svgRect.width * scale
      const height = svgRect.height * scale

      // Create canvas
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        toast.error('Canvas context not available')
        resolve(false)
        return
      }

      // Set background color
      ctx.fillStyle = backgroundColor
      ctx.fillRect(0, 0, width, height)

      // Create image from SVG
      const svgData = new XMLSerializer().serializeToString(svgElement)
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(svgBlob)

      const img = new Image()
      img.onload = () => {
        try {
          // Draw image on canvas with scaling
          ctx.drawImage(img, 0, 0, width, height)

          // Convert to PNG and download
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const link = document.createElement('a')
                link.download = `${filename}.png`
                link.href = URL.createObjectURL(blob)
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                
                // Cleanup
                URL.revokeObjectURL(url)
                URL.revokeObjectURL(link.href)
                
                toast.success(`Chart downloaded as ${filename}.png`)
                resolve(true)
              } else {
                toast.error('Failed to create image blob')
                resolve(false)
              }
            },
            'image/png',
            quality
          )
        } catch (error) {
          console.error('Error drawing image:', error)
          toast.error('Failed to generate chart image')
          resolve(false)
        }
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Failed to load chart image')
        resolve(false)
      }

      img.src = url
    } catch (error) {
      console.error('Error downloading chart:', error)
      toast.error('Failed to download chart')
      resolve(false)
    }
  })
}

/**
 * Generate filename for chart based on chart type and data
 */
export function generateChartFilename(chartType: string, dataContext?: string): string {
  const timestamp = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
  const sanitizedType = chartType.toLowerCase().replace(/[^a-z0-9]/g, '_')
  const sanitizedContext = dataContext ? dataContext.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'chart'
  
  return `${sanitizedContext}_${sanitizedType}_${timestamp}`
}

/**
 * Find chart container and download it
 */
export function downloadChartFromRef(
  chartRef: React.RefObject<HTMLDivElement>, 
  chartType: string,
  dataContext?: string
): Promise<boolean> {
  const filename = generateChartFilename(chartType, dataContext)
  return downloadChartAsPNG(chartRef.current, { filename })
}

/**
 * Download chart by finding the nearest chart container from an element
 */
export function downloadNearestChart(
  element: HTMLElement,
  chartType: string,
  dataContext?: string
): Promise<boolean> {
  // Try multiple strategies to find the chart container
  let chartContainer: HTMLElement | null = null
  
  // Strategy 1: Look for ResponsiveContainer within the same parent
  chartContainer = element.querySelector('.recharts-responsive-container') as HTMLElement
  
  // Strategy 2: If element itself contains the chart
  if (!chartContainer && element.classList.contains('recharts-responsive-container')) {
    chartContainer = element
  }
  
  // Strategy 3: Look in parent elements
  if (!chartContainer) {
    let parent = element.parentElement
    while (parent && !chartContainer) {
      chartContainer = parent.querySelector('.recharts-responsive-container') as HTMLElement
      parent = parent.parentElement
    }
  }
  
  // Strategy 4: Look for any SVG element as fallback
  if (!chartContainer) {
    chartContainer = element.querySelector('svg')?.closest('div') as HTMLElement
  }
  
  if (!chartContainer) {
    toast.error('Chart container not found')
    return Promise.resolve(false)
  }

  const filename = generateChartFilename(chartType, dataContext)
  return downloadChartAsPNG(chartContainer, { filename })
}

/**
 * Batch download multiple charts
 */
export async function downloadMultipleCharts(
  chartElements: Array<{ element: HTMLElement; type: string; context?: string }>,
  options: ChartDownloadOptions = {}
): Promise<number> {
  let successCount = 0
  
  for (let i = 0; i < chartElements.length; i++) {
    const { element, type, context } = chartElements[i]
    const filename = generateChartFilename(type, context)
    
    try {
      const success = await downloadChartAsPNG(element, { ...options, filename })
      if (success) successCount++
      
      // Add small delay between downloads to prevent browser blocking
      if (i < chartElements.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    } catch (error) {
      console.error(`Failed to download chart ${i + 1}:`, error)
    }
  }
  
  if (successCount > 0) {
    toast.success(`Downloaded ${successCount} of ${chartElements.length} charts`)
  } else {
    toast.error('Failed to download any charts')
  }
  
  return successCount
}

/**
 * Check if download is supported in current browser
 */
export function isDownloadSupported(): boolean {
  return !!(
    document.createElement('canvas').getContext &&
    document.createElement('a').download !== undefined &&
    window.URL && window.URL.createObjectURL
  )
}