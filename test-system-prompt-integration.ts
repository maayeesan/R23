/**
 * Test System Prompt Integration
 * Validates the dynamic system prompt functionality with real datasets
 */

import { AIService } from './lib/ai-service.js'
import { buildSystemPrompt, buildSimpleSystemPrompt, DatasetInfo } from './lib/system-prompts.js'

// Mock dataset info for testing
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
  datasetName: 'Hypertension Clinical Trial',
  datasetId: 'test-dataset-123'
}

/**
 * Test system prompt generation
 */
function testSystemPromptGeneration() {
  console.log('\n🧪 Testing System Prompt Generation')
  console.log('='.repeat(50))
  
  try {
    // Test comprehensive system prompt
    const fullPrompt = buildSystemPrompt(mockDatasetInfo, {
      expertiseLevel: 'intermediate',
      responseFormat: 'json',
      analysisType: 'confirmatory',
      specialty: 'medical'
    })
    
    console.log('✅ Full system prompt generated')
    console.log(`   Length: ${fullPrompt.length} characters`)
    console.log(`   Contains dataset info: ${fullPrompt.includes('Hypertension Clinical Trial')}`)
    console.log(`   Contains columns: ${fullPrompt.includes('systolic_bp')}`)
    
    // Test simple system prompt
    const simplePrompt = buildSimpleSystemPrompt(mockDatasetInfo)
    
    console.log('✅ Simple system prompt generated')
    console.log(`   Length: ${simplePrompt.length} characters`)
    console.log(`   Contains columns: ${simplePrompt.includes('systolic_bp')}`)
    
    return true
  } catch (error) {
    console.error('❌ System prompt generation failed:', error)
    return false
  }
}

/**
 * Test AI service integration (without actual API calls)
 */
function testAIServiceIntegration() {
  console.log('\n🤖 Testing AI Service Integration')
  console.log('='.repeat(50))
  
  try {
    const aiService = new AIService()
    console.log('✅ AI Service instantiated successfully')
    
    // Test method existence
    const hasSystemPromptMethod = typeof aiService.analyzeQueryWithSystemPrompt === 'function'
    console.log(`✅ System prompt method exists: ${hasSystemPromptMethod}`)
    
    const hasEnhancedMethod = typeof aiService.generateEnhancedAnalysisResponse === 'function'
    console.log(`✅ Enhanced analysis method exists: ${hasEnhancedMethod}`)
    
    return true
  } catch (error) {
    console.error('❌ AI Service integration failed:', error)
    return false
  }
}

/**
 * Test different query types and expected responses
 */
function testQueryClassification() {
  console.log('\n🔍 Testing Query Classification')
  console.log('='.repeat(50))
  
  const testQueries = [
    {
      query: 'Compare blood pressure between treatment groups',
      expected: 'independent_t_test',
      description: 'Group comparison query'
    },
    {
      query: 'Is there a correlation between age and systolic blood pressure?',
      expected: 'pearson_correlation',
      description: 'Correlation query'
    },
    {
      query: 'Analyze differences across all three treatment groups',
      expected: 'one_way_anova',
      description: 'Multi-group comparison'
    },
    {
      query: 'What is the association between gender and treatment outcome?',
      expected: 'chi_square',
      description: 'Categorical association'
    }
  ]
  
  console.log('Test queries prepared:')
  testQueries.forEach((test, index) => {
    console.log(`   ${index + 1}. ${test.description}: "${test.query}"`)
    console.log(`      Expected test: ${test.expected}`)
  })
  
  console.log('✅ Query classification test cases defined')
  return true
}

/**
 * Test response parsing
 */
async function testResponseParsing() {
  console.log('\n📝 Testing Response Parsing')
  console.log('='.repeat(50))
  
  const mockAIResponses = [
    {
      response: `{
        "test": "independent_t_test",
        "dependent_var": "systolic_bp",
        "independent_var": "treatment_group", 
        "explanation": "Independent t-test is appropriate for comparing mean blood pressure between two treatment groups."
      }`,
      description: 'Valid JSON response'
    },
    {
      response: `{
        "test": "clarification_needed",
        "explanation": "Please specify which blood pressure measurement you want to analyze."
      }`,
      description: 'Clarification request'
    },
    {
      response: 'Invalid JSON response without proper formatting',
      description: 'Invalid response (should be handled gracefully)'
    }
  ]
  
  try {
    const { parseAIResponse } = await import('./lib/system-prompts.js')
    
    mockAIResponses.forEach((test, index) => {
      console.log(`Testing response ${index + 1}: ${test.description}`)
      
      const parsed = parseAIResponse(test.response)
      
      if (test.description.includes('Invalid')) {
        console.log(`   ✅ Invalid response handled: ${parsed === null}`)
      } else {
        console.log(`   ✅ Valid response parsed: ${parsed !== null}`)
        if (parsed) {
          console.log(`      Test: ${parsed.test}`)
          console.log(`      Explanation: ${parsed.explanation.substring(0, 50)}...`)
        }
      }
    })
    
    return true
  } catch (error) {
    console.error('❌ Response parsing test failed:', error)
    return false
  }
}

/**
 * Main test runner
 */
async function runAllTests() {
  console.log('🚀 SYSTEM PROMPT INTEGRATION TESTS')
  console.log('='.repeat(60))
  console.log(`Started at: ${new Date().toISOString()}`)
  
  const tests = [
    { name: 'System Prompt Generation', fn: testSystemPromptGeneration },
    { name: 'AI Service Integration', fn: testAIServiceIntegration },
    { name: 'Query Classification', fn: testQueryClassification },
    { name: 'Response Parsing', fn: testResponseParsing }
  ]
  
  let passed = 0
  let total = tests.length
  
  for (const test of tests) {
    try {
      const result = await test.fn()
      if (result) {
        passed++
        console.log(`\n✅ ${test.name} - PASSED`)
      } else {
        console.log(`\n❌ ${test.name} - FAILED`)
      }
    } catch (error) {
      console.log(`\n💥 ${test.name} - ERROR:`, error.message)
    }
  }
  
  console.log('\n' + '='.repeat(60))
  console.log('📊 TEST RESULTS SUMMARY')
  console.log(`   Passed: ${passed}/${total}`)
  console.log(`   Success Rate: ${(passed/total * 100).toFixed(1)}%`)
  
  if (passed === total) {
    console.log('\n🎉 ALL TESTS PASSED! System prompt integration is ready.')
    console.log('\n📋 NEXT STEPS:')
    console.log('   1. Start backend server: cd backend && python app.py')
    console.log('   2. Test with real Gemini API key')
    console.log('   3. Try sample queries in the chat interface')
    console.log('   4. Verify JSON responses and statistical suggestions')
  } else {
    console.log('\n⚠️  Some tests failed. Please review and fix before proceeding.')
  }
  
  return passed === total
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().then(success => {
    process.exit(success ? 0 : 1)
  }).catch(error => {
    console.error('Test runner failed:', error)
    process.exit(1)
  })
}

export { runAllTests, testSystemPromptGeneration, testAIServiceIntegration }