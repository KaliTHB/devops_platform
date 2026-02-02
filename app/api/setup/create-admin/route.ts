import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/postgres"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json({
        success: false,
        error: "Username and password are required",
      })
    }

    // Check if admin user already exists
    const existingUser = await query("SELECT id FROM users WHERE email = $1 OR role = 'ADMIN'", [username])

    if (existingUser.rows.length > 0) {
      return NextResponse.json({
        success: false,
        error: "Admin user already exists",
      })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create admin user
    await query(
      `
      INSERT INTO users (email, name, role, clients, created_at, updated_at)
      VALUES ($1, $2, 'ADMIN', 'ALL', NOW(), NOW())
    `,
      [username, "System Administrator"],
    )

    // Store admin credentials in app_config for demo login
    await query(
      `
      INSERT INTO app_config (config_key, config_value, is_encrypted, description)
      VALUES ('admin_demo_username', $1, false, 'Demo admin username'),
             ('admin_demo_password', $2, true, 'Demo admin password (encrypted)')
      ON CONFLICT (config_key) DO UPDATE SET 
        config_value = EXCLUDED.config_value,
        updated_at = NOW()
    `,
      [username, hashedPassword],
    )

    return NextResponse.json({
      success: true,
      message: "Admin account created successfully",
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({
      success: false,
      error: errorMessage,
    })
  }
}
