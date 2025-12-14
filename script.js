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