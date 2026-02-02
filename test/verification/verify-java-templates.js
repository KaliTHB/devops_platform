#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class JavaTemplateVerifier {
  constructor() {
    this.issues = [];
    this.warnings = [];
    this.fixes = [];
    this.templatesDir = path.join(process.cwd(), 'templates', 'java');
  }

  async verifyAll() {
    console.log(' JAVA TEMPLATE VERIFICATION');
    console.log('==============================\n');

    await this.verifyDirectoryStructure();
    await this.verifyJavaTemplates();
    await this.verifyPackageDeclarations();
    await this.verifyCompilation();
    await this.verifyJavaEnvironment();

    this.generateReport();
    this.provideSolutions();
  }

  async verifyDirectoryStructure() {
    console.log('📁 Verifying Directory Structure...\n');

    const requiredFiles = [
      'templates/java/agent/THBDevOpsAgent.java.template',
      'templates/java/agent/HeartbeatService.java.template',
      'templates/java/agent/features/NodeLogScraper.java.template',
      'templates/java/agent/features/NodeMetricsScraper.java.template',
      'templates/java/agent/features/DockerLogScraper.java.template',
      'templates/java/agent/features/DockerMetricsScraper.java.template',
      'templates/java/manifest/MANIFEST.MF.template'
    ];

    for (const file of requiredFiles) {
      if (fs.existsSync(file)) {
        console.log(` ${file}`);
      } else {
        this.issues.push(` Missing: ${file}`);
        this.fixes.push(`Create file: ${file}`);
      }
    }
  }

  async verifyJavaTemplates() {
    console.log('\n☕ Verifying Java Templates...\n');

    const templates = [
      'agent/THBDevOpsAgent.java.template',
      'agent/HeartbeatService.java.template',
      'agent/features/NodeLogScraper.java.template',
      'agent/features/NodeMetricsScraper.java.template',
      'agent/features/DockerLogScraper.java.template',
      'agent/features/DockerMetricsScraper.java.template'
    ];

    for (const template of templates) {
      const filePath = path.join(this.templatesDir, template);
      if (fs.existsSync(filePath)) {
        this.analyzeTemplate(filePath, template);
      }
    }
  }

  analyzeTemplate(filePath, templateName) {
    console.log(` Analyzing: ${templateName}`);
    
    const content = fs.readFileSync(filePath, 'utf8');

    // Check package declaration
    if (!content.startsWith('package com.thb.devops;')) {
      this.issues.push(` ${templateName}: Missing/incorrect package declaration`);
    } else {
      console.log(`   Package declaration correct`);
    }

    // Check for compilation issues
    this.checkCompilationIssues(content, templateName);

    // Check template variables
    this.checkTemplateVariables(content, templateName);

    // Check imports
    const imports = (content.match(/import [^;]+;/g) || []).length;
    console.log(`   Import statements: ${imports}`);
  }

  checkCompilationIssues(content, templateName) {
    // Check braces
    const openBraces = (content.match(/{/g) || []).length;
    const closeBraces = (content.match(/}/g) || []).length;
    
    if (openBraces !== closeBraces) {
      this.issues.push(` ${templateName}: Unmatched braces (${openBraces}:${closeBraces})`);
    }

    // Check for duplicate class declarations
    const classDeclarations = (content.match(/public class \w+/g) || []).length;
    if (classDeclarations > 1) {
      this.issues.push(` ${templateName}: Multiple class declarations`);
    }

    // Check for incomplete methods
    if (content.includes('updateLastProc')) {
      this.warnings.push(` ${templateName}: Incomplete method found`);
    }
  }

  checkTemplateVariables(content, templateName) {
    const expectedVars = ['{{SERVER_URL}}', '{{AGENT_UUID}}', '{{VERSION}}'];
    const foundVars = expectedVars.filter(v => content.includes(v));
    
    if (foundVars.length > 0) {
      console.log(`   Template variables: ${foundVars.join(', ')}`);
    }

    // Check for malformed variables
    const incomplete = content.match(/{{[^}]*$/gm);
    if (incomplete) {
      this.issues.push(` ${templateName}: Incomplete template variables`);
    }
  }

  async verifyPackageDeclarations() {
    console.log('\n Verifying Package Declarations...\n');

    const javaFiles = this.findJavaTemplates();
    javaFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      const firstLine = content.split('\n')[0].trim();
      
      if (firstLine === 'package com.thb.devops;') {
        console.log(` ${path.basename(file)}: Correct package`);
      } else {
        this.issues.push(` ${path.basename(file)}: Wrong package declaration`);
      }
    });
  }

  async verifyCompilation() {
    console.log('\n Testing Compilation...\n');

    try {
      // Create test compilation
      const testJava = `
package com.thb.devops;

import java.util.*;
import java.util.concurrent.*;

public class CompilationTest {
    public static void main(String[] args) {
        System.out.println("Test successful");
    }
}`;

      const tempDir = path.join(process.cwd(), 'temp-test');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir);
      }

      const testFile = path.join(tempDir, 'CompilationTest.java');
      fs.writeFileSync(testFile, testJava);

      await execAsync(`javac -d ${tempDir} ${testFile}`);
      console.log(' Basic compilation test passed');

      // Cleanup
      fs.rmSync(tempDir, { recursive: true, force: true });

    } catch (error) {
      this.issues.push(` Compilation test failed: ${error.message}`);
    }
  }

  async verifyJavaEnvironment() {
    console.log('\n☕ Verifying Java Environment...\n');

    try {
      const { stderr } = await execAsync('javac -version');
      console.log(` Java Compiler: ${stderr.trim()}`);
    } catch (error) {
      this.issues.push(' Java compiler (javac) not found');
      this.fixes.push('Install JDK and add to PATH');
    }

    try {
      const { stdout } = await execAsync('jar --version');
      console.log(` JAR Tool: ${stdout.split('\n')[0]}`);
    } catch (error) {
      this.issues.push(' JAR tool not found');
      this.fixes.push('Install JDK and add jar to PATH');
    }

    if (process.env.JAVA_HOME) {
      console.log(` JAVA_HOME: ${process.env.JAVA_HOME}`);
    } else {
      this.warnings.push(' JAVA_HOME not set');
    }
  }

  findJavaTemplates() {
    const files = [];
    const searchDir = this.templatesDir;
    
    if (!fs.existsSync(searchDir)) {
      return files;
    }

    function findFiles(dir) {
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        if (fs.statSync(fullPath).isDirectory()) {
          findFiles(fullPath);
        } else if (item.endsWith('.java.template')) {
          files.push(fullPath);
        }
      });
    }

    findFiles(searchDir);
    return files;
  }

  generateReport() {
    console.log('\n📊 VERIFICATION SUMMARY');
    console.log('========================\n');

    console.log(`Issues: ${this.issues.length}`);
    console.log(`Warnings: ${this.warnings.length}`);
    console.log(`Fixes Available: ${this.fixes.length}\n`);

    if (this.issues.length > 0) {
      console.log('🔴 CRITICAL ISSUES:');
      this.issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));
      console.log('');
    }

    if (this.warnings.length > 0) {
      console.log('🟡 WARNINGS:');
      this.warnings.forEach((warning, i) => console.log(`${i + 1}. ${warning}`));
      console.log('');
    }

    if (this.issues.length === 0 && this.warnings.length === 0) {
      console.log('🎉 All verifications passed!');
    }
  }

  provideSolutions() {
    if (this.fixes.length > 0) {
      console.log(' RECOMMENDED FIXES:');
      console.log('=====================\n');
      
      this.fixes.forEach((fix, i) => console.log(`${i + 1}. ${fix}`));
      
      console.log('\n💡 QUICK FIXES:');
      console.log('- Run: npm run verify-java');
      console.log('- Check Java installation: java -version && javac -version');
      console.log('- Verify templates directory exists');
      console.log('- Test compilation: javac -version');
    }
  }
}

// Run if executed directly
if (require.main === module) {
  const verifier = new JavaTemplateVerifier();
  verifier.verifyAll().catch(console.error);
}

module.exports = JavaTemplateVerifier;