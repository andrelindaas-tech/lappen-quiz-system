/** Stokker situasjonene innenfor hvert nivå, så de lette fortsatt kommer først. */
export function shuffleWithinLevels(levels: number[], random: () => number = Math.random): number[] {
    const nivaer = [...new Set(levels)].sort((a, b) => a - b)
    return nivaer.flatMap(nivaa => {
        const ut = levels.flatMap((l, i) => l === nivaa ? [i] : [])
        for (let i = ut.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [ut[i], ut[j]] = [ut[j], ut[i]] }
        return ut
    })
}
