#!/usr/bin/env node

const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs');
const path = require('path');

const execAsync = promisify(exec);

/**
 * Build Environment Validator
 * Checks if the system is ready for Java compilation and JAR creation
 */
class BuildEnvironmentValidator {
  constructor() {
    this.checks = [];
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  async validateAll() {
    console.log(' BUILD ENVIRONMENT VALIDATION');
    console.log('================================\n');

    await this.checkJavaEnvironment();
    await this.checkNodeEnvironment();
    await this.checkProjectStructure();
    await this.checkDependencies();
    await this.checkPermissions();
    
    this.generateReport();
  }

  async checkJavaEnvironment() {
    console.log('☕ Checking Java Environment...\n');

    // Check Java Runtime
    try {
      const { stdout: javaVersion } = await execAsync('java -version');
      const versionLine = javaVersion.split('\n')[0];
      console.log(` Java Runtime: ${versionLine}`);
      this.info.push(`Java Runtime available: ${versionLine}`);
    } catch (error) {
      this.errors.push(' Java Runtime (java) not found in PATH');
      console.log(' Java Runtime: Not found');
    }

    // Check Java Compiler
    try {
      const { stderr: javacVersion } = await execAsync('javac -version');
      console.log(` Java Compiler: ${javacVersion.trim()}`);
      this.info.push(`Java Compiler available: ${javacVersion.trim()}`);
    } catch (error) {
      this.errors.push(' Java Compiler (javac) not found in PATH');
      console.log(' Java Compiler: Not found');
    }

    // Check JAR tool
    try {
      const { stdout: jarVersion } = await execAsync('jar --version');
      const versionLine = jarVersion.split('\n')[0];
      console.log(` JAR Tool: ${versionLine}`);
      this.info.push(`JAR Tool available: ${versionLine}`);
    } catch (error) {
      this.errors.push(' JAR Tool not found in PATH');
      console.log(' JAR Tool: Not found');
    }

    // Check JAVA_HOME
    const javaHome = process.env.JAVA_HOME;
    if (javaHome) {
      if (fs.existsSync(javaHome)) {
        console.log(` JAVA_HOME: ${javaHome}`);
        this.info.push(`JAVA_HOME set: ${javaHome}`);
      } else {
        this.warnings.push(` JAVA_HOME points to non-existent path: ${javaHome}`);
        console.log(` JAVA_HOME: Invalid path`);
      }
    } else {
      this.warnings.push(' JAVA_HOME environment variable not set');
      console.log(' JAVA_HOME: Not set');
    }

    // Check Java version compatibility
    try {
      const { stderr } = await execAsync('javac -version');
      const versionMatch = stderr.match(/javac (\\d+)/);
      if (versionMatch) {
        const majorVersion = parseInt(versionMatch[1]);
        if (majorVersion >= 8) {
          console.log(` Java Version: Compatible (${majorVersion})`);
        } else {
          this.warnings.push(` Java version may be too old: ${majorVersion} (recommend 8+)`);
        }
      }
    } catch (error) {
      // Already handled above
    }
  }

  async checkNodeEnvironment() {
    console.log('\n🟢 Checking Node.js Environment...\n');

    // Check Node.js version
    try {
      const { stdout: nodeVersion } = await execAsync('node --version');
      console.log(` Node.js: ${nodeVersion.trim()}`);
      
      const versionNum = nodeVersion.trim().substring(1); // Remove 'v'
      const majorVersion = parseInt(versionNum.split('.')[0]);
      
      if (majorVersion >= 14) {
        this.info.push(`Node.js version compatible: ${nodeVersion.trim()}`);
      } else {
        this.warnings.push(` Node.js version may be too old: ${nodeVersion.trim()} (recommend 14+)`);
      }
    } catch (error) {
      this.errors.push(' Node.js not found in PATH');
      console.log(' Node.js: Not found');
    }

    // Check npm
    try {
      const { stdout: npmVersion } = await execAsync('npm --version');
      console.log(` npm: v${npmVersion.trim()}`);
      this.info.push(`npm available: v${npmVersion.trim()}`);
    } catch (error) {
      this.warnings.push(' npm not found in PATH');
      console.log(' npm: Not found');
    }
  }

  async checkProjectStructure() {
    console.log('\n📁 Checking Project Structure...\n');

    const requiredPaths = [
      { path: 'package.json', type: 'file', critical: true },
      { path: 'templates', type: 'directory', critical: true },
      { path: 'templates/java', type: 'directory', critical: true },
      { path: 'lib', type: 'directory', critical: true },
      { path: 'tools/verification', type: 'directory', critical: false },
      { path: 'src/main/resources', type: 'directory', critical: false }
    ];

    requiredPaths.forEach(({ path: checkPath, type, critical }) => {
      const fullPath = path.join(process.cwd(), checkPath);
      
      if (fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        const isCorrectType = (type === 'directory' && stat.isDirectory()) || 
                             (type === 'file' && stat.isFile());
        
        if (isCorrectType) {
          console.log(` ${checkPath} (${type})`);
          this.info.push(`Project structure OK: ${checkPath}`);
        } else {
          const message = ` ${checkPath} exists but is not a ${type}`;
          if (critical) {
            this.errors.push(message);
          } else {
            this.warnings.push(message);
          }
          console.log(message);
        }
      } else {
        const message = ` Missing ${type}: ${checkPath}`;
        if (critical) {
          this.errors.push(message);
        } else {
          this.warnings.push(message.replace('', ''));
        }
        console.log(critical ? message : message.replace('', ''));
      }
    });
  }

  async checkDependencies() {
    console.log('\n Checking Dependencies...\n');

    // Check if package.json exists and is readable
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    
    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        
        // Check for required scripts
        const requiredScripts = [
          'verify-java',
          'test-jar-build',
          'check-templates'
        ];

        if (packageJson.scripts) {
          requiredScripts.forEach(script => {
            if (packageJson.scripts[script]) {
              console.log(` Script: ${script}`);
            } else {
              this.warnings.push(` Missing npm script: ${script}`);
              console.log(` Script: ${script} (missing)`);
            }
          });
        } else {
          this.warnings.push(' No scripts section in package.json');
          console.log(' Scripts: None defined');
        }

        // Check node_modules
        if (fs.existsSync(path.join(process.cwd(), 'node_modules'))) {
          console.log(' Dependencies: node_modules exists');
        } else {
          this.warnings.push(' node_modules not found - run npm install');
          console.log(' Dependencies: Run npm install');
        }

      } catch (error) {
        this.errors.push(` Invalid package.json: ${error.message}`);
        console.log(' package.json: Invalid JSON');
      }
    } else {
      this.errors.push(' package.json not found');
      console.log(' package.json: Not found');
    }
  }

  async checkPermissions() {
    console.log('\n🔒 Checking Permissions...\n');

    // Check write permissions in temp directories
    const tempDirs = ['/tmp', path.join(process.cwd(), 'tmp')];
    
    for (const tempDir of tempDirs) {
      try {
        // Try to create a test file
        const testFile = path.join(tempDir, `build-test-${Date.now()}.tmp`);
        
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        
        fs.writeFileSync(testFile, 'test');
        fs.unlinkSync(testFile);
        
        console.log(` Write access: ${tempDir}`);
        this.info.push(`Write access OK: ${tempDir}`);
        
      } catch (error) {
        this.warnings.push(` No write access to: ${tempDir}`);
        console.log(` Write access: ${tempDir} (denied)`);
      }
    }

    // Check current directory permissions
    try {
      const testFile = path.join(process.cwd(), `build-test-${Date.now()}.tmp`);
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
      
      console.log(' Project directory: Write access OK');
    } catch (error) {
      this.errors.push(' No write access to project directory');
      console.log(' Project directory: Write access denied');
    }
  }

  generateReport() {
    console.log('\n📊 BUILD ENVIRONMENT SUMMARY');
    console.log('==============================\n');

    const totalChecks = this.info.length + this.errors.length + this.warnings.length;
    console.log(`Total checks: ${totalChecks}`);
    console.log(` Passed: ${this.info.length}`);
    console.log(` Errors: ${this.errors.length}`);
    console.log(` Warnings: ${this.warnings.length}\n`);

    if (this.errors.length > 0) {
      console.log('🔴 CRITICAL ERRORS (Must Fix):');
      this.errors.forEach((error, i) => console.log(`${i + 1}. ${error}`));
      console.log('');
    }

    if (this.warnings.length > 0) {
      console.log('🟡 WARNINGS (Recommended):');
      this.warnings.forEach((warning, i) => console.log(`${i + 1}. ${warning}`));
      console.log('');
    }

    // Build readiness assessment
    const isReady = this.errors.length === 0;
    
    if (isReady) {
      console.log('🎉 BUILD ENVIRONMENT READY!');
      console.log(' System is ready for JAR compilation');
      console.log('💡 Next steps:');
      console.log('   - Run: npm run verify-java');
      console.log('   - Run: npm run test-jar-build');
    } else {
      console.log(' BUILD ENVIRONMENT NOT READY');
      console.log(' Fix the critical errors above before proceeding');
      console.log('💡 Quick fixes:');
      console.log('   - Install JDK 8+ and add to PATH');
      console.log('   - Set JAVA_HOME environment variable');
      console.log('   - Run: npm install');
      console.log('   - Create missing directories');
    }

    // Return status for programmatic use
    return {
      ready: isReady,
      errors: this.errors.length,
      warnings: this.warnings.length,
      info: this.info.length
    };
  }
}

// Run if executed directly
if (require.main === module) {
  const validator = new BuildEnvironmentValidator();
  validator.validateAll().then(result => {
    process.exit(result.ready ? 0 : 1);
  }).catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

module.exports = BuildEnvironmentValidator;
