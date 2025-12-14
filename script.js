// ============================================
// GLOBAL STATE AND DATA STRUCTURES
// ============================================

let sequences = [];
let alignmentMatrix = [];
let consensus = [];
let conservation = [];
let features = [];

let viewState = {
    offsetX: 0,
    offsetY: 0,
    zoom: 15,
    cellSize: 20
};

let helixRotation = 0;
let helixAnimating = true;

// ============================================
// COLOR SCHEMES
// ============================================

const colorSchemes = {
    nucleotide: {
        'A': '#64F58D',
        'T': '#FFB340',
        'G': '#5BA3F5',
        'C': '#FF6B9D',
        'U': '#FFB340',
        '-': '#E0E0E0',
        'N': '#CCCCCC'
    },
    amino: {
        'A': '#C8C8C8', 'R': '#145AFF', 'N': '#00DCDC', 'D': '#E60A0A',
        'C': '#E6E600', 'Q': '#00DCDC', 'E': '#E60A0A', 'G': '#EBEBEB',
        'H': '#8282D2', 'I': '#0F820F', 'L': '#0F820F', 'K': '#145AFF',
        'M': '#E6E600', 'F': '#3232AA', 'P': '#DC9682', 'S': '#FA9600',
        'T': '#FA9600', 'W': '#B45AB4', 'Y': '#3232AA', 'V': '#0F820F',
        '-': '#E0E0E0', 'X': '#CCCCCC'
    },
    conservation: {},
    hydrophobic: {},
    custom: {}
};

let currentColorScheme = colorSchemes.nucleotide;

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showLoading(show) {
    document.getElementById('loading').classList.toggle('active', show);
}

function updateColorScheme() {
    const scheme = document.getElementById('colorScheme').value;
    currentColorScheme = colorSchemes[scheme] || colorSchemes.nucleotide;
    updateDisplay();
}

// ============================================
// FILE LOADING AND PARSING
// ============================================

function loadSampleData() {
    sequences = [
        { id: 'Seq1', sequence: 'ATGCGATCGATCGATCGATCGATCGATCGATCGATCG' },
        { id: 'Seq2', sequence: 'ATGCGTTCGATCGATCGATCGAACGATCGATCGATCG' },
        { id: 'Seq3', sequence: 'ATGCGATCGAGCGATCGATCGATCGCTCGATCGATCG' },
        { id: 'Seq4', sequence: 'ATGCGATCGATCGTTCGATCGATCGATCGATCGTTCG' },
        { id: 'Seq5', sequence: 'ATGCGATCGATCGATCGAGCGATCGATCGATCGATCG' }
    ];
    processSequences();
}

function loadFile() {
    const file = document.getElementById('fileInput').files[0];
    if (!file) {
        alert('Please select a file first');
        return;
    }

    showLoading(true);
    const reader = new FileReader();

    reader.onload = function (e) {
        const content = e.target.result;
        const format = document.getElementById('formatSelect').value;
        parseFile(content, format);
    };

    reader.readAsText(file);
}

function parseFile(content, format) {
    sequences = [];

    if (format === 'fasta') {
        parseFASTA(content);
    } else if (format === 'clustal') {
        parseClustal(content);
    } else if (format === 'phylip') {
        parsePhylip(content);
    } else if (format === 'sam') {
        parseSAM(content);
    }

    processSequences();
}

function parseFASTA(content) {
    const lines = content.split('\n');
    let currentSeq = null;

    for (let line of lines) {
        line = line.trim();
        if (line.startsWith('>')) {
            if (currentSeq) sequences.push(currentSeq);
            currentSeq = { id: line.substring(1), sequence: '' };
        } else if (currentSeq) {
            currentSeq.sequence += line.toUpperCase();
        }
    }
    if (currentSeq) sequences.push(currentSeq);
}

function parseClustal(content) {
    const lines = content.split('\n');
    const seqData = {};

    for (let line of lines) {
        line = line.trim();
        if (line && !line.startsWith('CLUSTAL') && !line.startsWith('*') && !line.startsWith(' ')) {
            const parts = line.split(/\s+/);
            if (parts.length >= 2) {
                const id = parts[0];
                const seq = parts[1];
                if (!seqData[id]) seqData[id] = '';
                seqData[id] += seq.toUpperCase();
            }
        }
    }

    for (let id in seqData) {
        sequences.push({ id: id, sequence: seqData[id] });
    }
}

