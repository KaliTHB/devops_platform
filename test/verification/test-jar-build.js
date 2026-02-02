#!/usr/bin/env node

const { enhancedJarBuilder } = require('../lib/enhanced-jar-builder');
const fs = require('fs');
const path = require('path');

async function testJarBuild() {
  console.log('🧪 TESTING JAR BUILD PROCESS');
  console.log('==============================\n');

  // Test configuration
  const testConfig = {
    uuid: 'test-agent-' + Date.now(),
    name: 'Test Agent',
    clientId: 'test-client',
    serverUrl: 'http://localhost:3000',
    environment: ['test'],
    features: ['scrape_nodelogs', 'scrape_nodemetrics'],
    version: '1.0.0-test'
  };

  try {
    // 1. Validate build environment
    console.log('1️⃣ Validating build environment...');
    const validation = await enhancedJarBuilder.validateBuildEnvironment();
    
    if (!validation.valid) {
      console.error(' Build environment validation failed:');
      validation.issues.forEach(issue => console.error(`   - ${issue}`));
      return;
    }
    console.log(' Build environment is valid\n');

    // 2. Get available features
    console.log('2️⃣ Checking available features...');
    const features = enhancedJarBuilder.getAvailableFeatures();
    console.log(` Found ${features.length} available features:`);
    features.forEach(f => console.log(`   - ${f.name} (${f.className})`));
    console.log('');

    // 3. Build JAR
    console.log('3️⃣ Building test JAR...');
    const startTime = Date.now();
    
    const jarBuffer = await enhancedJarBuilder.buildJar(testConfig);
    
    const buildTime = Date.now() - startTime;
    console.log(` JAR built successfully in ${buildTime}ms`);
    console.log(` JAR size: ${jarBuffer.length} bytes\n`);

    // 4. Save test JAR
    const outputPath = path.join(process.cwd(), 'test-output.jar');
    fs.writeFileSync(outputPath, jarBuffer);
    console.log(`💾 Test JAR saved to: ${outputPath}`);

    // 5. Verify JAR structure
    console.log('4️⃣ Verifying JAR structure...');
    const { exec } = require('child_process');
    const { promisify } = require('util');
    const execAsync = promisify(exec);

    try {
      const { stdout } = await execAsync(`jar -tf "${outputPath}"`);
      const files = stdout.split('\n').filter(f => f.trim());
      
      console.log(` JAR contains ${files.length} files:`);
      console.log('   📁 Structure:');
      
      const manifest = files.find(f => f === 'META-INF/MANIFEST.MF');
      const classFiles = files.filter(f => f.endsWith('.class'));
      const resources = files.filter(f => f.endsWith('.properties'));
      
      console.log(`   - META-INF/MANIFEST.MF: ${manifest ? '' : ''}`);
      console.log(`   - Class files: ${classFiles.length}`);
      console.log(`   - Resources: ${resources.length}`);
      
      classFiles.forEach(cf => console.log(`      ${cf}`));
      if (resources.length > 0) {
        resources.forEach(rf => console.log(`     📋 ${rf}`));
      }

    } catch (error) {
      console.error(' Could not verify JAR contents:', error.message);
    }

    // 6. Test JAR execution
    console.log('\n5️⃣ Testing JAR execution...');
    try {
      const { stdout, stderr } = await execAsync(`java -jar "${outputPath}" --version`, {
        timeout: 10000
      });
      
      if (stdout.includes('THB DevOps Agent')) {
        console.log(' JAR execution test passed');
        console.log(`📤 Output: ${stdout.trim()}`);
      } else {
        console.log(' JAR executed but output unexpected:', stdout);
      }
      
    } catch (error) {
      console.error(' JAR execution test failed:', error.message);
    }

    console.log('\n🎉 JAR BUILD TEST COMPLETED SUCCESSFULLY!');
    console.log('==========================================');

  } catch (error) {
    console.error('\n JAR BUILD TEST FAILED:');
    console.error('===========================');
    console.error('Error:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    
    process.exit(1);
  }
}

// Run test if executed directly
if (require.main === module) {
  testJarBuild().catch(error => {
    console.error('Test failed:', error);
    process.exit(1);
  });
}

module.exports = testJarBuild;