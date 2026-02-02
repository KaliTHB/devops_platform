// app/api/settings/retention/route.ts
import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import { 
  createRequestContext, 
  withErrorHandler,
  DatabaseError 
} from "@/lib/api-error-handler"
import { logger } from "@/lib/logger"
import { toError } from "@/lib/error-utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// GET handler - fetch retention configuration
const getRetentionHandler = async (request: NextRequest) => {
  const context = createRequestContext(request, "GET /api/settings/retention")

  try {
    logger.info("Fetching retention configuration", context)

    const result = await query(`
      SELECT config_key, config_value, description 
      FROM app_config 
      WHERE config_key LIKE '%_retention%' 
         OR config_key = 'retention_cleanup_enabled' 
         OR config_key = 'retention_cleanup_schedule'
      ORDER BY config_key
    `).catch((error) => {
      logger.error("Database query failed during retention config fetch", error, context)
      throw new DatabaseError("Failed to fetch retention configuration from database", error)
    })

    logger.info("Retrieved retention configs successfully", { 
      ...context, 
      count: result.rows.length 
    })

    // Return the actual rows array - this is what the component expects
    return NextResponse.json({
      success: true,
      data: result.rows,  // This should be an array
      total: result.rows.length
    })

  } catch (error) {
     logger.error("Error fetching retention configuration", toError(error), context)
    throw error
  }
}

// PUT handler - update retention configuration
const putRetentionHandler = async (request: NextRequest) => {
  const context = createRequestContext(request, "PUT /api/settings/retention")

  try {
    const body = await request.json()
    logger.info("Updating retention configuration", { ...context, settingsCount: Object.keys(body).length })

    // Update each configuration setting
    const updatePromises = Object.entries(body).map(async ([key, value]) => {
      const result = await query(
        `UPDATE app_config 
         SET config_value = $1, updated_at = NOW()
         WHERE config_key = $2
         RETURNING config_key`,
        [String(value), key],
      ).catch((error) => {
        logger.error(`Failed to update config ${key}`, error, context)
        throw new DatabaseError(`Failed to update configuration ${key}`, error)
      })

      if (result.rows.length === 0) {
        logger.warn(`Configuration key not found: ${key}`, context)
        // Optionally insert if it doesn't exist
        await query(
          `INSERT INTO app_config (config_key, config_value, created_at, updated_at)
           VALUES ($1, $2, NOW(), NOW())
           ON CONFLICT (config_key) DO UPDATE SET 
             config_value = EXCLUDED.config_value, 
             updated_at = NOW()`,
          [key, String(value)]
        )
      }

      return { key, updated: true }
    })

    const updateResults = await Promise.all(updatePromises)

    logger.info("Retention configuration updated successfully", { 
      ...context, 
      updatedKeys: updateResults.map(r => r.key) 
    })

    return NextResponse.json({
      success: true,
      message: "Retention configuration updated successfully",
      updated: updateResults.length
    })

  } catch (error) {
    logger.error("Error updating retention configuration", toError(error), context)
    throw error
  }
}

// Export handlers using withErrorHandler wrapper
export const GET = withErrorHandler(getRetentionHandler)
export const PUT = withErrorHandler(putRetentionHandler)