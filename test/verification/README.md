# Verification Tools

This directory contains tools to verify and validate the Java template system and build environment.

## Available Tools

### 1. `verify-java-templates.js`
**Purpose**: Comprehensive verification of Java template files
**Usage**: `npm run verify-java`

**Checks**:
- Directory structure
- Java template syntax
- Package declarations
- Import statements
- Template variables
- Compilation readiness

### 2. `test-jar-build.js`
**Purpose**: End-to-end JAR build testing
**Usage**: `npm run test-jar-build`

**Tests**:
- Build environment validation
- JAR compilation process
- JAR structure verification  
- JAR execution testing

### 3. `check-templates.js`
**Purpose**: Template file structure and integrity validation
**Usage**: `npm run check-templates`

**Validates**:
- Required directories exist
- Template files are present
- File content basic validation
- Manifest template structure

### 4. `validate-build-env.js`
**Purpose**: Build environment readiness check
**Usage**: `npm run validate-build`

**Verifies**:
- Java JDK installation
- Node.js environment
- Project structure
- File permissions
- Dependencies

## Quick Start

```bash
# Check everything is ready
npm run validate-build

# Verify template structure  
npm run check-templates

# Validate Java templates
npm run verify-java

# Test full JAR build
npm run test-jar-build