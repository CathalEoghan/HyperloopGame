import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRESTIGE_UPGRADES } from 'Managers/PrestigeManager/prestigeUpgrades.js'

// Every Prestige upgrade has its picture: the original and the small copy the cards show (found by name, the way
// pages/PrestigePage.jsx and utils/upgradePicture.js look them up)
const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets')
const names = (dir) => new Set(fs.readdirSync(path.join(assets, dir)).map(f => f.replace(/\.jpg$/i, '').toLowerCase()))
const key = (u) => u.name.replace(/[^A-Za-z0-9]/g, '').toLowerCase()

describe('Prestige upgrade pictures', () => {
    it('has a card picture and an original for every upgrade', () => {
        const thumbs = names('prestige-upgrades-thumb'), originals = names('prestige-upgrades')
        expect(PRESTIGE_UPGRADES.length).toBe(44)
        expect(PRESTIGE_UPGRADES.filter(u => !thumbs.has(key(u))).map(u => u.name)).toEqual([])
        expect(PRESTIGE_UPGRADES.filter(u => !originals.has(key(u))).map(u => u.name)).toEqual([])
    })
})
