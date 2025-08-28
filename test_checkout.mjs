import fetch from 'node-fetch';

async function testCheckout() {
  console.log('Testing Stripe checkout creation...');
  
  const response = await fetch('http://localhost:5000/api/create-checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      packageType: 'single',
      hasExtraImages: false,
      hasVoiceCloning: false,
      storyCount: 1
    })
  });
  
  const result = await response.json();
  console.log('Checkout response:', JSON.stringify(result, null, 2));
  
  if (result.url) {
    console.log('\nCheckout URL:', result.url);
    console.log('Session ID:', result.sessionId);
  }
}

testCheckout().catch(console.error);
