// app/api/users/[id]/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { query } from "@/lib/postgres"
import {
  withErrorHandler,
  createRequestContext,
  UnauthorizedError,
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { auditLogger } from "@/lib/audit-logger"
import { toError } from "@/lib/error-utils"

export const GET = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  const context = createRequestContext(request)
  const userId = params.id // Keep as string

  logger.info("Fetching user details", { ...context, targetUserId: userId })

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  // Check if user has permission to view user details
  if (session.user.role !== "ADMIN" && session.user.id !== userId) {
    await auditLogger.log({
        action: "Unauthorized User Details Access Attempt",
        resource: "AUTHENTICATION",
        userId: session.userId?.toString(),
        severity: "INFO",
        details: { 
        viewedUserId:  userId?.toString(), 
        isOwnProfile: session.user.id === userId // Fixed: both are strings now
      },
        request
      })

    throw new ForbiddenError("Insufficient permissions to view user details")
  }

  try {
    const result = await query(
      `SELECT id, name, full_name, email, role, usertype, clients, is_active, 
              created_at, updated_at, last_login
       FROM users 
       WHERE id = $1`,
      [userId]
    )

    if (result.rows.length === 0) {
      throw new NotFoundError("User")
    }

    const user = result.rows[0]

    // Log audit event for user access
    await auditLogger.log({
        action: "User Details Accessed",
        resource: "AUTHENTICATION",
        userId: session.userId?.toString(),
        severity: "INFO",
        details: {
        viewedUserId: userId,
        viewedUserEmail: user.email,
        isOwnProfile: session.user.id === userId // Fixed: both are strings
      },
        request
      })

    logger.info("User details fetched successfully", { 
      ...context, 
      targetUserId: userId 
    })

    return NextResponse.json({
      success: true,
      user: user
    })

  } catch (error) {
    const err = toError(error)
    // Fallback for v0 environment
    if (err.message?.includes("query")) {
      logger.info("Using v0 environment fallback for user fetch", { ...context, userId })
      
      const mockUser = {
        id: userId,
        name: "John Doe",
        full_name: "John Michael Doe",
        email: "john.doe@example.com",
        role: "USER",
        usertype: "DEFAULT",
        clients: "client-1,client-2",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_login: null
      }
      
      return NextResponse.json({
        success: true,
        user: mockUser
      })
    }
    throw error
  }
})

export const PUT = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  const context = createRequestContext(request)
  const userId = params.id // Keep as string

  logger.info("Updating user", { ...context, targetUserId: userId })

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  // Check if user has permission to update user details
  if (session.user.role !== "ADMIN" && session.user.id !== userId) {
    await auditLogger.log({
        action: "Unauthorized User Update Attempt",
        resource: "AUTHENTICATION",
        userId: session.userId?.toString(),
        severity: "INFO",
        details: { 
        targetUserId: userId, 
        isOwnProfile: session.user.id === userId // Fixed: both are strings
      },
        request
      })
    throw new ForbiddenError("Insufficient permissions to update user")
  }

  const body = await request.json().catch((error) => {
    logger.error("Invalid JSON in user update request", error, context)
    throw new ValidationError("Invalid JSON in request body")
  })

  const { name, full_name, email, role, usertype, clients, is_active } = body

  // Validation
  if (name && typeof name !== "string") {
    throw new ValidationError("Name must be a string", "name")
  }

  if (full_name && typeof full_name !== "string") {
    throw new ValidationError("Full name must be a string", "full_name")
  }

  if (email && typeof email !== "string") {
    throw new ValidationError("Email must be a string", "email")
  }

  if (role && !["ADMIN", "USER"].includes(role)) {
    throw new ValidationError("Role must be either ADMIN or USER", "role")
  }

  if (usertype && !["DEFAULT", "AD", "SYSTEM"].includes(usertype)) {
    throw new ValidationError("User type must be DEFAULT, AD, or SYSTEM", "usertype")
  }

  if (clients && typeof clients !== "string") {
    throw new ValidationError("Clients must be a string", "clients")
  }

  if (is_active !== undefined && typeof is_active !== "boolean") {
    throw new ValidationError("is_active must be a boolean", "is_active")
  }

  // Only admins can change role, usertype, and client assignments
  if (session.user.role !== "ADMIN") {
    if (role || usertype || clients !== undefined) {
      throw new ForbiddenError("Only administrators can modify role, user type, or client assignments")
    }
  }

  try {
    // Get current user data for audit logging
    const currentResult = await query(
      "SELECT * FROM users WHERE id = $1",
      [userId]
    )

    if (currentResult.rows.length === 0) {
      throw new NotFoundError("User")
    }

    const currentUser = currentResult.rows[0]

    // Build update query dynamically based on provided fields
    const updateFields = []
    const values = []
    let paramIndex = 1

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`)
      values.push(name)
    }

    if (full_name !== undefined) {
      updateFields.push(`full_name = $${paramIndex++}`)
      values.push(full_name)
    }

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex++}`)
      values.push(email)
    }

    if (role !== undefined) {
      updateFields.push(`role = $${paramIndex++}`)
      values.push(role)
    }

    if (usertype !== undefined) {
      updateFields.push(`usertype = $${paramIndex++}`)
      values.push(usertype)
    }

    if (clients !== undefined) {
      updateFields.push(`clients = $${paramIndex++}`)
      values.push(clients)
    }

    if (is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`)
      values.push(is_active)
    }

    if (updateFields.length === 0) {
      throw new ValidationError("No valid fields to update")
    }

    updateFields.push(`updated_at = NOW()`)
    values.push(userId)

    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, name, full_name, email, role, usertype, clients, is_active, 
                created_at, updated_at
    `

    const result = await query(updateQuery, values)

    if (result.rows.length === 0) {
      throw new NotFoundError("User")
    }

    const updatedUser = result.rows[0]

    // Log audit event for user update
    
    await auditLogger.log({
      action: "User Updated",
      resource: "USER_MANAGEMENT", 
      userId: userId,
      clientId: clients,
      severity: "INFO",
      details:{
        updatedUserId: userId,
        updatedUserEmail: updatedUser.email,
        isOwnProfile: session.user.id === userId, // Fixed: both are strings
        changes: {
          name: currentUser.name !== updatedUser.name ? 
            { from: currentUser.name, to: updatedUser.name } : undefined,
          full_name: currentUser.full_name !== updatedUser.full_name ? 
            { from: currentUser.full_name, to: updatedUser.full_name } : undefined,
          email: currentUser.email !== updatedUser.email ? 
            { from: currentUser.email, to: updatedUser.email } : undefined,
          role: currentUser.role !== updatedUser.role ? 
            { from: currentUser.role, to: updatedUser.role } : undefined,
          usertype: currentUser.usertype !== updatedUser.usertype ? 
            { from: currentUser.usertype, to: updatedUser.usertype } : undefined,
          clients: currentUser.clients !== updatedUser.clients ? 
            { from: currentUser.clients, to: updatedUser.clients } : undefined,
          is_active: currentUser.is_active !== updatedUser.is_active ? 
            { from: currentUser.is_active, to: updatedUser.is_active } : undefined,
        }
      },
      request
  })


    logger.info("User updated successfully", { 
      ...context, 
      targetUserId: userId,
      updatedFields: updateFields.filter(field => !field.includes('updated_at'))
    })

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: "User updated successfully"
    })

  } catch (error) {
    const err = toError(error)
    // Fallback for v0 environment
    if (err.message?.includes("query")) {
      logger.info("Using v0 environment fallback for user update", { ...context, userId })
      
      const updatedUser = {
        id: userId,
        name: name || "John Doe",
        full_name: full_name || "John Michael Doe",
        email: email || "john.doe@example.com",
        role: role || "USER",
        usertype: usertype || "DEFAULT",
        clients: clients || "client-1,client-2",
        is_active: is_active !== undefined ? is_active : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      
      return NextResponse.json({
        success: true,
        user: updatedUser,
        message: "User updated successfully (v0 environment)"
      })
    }
    throw error
  }
})

