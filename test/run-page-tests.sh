#!/bin/bash

# Page Testing Script
# This script runs comprehensive tests on all pages with dynamic data

set -e

API_BASE_URL="http://localhost:3000/api/test-data"
APP_BASE_URL="http://localhost:3000"

echo "🧪 Page Testing Utility"
echo "======================="

# Function to make API calls
make_request() {
    local endpoint=$1
    local method=${2:-GET}
    local data=${3:-"{}"}
    
    echo "Making $method request to $endpoint..."
    
    if [ "$method" = "POST" ]; then
        curl -s -X POST \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$API_BASE_URL$endpoint" | jq '.'
    else
        curl -s "$API_BASE_URL$endpoint" | jq '.'
    fi
}

# Check if server is running
check_server() {
    echo " Checking if server is running..."
    if curl -s "$APP_BASE_URL/api/health" > /dev/null 2>&1; then
        echo " Server is running"
        return 0
    else
        echo " Server is not running. Please start the development server first."
        echo "Run: npm run dev"
        exit 1
    fi
}

# Parse command line arguments
case "${1:-help}" in
    "quick")
        check_server
        echo " Running quick page tests..."
        make_request "/test-pages" "POST" "{\"baseUrl\":\"$APP_BASE_URL\"}"
        ;;
    "full")
        check_server
        echo "🔬 Running full test suite..."
        make_request "/test-pages" "POST" "{\"fullSuite\":true,\"baseUrl\":\"$APP_BASE_URL\"}"
        ;;
    "setup")
        check_server
        echo " Setting up test data..."
        make_request "/insert" "POST"
        echo " Test data inserted. You can now test pages manually."
        ;;
    "teardown")
        check_server
        echo " Cleaning up test data..."
        make_request "/cleanup" "POST"
        echo " Test data cleaned up."
        ;;
    "cycle")
        check_server
        echo " Running complete test cycle..."
        echo ""
        echo "Step 1: Inserting test data..."
        make_request "/insert" "POST"
        echo ""
        echo "Step 2: Running page tests..."
        make_request "/test-pages" "POST" "{\"baseUrl\":\"$APP_BASE_URL\"}"
        echo ""
        echo "Step 3: Cleaning up..."
        make_request "/cleanup" "POST"
        echo ""
        echo " Complete test cycle finished!"
        ;;
    "help"|*)
        echo "Usage: $0 <command>"
        echo ""
        echo "Commands:"
        echo "  quick     - Run quick page accessibility tests"
        echo "  full      - Run comprehensive test suite"
        echo "  setup     - Insert test data for manual testing"
        echo "  teardown  - Clean up test data"
        echo "  cycle     - Run complete test cycle (insert → test → cleanup)"
        echo "  help      - Show this help message"
        echo ""
        echo "Examples:"
        echo "  $0 quick"
        echo "  $0 full"
        echo "  $0 cycle"
        ;;
esac

echo ""
echo "✨ Testing operation completed!"
