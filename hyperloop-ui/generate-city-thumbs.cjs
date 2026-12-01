const sharp = require('sharp')
const path = require('path')
const fs = require('fs')

const inputDir = './src/assets/cities'
const outputDir = './src/assets/cities-thumb'

// Generates thumbnails for all cities missing from the thumb folder
const existing = new Set(fs.readdirSync(outputDir).map(f => f.toLowerCase()))

fs.readdirSync(inputDir).forEach(file => {
    if (!file.match(/\.(jpg|jpeg|png)$/i)) return
    const outName = file.replace(/\.(png|jpeg)$/i, '.jpg')
    if (existing.has(outName.toLowerCase())) return

    sharp(path.join(inputDir, file))
        // The same size and finish as tools/make-thumbnails.py: 520 x 390 (about 2x the card), lightly sharpened
        .resize(520, 390, { fit: 'cover' })
        .sharpen({ sigma: 0.6 })
        .jpeg({ quality: 78, progressive: true })
        .toFile(path.join(outputDir, outName))
        .then(() => console.log(`Done: ${outName}`))
        .catch(err => console.error(`Error: ${file}`, err.message))
})