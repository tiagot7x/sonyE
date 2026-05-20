const lensSelectA = document.getElementById('lens-a');
const lensSelectB = document.getElementById('lens-b');

const priceValA = document.getElementById('price-a');
const priceValB = document.getElementById('price-b');
const weightValA = document.getElementById('weight-a');
const weightValB = document.getElementById('weight-b');

const focalSliderA = document.getElementById('focal-a');
const focalSliderB = document.getElementById('focal-b');
const focalValA = document.getElementById('focal-val-a');
const focalValB = document.getElementById('focal-val-b');

const apertureSliderA = document.getElementById('aperture-a');
const apertureSliderB = document.getElementById('aperture-b');
const apertureValA = document.getElementById('aperture-val-a');
const apertureValB = document.getElementById('aperture-val-b');

const distanceSliderA = document.getElementById('distance-a');
const distanceSliderB = document.getElementById('distance-b');
const distanceValA = document.getElementById('distance-val-a');
const distanceValB = document.getElementById('distance-val-b');

const canvas = document.getElementById('dof-canvas');
const ctx = canvas.getContext('2d');

// Formatters
const formatMeters = (val) => val === Infinity ? 'Infinito' : `${val.toFixed(2)}m`;
const formatDoF = (val) => {
    if (val === Infinity) return 'Infinito';
    if (val < 1) return `${(val * 100).toFixed(2)}cm`;
    return `${val.toFixed(2)}m`;
};
const formatBlur = (val) => `${val.toFixed(3)}mm`;
const formatWeight = (kg) => kg < 1 ? `${(kg * 1000).toFixed(2)}g` : `${kg.toFixed(2)}kg`;
const formatPrice = (price) => price ? `$${price.toLocaleString()}` : 'N/A';

// State
let state = {
    a: { lensId: 'sony-85-14-gm', apertureIdx: 1, distance: 1.0, currentFocalLength: 85 },
    b: { lensId: 'sony-24-70-28-gm2', apertureIdx: 5, distance: 1.0, currentFocalLength: 70 }
};

function init() {
    // Populate dropdowns
    const optionsHTML = lenses.map(l => `<option value="${l.id}">${l.brand} ${l.name}</option>`).join('');
    lensSelectA.innerHTML = optionsHTML;
    lensSelectB.innerHTML = optionsHTML;

    lensSelectA.value = state.a.lensId;
    lensSelectB.value = state.b.lensId;

    apertureSliderA.max = standardApertures.length - 1;
    apertureSliderB.max = standardApertures.length - 1;

    // Listeners
    lensSelectA.addEventListener('change', (e) => { 
        state.a.lensId = e.target.value; 
        onLensChange('a'); 
    });
    lensSelectB.addEventListener('change', (e) => { 
        state.b.lensId = e.target.value; 
        onLensChange('b'); 
    });

    focalSliderA.addEventListener('input', (e) => { state.a.currentFocalLength = parseInt(e.target.value); update(); });
    focalSliderB.addEventListener('input', (e) => { state.b.currentFocalLength = parseInt(e.target.value); update(); });

    apertureSliderA.addEventListener('input', (e) => { state.a.apertureIdx = parseInt(e.target.value); update(); });
    apertureSliderB.addEventListener('input', (e) => { state.b.apertureIdx = parseInt(e.target.value); update(); });

    distanceSliderA.addEventListener('input', (e) => { state.a.distance = parseFloat(e.target.value); update(); });
    distanceSliderB.addEventListener('input', (e) => { state.b.distance = parseFloat(e.target.value); update(); });

    // Initial config for lenses
    onLensChange('a');
    onLensChange('b');
}

function getLens(id) {
    return lenses.find(l => l.id === id);
}

function getMinApertureIndex(minApertureValue) {
    for (let i = 0; i < standardApertures.length; i++) {
        if (standardApertures[i] >= minApertureValue) {
            return i;
        }
    }
    return 0;
}

function onLensChange(panelName) {
    const s = state[panelName];
    const lens = getLens(s.lensId);
    
    // Update Meta Info
    const priceEl = panelName === 'a' ? priceValA : priceValB;
    const weightEl = panelName === 'a' ? weightValA : weightValB;

    priceEl.innerText = formatPrice(lens.price);
    weightEl.innerText = formatWeight(lens.weight);

    // Configure Aperture Slider
    const minApertureIdx = getMinApertureIndex(lens.minAperture);
    const apertureSlider = panelName === 'a' ? apertureSliderA : apertureSliderB;
    apertureSlider.min = minApertureIdx;
    
    // Push the state aperture index to the min valid one if it's currently invalid
    if (s.apertureIdx < minApertureIdx) {
        s.apertureIdx = minApertureIdx;
        apertureSlider.value = minApertureIdx;
    }

    // Configure Focal Length Slider
    const focalSlider = panelName === 'a' ? focalSliderA : focalSliderB;
    if (lens.isZoom) {
        focalSlider.disabled = false;
        focalSlider.min = lens.minFocalLength;
        focalSlider.max = lens.maxFocalLength;
        // Adjust current focal length if out of bounds
        if (s.currentFocalLength < lens.minFocalLength) s.currentFocalLength = lens.minFocalLength;
        if (s.currentFocalLength > lens.maxFocalLength) s.currentFocalLength = lens.maxFocalLength;
        focalSlider.value = s.currentFocalLength;
        focalSlider.style.opacity = "1";
    } else {
        focalSlider.disabled = true;
        s.currentFocalLength = lens.focalLength;
        focalSlider.value = lens.focalLength;
        focalSlider.style.opacity = "0.5";
    }

    update();
}

