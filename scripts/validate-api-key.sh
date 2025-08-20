#!/bin/bash

# API Key validation script for Caddy
# Usage: echo "api-key" | validate-api-key.sh
# Exit codes: 0 = valid, 1 = invalid

CONFIG_FILE="/config/api-keys.json"

# Read API key from stdin
read -r API_KEY

# Check if API key is provided
if [ -z "$API_KEY" ]; then
    echo "No API key provided" >&2
    exit 1
fi

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "Config file not found: $CONFIG_FILE" >&2
    exit 1
fi

# Check if jq is available
if ! command -v jq &> /dev/null; then
    echo "jq is required but not installed" >&2
    exit 1
fi

# Validate API key
API_KEY_DATA=$(jq -r ".api_keys[\"$API_KEY\"]" "$CONFIG_FILE" 2>/dev/null)

if [ "$API_KEY_DATA" = "null" ] || [ -z "$API_KEY_DATA" ]; then
    echo "Invalid API key: $API_KEY" >&2
    exit 1
fi

# Check if API key is active
IS_ACTIVE=$(echo "$API_KEY_DATA" | jq -r '.active' 2>/dev/null)

if [ "$IS_ACTIVE" != "true" ]; then
    echo "API key is inactive: $API_KEY" >&2
    exit 1
fi

# Check if API key has todoist permission
PERMISSIONS=$(echo "$API_KEY_DATA" | jq -r '.permissions[]' 2>/dev/null)

if ! echo "$PERMISSIONS" | grep -q "todoist"; then
    echo "API key lacks todoist permission: $API_KEY" >&2
    exit 1
fi

# Log successful validation (optional)
echo "API key validated successfully: $API_KEY" >&2

exit 0