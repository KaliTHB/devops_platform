#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Template Structure Checker
 * Validates the complete template directory structure and file integrity
 */
class TemplateChecker {
  constructor() {
    this.templatesDir = path.join(process.cwd(), 'templates', 'java');
    this.issues = [];
    this.warnings = [];
    this.suggestions = [];
  }

  async checkAll() {
    console.log(' TEMPLATE STRUCTURE VERIFICATION');
    console.log('===================================\n');

    this.checkDirectoryStructure();
    this.checkTemplateFiles();
    this.checkManifestTemplate();
    this.checkResourceFiles();
    this.generateReport();
  }

  checkDirectoryStructure() {
    console.log('📁 Checking Directory Structure...\n');

    const requiredDirs = [
      'templates/java',
      'templates/java/agent',
      'templates/java/agent/features', 
      'templates/java/manifest',
      'src/main/resources'
    ];

    const optionalDirs = [
      'tools/verification',
      'lib',
      'app/api/agents'
    ];

    requiredDirs.forEach(dir => {
      if (fs.existsSync(dir)) {
        console.log(` ${dir}/`);
      } else {
        this.issues.push(` Missing required directory: ${dir}`);
      }
    });

    optionalDirs.forEach(dir => {
      if (fs.existsSync(dir)) {
        console.log(` ${dir}/ (optional)`);
      } else {
        this.warnings.push(` Optional directory not found: ${dir}`);
      }
    });
  }

  checkTemplateFiles() {
    console.log('\n☕ Checking Java Template Files...\n');

    const requiredTemplates = [
      {
        path: 'agent/THBDevOpsAgent.java.template',
        description: 'Main agent class template'
      },
      {
        path: 'agent/HeartbeatService.java.template', 
        description: 'Heartbeat service template'
      },
      {
        path: 'agent/features/NodeLogScraper.java.template',
        description: 'Node log scraping feature'
      },
      {
        path: 'agent/features/NodeMetricsScraper.java.template',
        description: 'Node metrics collection feature'
      },
      {
        path: 'agent/features/DockerLogScraper.java.template',
        description: 'Docker log scraping feature'
      },
      {
        path: 'agent/features/DockerMetricsScraper.java.template',
        description: 'Docker metrics collection feature'
      }
    ];

    requiredTemplates.forEach(template => {
      const filePath = path.join(this.templatesDir, template.path);
      
      if (fs.existsSync(filePath)) {
        console.log(` ${template.path}`);
        this.validateTemplateFile(filePath, template.path);
      } else {
        this.issues.push(` Missing template: ${template.path}`);
        this.suggestions.push(`Create ${template.path} - ${template.description}`);
      }
    });
  }

  validateTemplateFile(filePath, templateName) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check file size
      const stats = fs.statSync(filePath);
      if (stats.size < 100) {
        this.warnings.push(` ${templateName}: File seems too small (${stats.size} bytes)`);
      }

      // Check for basic Java structure
      if (!content.includes('package com.thb.devops;')) {
        this.issues.push(` ${templateName}: Missing package declaration`);
      }

      if (!content.includes('public class')) {
        this.issues.push(` ${templateName}: Missing class declaration`);
      }