function parsePhylip(content) {
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) return;

    // Skip header line
    for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].trim().split(/\s+/);
        if (parts.length >= 2) {
            sequences.push({
                id: parts[0],
                sequence: parts.slice(1).join('').toUpperCase()
            });
        }
    }
}

function parseSAM(content) {
    const lines = content.split('\n');

    for (let line of lines) {
        if (line.startsWith('@')) continue; // Skip header

        const parts = line.split('\t');
        if (parts.length >= 10) {
            sequences.push({
                id: parts[0],
                sequence: parts[9].toUpperCase()
            });
        }
    }
}

function processSequences() {
    if (sequences.length === 0) {
        showLoading(false);
        return;
    }

    // Create alignment matrix
    const maxLen = Math.max(...sequences.map(s => s.sequence.length));
    alignmentMatrix = sequences.map(s => {
        const seq = s.sequence.padEnd(maxLen, '-');
        return seq.split('');
    });

    calculateConsensus();
    updateDisplay();
    updateStats();
    showLoading(false);
}

// ============================================
// CONSENSUS AND CONSERVATION ANALYSIS
// ============================================

function calculateConsensus() {
    if (alignmentMatrix.length === 0) return;

    const length = alignmentMatrix[0].length;
    consensus = [];
    conservation = [];

    for (let i = 0; i < length; i++) {
        const column = alignmentMatrix.map(row => row[i]);
        const counts = {};

        column.forEach(base => {
            if (base !== '-') {
                counts[base] = (counts[base] || 0) + 1;
            }
        });

        let maxBase = '-';
        let maxCount = 0;

        for (let base in counts) {
            if (counts[base] > maxCount) {
                maxCount = counts[base];
                maxBase = base;
            }
        }

        consensus.push(maxBase);
        conservation.push(maxCount / column.length);
    }
}

function calculateConservation() {
    if (sequences.length === 0) {
        alert('Please load sequences first');
        return;
    }
    calculateConsensus();
    updateDisplay();
    alert('Conservation calculated successfully');
}

function findVariants() {
    if (sequences.length < 2) {
        alert('Need at least 2 sequences');
        return;
    }

    let variants = 0;
    for (let i = 0; i < conservation.length; i++) {
        if (conservation[i] < 1.0 && conservation[i] > 0) {
            variants++;
        }
    }

    alert(`Found ${variants} variant positions`);
}

function calculateGCContent() {
    if (sequences.length === 0) return 'N/A';

    let total = 0, gc = 0;
    sequences.forEach(seq => {
        for (let base of seq.sequence) {
            if (base !== '-' && base !== 'N') {
                total++;
                if (base === 'G' || base === 'C') gc++;
            }
        }
    });

    return total > 0 ? ((gc / total) * 100).toFixed(1) + '%' : 'N/A';
}

function calculateGapPercentage() {
    if (alignmentMatrix.length === 0) return 'N/A';

    let total = 0, gaps = 0;
    alignmentMatrix.forEach(row => {
        row.forEach(base => {
            total++;
            if (base === '-') gaps++;
        });
    });

    return total > 0 ? ((gaps / total) * 100).toFixed(1) + '%' : 'N/A';
}

function calculatePairwiseIdentity() {
    if (sequences.length < 2) return null;

    const identities = [];
    for (let i = 0; i < sequences.length; i++) {
        for (let j = i + 1; j < sequences.length; j++) {
            let matches = 0;
            let compared = 0;

            const len = Math.min(sequences[i].sequence.length, sequences[j].sequence.length);
            for (let k = 0; k < len; k++) {
                const base1 = sequences[i].sequence[k];
                const base2 = sequences[j].sequence[k];

                if (base1 !== '-' && base2 !== '-') {
                    compared++;
                    if (base1 === base2) matches++;
                }
            }

            identities.push({
                seq1: sequences[i].id,
                seq2: sequences[j].id,
                identity: compared > 0 ? (matches / compared * 100).toFixed(2) : 0
            });
        }
    }

    return identities;
}

function findMotif(motif) {
    if (sequences.length === 0) return [];

    const matches = [];
    sequences.forEach((seq, seqIdx) => {
        let pos = seq.sequence.indexOf(motif);
        while (pos !== -1) {
            matches.push({ sequence: seq.id, position: pos });
            pos = seq.sequence.indexOf(motif, pos + 1);
        }
    });

    return matches;
}

// ============================================
// CANVAS RENDERING
// ============================================

