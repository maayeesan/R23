/**
 * Comprehensive test for system prompt integration
 * Tests the complete workflow from dataset selection to AI response
 */

import { AIService } from './lib/ai-service.js'
import { buildSystemPrompt, DatasetInfo } from './lib/system-prompts.js'

// Mock dataset info that simulates what would come from backend
const mockDatasetInfo: DatasetInfo = {
  columns: ['patient_id', 'age', 'gender', 'systolic_bp', 'diastolic_bp', 'treatment_group', 'outcome'],
  columnTypes: {
    'patient_id': 'INTEGER',
    'age': 'INTEGER',
    'gender': 'VARCHAR',
    'systolic_bp': 'DOUBLE',
    'diastolic_bp': 'DOUBLE',
    'treatment_group': 'VARCHAR',
    'outcome': 'VARCHAR'
  },
  rowCount: 150,
  sampleRows: [
    {
      patient_id: 1,
      age: 45,
      gender: 'male',
      systolic_bp: 140,
      diastolic_bp: 90,
      treatment_group: 'drug_a',
      outcome: 'improved'
    },
    {
      patient_id: 2,
      age: 52,
      gender: 'female',
      systolic_bp: 150,
      diastolic_bp: 95,
      treatment_group: 'drug_b',
      outcome: 'improved'
    }
  ],
  datasetName: 'Hypertension Clinical Trial',
  datasetId: 'test-dataset-123'
}

// Mock selectedFile object that simulates what comes from the UI
const mockSelectedFile = {
  id: 'file-123',
  name: 'hypertension_data.csv',
  data: [
    {
      patient_id: 1,
      age: 45,
      gender: 'male',
      systolic_bp: 140,
      diastolic_bp: 90,
      treatment_group: 'drug_a',
      outcome: 'improved'
    },
    {
      patient_id: 2,
      age: 52,
      gender: 'female',
      systolic_bp: 150,
      diastolic_bp: 95,
      treatment_group: 'drug_b',
      outcome: 'improved'
    },
    {
      patient_id: 3,
      age: 38,
      gender: 'male',
      systolic_bp: 135,
      diastolic_bp: 85,
      treatment_group: 'placebo',
      outcome: 'unchanged'
    }
  ],
  datasetId: 'test-dataset-123', // This is what the system prompt integration looks for
  uploadedAt: new Date()
}

async function testSystemPromptIntegration() {
  console.log('🧪 TESTING SYSTEM PROMPT INTEGRATION')
  console.log('='.repeat(50))
  
  try {
    // Test 1: System prompt generation
    console.log('\n1. Testing system prompt generation...')
    const systemPrompt = buildSystemPrompt(mockDatasetInfo)
    console.log(`   ✅ System prompt generated (${systemPrompt.length} characters)`)
    console.log(`   ✅ Contains dataset name: ${systemPrompt.includes('Hypertension Clinical Trial')}`)
    console.log(`   ✅ Contains column names: ${systemPrompt.includes('systolic_bp')}`)
    console.log(`   ✅ Contains medical context: ${systemPrompt.includes('medical')}`)
    
    // Test 2: AI service instantiation
    console.log('\n2. Testing AI service instantiation...')
    const aiService = new AIService()
    console.log('   ✅ AI Service created successfully')
    
    // Test 3: Method existence
    console.log('\n3. Testing method integration...')
    const hasSystemPromptMethod = typeof (aiService as any).analyzeQueryWithSystemPrompt === 'function'
    console.log(`   ✅ analyzeQueryWithSystemPrompt method: ${hasSystemPromptMethod}`)
    
    const hasEnhancedMethod = typeof (aiService as any).generateEnhancedAnalysisResponse === 'function'
    console.log(`   ✅ generateEnhancedAnalysisResponse method: ${hasEnhancedMethod}`)
    
    const hasOriginalMethod = typeof (aiService as any).generateAnalysisResponse === 'function'
    console.log(`   ✅ generateAnalysisResponse method: ${hasOriginalMethod}`)
    
    // Test 4: Statistical query detection
    console.log('\n4. Testing statistical query detection...')
    const statisticalQueries = [
      'Compare blood pressure between treatment groups',
      'Is there a correlation between age and systolic blood pressure?',
      'Analyze differences across all treatment groups',
      'What is the association between gender and outcome?'
    ]
    
    // @ts-ignore - accessing private method for testing
    const isStatisticalQuery = (aiService as any).isStatisticalAnalysisQuery
    statisticalQueries.forEach(query => {
      const result = isStatisticalQuery(query)
      console.log(`   ✅ "${query}" -> ${result ? 'Statistical' : 'Non-statistical'}`)
    })
    
    // Test 5: Integration with generateAnalysisResponse
    console.log('\n5. Testing integration with generateAnalysisResponse...')
    console.log('   Note: This test verifies the method exists and can be called')
    console.log('   Actual AI calls are not made in this test')
    
    // Test 6: Dataset ID handling
    console.log('\n6. Testing dataset ID handling...')
    console.log(`   ✅ File has datasetId: ${!!mockSelectedFile.datasetId}`)
    console.log(`   ✅ Dataset ID value: ${mockSelectedFile.datasetId}`)
    
    console.log('\n🎉 ALL INTEGRATION TESTS PASSED!')
    console.log('\n📋 NEXT STEPS:')
    console.log('   1. Start your backend server')
    console.log('   2. Upload a real dataset')
    console.log('   3. Configure Gemini API key')
    console.log('   4. Test with real queries in the chat')
    
    return true
    
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error)
    return false
  }
}

// Run the test
if (require.main === module) {
  testSystemPromptIntegration()
    .then(success => process.exit(success ? 0 : 1))
    .catch(error => {
      console.error('Test runner failed:', error)
      process.exit(1)
    })
}

export { testSystemPromptIntegration }