      // Check for template variables
      const templateVars = content.match(/{{[^}]+}}/g);
      if (templateVars) {
        console.log(`    Template variables: ${templateVars.length}`);
      }

      // Check for syntax issues
      const openBraces = (content.match(/{/g) || []).length;
      const closeBraces = (content.match(/}/g) || []).length;
      
      if (openBraces !== closeBraces) {
        this.issues.push(` ${templateName}: Unmatched braces (${openBraces} open, ${closeBraces} close)`);
      }

    } catch (error) {
      this.issues.push(` ${templateName}: Cannot read file - ${error.message}`);
    }
  }

  checkManifestTemplate() {
    console.log('\n📜 Checking Manifest Template...\n');

    const manifestPath = path.join(this.templatesDir, 'manifest', 'MANIFEST.MF.template');
    
    if (fs.existsSync(manifestPath)) {
      console.log(' MANIFEST.MF.template');
      
      try {
        const content = fs.readFileSync(manifestPath, 'utf8');
        
        const requiredEntries = [
          'Manifest-Version:',
          'Main-Class:',
          'Agent-UUID:',
          'Agent-Name:'
        ];

        requiredEntries.forEach(entry => {
          if (content.includes(entry)) {
            console.log(`    ${entry}`);
          } else {
            this.warnings.push(` MANIFEST.MF.template: Missing ${entry}`);
          }
        });

      } catch (error) {
        this.issues.push(` MANIFEST.MF.template: Cannot read - ${error.message}`);
      }
      
    } else {
      this.issues.push(' Missing MANIFEST.MF.template');
      this.suggestions.push('Create templates/java/manifest/MANIFEST.MF.template');
    }
  }

  checkResourceFiles() {
    console.log('\n📋 Checking Resource Files...\n');

    const resourcesPath = path.join(process.cwd(), 'src', 'main', 'resources');
    
    if (fs.existsSync(resourcesPath)) {
      console.log(' src/main/resources/ directory exists');
      
      // Check for logging configuration
      const loggingProps = path.join(resourcesPath, 'logging.properties');
      if (fs.existsSync(loggingProps)) {
        console.log(' logging.properties');
      } else {
        this.warnings.push(' Missing logging.properties');
        this.suggestions.push('Create src/main/resources/logging.properties');
      }
      
    } else {
      this.warnings.push(' src/main/resources/ directory not found');
      this.suggestions.push('Create src/main/resources/ directory for configuration files');
    }
  }

  generateReport() {
    console.log('\n📊 TEMPLATE CHECK SUMMARY');
    console.log('==========================\n');

    console.log(` Checks passed: ${this.getPassedChecks()}`);
    console.log(` Issues found: ${this.issues.length}`);
    console.log(` Warnings: ${this.warnings.length}`);
    console.log(`💡 Suggestions: ${this.suggestions.length}\n`);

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

    if (this.suggestions.length > 0) {
      console.log('💡 SUGGESTIONS:');
      this.suggestions.forEach((suggestion, i) => console.log(`${i + 1}. ${suggestion}`));
      console.log('');
    }

    if (this.issues.length === 0 && this.warnings.length === 0) {
      console.log('🎉 ALL TEMPLATE CHECKS PASSED!');
      console.log('Ready for JAR compilation.');
    } else {
      console.log('📋 RECOMMENDED ACTIONS:');
      console.log('- Fix critical issues first');
      console.log('- Review warnings for potential problems');
      console.log('- Run: npm run verify-java after fixes');
      console.log('- Test build: npm run test-jar-build');
    }
  }

  getPassedChecks() {
    // Count successful checks
    let passed = 0;
    
    // Directory checks
    const requiredDirs = [
      'templates/java',
      'templates/java/agent', 
      'templates/java/agent/features',
      'templates/java/manifest'
    ];
    
    requiredDirs.forEach(dir => {
      if (fs.existsSync(dir)) passed++;
    });

    // Template file checks
    const templates = [
      'agent/THBDevOpsAgent.java.template',
      'agent/HeartbeatService.java.template',
      'agent/features/NodeLogScraper.java.template',
      'agent/features/NodeMetricsScraper.java.template',
      'agent/features/DockerLogScraper.java.template',
      'agent/features/DockerMetricsScraper.java.template'
    ];

    templates.forEach(template => {
      if (fs.existsSync(path.join(this.templatesDir, template))) passed++;
    });

    return passed;
  }
}

// Run if executed directly
if (require.main === module) {
  const checker = new TemplateChecker();
  checker.checkAll().catch(console.error);
}

module.exports = TemplateChecker;