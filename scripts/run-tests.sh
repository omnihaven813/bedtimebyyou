#!/bin/bash
# BedtimeByYou QA Test Runner

echo "🧪 BedtimeByYou QA Test Suite"
echo "=============================="
echo ""

# Set default environment
export BASE_URL=${BASE_URL:-"http://localhost:5000"}

# Run test scenarios
echo "📋 Running API Test Scenarios..."
tsx scripts/runScenarios.ts

echo ""
echo "✅ Test suite complete!"
echo ""
echo "📚 Other available scripts:"
echo "  - tsx scripts/healthCheckWorker.ts   # Run health check and auto-repair"
echo "  - tsx tests/api.test.ts              # Run Vitest API tests"
echo ""
echo "📄 Documentation: docs/ROUTES.md"