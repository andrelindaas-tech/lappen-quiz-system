import { prepareMotionPath, type VehiclePose } from './vikepliktMotion'

// Fronten av bilen er 21 enheter fra midten. Pilen begynner like foran den.
const START = 29
const KORT = 34
// Etter svingen går pilen litt til, så spissen peker langs veien bilen skal inn på.
const ETTER = 16

/** Pilen foran en bil: kort når den skal rett frem, ellers gjennom hele svingen. */
export function drivingArrow(poses: VehiclePose[], tilNode?: number, kort = KORT) {
    const { distances, length } = prepareMotionPath(poses)
    const slutt = Math.min(length, tilNode === undefined ? START + kort : distances[tilNode] + ETTER)
    const ved = (d: number) => {
        let i = 0
        while (i < poses.length - 2 && distances[i + 1] < d) i++
        const andel = (d - distances[i]) / (distances[i + 1] - distances[i])
        return { x: poses[i].x + (poses[i + 1].x - poses[i].x) * andel, y: poses[i].y + (poses[i + 1].y - poses[i].y) * andel }
    }
    const punkter = [ved(START), ...poses.filter((_, i) => distances[i] > START && distances[i] < slutt - 1), ved(slutt)]
    const n = punkter.length, tall = (v: number) => Math.round(v * 10) / 10
    // Myk linje: kurven går gjennom midten av hvert stykke, med hjørnene som kontrollpunkt.
    let d = `M ${tall(punkter[0].x)} ${tall(punkter[0].y)}`
    for (let i = 1; i < n - 1; i++) {
        const siste = i === n - 2, til = siste ? punkter[n - 1] : { x: (punkter[i].x + punkter[i + 1].x) / 2, y: (punkter[i].y + punkter[i + 1].y) / 2 }
        d += ` Q ${tall(punkter[i].x)} ${tall(punkter[i].y)} ${tall(til.x)} ${tall(til.y)}`
    }
    if (n === 2) d += ` L ${tall(punkter[1].x)} ${tall(punkter[1].y)}`
    const a = punkter[n - 2], b = punkter[n - 1]
    return { d, x: tall(b.x), y: tall(b.y), rotation: Math.round(Math.atan2(b.x - a.x, a.y - b.y) * 180 / Math.PI) }
}