function update() {
    // 1. Get current lenses
    const lensA = getLens(state.a.lensId);
    const lensB = getLens(state.b.lensId);

    const apertureA = standardApertures[state.a.apertureIdx];
    const apertureB = standardApertures[state.b.apertureIdx];

    // 2. Update Labels
    focalValA.innerText = state.a.currentFocalLength;
    focalValB.innerText = state.b.currentFocalLength;
    apertureValA.innerText = apertureA.toFixed(1);
    apertureValB.innerText = apertureB.toFixed(1);
    distanceValA.innerText = state.a.distance.toFixed(1);
    distanceValB.innerText = state.b.distance.toFixed(1);

    // 3. Calculate DoF
    const resA = calculateDoF(state.a.currentFocalLength, apertureA, state.a.distance);
    const resB = calculateDoF(state.b.currentFocalLength, apertureB, state.b.distance);

    // 4. Update DOM Results
    updateResultsDOM('a', resA);
    updateResultsDOM('b', resB);

    // 5. Draw Canvas
    drawCanvas(resA, resB);
}

function updateResultsDOM(panel, res) {
    if (res.error) {
        document.getElementById(`res-near-${panel}`).innerText = "Erro";
        document.getElementById(`res-far-${panel}`).innerText = "Erro";
        document.getElementById(`res-total-${panel}`).innerText = res.error;
        document.getElementById(`res-blur-${panel}`).innerText = "-";
        return;
    }

    document.getElementById(`res-near-${panel}`).innerText = formatMeters(res.nearLimit);
    document.getElementById(`res-far-${panel}`).innerText = formatMeters(res.farLimit);
    document.getElementById(`res-total-${panel}`).innerText = formatDoF(res.totalDoF);
    document.getElementById(`res-blur-${panel}`).innerText = formatBlur(res.backgroundBlurInfinity);
}

function drawCanvas(resA, resB) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const MAX_VIEW_DIST = 20; 
    const scale = canvas.width / MAX_VIEW_DIST; 

    const midY1 = canvas.height * 0.25; 
    const midY2 = canvas.height * 0.75; 

    // Draw Grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.font = "bold 18px Outfit, sans-serif";
    
    for(let m = 0; m <= MAX_VIEW_DIST; m += 2) {
        const x = m * scale;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
        ctx.fillText(`${m}m`, x, canvas.height - 15);
    }

    function drawLane(res, stateData, yCenter, colorAccent) {
        if (res.error) return;

        const subjectDist = stateData.distance;
        
        // Zone
        const startX = res.nearLimit * scale;
        const endX = (res.farLimit === Infinity ? MAX_VIEW_DIST : res.farLimit) * scale;
        const zoneWidth = endX - startX;

        ctx.fillStyle = "rgba(0, 255, 100, 0.15)";
        ctx.fillRect(startX, yCenter - 40, zoneWidth, 80);
        ctx.strokeStyle = "rgba(0, 255, 100, 0.6)";
        ctx.strokeRect(startX, yCenter - 40, zoneWidth, 80);

        if (res.farLimit === Infinity || res.farLimit > MAX_VIEW_DIST) {
            const grad = ctx.createLinearGradient(endX - 50, 0, endX, 0);
            grad.addColorStop(0, "rgba(0, 255, 100, 0.15)");
            grad.addColorStop(1, "rgba(0, 255, 100, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(endX - 50, yCenter - 40, 50, 80);
        }

        // Camera
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(0, yCenter, 8, 0, Math.PI * 2);
        ctx.fill();

        // Subject
        const subjX = subjectDist * scale;
        ctx.fillStyle = "#ffaa00";
        ctx.beginPath();
        ctx.arc(subjX, yCenter, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Blur Circle
        const blurSizePixels = Math.min(res.backgroundBlurInfinity * 30, 40); 
        ctx.fillStyle = colorAccent;
        ctx.beginPath();
        ctx.arc(canvas.width - 60, yCenter, blurSizePixels, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = "white";
        ctx.font = "bold 24px Outfit, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(`Bokeh: ${res.backgroundBlurInfinity.toFixed(2)}mm`, canvas.width - 20, yCenter + blurSizePixels + 35);
    }

    drawLane(resA, state.a, midY1, "rgba(0, 210, 255, 0.3)"); 
    drawLane(resB, state.b, midY2, "rgba(255, 0, 122, 0.3)"); 
    
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
}

init();
