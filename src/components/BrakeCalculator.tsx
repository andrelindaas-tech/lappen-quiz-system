// Interaktiv bremselengde-kalkulator
import { useState } from 'react'
import BrakingComparison from './BrakingComparison'
import { bremselengde, reaksjonslengdeTommel, rund } from '../lib/stopplengde'

interface BrakeResult {
    speed: number
    reactionDistance: number
    brakingDistanceDry: number
    brakingDistanceWet: number
    brakingDistanceIcy: number
    totalDry: number
    totalWet: number
    totalIcy: number
}

// Kalkulatoren viser våt vei som ×2 og is som ×10, slik teksten over kalkulatoren sier.
const FAKTOR_VAT = 2
const FAKTOR_IS = 10

function calculate(speed: number): BrakeResult {
    const reactionDistance = reaksjonslengdeTommel(speed)
    const brakingDistanceDry = bremselengde(speed)
    const brakingDistanceWet = bremselengde(speed, FAKTOR_VAT)
    const brakingDistanceIcy = bremselengde(speed, FAKTOR_IS)

    return {
        speed,
        reactionDistance: rund(reactionDistance, 1),
        brakingDistanceDry: rund(brakingDistanceDry, 1),
        brakingDistanceWet: rund(brakingDistanceWet, 1),
        brakingDistanceIcy: rund(brakingDistanceIcy, 1),
        totalDry: rund(reactionDistance + brakingDistanceDry, 1),
        totalWet: rund(reactionDistance + brakingDistanceWet, 1),
        totalIcy: rund(reactionDistance + brakingDistanceIcy, 1),
    }
}

export default function BrakeCalculator() {
    const [speed, setSpeed] = useState(80)
    const result = calculate(speed)

    const maxBarValue = result.totalIcy || 1

    const presets = [30, 50, 60, 80, 100, 120]

    return (
        <>
        <div className="brake-calculator">
            <h3 className="calc-title">Bremselengdekalkulator</h3>
            <p>Tallene er overslag. Her bruker vi huskeregelen for reaksjonslengde, dobbel bremselengde på våt vei og tidobbel på is. Dette viser forskjellen i modellen, ikke faste verdier for føret.</p>

            <div className="calc-input-section">
                <label className="calc-label" htmlFor="speed-input">
                    Hastighet: <strong>{speed} km/t</strong>
                </label>
                <input
                    id="speed-input"
                    type="range"
                    min="10"
                    max="130"
                    step="5"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="calc-slider"
                />
                <div className="calc-presets">
                    {presets.map(s => (
                        <button
                            key={s}
                            className={`calc-preset-btn ${speed === s ? 'active' : ''}`}
                            onClick={() => setSpeed(s)}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            <div className="calc-results">
                <div className="calc-result-row">
                    <div className="calc-result-label">
                        <span className="calc-dot" style={{ backgroundColor: '#3b82f6' }}></span>
                        Reaksjonslengde
                    </div>
                    <div className="calc-bar-container">
                        <div
                            className="calc-bar"
                            style={{
                                width: `${(result.reactionDistance / maxBarValue) * 100}%`,
                                backgroundColor: '#3b82f6'
                            }}
                        ></div>
                    </div>
                    <span className="calc-value">{result.reactionDistance} m</span>
                </div>

                <div className="calc-divider"></div>

                <div className="calc-result-row">
                    <div className="calc-result-label">
                        <span className="calc-dot" style={{ backgroundColor: '#22c55e' }}></span>
                        Stopplengde tørr vei
                    </div>
                    <div className="calc-bar-container">
                        <div
                            className="calc-bar"
                            style={{
                                width: `${(result.totalDry / maxBarValue) * 100}%`,
                                backgroundColor: '#22c55e'
                            }}
                        ></div>
                    </div>
                    <span className="calc-value">{result.totalDry} m</span>
                </div>

                <div className="calc-result-row">
                    <div className="calc-result-label">
                        <span className="calc-dot" style={{ backgroundColor: '#f59e0b' }}></span>
                        Stopplengde våt vei
                    </div>
                    <div className="calc-bar-container">
                        <div
                            className="calc-bar"
                            style={{
                                width: `${(result.totalWet / maxBarValue) * 100}%`,
                                backgroundColor: '#f59e0b'
                            }}
                        ></div>
                    </div>
                    <span className="calc-value">{result.totalWet} m</span>
                </div>

                <div className="calc-result-row">
                    <div className="calc-result-label">
                        <span className="calc-dot" style={{ backgroundColor: '#ef4444' }}></span>
                        Stopplengde is (eksempel)
                    </div>
                    <div className="calc-bar-container">
                        <div
                            className="calc-bar"
                            style={{
                                width: `${(result.totalIcy / maxBarValue) * 100}%`,
                                backgroundColor: '#ef4444'
                            }}
                        ></div>
                    </div>
                    <span className="calc-value">{result.totalIcy} m</span>
                </div>
            </div>

            <div className="calc-breakdown">
                <h4>Detaljert utregning ved {speed} km/t</h4>
                <table className="calc-table">
                    <thead>
                        <tr>
                            <th>Komponent</th>
                            <th>Stopplengde tørr vei</th>
                            <th>Stopplengde våt vei</th>
                            <th>Stopplengde is</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Reaksjonslengde</td>
                            <td>{result.reactionDistance} m</td>
                            <td>{result.reactionDistance} m</td>
                            <td>{result.reactionDistance} m</td>
                        </tr>
                        <tr style={{ backgroundColor: 'rgba(34, 197, 94, 0.12)' }}>
                            <td style={{ borderTop: '2px solid #22c55e', borderBottom: '2px solid #22c55e', borderLeft: '2px solid #22c55e', borderTopLeftRadius: '6px', borderBottomLeftRadius: '6px', fontWeight: 700, color: '#4ade80' }}>Bremselengde</td>
                            <td style={{ borderTop: '2px solid #22c55e', borderBottom: '2px solid #22c55e', fontWeight: 700, color: '#4ade80' }}>{result.brakingDistanceDry} m</td>
                            <td style={{ borderTop: '2px solid #22c55e', borderBottom: '2px solid #22c55e', fontWeight: 700, color: '#4ade80' }}>{result.brakingDistanceWet} m</td>
                            <td style={{ borderTop: '2px solid #22c55e', borderBottom: '2px solid #22c55e', borderRight: '2px solid #22c55e', borderTopRightRadius: '6px', borderBottomRightRadius: '6px', fontWeight: 700, color: '#4ade80' }}>{result.brakingDistanceIcy} m</td>
                        </tr>
                        <tr className="calc-total-row">
                            <td><strong>Stopplengde</strong></td>
                            <td><strong>{result.totalDry} m</strong></td>
                            <td><strong>{result.totalWet} m</strong></td>
                            <td><strong>{result.totalIcy} m</strong></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
        <BrakingComparison />
        </>
    )
}
