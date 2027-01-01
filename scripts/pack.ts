// Checks and zips every built theme into out/<id>.zip.
//
// With --release, only does themes whose version is not in registry.json yet, and adds
// those. The release workflow uploads exactly these zips. Published versions are never
// changed: Dashb and its users rely on their checksums.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { packTheme } from 'dashb-theme-sdk/pack'
import { ids, root } from './themes.ts'

type Entry = {
  id: string
  name: string
  description?: string
  author?: string
  preview?: string
  versions: { version: string; apiVersion: number; url: string; sha256: string }[]
}

const RELEASES = 'https://github.com/4piu/dashb-themes/releases/download'
const release = process.argv.includes('--release')
const registryFile = resolve(root, 'registry.json')
const registry: { themes: Entry[] } = JSON.parse(readFileSync(registryFile, 'utf8'))
const out = resolve(root, 'out')

rmSync(out, { recursive: true, force: true })
mkdirSync(out)
const released: string[] = []

/** A version's section of the theme's changelog, for its release page. */
function releaseNotes(id: string, version: string): string {
  const file = resolve(root, 'themes', id, 'CHANGELOG.md')
  const sections = existsSync(file) ? readFileSync(file, 'utf8').split(/^## /m) : []
  const section = sections.find((text) => text.split(/\r?\n/, 1)[0] === version)
  const notes = section?.slice(version.length).trim()
  if (!notes) {
    throw new Error(`themes/${id}/CHANGELOG.md has no section for ${version}`)
  }
  return notes + '\n'
}

for (const id of ids) {
  const { manifest, zip, sha256, warnings } = packTheme(resolve(root, 'dist', id))
  if (manifest.id !== id) {
    throw new Error(`themes/${id} has the id "${manifest.id}". The two must match.`)
  }
  warnings.forEach((warning) => console.warn(`${id}: ${warning}`))
  const { name, description, author, version, apiVersion } = manifest

  const entry = registry.themes.find((theme) => theme.id === id)
  const published = entry?.versions.find((item) => item.version === version)
  if (published && published.sha256 !== sha256) {
    console.warn(`${id} ${version} differs from the published one. Raise its version to release it.`)
  }
  if (release && published) {
    continue
  }
  writeFileSync(resolve(out, `${id}.zip`), zip)
  console.log(`packed ${id} ${version} (${Math.ceil(zip.length / 1024)} KB) ${sha256}`)
  if (!release) {
    continue
  }

  writeFileSync(resolve(out, `${id}.md`), releaseNotes(id, version))

  // The descriptions are shown before installing, so they follow the newest version.
  const updated: Entry = {
    id,
    name,
    description,
    author,
    preview: manifest.preview && `themes/${id}/public/${manifest.preview}`,
    versions: [
      { version, apiVersion, url: `${RELEASES}/${id}-v${version}/${id}.zip`, sha256 },
      ...(entry?.versions ?? []),
    ],
  }
  if (entry) {
    registry.themes[registry.themes.indexOf(entry)] = updated
  } else {
    registry.themes.push(updated)
  }
  released.push(`${id} ${version}`)
}

if (release) {
  writeFileSync(registryFile, JSON.stringify(registry, null, 2) + '\n')
  // Read by the workflow: one "<id> <version>" per line.
  writeFileSync(resolve(out, 'released.txt'), released.map((line) => `${line}\n`).join(''))
  console.log(released.length ? `new: ${released.join(', ')}` : 'nothing new to release')
}
