const luxandService = require('../src/services/luxand.service');
const axios = require('axios');
const FormData = require('form-data');

(async () => {
  try {
    const apiKey = process.env.LUXAND_API_KEY;
    const baseUrl = 'https://api.luxand.cloud';
    
    console.log('=== Test 1: Detect faces using /face/detect endpoint ===');
    try {
      const form = new FormData();
      form.append('photo', 'https://picsum.photos/400/400');
      
      const response = await axios.post(`${baseUrl}/face/detect`, form, {
        headers: {
          ...form.getHeaders(),
          'token': apiKey
        }
      });
      
      console.log('Detect response:', JSON.stringify(response.data, null, 2));
    } catch (err) {
      console.log('Detect error:', err.response?.data || err.message);
    }
    
    console.log('\n=== Test 2: Search with picsum photo ===');
    try {
      const form = new FormData();
      form.append('photo', 'https://picsum.photos/400/400');
      form.append('collections', 'test_collection');
      
      const response = await axios.post(`${baseUrl}/photo/search/v2`, form, {
        headers: {
          ...form.getHeaders(),
          'token': apiKey
        }
      });
      
      console.log('Search response:', JSON.stringify(response.data, null, 2));
    } catch (err) {
      console.log('Search error:', err.response?.data || err.message);
    }
    
    console.log('\n=== Test 3: Create person and enroll ===');
    try {
      // First create a person
      const createResponse = await axios.post(
        `${baseUrl}/person`,
        { name: 'Test Person' },
        {
          headers: {
            'Content-Type': 'application/json',
            'token': apiKey
          }
        }
      );
      console.log('Create person response:', JSON.stringify(createResponse.data, null, 2));
      
      const personId = createResponse.data?.id;
      if (personId) {
        // Now enroll a face to this person
        const form = new FormData();
        form.append('photo', 'https://picsum.photos/400/400');
        
        const enrollResponse = await axios.post(
          `${baseUrl}/face/${personId}`,
          form,
          {
            headers: {
              ...form.getHeaders(),
              'token': apiKey
            }
          }
        );
        console.log('Enroll response:', JSON.stringify(enrollResponse.data, null, 2));
      }
    } catch (err) {
      console.log('Create/enroll error:', err.response?.data || err.message);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
})();
