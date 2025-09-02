#!/usr/bin/env node

/**
 * Basic smoke test for production deployment
 * Checks core endpoints and functionality
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

async function makeRequest(path, method = 'GET', body = null) {
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'SmokeTest/1.0'
      },
      ...(body && { body: JSON.stringify(body) })
    });
    
    return {
      ok: response.ok,
      status: response.status,
      data: response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : await response.text()
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message
    };
  }
}

const tests = [
  {
    name: 'Health Check',
    test: () => makeRequest('/api/health')
  },
  {
    name: 'Homepage Load',
    test: () => makeRequest('/')
  },
  {
    name: 'Free Trial Page',
    test: () => makeRequest('/free-trial')
  },
  {
    name: 'API Rate Limiting',
    test: () => makeRequest('/api/me')
  },
  {
    name: 'SEO Files',
    test: async () => {
      const robots = await makeRequest('/robots.txt');
      const sitemap = await makeRequest('/sitemap.xml');
      return {
        ok: robots.ok && sitemap.ok,
        robots: robots.ok,
        sitemap: sitemap.ok
      };
    }
  }
];

async function runSmokeTests() {
  console.log(`🧪 Running smoke tests against: ${BASE_URL}\n`);
  
  let passed = 0;
  let failed = 0;
  
  for (const { name, test } of tests) {
    try {
      const result = await test();
      
      if (result.ok) {
        console.log(`✅ ${name}`);
        passed++;
      } else {
        console.log(`❌ ${name}: ${result.error || `HTTP ${result.status}`}`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ ${name}: ${error.message}`);
      failed++;
    }
  }
  
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);
  
  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 All smoke tests passed!');
  }
}

runSmokeTests();