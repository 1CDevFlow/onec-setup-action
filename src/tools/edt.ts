import { removeTempPath } from '../temp'
import { OnecTool } from './onecTool'
import * as core from '@actions/core'
import { logger } from '../onegetjs/logger'
import { exec } from '@actions/exec'
import * as tc from '@actions/tool-cache'
import { downloadRelease } from '../onegetjs'
import { findFiles, findFirstFile } from '../fileLocator'

export class EDT extends OnecTool {
  INSTALLED_CACHE_PRIMARY_KEY = 'edt'
  version: string
  cache_: string[]
  platform: string
  downloadTimeout?: number
  constructor(version: string, platform: string, downloadTimeout?: number) {
    super()
    this.version = version
    this.platform = platform
    this.cache_ = this.getCacheDirs()
    this.downloadTimeout = downloadTimeout
  }
  async download(): Promise<void> {
    const onegetPlatform = this.getPlatformType()

    await downloadRelease(
      {
        project: 'DevelopmentTools10',
        version: this.version,
        osName: onegetPlatform,
        offline: true
      },
      this.getInstallersPath(),
      true,
      this.downloadTimeout
    )
  }

  async install(): Promise<void> {
    let installerPattern

    if (this.isWindows()) {
      installerPattern = '1ce-installer-cli.exe'
    } else {
      installerPattern = '1ce-installer-cli'
    }

    if (this.isWindows()) {
      const pattern = `${this.getInstallersPath()}/**/1c_edt_distr_offline*.zip`
      logger.info(pattern)
      const file = await findFirstFile(pattern)
      if (file) {
        await tc.extractZip(file, `${this.getInstallersPath()}/edt`)
        await removeTempPath(file)
      }
    }
    const patterns = [`${this.getInstallersPath()}/**/${installerPattern}`]
    const files = await findFiles(patterns.join('\n'))

    logger.info(`finded ${files}`)

    const install_arg = [
      'install',
      '--ignore-hardware-checks',
      '--ignore-signature-warnings',
      '--overwrite'
    ]

    if (this.isLinux()) {
      await exec('sudo', [files[0], ...install_arg])
    } else if (this.isWindows()) {
      await exec(files[0], install_arg)
    } else {
      core.setFailed(`Unrecognized os${this.platform}`)
    }
  }

  getCacheDirs(): string[] {
    if (this.isWindows()) {
      return ['C:/Program Files/1C', 'C:/ProgramData/1C/1CE/ring-commands.cfg']
    } else if (this.isLinux()) {
      //ring-commands.cfg — файл, пути кэша должны быть каталогами:
      //actions/cache распаковывает архив в указанные пути от имени раннера
      return ['/opt/1C', '/etc/1C/1CE']
    } else if (this.isMac()) {
      return ['/Applications/1C']
    } else {
      throw new Error('Not supported on this OS type')
    }
  }

  getRunFileNames(): string[] {
    if (this.isWindows()) {
      return ['ring.bat', '1cedtcli.bat']
    } else {
      return ['ring', '1cedtcli.sh']
    }
  }
}
