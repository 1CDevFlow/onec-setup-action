import { mkdir, mkdtemp, rm } from 'fs/promises'
import { dirname } from 'path'
import { logger } from './onegetjs/logger'

export async function createTempDirectory(directory: string): Promise<string> {
  await mkdir(dirname(directory), { recursive: true })
  try {
    // Only clean up a directory created by this run.
    await mkdir(directory, { mode: 0o700 })
    return directory
  } catch (error) {
    if ((error as { code?: string }).code !== 'EEXIST') throw error
    logger.warning(
      `Directory ${directory} is in use. Using a temporary directory.`
    )
    return mkdtemp(`${directory}-`)
  }
}

export async function removeTempPath(path: string): Promise<void> {
  try {
    await rm(path, { recursive: true, force: true, maxRetries: 3 })
  } catch (error) {
    logger.warning(`Failed to remove temporary path ${path}: ${error}`)
  }
}
