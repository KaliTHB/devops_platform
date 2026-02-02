#!/bin/bash

# Test Data Cleanup Script
# This script provides various cleanup options for test data

set -e

API_BASE_URL="http://localhost:3000/api/test-data"

echo " Test Data Cleanup Utility"
echo "=============================="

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

# Parse command line arguments
case "${1:-help}" in
    "all")
        echo "🗑️  Cleaning up all test data..."
        make_request "/cleanup" "POST"
        ;;
    "selective")
        echo " Selective cleanup options:"
        echo "Available options: clients, agents, jobs, schedules, notifications, heartbeats, activityLogs"
        
        if [ -z "$2" ]; then
            echo "Usage: $0 selective <option1,option2,...>"
            echo "Example: $0 selective clients,agents"
            exit 1
        fi
        
        # Convert comma-separated list to JSON
        IFS=',' read -ra OPTIONS <<< "$2"
        JSON_OPTIONS="{"
        for option in "${OPTIONS[@]}"; do
            JSON_OPTIONS="$JSON_OPTIONS\"$option\":true,"
        done
        JSON_OPTIONS="${JSON_OPTIONS%,}}"
        
        make_request "/selective-cleanup" "POST" "{\"options\":$JSON_OPTIONS}"
        ;;
    "time")
        hours=${2:-24}
        echo " Cleaning up test data older than $hours hours..."
        make_request "/time-cleanup" "POST" "{\"hoursAgo\":$hours}"
        ;;
    "verify")
        echo " Verifying cleanup completion..."
        make_request "/verify-cleanup"
        ;;
    "insert")
        echo " Inserting test data..."
        make_request "/insert" "POST"
        ;;
    "help"|*)
        echo "Usage: $0 <command> [options]"
        echo ""
        echo "Commands:"
        echo "  all                    - Clean up all test data"
        echo "  selective <options>    - Clean up specific data types"
        echo "  time <hours>          - Clean up data older than specified hours (default: 24)"
        echo "  verify                - Verify cleanup completion"
        echo "  insert                - Insert test data"
        echo "  help                  - Show this help message"
        echo ""
        echo "Examples:"
        echo "  $0 all"
        echo "  $0 selective clients,agents"
        echo "  $0 time 48"
        echo "  $0 verify"
        ;;
esac

echo ""
echo "✨ Cleanup operation completed!"
