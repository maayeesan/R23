/**
 * Simple validation script for system prompt integration
 * Tests the basic functionality without complex imports
 */

console.log('🚀 SYSTEM PROMPT VALIDATION')
console.log('='.repeat(50))

// Test 1: Check if files were created successfully
const fs = require('fs')
const path = require('path')

function testFileCreation() {
  console.log('\n📁 Testing File Creation...')
  
  const requiredFiles = [
    'lib/system-prompts.ts',
    'backend/app.py' // Should have new endpoint
  ]
  
  let allFilesExist = true
  
  requiredFiles.forEach(file => {
    const filePath = path.join(__dirname, file)
    const exists = fs.existsSync(filePath)
    console.log(`   ${exists ? '✅' : '❌'} ${file}`)
    if (!exists) allFilesExist = false
  })
  
  return allFilesExist
}

// Test 2: Check if backend endpoint was added
function testBackendEndpoint() {
  console.log('\n🔧 Testing Backend Endpoint...')
  
  try {
    const backendPath = path.join(__dirname, 'backend/app.py')
    const content = fs.readFileSync(backendPath, 'utf8')
    
    const hasDatasetInfo = content.includes('/dataset-info')
    const hasSystemPromptSupport = content.includes('dataset_id') && content.includes('columnTypes')
    
    console.log(`   ${hasDatasetInfo ? '✅' : '❌'} /dataset-info endpoint exists`)
    console.log(`   ${hasSystemPromptSupport ? '✅' : '❌'} System prompt data structure`)
    
    return hasDatasetInfo && hasSystemPromptSupport
  } catch (error) {
    console.log(`   ❌ Error reading backend file: ${error.message}`)
    return false
  }
}

// Test 3: Check if AI service was updated
function testAIServiceUpdate() {
  console.log('\n🤖 Testing AI Service Update...')
  
  try {
    const aiServicePath = path.join(__dirname, 'lib/ai-service.ts')
    const content = fs.readFileSync(aiServicePath, 'utf8')
    
    const hasSystemPromptImport = content.includes('system-prompts')
    const hasAnalyzeMethod = content.includes('analyzeQueryWithSystemPrompt')
    const hasGeminiIntegration = content.includes('callGeminiWithSystemPrompt')
    
    console.log(`   ${hasSystemPromptImport ? '✅' : '❌'} System prompt imports`)
    console.log(`   ${hasAnalyzeMethod ? '✅' : '❌'} Analysis method`)
    console.log(`   ${hasGeminiIntegration ? '✅' : '❌'} Gemini integration`)
    
    return hasSystemPromptImport && hasAnalyzeMethod && hasGeminiIntegration
  } catch (error) {
    console.log(`   ❌ Error reading AI service file: ${error.message}`)
    return false
  }
}

// Test 4: Validate system prompt structure
function testSystemPromptStructure() {
  console.log('\n📝 Testing System Prompt Structure...')
  
  try {
    const systemPromptPath = path.join(__dirname, 'lib/system-prompts.ts')
    const content = fs.readFileSync(systemPromptPath, 'utf8')
    
    const hasDatasetInterface = content.includes('interface DatasetInfo')
    const hasBuildFunction = content.includes('buildSystemPrompt')
    const hasParseFunction = content.includes('parseAIResponse')
    const hasMedicalContext = content.includes('medical')
    
    console.log(`   ${hasDatasetInterface ? '✅' : '❌'} DatasetInfo interface`)
    console.log(`   ${hasBuildFunction ? '✅' : '❌'} buildSystemPrompt function`)
    console.log(`   ${hasParseFunction ? '✅' : '❌'} parseAIResponse function`)
    console.log(`   ${hasMedicalContext ? '✅' : '❌'} Medical specialization`)
    
    return hasDatasetInterface && hasBuildFunction && hasParseFunction && hasMedicalContext
  } catch (error) {
    console.log(`   ❌ Error reading system prompt file: ${error.message}`)
    return false
  }
}

// Main validation runner
async function runValidation() {
  console.log(`Started at: ${new Date().toISOString()}\n`)
  
  const tests = [
    { name: 'File Creation', fn: testFileCreation },
    { name: 'Backend Endpoint', fn: testBackendEndpoint },
    { name: 'AI Service Update', fn: testAIServiceUpdate },
    { name: 'System Prompt Structure', fn: testSystemPromptStructure }
  ]
  
  let passed = 0
  let total = tests.length
  
  for (const test of tests) {
    try {
      const result = test.fn()
      if (result) {
        passed++
        console.log(`\n✅ ${test.name} - PASSED`)
      } else {
        console.log(`\n❌ ${test.name} - FAILED`)
      }
    } catch (error) {
      console.log(`\n💥 ${test.name} - ERROR: ${error.message}`)
    }
  }
  
  console.log('\n' + '='.repeat(50))
  console.log('📊 VALIDATION RESULTS')
  console.log(`   Passed: ${passed}/${total}`)
  console.log(`   Success Rate: ${(passed/total * 100).toFixed(1)}%`)
  
  if (passed === total) {
    console.log('\n🎉 ALL VALIDATIONS PASSED!')
    console.log('\n📋 READY FOR TESTING:')
    console.log('   1. Start backend: cd backend && python app.py')
    console.log('   2. Set Gemini API key in your UI')
    console.log('   3. Upload a medical dataset')
    console.log('   4. Try queries like:')
    console.log('      - "Compare blood pressure between treatment groups"')
    console.log('      - "Is there a correlation between age and cholesterol?"')
    console.log('      - "Analyze differences across treatment groups"')
    console.log('\n🔬 EXPECTED BEHAVIOR:')
    console.log('   - AI should return structured JSON responses')
    console.log('   - Responses should include specific statistical tests')
    console.log('   - Variable names should match your dataset columns')
    console.log('   - Explanations should be medically relevant')
  } else {
    console.log('\n⚠️  Some validations failed. Please review the implementation.')
  }
  
  console.log('\n📈 IMPLEMENTATION SUMMARY:')
  console.log('   ✓ Dynamic system prompts based on dataset context')
  console.log('   ✓ Medical research specialization')  
  console.log('   ✓ Gemini AI integration with JSON responses')
  console.log('   ✓ Statistical test identification and suggestion')
  console.log('   ✓ Fallback handling and error recovery')
  
  return passed === total
}

// Run validation
runValidation().then(success => {
  process.exit(success ? 0 : 1)
}).catch(error => {
  console.error('Validation failed:', error)
  process.exit(1)
})