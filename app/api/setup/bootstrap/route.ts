import { type NextRequest, NextResponse } from "next/server"
import { spawn } from "child_process"
import crypto from "crypto"
import os from "os"
import path from "path" // Added path import for proper path resolution
import fs from "fs" // Added fs import to check file existence

// Function to generate secure password
function generateSecurePassword(): string {
  return crypto.randomBytes(8).toString("hex")
}

// Function to detect appropriate shell based on OS
function getShellCommand(): string {
  const platform = os.platform()

  if (platform === "win32") {
    return "cmd"
  }

  // Use sh directly for Unix-like systems (more universally available than bash)
  return "sh"
}

// Function to get shell arguments based on OS and shell
function getShellArgs(scriptPath: string, shell: string): string[] {
  if (shell === "cmd") {
    return ["/c", scriptPath.replace(/\//g, "\\")]
  }
  return [scriptPath]
}

export async function POST(request: NextRequest) {
  try {
    let output = ""
    let success = false
    const adminPassword = generateSecurePassword()

    try {
      output += " Starting bootstrap process...\n"

      const scriptPath = path.join(process.cwd(), "bootstrap", "bootstrap.sh")

      if (!fs.existsSync(scriptPath)) {
        throw new Error(`Bootstrap script not found at: ${scriptPath}`)
      }

      const shell = getShellCommand()

      output += `🖥️  Detected OS: ${os.platform()}\n`
      output += `🐚 Using shell: ${shell}\n`
      output += ` Script path: ${scriptPath}\n`

      const shellProcess = spawn(shell, getShellArgs(scriptPath, shell), {
        cwd: process.cwd(),
        env: {
          ...process.env,
          ADMIN_PASSWORD: adminPassword,
        },
        stdio: ["pipe", "pipe", "pipe"],
      })

      let scriptOutput = ""
      let scriptError = ""

      shellProcess.stdout?.on("data", (data) => {
        const chunk = data.toString()
        scriptOutput += chunk
        output += chunk
      })

      shellProcess.stderr?.on("data", (data) => {
        const chunk = data.toString()
        scriptError += chunk
        output += `ERROR: ${chunk}`
      })

      const exitCode = await new Promise<number>((resolve, reject) => {
        const timeout = setTimeout(
          () => {
            shellProcess.kill("SIGTERM")
            reject(new Error("Bootstrap script timeout after 5 minutes"))
          },
          5 * 60 * 1000,
        )

        shellProcess.on("close", (code) => {
          clearTimeout(timeout)
          resolve(code || 0)
        })

        shellProcess.on("error", (error) => {
          clearTimeout(timeout)
          reject(error)
        })
      })

      if (exitCode === 0) {
        success = true
        output += "\n🎉 Bootstrap completed successfully!\n"
        output += `📧 Admin Email: admin@devops.com\n`
        output += ` Admin Password: ${adminPassword}\n`
        output += "  Please change the admin password after first login for security.\n"

        // The middleware cache will refresh automatically on next request
      } else {
        output += `\n Bootstrap script failed with exit code: ${exitCode}\n`
        if (scriptError) {
          output += `Error details: ${scriptError}\n`
        }
        success = false
      }
    } catch (scriptError) {
      console.error("Bootstrap script error:", scriptError)
      output += `\n Script execution error: ${scriptError instanceof Error ? scriptError.message : "Unknown script error"}\n`
      success = false
    }

    if (success) {
      return NextResponse.json({
        success: true,
        completed: true,
        output,
        adminCreated: true,
        setupFlagSet: true,
        adminCredentials: {
          email: "admin@devops.com",
          password: adminPassword,
        },
        message: "Bootstrap completed successfully! Admin user configured and setup marked as complete.",
      })
    } else {
      return NextResponse.json(
        {
          success: false,
          completed: true,
          output,
          adminCreated: false,
          setupFlagSet: false,
          message: "Bootstrap failed. Check logs for details.",
        },
        { status: 500 },
      )
    }
  } catch (error) {
    console.error("Bootstrap API error:", error)
    return NextResponse.json(
      {
        success: false,
        completed: true,
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Failed to start bootstrap process",
      },
      { status: 500 },
    )
  }
}