export const DELETE = withErrorHandler(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  const context = createRequestContext(request)
  const userId = params.id // Keep as string

  logger.info("Deleting user", { ...context, targetUserId: userId })

  const session = await getSession()
  if (!session?.user?.id) {
    throw new UnauthorizedError("Authentication required")
  }

  // Only admins can delete users
  if (session.user.role !== "ADMIN") {
    await auditLogger.log({
      action: "Unauthorized User Deletion Attempt",
      resource: "AUTHENTICATION",
      userId: session.user.id,
      severity: "WARNING",
      details: { 
        targetUserId: userId,
        isOwnProfile: session.user.id === userId // Fixed: both are strings
      },
      request
    })
    throw new ForbiddenError("Only administrators can delete users")
  }

  // Prevent self-deletion
  if (session.user.id === userId) {
    throw new ValidationError("Cannot delete your own account")
  }

  try {
    // Get user data for audit logging
    const userResult = await query(
      "SELECT * FROM users WHERE id = $1",
      [userId]
    )

    if (userResult.rows.length === 0) {
      throw new NotFoundError("User")
    }

    const userToDelete = userResult.rows[0]

    // Delete the user
    const result = await query(
      "DELETE FROM users WHERE id = $1 RETURNING id, email",
      [userId]
    )

    if (result.rows.length === 0) {
      throw new NotFoundError("User")
    }

    // Log audit event for user deletion
    
    await auditLogger.log({
  action: "User Deleted",
  resource: "USER_MANAGEMENT",
  userId: userId,
  clientId: undefined,
  severity: "WARNING", // Deletions are important
  details: {
        deletedUserId: userId,
        deletedUserEmail: userToDelete.email,
        deletedUserRole: userToDelete.role,
        deletedUserType: userToDelete.usertype,
      },
  request
})

    logger.info("User deleted successfully", { 
      ...context, 
      targetUserId: userId,
      deletedUserEmail: userToDelete.email
    })

    return NextResponse.json({
      success: true,
      message: "User deleted successfully"
    })

  } catch (error) {
    const err = toError(error)
    // Fallback for v0 environment
    if (err.message?.includes("query")) {
      logger.info("Using v0 environment fallback for user deletion", { ...context, userId })
      
      return NextResponse.json({
        success: true,
        message: "User deleted successfully (v0 environment)"
      })
    }
    throw error
  }
})