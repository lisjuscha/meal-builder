import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

const svgBuffer = readFileSync(join(root, 'public/favicon.svg'))

await sharp(svgBuffer).resize(512, 512).png().toFile(join(root, 'public/icon-512.png'))
await sharp(svgBuffer).resize(192, 192).png().toFile(join(root, 'public/icon-192.png'))
await sharp(svgBuffer).resize(180, 180).png().toFile(join(root, 'public/apple-touch-icon.png'))

console.log('Icons generated: icon-192.png, icon-512.png, apple-touch-icon.png')
