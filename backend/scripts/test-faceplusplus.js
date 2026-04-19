const facePlusPlusService = require('../src/services/faceplusplus.service');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

(async () => {
  try {
    console.log('=== Face++ API Test ===\n');
    
    // Test connection directly with correct endpoint
    console.log('1. Testing Face++ connection with direct API call...');
    const testFormData = new FormData();
    testFormData.append('api_key', process.env.FACEPLUSPLUS_API_KEY);
    testFormData.append('api_secret', process.env.FACEPLUSPLUS_API_SECRET);
    testFormData.append('image_url', 'https://raw.githubusercontent.com/ageitgey/face_recognition/master/examples/examples/obama.jpg');
    
    try {
      const testResponse = await axios.post(
        'https://api-us.faceplusplus.com/facepp/v3/detect',
        testFormData,
        { headers: testFormData.getHeaders(), timeout: 10000 }
      );
      console.log('Direct API test:', JSON.stringify(testResponse.data, null, 2));
    } catch (err) {
      console.log('Direct API test failed:', err.response?.data || err.message);
    }
    
    // Test using service
    console.log('\n2. Testing via Face++ service...');
    const testResult = await facePlusPlusService.testConnection();
    console.log('Service test result:', JSON.stringify(testResult, null, 2));
    
    // Try to detect faces in an existing photo
    const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
    const photoPath = path.join(uploadsPath, 'photos/170a4970-c6c1-4a83-a0c4-43beec2268f6.jpg');
    
    if (fs.existsSync(photoPath)) {
      console.log('\n3. Testing face detection with photo:', photoPath);
      const imageBuffer = fs.readFileSync(photoPath);
      console.log('Image size:', imageBuffer.length, 'bytes');
      
      const faces = await facePlusPlusService.detectFaces(imageBuffer);
      console.log('Faces detected:', faces.length);
      if (faces.length > 0) {
        console.log('Face token:', faces[0].faceToken);
      }
      
      // Test enrollment
      console.log('\n4. Testing face enrollment...');
      const eventId = '601f03ea-899d-487d-b62f-f29626cfc247';
      const personIds = await facePlusPlusService.enrollFaces(imageBuffer, 'test-photo-facepp', eventId);
      console.log('Enrolled face tokens:', personIds);
      
      if (personIds.length > 0) {
        console.log('\n✅ Face++ enrollment SUCCESSFUL!');
        console.log(`   Enrolled ${personIds.length} face(s) to FaceSet: event_${eventId}`);
      } else {
        console.log('\n⚠️  No faces were enrolled (possibly no faces detected in the image)');
      }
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
