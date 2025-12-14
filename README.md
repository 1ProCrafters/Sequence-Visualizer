# DNA Sequence Alignment Visualization Tool

A comprehensive web-based tool for visualizing and analyzing DNA, RNA, and protein sequence alignments with support for Next-Generation Sequencing (NGS) data.

## Features

### 📁 Data Import
- **Multi-format Support**: FASTA, Clustal, Phylip, SAM/BAM.
- **Asynchronous Processing**: Handles large genomic datasets efficiently.
- **Sample Data**: Built-in test datasets for quick demos.

### 🎨 Visualization
- **Alignment View**: High-density canvas-based MSA display.
- **3D Double Helix**: Animated, color-coded DNA helix visualization.
- **Conservation Track**: Real-time conservation scoring display.
- **Feature Annotation**: Custom feature overlays for genes, variants, etc.

### 🎨 Color Schemes
- **Nucleotide**: DNA/RNA bases (A, T/U, G, C).
- **Amino Acid**: Protein property-based coloring.
- **Conservation**: Heat map visualization.
- **Custom**: User-defined color mappings.

### 🔍 Interactive Controls
- **Navigation**: Scroll, zoom, and jump to specific positions.
- **Search**: Find sequence patterns and motifs.
- **Keyboard Shortcuts**: Arrow keys for navigation, +/- for zoom.
- **Tooltips**: Hover for detailed base information.

### 📊 Analysis Tools
- **Conservation Analysis**: Calculate per-column conservation scores.
- **Variant Detection**: Identify polymorphic positions.
- **GC Content**: Compute nucleotide composition.
- **Gap Analysis**: Track alignment quality metrics.
- **Pairwise Identity**: Sequence similarity calculations.
- **Export**: Download alignments in FASTA format.

## Usage

### Loading Sequences

1. **From File**: Click "Load Sequences" and select a supported file format.
2. **Sample Data**: Click "Load Sample Data" to try the tool immediately.

### Navigation

- **Mouse Scroll**: Vertical scrolling (Shift + Scroll for horizontal).
- **Arrow Keys**: Navigate through the alignment.
- **Click**: Jump to specific position.
- **Search**: Enter sequence pattern to find.

### Analysis

1. Click "Calculate Conservation" to compute conservation scores.
2. Use "Find Variants" to identify polymorphic sites.
3. Add features using the annotation panel.
4. Export results with "Export Alignment".

### 3D Visualization

1. Switch to "3D Double Helix" tab.
2. Adjust rotation speed with slider.
3. Navigate through sequence with position slider.
4. Use Play/Pause to control animation.

## Keyboard Shortcuts

- `←` / `→` : Scroll horizontally (5 bases)
- `↑` / `↓` : Scroll vertically (1 sequence)
- `+` / `=` : Zoom in
- `-` : Zoom out

## Supported File Formats

### FASTA
```
>Sequence1
ATGCGATCGATCG
>Sequence2
ATGCGTTCGATCG
```

### Clustal
```
CLUSTAL W (1.81) multiple sequence alignment

Seq1    ATGCGATCGATCG
Seq2    ATGCGTTCGATCG
        **** ********
```

### Phylip
```
2 13
Seq1    ATGCGATCGATCG
Seq2    ATGCGTTCGATCG
```

### SAM/BAM
Standard SAM format with sequence data in column 10.

## Performance

- Efficiently handles alignments up to 10,000 sequences.
- Canvas-based rendering for smooth visualization.
- Async file processing prevents UI blocking.
- Optimized for large NGS datasets.