function updateDisplay() {
    if (alignmentMatrix.length === 0) return;

    const canvas = document.getElementById('alignmentCanvas');
    const ctx = canvas.getContext('2d');
    const cellSize = parseInt(document.getElementById('cellSize')?.value || 20);

    viewState.cellSize = cellSize;

    const visibleCols = Math.floor(canvas.width / cellSize);
    const visibleRows = Math.floor(canvas.height / cellSize);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw alignment
    for (let row = 0; row < Math.min(visibleRows, alignmentMatrix.length); row++) {
        for (let col = 0; col < Math.min(visibleCols, alignmentMatrix[row].length); col++) {
            const actualCol = col + viewState.offsetX;
            const actualRow = row + viewState.offsetY;

            if (actualRow >= alignmentMatrix.length || actualCol >= alignmentMatrix[actualRow].length) continue;

            const base = alignmentMatrix[actualRow][actualCol];
            ctx.fillStyle = currentColorScheme[base] || '#CCCCCC';
            ctx.fillRect(col * cellSize, row * cellSize, cellSize - 1, cellSize - 1);

            // Draw base letter
            if (cellSize > 12) {
                ctx.fillStyle = '#000000';
                ctx.font = `${cellSize - 4}px monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(base, col * cellSize + cellSize / 2, row * cellSize + cellSize / 2);
            }
        }
    }

    drawConsensusTrack();
    drawFeatureTrack();
    updateLegend();
}

function drawConsensusTrack() {
    const showConsensus = document.getElementById('showConsensus');
    if (!showConsensus || !showConsensus.checked) return;

    const canvas = document.getElementById('consensusTrack');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const cellSize = viewState.cellSize;

    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const visibleCols = Math.floor(canvas.width / cellSize);

    for (let col = 0; col < Math.min(visibleCols, conservation.length); col++) {
        const actualCol = col + viewState.offsetX;
        if (actualCol >= conservation.length) continue;

        const height = conservation[actualCol] * 40;
        const hue = conservation[actualCol] * 120;
        ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
        ctx.fillRect(col * cellSize, 50 - height, cellSize - 1, height);
    }
}

function drawFeatureTrack() {
    const showFeatures = document.getElementById('showFeatures');
    if (!showFeatures || !showFeatures.checked) return;

    const canvas = document.getElementById('featureTrack');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const cellSize = viewState.cellSize;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    features.forEach(feature => {
        const startX = (feature.start - viewState.offsetX) * cellSize;
        const width = (feature.end - feature.start) * cellSize;

        if (startX + width > 0 && startX < canvas.width) {
            ctx.fillStyle = feature.color;
            ctx.fillRect(Math.max(0, startX), 10, Math.min(width, canvas.width - startX), 20);

            if (cellSize > 15) {
                ctx.fillStyle = '#000000';
                ctx.font = '12px sans-serif';
                ctx.fillText(feature.name, startX + 5, 25);
            }
        }
    });
}

function updateLegend() {
    const legend = document.getElementById('legend');
    if (!legend) return;

    legend.innerHTML = '<strong style="margin-right: 15px;">Legend:</strong>';

    const bases = Object.keys(currentColorScheme);
    bases.forEach(base => {
        if (base !== '-') {
            const item = document.createElement('div');
            item.className = 'legend-item';
            item.innerHTML = `
                <div class="legend-color" style="background-color: ${currentColorScheme[base]}"></div>
                <span>${base}</span>
            `;
            legend.appendChild(item);
        }
    });
}

// ============================================
// NAVIGATION AND CONTROLS
// ============================================

function updateZoom() {
    const zoomSlider = document.getElementById('zoomSlider');
    if (zoomSlider) {
        viewState.zoom = parseInt(zoomSlider.value);
        updateDisplay();
    }
}

function jumpToPosition() {
    const posInput = document.getElementById('positionInput');
    if (posInput) {
        viewState.offsetX = parseInt(posInput.value);
        updateDisplay();
    }
}

function resetView() {
    viewState.offsetX = 0;
    viewState.offsetY = 0;
    updateDisplay();
}

function searchSequence() {
    const query = document.getElementById('searchInput').value.toUpperCase();
    if (!query || sequences.length === 0) return;

    const seq = sequences[0].sequence;
    const index = seq.indexOf(query);

    if (index !== -1) {
        viewState.offsetX = index;
        const posInput = document.getElementById('positionInput');
        if (posInput) posInput.value = index;
        updateDisplay();
    } else {
        alert('Sequence not found');
    }
}

function addFeature() {
    const name = document.getElementById('featureName').value;
    const start = parseInt(document.getElementById('featureStart').value);
    const end = parseInt(document.getElementById('featureEnd').value);
    const color = document.getElementById('featureColor').value;

    if (name && !isNaN(start) && !isNaN(end)) {
        features.push({ name, start, end, color });
        updateDisplay();

        document.getElementById('featureName').value = '';
        document.getElementById('featureStart').value = '';
        document.getElementById('featureEnd').value = '';
    }
}

function exportAlignment() {
    if (sequences.length === 0) return;

    let fasta = '';
    sequences.forEach(seq => {
        fasta += `>${seq.id}\n${seq.sequence}\n`;
    });

    const blob = new Blob([fasta], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alignment.fasta';
    a.click();
}

function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (tabName === 'alignment') {
        document.getElementById('alignmentTab').classList.add('active');
    } else if (tabName === 'helix') {
        document.getElementById('helixTab').classList.add('active');
        helixAnimating = true;
        drawHelix();
    } else if (tabName === 'stats') {
        document.getElementById('statsTab').classList.add('active');
        updateStats();
    }
}

// ============================================
// 3D DOUBLE HELIX VISUALIZATION
// ============================================

function drawHelix() {
    const canvas = document.getElementById('helixCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (sequences.length === 0) return;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 80;
    const helixLength = 400;
    const turns = 3;
    const steps = 100;

    const seq = sequences[0].sequence;
    const helixPosSlider = document.getElementById('helixPosition');
    const startPos = helixPosSlider ?
        Math.floor((parseInt(helixPosSlider.value) / 100) * seq.length) : 0;

    // Draw helix strands
    for (let strand = 0; strand < 2; strand++) {
        for (let i = 0; i < steps; i++) {
            const t = i / steps;
            const angle = t * Math.PI * 2 * turns + helixRotation + (strand * Math.PI);
            const z = t * helixLength - helixLength / 2;

            const x = centerX + Math.cos(angle) * radius * (1 + z / helixLength * 0.3);
            const y = centerY + z * 0.8;

            const baseIdx = Math.floor(startPos + t * 20) % seq.length;
            const base = seq[baseIdx];

            // Draw base pair connections
            if (i % 3 === 0) {
                const oppositeAngle = angle + Math.PI;
                const oppositeX = centerX + Math.cos(oppositeAngle) * radius * (1 + z / helixLength * 0.3);

                ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(oppositeX, y);
                ctx.stroke();
            }

            // Draw nucleotide
            ctx.fillStyle = currentColorScheme[base] || '#CCCCCC';
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    if (helixAnimating) {
        const rotSpeedSlider = document.getElementById('rotationSpeed');
        const speed = rotSpeedSlider ? parseFloat(rotSpeedSlider.value) : 1;
        helixRotation += speed * 0.02;
        requestAnimationFrame(drawHelix);
    }
}

function toggleHelixRotation() {
    helixAnimating = !helixAnimating;
    if (helixAnimating) drawHelix();
}

function updateHelixRotation() {
    // Rotation speed is updated in real-time during animation
}

function updateHelixSequence() {
    if (!helixAnimating) {
        drawHelix();
    }
}

// ============================================
// STATISTICS AND UI UPDATES
// ============================================

function updateStats() {
    const panel = document.getElementById('statsPanel');
    if (!panel) return;

    panel.innerHTML = '';

    if (sequences.length === 0) return;

    const stats = [
        {
            label: 'Sequences',
            value: sequences.length
        },
        {
            label: 'Alignment Length',
            value: alignmentMatrix[0] ? alignmentMatrix[0].length : 0
        },
        {
            label: 'Average Conservation',
            value: conservation.length > 0 ?
                (conservation.reduce((a, b) => a + b, 0) / conservation.length * 100).toFixed(1) + '%' : 'N/A'
        },
        {
            label: 'GC Content',
            value: calculateGCContent()
        },
        {
            label: 'Gap Percentage',
            value: calculateGapPercentage()
        },
        {
            label: 'Features Annotated',
            value: features.length
        }
    ];

    stats.forEach(stat => {
        const card = document.createElement('div');
        card.className = 'stat-card';
        card.innerHTML = `
            <h4>${stat.label}</h4>
            <p>${stat.value}</p>
        `;
        panel.appendChild(card);
    });
}

function calculateQualityScore(sequence) {
    // Simplified quality score calculation
    let score = 0;
    const bases = sequence.replace(/-/g, '');
    const gcContent = (bases.match(/[GC]/g) || []).length / bases.length;
    const nContent = (bases.match(/N/g) || []).length / bases.length;

    score = (1 - nContent) * 100;
    score *= (0.4 <= gcContent && gcContent <= 0.6) ? 1 : 0.8;

    return score.toFixed(2);
}

function generateTreeData() {
    if (sequences.length < 2) return null;

    const distances = [];
    for (let i = 0; i < sequences.length; i++) {
        distances[i] = [];
        for (let j = 0; j < sequences.length; j++) {
            if (i === j) {
                distances[i][j] = 0;
            } else {
                let diff = 0;
                const len = Math.min(sequences[i].sequence.length, sequences[j].sequence.length);
                for (let k = 0; k < len; k++) {
                    if (sequences[i].sequence[k] !== sequences[j].sequence[k]) diff++;
                }
                distances[i][j] = diff / len;
            }
        }
    }

    return distances;
}

// ============================================
// EVENT HANDLERS AND INTERACTIONS
// ============================================

function initializeEventHandlers() {
    const alignmentCanvas = document.getElementById('alignmentCanvas');
    const tooltip = document.getElementById('tooltip');

    if (alignmentCanvas && tooltip) {
        // Mouse move for tooltip
        alignmentCanvas.addEventListener('mousemove', (e) => {
            const rect = alignmentCanvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const cellSize = viewState.cellSize;
            const col = Math.floor(x / cellSize) + viewState.offsetX;
            const row = Math.floor(y / cellSize) + viewState.offsetY;

            if (row < alignmentMatrix.length && col < alignmentMatrix[0].length) {
                const base = alignmentMatrix[row][col];
                const seqId = sequences[row].id;
                const conserv = conservation[col] ? (conservation[col] * 100).toFixed(1) : 'N/A';

                tooltip.style.display = 'block';
                tooltip.style.left = (e.clientX + 10) + 'px';
                tooltip.style.top = (e.clientY + 10) + 'px';
                tooltip.innerHTML = `
                    <strong>${seqId}</strong><br>
                    Position: ${col + 1}<br>
                    Base: ${base}<br>
                    Conservation: ${conserv}%
                `;
            } else {
                tooltip.style.display = 'none';
            }
        });

        // Mouse leave
        alignmentCanvas.addEventListener('mouseleave', () => {
            tooltip.style.display = 'none';
        });

        // Wheel scroll
        alignmentCanvas.addEventListener('wheel', (e) => {
            e.preventDefault();

            if (e.shiftKey) {
                // Horizontal scroll
                viewState.offsetX += e.deltaY > 0 ? 5 : -5;
                viewState.offsetX = Math.max(0, viewState.offsetX);
            } else {
                // Vertical scroll
                viewState.offsetY += e.deltaY > 0 ? 1 : -1;
                viewState.offsetY = Math.max(0, Math.min(sequences.length - 10, viewState.offsetY));
            }

            updateDisplay();
        });

        // Click to select
        alignmentCanvas.addEventListener('click', (e) => {
            const rect = alignmentCanvas.getBoundingClientRect();
            const x = e.clientX - rect.left;

            const cellSize = viewState.cellSize;
            const col = Math.floor(x / cellSize) + viewState.offsetX;

            const posInput = document.getElementById('positionInput');
            if (posInput) posInput.value = col;
            viewState.offsetX = col;
            updateDisplay();
        });
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT') return;

        switch (e.key) {
            case 'ArrowLeft':
                viewState.offsetX = Math.max(0, viewState.offsetX - 5);
                updateDisplay();
                break;
            case 'ArrowRight':
                viewState.offsetX += 5;
                updateDisplay();
                break;
            case 'ArrowUp':
                viewState.offsetY = Math.max(0, viewState.offsetY - 1);
                updateDisplay();
                break;
            case 'ArrowDown':
                viewState.offsetY = Math.min(sequences.length - 10, viewState.offsetY + 1);
                updateDisplay();
                break;
            case '+':
            case '=':
                const zoomSlider = document.getElementById('zoomSlider');
                if (zoomSlider) {
                    zoomSlider.value = Math.min(30, parseInt(zoomSlider.value) + 2);
                    updateZoom();
                }
                break;
            case '-':
                const zoomSlider2 = document.getElementById('zoomSlider');
                if (zoomSlider2) {
                    zoomSlider2.value = Math.max(5, parseInt(zoomSlider2.value) - 2);
                    updateZoom();
                }
                break;
        }
    });
}

// Initialize on window load
window.addEventListener('load', () => {
    loadSampleData();
    initializeEventHandlers();
    updateLegend();
});

// Handle window resize
window.addEventListener('resize', () => {
    updateDisplay();
});