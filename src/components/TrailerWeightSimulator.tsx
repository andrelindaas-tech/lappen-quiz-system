import { useState } from 'react';
import BilMedTilhenger from './BilMedTilhenger';
import './TrailerWeightSimulator.css';

export default function TrailerWeightSimulator() {
    const [carWeight, setCarWeight] = useState(2450);
    const [trailerWeight, setTrailerWeight] = useState(750);

    const totalWeight = carWeight + trailerWeight;

    // Logic
    let isLegal = false;
    let statusText = '';
    let explanationText = '';

    if (trailerWeight <= 750) {
        isLegal = true;
        statusText = 'Klasse B holder';
        explanationText = 'Dette er lovlig med klasse B. En tilhenger med tillatt totalvekt på maks 750 kg kan trekkes med klasse B selv om samlet tillatt totalvekt for bil og tilhenger overstiger 3500 kg, men samlet kombinasjon kan ikke overstige 4250 kg.';
    } else if (totalWeight <= 3500) {
        isLegal = true;
        statusText = 'Klasse B holder';
        explanationText = `Dette er lovlig med klasse B på grunn av «campingvogn-regelen». Siden hengeren er tyngre enn 750 kg, slår denne regelen inn: Den tillatte totalvekten for bil pluss henger må ikke overstige 3500 kg. Her er totalen ${totalWeight} kg.`;
    } else {
        isLegal = false;
        statusText = 'Klasse B er ikke nok';
        explanationText = `Her overstiger den samlede tillatte totalvekten (${totalWeight} kg) grensen på 3500 kg, og hengeren er tyngre enn 750 kg. For å kjøre dette lovlig trenger du klasse B96 eller BE.`;
    }

    return (
        <div className="trailer-sim-container">
            <h3 className="trailer-sim-header">Holder det med klasse B?</h3>
            
            <div className="trailer-sim-visual">
                <BilMedTilhenger vekt={trailerWeight} />
            </div>

            <div className="trailer-sim-details">
                <div className="trailer-sim-details-total">{carWeight} + {trailerWeight} = {totalWeight} kg samlet tillatt totalvekt</div>
            </div>

            <div className={`trailer-sim-explanation-box ${isLegal ? 'legal' : 'illegal'}`}>
                <div className={`trailer-sim-status-title ${isLegal ? 'legal' : 'illegal'}`}>
                    {statusText}
                </div>
                <div className="trailer-sim-text">
                    {explanationText} Bilen må også tåle det tilhengeren faktisk veier. Det ser du i vognkortet.
                </div>
            </div>

            <div className="trailer-sim-controls">
                <div className="trailer-sim-control-group">
                    <div className="trailer-sim-control-label">
                        <span>Bilens tillatte totalvekt</span>
                        <span className="trailer-sim-control-value">{carWeight} kg</span>
                    </div>
                    <input 
                        type="range" 
                        min="1000" 
                        max="3500" 
                        step="50" 
                        value={carWeight} 
                        onChange={(e) => setCarWeight(Number(e.target.value))}
                        className="trailer-sim-slider"
                    />
                </div>

                <div className="trailer-sim-control-group">
                    <div className="trailer-sim-control-label">
                        <span>Tilhengerens tillatte totalvekt</span>
                        <span className="trailer-sim-control-value">{trailerWeight} kg</span>
                    </div>
                    <input 
                        type="range" 
                        min="500" 
                        max="3500" 
                        step="50" 
                        value={trailerWeight} 
                        onChange={(e) => setTrailerWeight(Number(e.target.value))}
                        className="trailer-sim-slider"
                    />
                </div>
            </div>
        </div>
    );
}
