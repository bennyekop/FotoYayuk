const luxandService = require('../src/services/luxand.service');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    // Test connection first
    console.log('Testing Luxand connection...');
    const testResult = await luxandService.testConnection();
    console.log('Test result:', JSON.stringify(testResult, null, 2));
    
    // Try to detect faces in an existing photo
    const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
    const photoPath = path.join(uploadsPath, 'photos/dec53f8d-16bb-4f9d-b5a4-164f1c0101ac.jpg');
    
    if (fs.existsSync(photoPath)) {
      console.log('Testing with photo:', photoPath);
      const imageBuffer = fs.readFileSync(photoPath);
      console.log('Image size:', imageBuffer.length, 'bytes');
      
      const personIds = await luxandService.enrollFaces(imageBuffer, 'test-photo', '601f03ea-899d-487d-b62f-f29626cfc247');
      console.log('Person IDs returned:', personIds);
    } else {
      console.log('Photo not found:', photoPath);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
})();
