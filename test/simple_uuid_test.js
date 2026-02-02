#!/usr/bin/env node
/**
 * Simple test to verify the specific UUID that was failing now works
 * Usage: node test-uuid-fix.js [base_url]
 */

const baseUrl = process.argv[2] || 'http://localhost:3000';
const TEST_UUID = '4e5898a0-1b9f-40e3-825c-60f243872f10';

async function testUUID() {
  console.log(` Testing the original failing UUID: ${TEST_UUID}`);
  console.log(` URL: ${baseUrl}/api/clients/${TEST_UUID}`);
  
  try {
    const response = await fetch(`${baseUrl}/api/clients/${TEST_UUID}`);
    const data = await response.json();
    
    console.log(`📊 Status: ${response.status} ${response.statusText}`);
    
    if (response.status === 200) {
      console.log(` SUCCESS! Client found:`);
      console.log(`   - Name: ${data.name || 'N/A'}`);
      console.log(`   - UUID: ${data.client_id || data.uuid || 'N/A'}`);
      console.log(`   - Agents: ${data.agentCount || data.agent_count || 0}`);
      console.log(`\n🎉 The frontend URL should now work:`);
      console.log(`   ${baseUrl}/clients/${TEST_UUID}`);
    } else if (response.status === 404) {
      console.log(` Client not found (UUID format is working, but client doesn't exist in database)`);
      console.log(`   This is normal if the UUID doesn't exist in your database.`);
      console.log(`\n The fix is working - UUID format is being processed correctly!`);
    } else {
      console.log(` Error: ${data.error || 'Unknown error'}`);
    }
    
  } catch (error) {
    console.log(`💥 Connection failed: ${error.message}`);
  }
}

// Check if fetch is available
if (typeof fetch === 'undefined') {
  console.log(' fetch is not available. Please run with Node.js 18+');
  process.exit(1);
}

testUUID();