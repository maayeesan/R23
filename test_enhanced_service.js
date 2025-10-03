// Simple test for the enhanced AI service
const { AIService } = require('./lib/ai-service-enhanced.ts');

async function testEnhancedService() {
    // Test with correct port
    const service = new AIService('http://localhost:8001');
    
    try {
        console.log('Testing sendMessage...');
        const response = await service.sendMessage('Hello, how are you?');
        console.log('Response:', response);
    } catch (error) {
        console.error('Error:', error.message);
    }
    
    // Test with incorrect port to simulate network error
    const badService = new AIService('http://localhost:9999');
    
    try {
        console.log('Testing sendMessage with bad port...');
        const response = await badService.sendMessage('Hello, how are you?');
        console.log('Response:', response);
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testEnhancedService();