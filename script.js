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