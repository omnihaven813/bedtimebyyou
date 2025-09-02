#!/usr/bin/env node

/**
 * Production smoke test for bedtimebyyou.com
 * Tests core endpoints and functionality
 */

const H = process.env.URL || "https://bedtimebyyou.com";

async function test(path, expectedStatus = 200) {
  try {
    const response = await fetch(`${H}${path}`);
    const status = response.status;
    const pass = status === expectedStatus;
    
    console.log(
      `${pass ? '✅' : '❌'} ${path} - ${status} ${pass ? '(expected)' : `(expected ${expectedStatus})`}`
    );
    
    return pass;
  } catch (error) {
    console.log(`❌ ${path} - Error: ${error.message}`);
    return false;
  }
}

async function runTests() {
  console.log(`🧪 Running smoke tests against: ${H}\n`);
  
  const tests = [
    // Core health endpoints
    ['/api/health', 200],
    ['/api/order/not-real', 404],
    
    // SEO files
    ['/robots.txt', 200],
    ['/sitemap.xml', 200],
    
    // Main pages
    ['/', 200],
    ['/free-trial', 200],
    ['/checkout', 200],
    
    // API endpoints
    ['/api/me', 200],
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const [path, expected] of tests) {
    const result = await test(path, expected);
    if (result) passed++;
    else failed++;
  }
  
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);
  
  // Test specific content
  console.log('\n🔍 Content validation:');
  
  // Check robots.txt content
  try {
    const robotsRes = await fetch(`${H}/robots.txt`);
    const robotsText = await robotsRes.text();
    if (robotsText.includes('https://bedtimebyyou.com')) {
      console.log('✅ robots.txt contains correct domain');
    } else {
      console.log('❌ robots.txt missing bedtimebyyou.com domain');
      failed++;
    }
  } catch (e) {
    console.log('❌ Failed to check robots.txt content');
    failed++;
  }
  
  // Check sitemap.xml content
  try {
    const sitemapRes = await fetch(`${H}/sitemap.xml`);
    const sitemapText = await sitemapRes.text();
    if (sitemapText.includes('https://bedtimebyyou.com')) {
      console.log('✅ sitemap.xml contains correct domain');
    } else {
      console.log('❌ sitemap.xml missing bedtimebyyou.com domain');
      failed++;
    }
  } catch (e) {
    console.log('❌ Failed to check sitemap.xml content');
    failed++;
  }
  
  if (failed > 0) {
    console.log('\n❌ Some tests failed');
    process.exit(1);
  } else {
    console.log('\n🎉 All smoke tests passed!');
  }
}

runTests().catch(console.error);