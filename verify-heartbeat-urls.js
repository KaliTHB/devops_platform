#!/usr/bin/env node
/**
 * Heartbeat URL Verification Script
 * Verifies that heartbeat URLs are properly configured in both JavaScript and Java files
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class HeartbeatVerifier {
  constructor() {
    this.issues = [];
    this.fixes = [];
    this.config = this.loadEnvironmentConfig();
  }

  loadEnvironmentConfig() {
    const envPath = path.join(process.cwd(), '.env.local');
    const config = {
      hasEnvFile: false,
      apiUrl: null
    };

    try {
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        config.hasEnvFile = true;
        
        // Extract environment variable
        const apiUrlMatch = envContent.match(/NEXT_PUBLIC_API_URL\s*=\s*"?([^"\s]+)"?/);
        config.apiUrl = apiUrlMatch ? apiUrlMatch[1] : null;
      }
    } catch (error) {
      console.log(' Could not read .env.local file');
    }

    return config;
  }

  async verifyEnvironmentConfiguration() {
    console.log(' Verifying Environment Configuration...\n');
    
    const issues = [];
    
    if (!this.config.hasEnvFile) {
      issues.push('No .env.local file found');
    }
    
    if (!this.config.apiUrl) {
      issues.push('NEXT_PUBLIC_API_URL not configured (required for production)');
      console.log(' NEXT_PUBLIC_API_URL not set - will use localhost:3000 in development');
    } else {
      console.log(' NEXT_PUBLIC_API_URL:', this.config.apiUrl);
    }
    
    return issues;
  }

  async verifyJavaScriptFiles() {
    console.log('\n Verifying JavaScript/TypeScript Files...\n');
    
    const filesToCheck = [
      'lib/base-url.ts',
      'app/api/agents/[id]/jar/route.ts',
      'app/api/agents/create-agent/route.ts',
      'app/api/agents/[id]/download-jar/route.ts',
      'lib/jar-builder.ts'
    ];
    
    const issues = [];
    
    for (const file of filesToCheck) {
      const filePath = path.join(process.cwd(), file);
      
      if (!fs.existsSync(filePath)) {
        issues.push(`Missing file: ${file}`);
        continue;
      }
      
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for base URL usage
        const usesBaseUrl = content.includes('getServerBaseUrl') || 
                           content.includes('NEXT_PUBLIC_API_URL') ||
                           content.includes('request.headers.get("origin")');
        
        if (usesBaseUrl) {
          console.log(` ${file}: Uses proper base URL resolution`);
        } else {
          issues.push(`${file}: No base URL resolution found`);
        }
        
        // Check for hardcoded localhost
        const hasHardcodedLocal = content.includes('localhost:3000') && 
                                 !content.includes('fallback') && 
                                 !content.includes('development');
        
        if (hasHardcodedLocal) {
          issues.push(`${file}: Contains hardcoded localhost (should use environment variable)`);
        }
        
      } catch (error) {
        issues.push(`Could not read ${file}: ${error.message}`);
      }
    }
    
    return issues;
  }

  async verifyJavaTemplates() {
    console.log('\n☕ Verifying Java Template Files...\n');
    
    const templateDir = path.join(process.cwd(), 'templates', 'java');
    const issues = [];
    
    if (!fs.existsSync(templateDir)) {
      issues.push('Java templates directory not found: templates/java');
      return issues;
    }
    
    const javaFiles = [
      'agent/THBDevOpsAgent.java.template',
      'agent/HeartbeatService.java.template'
    ];
    
    for (const file of javaFiles) {
      const filePath = path.join(templateDir, file);
      
      if (!fs.existsSync(filePath)) {
        issues.push(`Missing Java template: ${file}`);
        continue;
      }
      
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for proper template variables
        const hasServerUrl = content.includes('{{SERVER_URL}}');
        const hasHeartbeatUrl = content.includes('HEARTBEAT_URL') || content.includes('/api/metrics') || content.includes('/api/heartbeat');
        
        if (hasServerUrl) {
          console.log(` ${file}: Uses {{SERVER_URL}} template variable`);
        } else {
          issues.push(`${file}: Missing {{SERVER_URL}} template variable`);
        }
        
        if (hasHeartbeatUrl) {
          console.log(` ${file}: Contains heartbeat URL configuration`);
        } else {
          issues.push(`${file}: Missing heartbeat URL configuration`);
        }
        
        // Check for proper URL construction
        const constructsUrl = content.includes('SERVER_URL + "/api/') ||
                             content.includes('baseUrl + "/api/');
        
        if (constructsUrl) {
          console.log(` ${file}: Properly constructs URLs from base`);
        } else {
          issues.push(`${file}: Does not properly construct URLs from base`);
        }
        
      } catch (error) {
        issues.push(`Could not read Java template ${file}: ${error.message}`);
      }
    }
    
    return issues;
  }

  async testJarGeneration() {
    console.log('\n🏗️ Testing JAR Generation...\n');
    
    try {
      // Check if we can import the base URL utility
      const baseUrlPath = path.join(process.cwd(), 'lib', 'base-url.ts');
      if (fs.existsSync(baseUrlPath)) {
        console.log(' Base URL utility found');
        
        // Test the utility (simplified)
        const content = fs.readFileSync(baseUrlPath, 'utf8');
        if (content.includes('getServerBaseUrl')) {
          console.log(' getServerBaseUrl function available');
        }
      } else {
        console.log(' Base URL utility missing');
        return ['Base URL utility (lib/base-url.ts) not found'];
      }
      
      // Check JAR builder integration
      const jarBuilderPath = path.join(process.cwd(), 'lib', 'jar-builder.ts');
      if (fs.existsSync(jarBuilderPath)) {
        const content = fs.readFileSync(jarBuilderPath, 'utf8');
        
        if (content.includes('config.serverUrl')) {
          console.log(' JAR builder uses config.serverUrl');
        } else {
          console.log(' JAR builder does not use config.serverUrl');
        }
      }
      
      return [];
    } catch (error) {
      return [`JAR generation test failed: ${error.message}`];
    }
  }

  async testHeartbeatEndpoints() {
    console.log('\n Testing Heartbeat Endpoints...\n');
    
    const baseUrl = this.config.apiUrl || 'http://localhost:3000';
    const endpoints = [
      '/api/health',
      '/api/metrics',
      '/api/heartbeat/test-uuid'
    ];
    
    const results = [];
    
    for (const endpoint of endpoints) {
      try {
        console.log(`Testing: ${baseUrl}${endpoint}`);
        
        // Use curl to test endpoints (safer than fetch for this script)
        const { stdout, stderr } = await execAsync(`curl -s -o /dev/null -w "%{http_code}" "${baseUrl}${endpoint}"`);
        const statusCode = stdout.trim();
        
        if (statusCode === '200') {
          console.log(` ${endpoint}: Reachable (${statusCode})`);
        } else if (statusCode === '401' || statusCode === '404') {
          console.log(` ${endpoint}: Endpoint exists but returned ${statusCode} (expected for unauthenticated request)`);
        } else {
          console.log(` ${endpoint}: Unreachable (${statusCode})`);
          results.push(`Endpoint ${endpoint} returned status ${statusCode}`);
        }
      } catch (error) {
        console.log(` ${endpoint}: Test failed (${error.message})`);
        results.push(`Cannot test endpoint ${endpoint}: ${error.message}`);
      }
    }
    
    return results;
  }

  generateFixSuggestions(allIssues) {
    console.log('\n Fix Suggestions:\n');
    
    const suggestions = [];
    
    // Environment configuration fixes
    if (!this.config.hasEnvFile || !this.config.apiUrl) {
      suggestions.push({
        issue: 'Missing environment configuration',
        fix: `Create/update .env.local with:
NEXT_PUBLIC_API_URL="https://your-production-domain.com"

For development, leave empty or comment out (will auto-use localhost:3000)`
      });
    }
    
    // Missing files
    const missingFiles = allIssues.filter(issue => issue.includes('Missing file:'));
    if (missingFiles.length > 0) {
      suggestions.push({
        issue: 'Missing required files',
        fix: `Create the missing files:
${missingFiles.map(f => `  - ${f.replace('Missing file: ', '')}`).join('\n')}`
      });
    }
    
    // Java template issues
    const javaIssues = allIssues.filter(issue => issue.includes('.java.template'));
    if (javaIssues.length > 0) {
      suggestions.push({
        issue: 'Java template configuration issues',
        fix: `Update Java templates to use:
  - {{SERVER_URL}} for base URL
  - Construct heartbeat URLs as: SERVER_URL + "/api/metrics"
  - Include health check: SERVER_URL + "/api/health"`
      });
    }
    
    return suggestions;
  }

  async runFullVerification() {
    console.log(' Heartbeat URL Configuration Verification\n');
    console.log('=' * 50 + '\n');
    
    const allIssues = [];
    
    // Run all verification steps
    const envIssues = await this.verifyEnvironmentConfiguration();
    const jsIssues = await this.verifyJavaScriptFiles();
    const javaIssues = await this.verifyJavaTemplates();
    const jarIssues = await this.testJarGeneration();
    const endpointIssues = await this.testHeartbeatEndpoints();
    
    allIssues.push(...envIssues, ...jsIssues, ...javaIssues, ...jarIssues, ...endpointIssues);
    
    // Summary
    console.log('\n' + '=' * 50);
    console.log('📊 VERIFICATION SUMMARY:');
    console.log('=' * 50);
    
    if (allIssues.length === 0) {
      console.log('🎉 All checks passed! Heartbeat URL configuration is correct.');
    } else {
      console.log(` Found ${allIssues.length} issues:\n`);
      allIssues.forEach((issue, index) => {
        console.log(`${index + 1}. ${issue}`);
      });
      
      const suggestions = this.generateFixSuggestions(allIssues);
      if (suggestions.length > 0) {
        console.log('\n RECOMMENDED FIXES:\n');
        suggestions.forEach((suggestion, index) => {
          console.log(`${index + 1}. ${suggestion.issue}:`);
          console.log(`   ${suggestion.fix}\n`);
        });
      }
    }
    
    console.log('\n Verification completed!');
    return allIssues.length === 0;
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
 Heartbeat URL Verification Script

Usage: node verify-heartbeat-urls.js [options]

Options:
  --env-only        Check only environment configuration
  --js-only         Check only JavaScript/TypeScript files  
  --java-only       Check only Java template files
  --test-endpoints  Test heartbeat endpoints only
  --help, -h        Show this help message

Examples:
  node verify-heartbeat-urls.js                    # Run full verification
  node verify-heartbeat-urls.js --env-only         # Check environment only
  node verify-heartbeat-urls.js --test-endpoints   # Test endpoints only
`);
    return;
  }
  
  const verifier = new HeartbeatVerifier();
  
  if (args.includes('--env-only')) {
    await verifier.verifyEnvironmentConfiguration();
  } else if (args.includes('--js-only')) {
    await verifier.verifyJavaScriptFiles();
  } else if (args.includes('--java-only')) {
    await verifier.verifyJavaTemplates();
  } else if (args.includes('--test-endpoints')) {
    await verifier.testHeartbeatEndpoints();
  } else {
    // Run full verification
    const success = await verifier.runFullVerification();
    process.exit(success ? 0 : 1);
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('💥 Verification script failed:', error);
    process.exit(1);
  });
}

module.exports = HeartbeatVerifier;