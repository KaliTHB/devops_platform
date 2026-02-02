# Authentication System

## Overview
Multi-type authentication system supporting Admin, Active Directory (AD), and Email/Password authentication methods with role-based access control.

## Authentication Types

### Admin Authentication
- **Type**: `ADMIN`
- **Description**: Super administrator access with full system privileges
- **Features**: Complete system control, user management, configuration access
- **Default Credentials**: Set during initial setup

### Active Directory (AD) Authentication
- **Type**: `AD`
- **Description**: Enterprise directory integration for centralized user management
- **Features**: Single sign-on, group-based permissions, automatic user provisioning
- **Configuration**: LDAP/AD server connection settings

### Email/Password Authentication
- **Type**: `DEFAULT`
- **Description**: Standard email and password-based authentication
- **Features**: Password policies, account lockout, password reset functionality
- **Security**: Salted password hashing, configurable complexity requirements

## User Roles

### ADMIN Role
- Full system access
- User and client management
- System configuration
- Security settings
- Audit log access

### USER Role
- Limited access based on client assignments
- Job execution and monitoring
- Request submission
- Personal settings

## Security Features

- **Password Policies**: Configurable minimum length, complexity requirements
- **Account Lockout**: Automatic lockout after failed attempts
- **Session Management**: Configurable timeout, secure session handling
- **Two-Factor Authentication**: Optional 2FA support
- **Audit Logging**: Complete authentication event tracking

## Configuration

Authentication settings are managed through the `app_config` table:
- `max_login_attempts`: Maximum failed login attempts
- `lockout_duration`: Account lockout duration in minutes
- `session_timeout`: Session timeout in minutes
- `security_require_strong_passwords`: Enable strong password policy
- `security_enable_two_factor`: Enable 2FA support
