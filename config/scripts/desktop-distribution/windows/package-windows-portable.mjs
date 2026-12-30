import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { join, resolve } from 'node:path'

const KEEP_LOCALES = new Set(['en-us.pak', 'zh-cn.pak'])

function assertCoreFiles(stagingDir, programDir) {
  const required = [
    join(stagingDir, 'orca.exe'),
    join(stagingDir, 'portable'),
    join(programDir, 'Orca.exe'),
    join(programDir, 'resources', 'app.asar'),
    join(programDir, 'locales', 'en-US.pak'),
    join(programDir, 'locales', 'zh-CN.pak'),
    join(programDir, 'resources', 'app.asar.unpacked', 'out', 'renderer', 'index.html'),
    join(programDir, 'resources', 'app.asar.unpacked', 'out', 'mobile-web', 'index.html')
  ]
  const missing = required.filter((file) => !existsSync(file))
  if (missing.length > 0) {
    throw new Error(`Portable package is missing core files:\n${missing.join('\n')}`)
  }
}

function parseArg(flag, defaultValue) {
  const index = process.argv.indexOf(flag)
  if (index === -1 || index + 1 >= process.argv.length) {
    return defaultValue
  }
  return process.argv[index + 1]
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`
}

function pruneLocales(localesDir) {
  if (!existsSync(localesDir)) {
    throw new Error(`locales directory not found: ${localesDir}`)
  }
  let removedCount = 0
  let savedBytes = 0
  const kept = new Set()
  for (const entry of readdirSync(localesDir)) {
    if (!entry.toLowerCase().endsWith('.pak')) {
      continue
    }
    if (KEEP_LOCALES.has(entry.toLowerCase())) {
      kept.add(entry.toLowerCase())
      continue
    }
    const fullPath = join(localesDir, entry)
    try {
      savedBytes += statSync(fullPath).size
      rmSync(fullPath, { force: true })
      removedCount += 1
    } catch (error) {
      console.warn(`[portable] Failed to remove locale ${fullPath}:`, error)
    }
  }
  for (const expected of KEEP_LOCALES) {
    if (!kept.has(expected)) {
      console.warn(`[portable] Expected locale pak was not found: ${expected}`)
    }
  }
  return { removedCount, savedBytes }
}

function pruneRedundantFiles(rootDir) {
  let removedCount = 0
  let savedBytes = 0
  const stack = [rootDir]
  while (stack.length > 0) {
    const current = stack.pop()
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const fullPath = join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(fullPath)
        continue
      }
      const lower = entry.name.toLowerCase()
      if (lower === 'licenses.chromium.html' || lower.endsWith('.pdb') || lower.endsWith('.map')) {
        try {
          savedBytes += statSync(fullPath).size
          rmSync(fullPath, { force: true })
          removedCount += 1
        } catch (error) {
          console.warn(`[portable] Failed to remove redundant file ${fullPath}:`, error)
        }
      }
    }
  }
  return { removedCount, savedBytes }
}

function hasCommand(command) {
  try {
    execFileSync(command, ['--help'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function createZip(stagingDir, outputZip) {
  rmSync(outputZip, { force: true })
  if (hasCommand('7z')) {
    console.log(`[portable] Zipping with 7z (-mx=9): ${outputZip}`)
    execFileSync('7z', ['a', '-tzip', '-mx=9', outputZip, '.'], {
      cwd: stagingDir,
      stdio: 'inherit'
    })
    return
  }
  if (process.platform === 'win32') {
    console.log(`[portable] Zipping with PowerShell Compress-Archive: ${outputZip}`)
    const escapedSource = join(stagingDir, '*').replace(/'/g, "''")
    const escapedDest = outputZip.replace(/'/g, "''")
    execFileSync(
      'pwsh',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${escapedSource}' -DestinationPath '${escapedDest}' -CompressionLevel Optimal -Force`
      ],
      { stdio: 'inherit' }
    )
    return
  }
  execFileSync('zip', ['-r', '-9', outputZip, '.'], {
    cwd: stagingDir,
    stdio: 'inherit'
  })
}

function main() {
  const unpackedDir = resolve(parseArg('--unpacked-dir', 'dist/win-unpacked'))
  const launcherPath = resolve(
    parseArg('--launcher', 'native/windows-portable-launcher/target/release/orca.exe')
  )
  const stagingDir = resolve(parseArg('--staging-dir', 'dist/orca-portable'))
  const outputZip = resolve(parseArg('--output', 'dist/orca-windows-portable-x64.zip'))

  if (!existsSync(unpackedDir)) {
    throw new Error(`Unpacked directory not found: ${unpackedDir}`)
  }
  if (!existsSync(launcherPath)) {
    throw new Error(`Portable launcher executable not found: ${launcherPath}`)
  }

  const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'))
  console.log(`[portable] Packaging Orca v${pkg.version} portable edition...`)

  rmSync(stagingDir, { recursive: true, force: true })
  mkdirSync(stagingDir, { recursive: true })

  const programDir = join(stagingDir, 'Program')
  const dataDir = join(stagingDir, 'Data')
  cpSync(unpackedDir, programDir, { recursive: true })
  mkdirSync(dataDir, { recursive: true })

  const localeResult = pruneLocales(join(programDir, 'locales'))
  console.log(
    `[portable] Pruned ${localeResult.removedCount} locale files (saved ${formatBytes(localeResult.savedBytes)}). Kept: en-US.pak, zh-CN.pak`
  )

  const redundantResult = pruneRedundantFiles(programDir)
  console.log(
    `[portable] Pruned ${redundantResult.removedCount} redundant files (saved ${formatBytes(redundantResult.savedBytes)}).`
  )

  cpSync(launcherPath, join(stagingDir, 'orca.exe'))
  writeFileSync(join(stagingDir, 'portable'), '')
  assertCoreFiles(stagingDir, programDir)

  createZip(stagingDir, outputZip)

  if (!existsSync(outputZip)) {
    throw new Error(`Expected portable zip was not created: ${outputZip}`)
  }
  const zipSize = statSync(outputZip).size
  if (zipSize === 0) {
    throw new Error(`Portable zip is empty: ${outputZip}`)
  }
  console.log(`[portable] Created ${outputZip} (${formatBytes(zipSize)})`)
}

main()
