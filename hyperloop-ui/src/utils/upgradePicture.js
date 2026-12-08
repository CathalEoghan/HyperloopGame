import developmentThumbnails from '../data/developmentThumbnails.js'

// The small picture of an upgrade, by its name: a Prestige upgrade's (assets/prestige-upgrades-thumb, named like
// "OralHygiene.jpg", the way the Prestige page finds them) or a development upgrade's card picture. Null if neither.
const PRESTIGE = import.meta.glob('../assets/prestige-upgrades-thumb/*.jpg', { eager: true, import: 'default' })
const PRESTIGE_BY_NAME = Object.fromEntries(Object.entries(PRESTIGE).map(([path, src]) => [path.split('/').pop().replace('.jpg', '').toLowerCase(), src]))

export function upgradePicture(name) {
    return PRESTIGE_BY_NAME[name.replace(/[^A-Za-z0-9]/g, '').toLowerCase()] || developmentThumbnails[name] || null
}
