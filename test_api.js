const fetch = require('node-fetch');

async function testFreeSample() {
  console.log('Testing free sample with visual descriptors...');
  
  const response = await fetch('http://localhost:5000/api/free-trial', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'test_consistency_' + Date.now() + '@example.com',
      childName: 'Emma',
      age: 6,
      interests: 'unicorns and rainbows',
      skinTone: 'light',
      hairColor: 'blonde',
      hairStyle: 'ponytail',
      eyeColor: 'green'
    })
  });
  
  const result = await response.json();
  console.log('Response:', JSON.stringify(result, null, 2));
  
  if (result.storyId) {
    console.log('\nFree trial URL: http://localhost:5000/trial-preview?storyId=' + result.storyId);
  }
}

testFreeSample().catch(console.error);
