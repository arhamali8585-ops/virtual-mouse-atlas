// The resource directory, transcribed from "Single-cell, transcriptomics and multi-omics
// resource directory" by Arham Ali, 20 December 2026.
//
// Entries are links to other people's projects. Nothing here runs inside RUYA: Scanpy,
// Seurat, Cell Ranger and the rest are Python and R and need a machine of their own.
// Every URL in this file was checked with a request before it shipped.
window.MV_DIR = {
  title: 'Single-cell, transcriptomics and multi-omics resource directory',
  author: 'Arham Ali',
  date: '20 December 2026',
  intro: 'No single list can hold every tool: the field has well over 1,800 packages and adds dozens each month. ' +
    'This directory collects the major websites, portals and GitHub repositories by analysis step. ' +
    'The catalogs below are kept current by their communities and are the best place to find niche or brand-new tools.',
  sections: [
    {
      name: 'Start here: catalogs that track every tool',
      rows: [
        { n: 'scRNA-tools', d: 'Searchable database of 1,800+ single-cell tools, tagged by task', l: [['scrna-tools.org', 'https://www.scrna-tools.org']] },
        { n: 'awesome-single-cell', d: 'Community list of software, data and papers; monthly Zenodo releases', l: [['GitHub', 'https://github.com/seandavi/awesome-single-cell']] },
        { n: 'scRNA-seq_notes', d: 'Large curated list of scRNA-seq tools, papers and tutorials', l: [['GitHub', 'https://github.com/mdozmorov/scRNA-seq_notes']] },
        { n: 'scATAC-seq_notes', d: 'Companion list for single-cell chromatin accessibility', l: [['GitHub', 'https://github.com/mdozmorov/scATAC-seq_notes']] },
        { n: 'scATACseq-analysis-notes', d: 'Ming Tang\u2019s scATAC-seq notes', l: [['GitHub', 'https://github.com/crazyhottommy/scATACseq-analysis-notes']] },
        { n: 'RNA-seq-analysis list', d: 'Broad RNA-seq list including bulk and single-cell', l: [['GitHub', 'https://github.com/crazyhottommy/RNA-seq-analysis']] },
        { n: 'awesome-multi-omics', d: 'Multi-omics integration methods and software', l: [['GitHub', 'https://github.com/mikelove/awesome-multi-omics']] },
        { n: 'awesome_spatial_omics', d: 'Spatial transcriptomics and proteomics tools', l: [['GitHub', 'https://github.com/crazyhottommy/awesome_spatial_omics']] },
        { n: 'Spatial_transcriptomics_tools', d: 'Spatial tools grouped by task (deconvolution, segmentation, etc.)', l: [['GitHub', 'https://github.com/p-gueguen/Spatial_transcriptomics_tools']] },
        { n: 'awesome-deep-learning-single-cell-papers', d: 'Deep-learning and foundation-model papers for single cell', l: [['GitHub', 'https://github.com/OmicsML/awesome-deep-learning-single-cell-papers']] },
        { n: 'awesome-10x-genomics', d: 'Tools for 10x Genomics Chromium data', l: [['GitHub', 'https://github.com/johandahlberg/awesome-10x-genomics']] },
        { n: 'scverse ecosystem page', d: 'Core and community packages built on AnnData', l: [['scverse.org/packages', 'https://scverse.org/packages/']] },
        { n: 'Bioconductor single-cell views', d: 'All Bioconductor packages tagged SingleCell or Spatial', l: [['bioconductor.org', 'https://bioconductor.org/packages/release/BiocViews.html#___SingleCell']] },
        { n: 'GitHub topics', d: 'Live feeds of repos tagged single-cell, scrna-seq, spatial-transcriptomics', l: [['github.com/topics/single-cell', 'https://github.com/topics/single-cell']] }
      ]
    },
    {
      name: 'Core analysis frameworks',
      note: 'Most workflows sit on one of two ecosystems: scverse (Python, AnnData) or Seurat/Bioconductor (R). Converters let you move between them.',
      rows: [
        { n: 'Scanpy', t: 'Python', d: 'Standard scRNA-seq toolkit: QC, clustering, DE, plotting', l: [['scverse/scanpy', 'https://github.com/scverse/scanpy']] },
        { n: 'AnnData', t: 'Python', d: 'Core data structure for annotated matrices', l: [['scverse/anndata', 'https://github.com/scverse/anndata']] },
        { n: 'MuData / muon', t: 'Python', d: 'Multimodal container and multi-omics analysis', l: [['scverse/mudata', 'https://github.com/scverse/mudata'], ['scverse/muon', 'https://github.com/scverse/muon']] },
        { n: 'scvi-tools', t: 'Python', d: 'Probabilistic deep models (scVI, scANVI, totalVI, MultiVI, DestVI)', l: [['scverse/scvi-tools', 'https://github.com/scverse/scvi-tools']] },
        { n: 'rapids-singlecell', t: 'Python', d: 'GPU-accelerated Scanpy functions', l: [['scverse/rapids_singlecell', 'https://github.com/scverse/rapids_singlecell']] },
        { n: 'pertpy', t: 'Python', d: 'Perturbation analysis framework', l: [['scverse/pertpy', 'https://github.com/scverse/pertpy']] },
        { n: 'decoupler', t: 'Python/R', d: 'Pathway and TF activity inference', l: [['scverse/decoupler', 'https://github.com/scverse/decoupler']] },
        { n: 'OmicVerse', t: 'Python', d: 'All-in-one bulk, single-cell and spatial toolkit', l: [['Starlitnightly/omicverse', 'https://github.com/Starlitnightly/omicverse']] },
        { n: 'Seurat', t: 'R', d: 'Most-used R toolkit; integration, multimodal, spatial', l: [['satijalab/seurat', 'https://github.com/satijalab/seurat'], ['satijalab.org/seurat', 'https://satijalab.org/seurat/']] },
        { n: 'Signac', t: 'R', d: 'Seurat extension for scATAC-seq and multiome', l: [['stuart-lab/signac', 'https://github.com/stuart-lab/signac']] },
        { n: 'BPCells', t: 'R', d: 'Disk-backed, fast operations on millions of cells', l: [['bnprks/BPCells', 'https://github.com/bnprks/BPCells']] },
        { n: 'SingleCellExperiment + OSCA', t: 'R', d: 'Bioconductor single-cell class and workflows', l: [['OSCA book', 'https://bioconductor.org/books/release/OSCA/']] },
        { n: 'scater / scran / scuttle', t: 'R', d: 'QC, normalization, feature selection (Bioconductor)', l: [['bioconductor.org/packages/scran', 'https://bioconductor.org/packages/scran']] },
        { n: 'Monocle 3', t: 'R', d: 'Clustering, trajectories, DE', l: [['cole-trapnell-lab/monocle3', 'https://github.com/cole-trapnell-lab/monocle3']] },
        { n: 'ArchR', t: 'R', d: 'Scalable scATAC-seq and multiome analysis', l: [['GreenleafLab/ArchR', 'https://github.com/GreenleafLab/ArchR']] },
        { n: 'Pegasus', t: 'Python', d: 'Cloud-scale analysis (Cumulus/Terra)', l: [['lilab-bcb/pegasus', 'https://github.com/lilab-bcb/pegasus']] },
        { n: 'SnapATAC2', t: 'Python/Rust', d: 'Fast single-cell epigenomics', l: [['kaizhang/SnapATAC2', 'https://github.com/kaizhang/SnapATAC2']] },
        { n: 'SingleCellProjections.jl', t: 'Julia', d: 'Single-cell analysis in Julia', l: [['BioJulia/SingleCellProjections.jl', 'https://github.com/BioJulia/SingleCellProjections.jl']] },
        { n: 'Format converters', d: 'zellkonverter (AnnData\u2194SCE), SeuratDisk, anndataR, sceasy', l: [['zellkonverter', 'https://bioconductor.org/packages/zellkonverter'], ['SeuratDisk', 'https://github.com/mojaveazure/seurat-disk'], ['anndataR', 'https://github.com/scverse/anndataR'], ['sceasy', 'https://github.com/cellgeni/sceasy']] },
        { n: 'Point-and-click platforms (no code)', d: 'CellxGene Annotate, Cellenics, ASAP, Galaxy single-cell, ICARUS, 10x Loupe Browser, Partek Flow, BBrowserX. Partek Flow is left unlinked: its certificate has expired, so browsers refuse it.', l: [['CellxGene', 'https://cellxgene.cziscience.com'], ['Cellenics', 'https://www.biomage.net'], ['ASAP', 'https://asap.epfl.ch'], ['Galaxy single-cell', 'https://singlecell.usegalaxy.eu'], ['Loupe Browser', 'https://www.10xgenomics.com/support/software/loupe-browser'], ['BBrowserX', 'https://bioturing.com/bbrowserx']] }
      ]
    },
    {
      name: 'Upstream processing and QC',
      rows: [
        { n: 'Cell Ranger (10x)', t: 'Alignment and counting', d: '10x Chromium alignment and count matrices', l: [['10xgenomics.com', 'https://www.10xgenomics.com/support/software/cell-ranger']] },
        { n: 'STARsolo', t: 'Alignment and counting', d: 'Droplet counting inside the STAR aligner', l: [['alexdobin/STAR', 'https://github.com/alexdobin/STAR']] },
        { n: 'kallisto | bustools (kb-python)', t: 'Pseudoalignment', d: 'Fast pseudoalignment workflow', l: [['pachterlab/kb_python', 'https://github.com/pachterlab/kb_python']] },
        { n: 'alevin-fry / simpleaf (salmon)', t: 'Pseudoalignment', d: 'Accurate, fast single-cell quantification', l: [['COMBINE-lab/alevin-fry', 'https://github.com/COMBINE-lab/alevin-fry'], ['simpleaf', 'https://github.com/COMBINE-lab/simpleaf']] },
        { n: 'zUMIs', t: 'Plate-based / UMI', d: 'Plate-based and UMI protocols', l: [['sdparekh/zUMIs', 'https://github.com/sdparekh/zUMIs']] },
        { n: 'split-pipe', t: 'Split-pool (Parse, SPLiT-seq)', d: 'Parse Biosciences split-pool pipeline', l: [['Parse Biosciences', 'https://www.parsebiosciences.com']] },
        { n: 'nf-core/scrnaseq', t: 'Full pipelines', d: 'Nextflow single-cell RNA-seq pipeline', l: [['nf-core/scrnaseq', 'https://github.com/nf-core/scrnaseq']] },
        { n: 'nf-core/scdownstream', t: 'Full pipelines', d: 'Nextflow downstream single-cell pipeline', l: [['nf-core/scdownstream', 'https://github.com/nf-core/scdownstream']] },
        { n: 'Cumulus (Terra/cloud)', t: 'Full pipelines', d: 'Cloud-scale pipelines on Terra', l: [['lilab-bcb/cumulus', 'https://github.com/lilab-bcb/cumulus']] },
        { n: 'scPipe', t: 'Full pipelines', d: 'Bioconductor preprocessing pipeline', l: [['LuyiTian/scPipe', 'https://github.com/LuyiTian/scPipe']] },
        { n: 'velocyto', t: 'Velocity counts', d: 'Spliced and unspliced counting for RNA velocity', l: [['velocyto-team/velocyto.py', 'https://github.com/velocyto-team/velocyto.py']] },
        { n: 'CellBender', t: 'Ambient RNA', d: 'Removes ambient RNA with a deep generative model', l: [['broadinstitute/CellBender', 'https://github.com/broadinstitute/CellBender']] },
        { n: 'SoupX', t: 'Ambient RNA', d: 'Estimates and subtracts the soup', l: [['constantAmateur/SoupX', 'https://github.com/constantAmateur/SoupX']] },
        { n: 'DecontX (celda)', t: 'Ambient RNA', d: 'Bayesian decontamination', l: [['campbio/celda', 'https://github.com/campbio/celda']] },
        { n: 'DropletUtils (emptyDrops)', t: 'Empty droplets', d: 'Separates cells from empty droplets', l: [['bioconductor.org/packages/DropletUtils', 'https://bioconductor.org/packages/DropletUtils']] },
        { n: 'scDblFinder', t: 'Doublets', d: 'Doublet detection in R', l: [['plger/scDblFinder', 'https://github.com/plger/scDblFinder']] },
        { n: 'DoubletFinder', t: 'Doublets', d: 'Doublet detection for Seurat', l: [['chris-mcginnis-ucsf/DoubletFinder', 'https://github.com/chris-mcginnis-ucsf/DoubletFinder']] },
        { n: 'Scrublet / solo', t: 'Doublets', d: 'Doublet detection in Python; solo ships in scvi-tools', l: [['swolock/scrublet', 'https://github.com/swolock/scrublet'], ['scvi-tools', 'https://github.com/scverse/scvi-tools']] },
        { n: 'AMULET', t: 'Doublets (ATAC)', d: 'Doublet detection for scATAC-seq', l: [['UcarLab/AMULET', 'https://github.com/UcarLab/AMULET']] },
        { n: 'souporcell, vireo, demuxlet/popscle', t: 'Demultiplexing (genotype)', d: 'Assigns cells to donors by genotype', l: [['wheaton5/souporcell', 'https://github.com/wheaton5/souporcell'], ['single-cell-genetics/vireo', 'https://github.com/single-cell-genetics/vireo'], ['statgen/popscle', 'https://github.com/statgen/popscle']] },
        { n: 'HTODemux, demuxEM, GMM-Demux, hashsolo', t: 'Demultiplexing (hashing)', d: 'In Seurat, Pegasus and scanpy.external', l: [['Seurat', 'https://satijalab.org/seurat/'], ['Pegasus', 'https://github.com/lilab-bcb/pegasus']] },
        { n: 'scater, MultiQC, ddqc', t: 'QC metrics', d: 'Per-cell quality metrics and reports', l: [['MultiQC', 'https://github.com/MultiQC/MultiQC'], ['ayshwaryas/ddqc', 'https://github.com/ayshwaryas/ddqc']] },
        { n: 'sctransform, scran pooling, Pearson residuals', t: 'Normalization', d: 'Variance-stabilising and pooled normalisation', l: [['satijalab/sctransform', 'https://github.com/satijalab/sctransform']] },
        { n: 'MAGIC, ALRA, DCA', t: 'Imputation / denoising', d: 'Fills in dropouts', l: [['KrishnaswamyLab/MAGIC', 'https://github.com/KrishnaswamyLab/MAGIC'], ['KlugerLab/ALRA', 'https://github.com/KlugerLab/ALRA'], ['theislab/dca', 'https://github.com/theislab/dca']] }
      ]
    },
    {
      name: 'Downstream scRNA-seq analysis',
      rows: [
        { n: 'Harmony', t: 'Integration / batch correction', d: 'Fast iterative batch correction', l: [['immunogenomics/harmony', 'https://github.com/immunogenomics/harmony'], ['harmonypy', 'https://github.com/slowkow/harmonypy']] },
        { n: 'scVI / scANVI', t: 'Integration', d: 'Deep generative integration', l: [['scverse/scvi-tools', 'https://github.com/scverse/scvi-tools']] },
        { n: 'BBKNN', t: 'Integration', d: 'Batch-balanced neighbours', l: [['Teichlab/bbknn', 'https://github.com/Teichlab/bbknn']] },
        { n: 'Scanorama', t: 'Integration', d: 'Panorama stitching for datasets', l: [['brianhie/scanorama', 'https://github.com/brianhie/scanorama']] },
        { n: 'fastMNN (batchelor), LIGER, Conos', t: 'Integration', d: 'Mutual nearest neighbours and factorisation', l: [['batchelor', 'https://bioconductor.org/packages/batchelor'], ['welch-lab/liger', 'https://github.com/welch-lab/liger'], ['kharchenkolab/conos', 'https://github.com/kharchenkolab/conos']] },
        { n: 'scib / scib-metrics', t: 'Integration benchmark', d: 'Benchmarks integration methods', l: [['theislab/scib', 'https://github.com/theislab/scib'], ['YosefLab/scib-metrics', 'https://github.com/YosefLab/scib-metrics']] },
        { n: 'Azimuth', t: 'Reference mapping', d: 'Maps query cells onto annotated references', l: [['satijalab/azimuth', 'https://github.com/satijalab/azimuth'], ['azimuth.hubmapconsortium.org', 'https://azimuth.hubmapconsortium.org']] },
        { n: 'scArches, Symphony', t: 'Reference mapping', d: 'Transfer learning onto reference atlases', l: [['theislab/scarches', 'https://github.com/theislab/scarches'], ['immunogenomics/symphony', 'https://github.com/immunogenomics/symphony']] },
        { n: 'CellTypist', t: 'Annotation', d: 'Logistic-regression cell-type models', l: [['Teichlab/celltypist', 'https://github.com/Teichlab/celltypist'], ['celltypist.org', 'https://www.celltypist.org']] },
        { n: 'SingleR, Garnett, scType, scPred', t: 'Annotation', d: 'Reference- and marker-based labelling', l: [['dviraran/SingleR', 'https://github.com/dviraran/SingleR'], ['IanevskiAleksandr/sc-type', 'https://github.com/IanevskiAleksandr/sc-type']] },
        { n: 'popV, CellAssign, scmap', t: 'Annotation', d: 'Consensus and probabilistic annotation', l: [['YosefLab/popV', 'https://github.com/YosefLab/popV'], ['Irrationone/cellassign', 'https://github.com/Irrationone/cellassign']] },
        { n: 'GPTCelltype, CellWhisperer', t: 'Annotation (LLM)', d: 'Language models for cell-type calling', l: [['Winnie09/GPTCelltype', 'https://github.com/Winnie09/GPTCelltype'], ['epigen/cellwhisperer', 'https://github.com/epigen/cellwhisperer']] },
        { n: 'CellMarker 2.0, PanglaoDB', t: 'Marker databases', d: 'Curated cell-type marker genes', l: [['CellMarker', 'http://bio-bigdata.hrbmu.edu.cn/CellMarker/'], ['panglaodb.se', 'https://panglaodb.se']] },
        { n: 'Leiden, SC3, clustree', t: 'Clustering', d: 'Community detection and cluster stability', l: [['vtraag/leidenalg', 'https://github.com/vtraag/leidenalg'], ['lazappi/clustree', 'https://github.com/lazappi/clustree']] },
        { n: 'Slingshot, Monocle 3, PAGA, Palantir', t: 'Trajectory / pseudotime', d: 'Orders cells along developmental paths', l: [['kstreet13/slingshot', 'https://github.com/kstreet13/slingshot'], ['dpeerlab/Palantir', 'https://github.com/dpeerlab/Palantir']] },
        { n: 'tradeSeq, dynverse (60+ methods)', t: 'Trajectory', d: 'DE along trajectories, and a method comparison', l: [['statOmics/tradeSeq', 'https://github.com/statOmics/tradeSeq'], ['dynverse/dyno', 'https://github.com/dynverse/dyno']] },
        { n: 'scVelo, veloVI, UniTVelo, dynamo', t: 'RNA velocity', d: 'Infers direction of change from splicing', l: [['theislab/scvelo', 'https://github.com/theislab/scvelo'], ['aristoteleo/dynamo-release', 'https://github.com/aristoteleo/dynamo-release']] },
        { n: 'CellRank 2', t: 'Cell fate', d: 'Fate probabilities from velocity and similarity', l: [['theislab/cellrank', 'https://github.com/theislab/cellrank']] },
        { n: 'moscot, Waddington-OT', t: 'Optimal transport', d: 'Matches cells across time points', l: [['theislab/moscot', 'https://github.com/theislab/moscot'], ['broadinstitute/wot', 'https://github.com/broadinstitute/wot']] },
        { n: 'DESeq2/edgeR/limma pseudobulk, MAST, muscat, Libra', t: 'Differential expression', d: 'Pseudobulk and mixed-model DE', l: [['HelenaLC/muscat', 'https://github.com/HelenaLC/muscat'], ['neurorestore/Libra', 'https://github.com/neurorestore/Libra']] },
        { n: 'memento, NEBULA, dreamlet', t: 'Differential expression', d: 'Method-of-moments and mixed models at scale', l: [['yelabucsf/scrna-parameter-estimation', 'https://github.com/yelabucsf/scrna-parameter-estimation'], ['GabrielHoffman/dreamlet', 'https://github.com/GabrielHoffman/dreamlet']] },
        { n: 'Milo, scCODA, propeller (speckle), MELD', t: 'Differential abundance', d: 'Tests which cell populations change', l: [['MarioniLab/miloR', 'https://github.com/MarioniLab/miloR'], ['theislab/scCODA', 'https://github.com/theislab/scCODA'], ['phipsonlab/speckle', 'https://github.com/phipsonlab/speckle']] },
        { n: 'CellChat, LIANA+, NicheNet, CellPhoneDB', t: 'Cell-cell communication', d: 'Ligand-receptor signalling between cell types', l: [['jinworks/CellChat', 'https://github.com/jinworks/CellChat'], ['saezlab/liana-py', 'https://github.com/saezlab/liana-py'], ['saeyslab/nichenetr', 'https://github.com/saeyslab/nichenetr'], ['ventolab/CellphoneDB', 'https://github.com/ventolab/CellphoneDB']] },
        { n: 'SCENIC / pySCENIC, SCENIC+', t: 'Gene regulatory networks', d: 'Regulons from expression and motifs', l: [['aertslab/pySCENIC', 'https://github.com/aertslab/pySCENIC'], ['aertslab/scenicplus', 'https://github.com/aertslab/scenicplus']] },
        { n: 'CellOracle, Dictys, GRNBoost2 (arboreto)', t: 'GRNs', d: 'Network inference and in-silico perturbation', l: [['morris-lab/CellOracle', 'https://github.com/morris-lab/CellOracle'], ['aertslab/arboreto', 'https://github.com/aertslab/arboreto']] },
        { n: 'decoupler, AUCell, UCell, GSEApy, PROGENy', t: 'Pathway / gene-set scoring', d: 'Per-cell pathway and TF activity', l: [['carmonalab/UCell', 'https://github.com/carmonalab/UCell'], ['zqfang/GSEApy', 'https://github.com/zqfang/GSEApy']] },
        { n: 'cNMF, Hotspot', t: 'Gene programs', d: 'Finds co-varying gene programs', l: [['dylkot/cNMF', 'https://github.com/dylkot/cNMF'], ['YosefLab/Hotspot', 'https://github.com/YosefLab/Hotspot']] },
        { n: 'inferCNV, CopyKAT, Numbat, infercnvpy', t: 'Copy-number (tumor)', d: 'Calls copy-number changes from expression', l: [['broadinstitute/infercnv', 'https://github.com/broadinstitute/infercnv'], ['navinlabcode/copykat', 'https://github.com/navinlabcode/copykat'], ['kharchenkolab/numbat', 'https://github.com/kharchenkolab/numbat']] },
        { n: 'scirpy, Immcantation, scRepertoire', t: 'Immune repertoire', d: 'TCR and BCR analysis', l: [['scverse/scirpy', 'https://github.com/scverse/scirpy'], ['BorchLab/scRepertoire', 'https://github.com/BorchLab/scRepertoire']] },
        { n: 'Cassiopeia, CoSpar', t: 'Lineage tracing', d: 'Reconstructs lineages from barcodes', l: [['YosefLab/Cassiopeia', 'https://github.com/YosefLab/Cassiopeia'], ['AllonKleinLab/cospar', 'https://github.com/AllonKleinLab/cospar']] },
        { n: 'SEACells, Metacell-2', t: 'Metacells', d: 'Groups cells into robust metacells', l: [['dpeerlab/SEACells', 'https://github.com/dpeerlab/SEACells'], ['tanaylab/metacells', 'https://github.com/tanaylab/metacells']] },
        { n: 'CELLxGENE, UCSC Cell Browser, ShinyCell, Vitessce, cellxgene-VIP', t: 'Visualization / sharing', d: 'Interactive browsers for finished datasets', l: [['maximilianh/cellBrowser', 'https://github.com/maximilianh/cellBrowser'], ['SGDDNB/ShinyCell', 'https://github.com/SGDDNB/ShinyCell'], ['vitessce/vitessce', 'https://github.com/vitessce/vitessce']] }
      ]
    },
    {
      name: 'Single-cell epigenomics and multi-omics',
      rows: [
        { n: 'Cell Ranger ARC / ATAC, Chromap', t: 'scATAC processing', d: 'Alignment and counting for chromatin data', l: [['10x Cell Ranger ARC', 'https://www.10xgenomics.com/support/software/cell-ranger-arc'], ['haowenz/chromap', 'https://github.com/haowenz/chromap']] },
        { n: 'ArchR, Signac, SnapATAC2', t: 'scATAC analysis', d: 'End-to-end chromatin accessibility analysis', l: [['GreenleafLab/ArchR', 'https://github.com/GreenleafLab/ArchR'], ['stuart-lab/signac', 'https://github.com/stuart-lab/signac'], ['kaizhang/SnapATAC2', 'https://github.com/kaizhang/SnapATAC2']] },
        { n: 'cisTopic / pycisTopic, chromVAR, episcanpy', t: 'scATAC analysis', d: 'Topic models and motif accessibility', l: [['aertslab/pycisTopic', 'https://github.com/aertslab/pycisTopic'], ['GreenleafLab/chromVAR', 'https://github.com/GreenleafLab/chromVAR'], ['colomemaria/epiScanpy', 'https://github.com/colomemaria/epiScanpy']] },
        { n: 'PeakVI, scBasset, poisson-VI', t: 'scATAC deep learning', d: 'Deep models for accessibility', l: [['calico/scBasset', 'https://github.com/calico/scBasset'], ['scvi-tools', 'https://github.com/scverse/scvi-tools']] },
        { n: 'MACS3', t: 'Peak calling', d: 'Standard peak caller', l: [['macs3-project/MACS', 'https://github.com/macs3-project/MACS']] },
        { n: 'ALLCools, MethSCAn, scbs', t: 'Single-cell methylation', d: 'Methylome analysis at single-cell level', l: [['lhqing/ALLCools', 'https://github.com/lhqing/ALLCools'], ['anders-biostat/MethSCAn', 'https://github.com/anders-biostat/MethSCAn']] },
        { n: 'Signac, ArchR workflows; nf-core/cutandrun', t: 'scCUT&Tag / histone', d: 'Histone modification profiling', l: [['nf-core/cutandrun', 'https://github.com/nf-core/cutandrun']] },
        { n: 'Seurat WNN, totalVI, dsb, CITE-seq-Count', t: 'CITE-seq (RNA + protein)', d: 'Joint RNA and surface-protein analysis', l: [['niaid/dsb', 'https://github.com/niaid/dsb'], ['Hoohm/CITE-seq-Count', 'https://github.com/Hoohm/CITE-seq-Count']] },
        { n: 'Seurat WNN, MultiVI, MOFA+, muon', t: 'Multiome (RNA + ATAC), paired', d: 'Paired modality integration', l: [['bioFAM/MOFA2', 'https://github.com/bioFAM/MOFA2'], ['scvi-tools', 'https://github.com/scverse/scvi-tools']] },
        { n: 'GLUE (scglue), Seurat bridge integration, MaxFuse, uniPort', t: 'Unpaired / diagonal integration', d: 'Links modalities measured in different cells', l: [['gao-lab/GLUE', 'https://github.com/gao-lab/GLUE'], ['shuxiaoc/maxfuse', 'https://github.com/shuxiaoc/maxfuse'], ['caokai1073/uniPort', 'https://github.com/caokai1073/uniPort']] },
        { n: 'StabMap, MultiMAP, scMoMaT, Multigrate', t: 'Mosaic integration', d: 'Integrates partially overlapping modalities', l: [['MarioniLab/StabMap', 'https://github.com/MarioniLab/StabMap'], ['Teichlab/MultiMAP', 'https://github.com/Teichlab/MultiMAP'], ['theislab/multigrate', 'https://github.com/theislab/multigrate']] },
        { n: 'MOFA+, LIGER (UINMF), scAI', t: 'Matrix factorization', d: 'Shared latent factors across modalities', l: [['MOFA2', 'https://biofam.github.io/MOFA2/']] },
        { n: 'SCENIC+, FigR, Pando, LINGER', t: 'Enhancer-gene / GRN from multiome', d: 'Links enhancers to genes', l: [['aertslab/scenicplus', 'https://github.com/aertslab/scenicplus'], ['buenrostrolab/FigR', 'https://github.com/buenrostrolab/FigR'], ['quadbio/Pando', 'https://github.com/quadbio/Pando'], ['Durenlab/LINGER', 'https://github.com/Durenlab/LINGER']] },
        { n: 'MultiVelo', t: 'Multi-omics velocity', d: 'Velocity using RNA and ATAC together', l: [['welch-lab/MultiVelo', 'https://github.com/welch-lab/MultiVelo']] },
        { n: 'mixOmics (DIABLO), MOFA2, iCluster, MultiAssayExperiment', t: 'Bulk multi-omics integration', d: 'Integrates bulk omics layers', l: [['mixOmicsTeam/mixOmics', 'https://github.com/mixOmicsTeam/mixOmics'], ['MultiAssayExperiment', 'https://bioconductor.org/packages/MultiAssayExperiment']] },
        { n: 'CATALYST, FlowSOM, cytofkit, Pytometry', t: 'Mass cytometry / flow', d: 'CyTOF and flow cytometry analysis', l: [['HelenaLC/CATALYST', 'https://github.com/HelenaLC/CATALYST'], ['SofieVG/FlowSOM', 'https://github.com/SofieVG/FlowSOM'], ['scverse/pytometry', 'https://github.com/scverse/pytometry']] },
        { n: 'SCoPE2 pipeline, scp (Bioconductor)', t: 'Single-cell proteomics', d: 'Mass-spectrometry proteomics of single cells', l: [['UCLouvain-CBIO/scp', 'https://github.com/UCLouvain-CBIO/scp'], ['slavovlab.net', 'https://scp.slavovlab.net']] },
        { n: 'CellRegMap, SAIGE-QTL, TensorQTL', t: 'Genotype + expression (sc-eQTL)', d: 'eQTL mapping in single cells', l: [['annacuomo/CellRegMap', 'https://github.com/annacuomo/CellRegMap'], ['broadinstitute/tensorqtl', 'https://github.com/broadinstitute/tensorqtl']] },
        { n: 'mgatk, MQuad', t: 'Mitochondrial lineage', d: 'Clonal tracking from mtDNA variants', l: [['caleblareau/mgatk', 'https://github.com/caleblareau/mgatk'], ['single-cell-genetics/MQuad', 'https://github.com/single-cell-genetics/MQuad']] }
      ]
    },
    {
      name: 'Spatial transcriptomics and spatial omics',
      rows: [
        { n: 'Squidpy, SpatialData, Giotto Suite, Seurat spatial', t: 'General frameworks', d: 'Core spatial analysis toolkits', l: [['scverse/squidpy', 'https://github.com/scverse/squidpy'], ['scverse/spatialdata', 'https://github.com/scverse/spatialdata'], ['drieslab/Giotto', 'https://github.com/drieslab/Giotto']] },
        { n: 'SpatialExperiment, Voyager, semla, STUtility', t: 'General frameworks (R)', d: 'Bioconductor and R spatial frameworks', l: [['pachterlab/voyager', 'https://github.com/pachterlab/voyager'], ['ludvigla/semla', 'https://github.com/ludvigla/semla']] },
        { n: 'Space Ranger, Xenium Ranger, Xenium Explorer', t: 'Vendor pipelines', d: 'Visium, Visium HD and Xenium processing', l: [['10xgenomics.com/support', 'https://www.10xgenomics.com/support']] },
        { n: 'bin2cell, ENACT', t: 'Visium HD / bins', d: 'Turns HD bins into cells', l: [['Teichlab/bin2cell', 'https://github.com/Teichlab/bin2cell'], ['Sanofi-Public/enact-pipeline', 'https://github.com/Sanofi-Public/enact-pipeline']] },
        { n: 'SAW, Stereopy', t: 'Stereo-seq', d: 'Stereo-seq processing and analysis', l: [['STOmics/Stereopy', 'https://github.com/STOmics/Stereopy']] },
        { n: 'Cellpose, StarDist, Baysor, Proseg, Mesmer', t: 'Cell segmentation', d: 'Finds cell boundaries in images and transcripts', l: [['MouseLand/cellpose', 'https://github.com/MouseLand/cellpose'], ['kharchenkolab/Baysor', 'https://github.com/kharchenkolab/Baysor'], ['dcjones/proseg', 'https://github.com/dcjones/proseg']] },
        { n: 'cell2location, RCTD (spacexr), CARD, Tangram, DestVI, Stereoscope', t: 'Deconvolution', d: 'Estimates cell types per spot', l: [['BayraktarLab/cell2location', 'https://github.com/BayraktarLab/cell2location'], ['dmcable/spacexr', 'https://github.com/dmcable/spacexr'], ['YMa-lab/CARD', 'https://github.com/YMa-lab/CARD'], ['broadinstitute/Tangram', 'https://github.com/broadinstitute/Tangram']] },
        { n: 'BayesSpace, SpaGCN, GraphST, STAGATE, BANKSY, CellCharter', t: 'Spatial domains', d: 'Finds tissue domains', l: [['edward130603/BayesSpace', 'https://github.com/edward130603/BayesSpace'], ['jianhuupenn/SpaGCN', 'https://github.com/jianhuupenn/SpaGCN'], ['prabhakarlab/Banksy', 'https://github.com/prabhakarlab/Banksy'], ['CSOgroup/cellcharter', 'https://github.com/CSOgroup/cellcharter']] },
        { n: 'SPARK-X, SpatialDE2, nnSVG, Hotspot', t: 'Spatially variable genes', d: 'Genes that vary across space', l: [['xzhoulab/SPARK', 'https://github.com/xzhoulab/SPARK'], ['lmweber/nnSVG', 'https://github.com/lmweber/nnSVG']] },
        { n: 'PASTE / PASTE2, STalign, moscot, SLAT', t: 'Alignment / 3D', d: 'Aligns serial sections into 3D', l: [['raphael-group/paste', 'https://github.com/raphael-group/paste'], ['JEFworks-Lab/STalign', 'https://github.com/JEFworks-Lab/STalign']] },
        { n: 'COMMOT, LIANA+, NicheCompass, SpaTalk', t: 'Spatial cell communication', d: 'Signalling constrained by distance', l: [['zcang/COMMOT', 'https://github.com/zcang/COMMOT'], ['Lotfollahi-lab/nichecompass', 'https://github.com/Lotfollahi-lab/nichecompass']] },
        { n: 'iStar, TESLA, Hist2ST, stImage', t: 'Image + expression', d: 'Predicts expression from histology', l: [['daviddaiweizhang/istar', 'https://github.com/daviddaiweizhang/istar'], ['YuWang-VUMC/stImage', 'https://github.com/YuWang-VUMC/stImage']] },
        { n: 'Nicheformer, CellPLM, scGPT-spatial, Novae', t: 'Spatial foundation models', d: 'Pretrained models for spatial data', l: [['theislab/nicheformer', 'https://github.com/theislab/nicheformer'], ['MICS-Lab/novae', 'https://github.com/MICS-Lab/novae']] },
        { n: 'MCMICRO, scimap, SPACEc, steinbock (IMC)', t: 'Spatial proteomics / imaging', d: 'Multiplexed imaging pipelines', l: [['labsyspharm/mcmicro', 'https://github.com/labsyspharm/mcmicro'], ['labsyspharm/scimap', 'https://github.com/labsyspharm/scimap'], ['BodenmillerGroup/steinbock', 'https://github.com/BodenmillerGroup/steinbock']] },
        { n: 'spammR, SpatialGlue, MISO', t: 'Spatial multi-omics', d: 'Joint spatial modalities', l: [['jinmiaochenlab/SpatialGlue', 'https://github.com/JinmiaoChenLab/SpatialGlue']] },
        { n: 'napari-spatialdata, Vitessce, TissUUmaps, Xenium Explorer, rakaia', t: 'Viewers', d: 'Interactive spatial viewers', l: [['scverse/napari-spatialdata', 'https://github.com/scverse/napari-spatialdata'], ['TissUUmaps', 'https://tissuumaps.github.io']] },
        { n: 'ChatSpatial (MCP server, 60+ methods)', t: 'Agentic / natural language', d: 'Spatial analysis driven by language models', l: [['PyPI: chatspatial', 'https://pypi.org/project/chatspatial/']] },
        { n: 'SpatialDB, SODB, STOmicsDB, Spatial Research', t: 'Spatial databases', d: 'Collections of spatial datasets. SODB is left unlinked: its certificate has expired, so browsers refuse it.', l: [['STOmicsDB', 'https://db.cngb.org/stomics/'], ['10x datasets', 'https://www.10xgenomics.com/datasets']] },
        { n: 'Museum of Spatial Transcriptomics', t: 'Review', d: 'Review and catalog of spatial methods', l: [['pachterlab.github.io/LP_2021', 'https://pachterlab.github.io/LP_2021/']] }
      ]
    },
    {
      name: 'Perturbation screens, foundation models and virtual cells',
      note: 'This is the fastest-moving area. In 2025\u20132026 the focus shifted to \u201Cvirtual cell\u201D models that predict responses to drugs and gene knockouts, trained on atlases of hundreds of millions of cells. ' +
        'Benchmarks in 2026 suggest these models do not always beat simple baselines, and gains depend on task and data.',
      rows: [
        { n: 'pertpy, Mixscape (Seurat), MIMOSCA, SCEPTRE', t: 'Perturb-seq analysis', d: 'Analysis of pooled CRISPR screens', l: [['scverse/pertpy', 'https://github.com/scverse/pertpy'], ['Katsevich-Lab/sceptre', 'https://github.com/Katsevich-Lab/sceptre']] },
        { n: 'GEARS, CPA, scGen, chemCPA, CellOT', t: 'Perturbation prediction', d: 'Predicts unseen perturbation responses', l: [['snap-stanford/GEARS', 'https://github.com/snap-stanford/GEARS'], ['facebookresearch/CPA', 'https://github.com/facebookresearch/CPA'], ['theislab/scgen', 'https://github.com/theislab/scgen']] },
        { n: 'State (Arc Institute)', t: 'Virtual cell model', d: 'Virtual cell model of perturbation response', l: [['ArcInstitute/state', 'https://github.com/ArcInstitute/state']] },
        { n: 'Stack + Perturb Sapiens (Arc, 2026)', t: 'In-context foundation model', d: 'In-context learning across cell contexts', l: [['arcinstitute.org', 'https://arcinstitute.org/news/foundation-model-stack']] },
        { n: 'cell-eval, Virtual Cell Challenge', t: 'Evaluation', d: 'Benchmarks for virtual cell models', l: [['ArcInstitute/cell-eval', 'https://github.com/ArcInstitute/cell-eval'], ['virtualcellchallenge.org', 'https://virtualcellchallenge.org']] },
        { n: 'Tahoe-100M, scPerturb, Replogle Perturb-seq', t: 'Perturbation datasets', d: 'Large perturbation data collections', l: [['Tahoe-100M', 'https://huggingface.co/datasets/tahoebio/Tahoe-100M'], ['scperturb.org', 'https://projects.sanderlab.org/scperturb/']] },
        { n: 'Arc Virtual Cell Atlas', t: 'Training atlas', d: 'Tahoe-100M + scBaseCount', l: [['arcinstitute.org/tools/virtualcellatlas', 'https://arcinstitute.org/tools/virtualcellatlas']] },
        { n: 'scGPT', t: 'Foundation model', d: 'Transformer pretrained on single-cell data', l: [['bowang-lab/scGPT', 'https://github.com/bowang-lab/scGPT']] },
        { n: 'Geneformer', t: 'Foundation model', d: 'Transfer learning from gene rank encodings', l: [['Hugging Face', 'https://huggingface.co/ctheodoris/Geneformer']] },
        { n: 'scFoundation, UCE, CellPLM, scBERT', t: 'Foundation model', d: 'Large pretrained single-cell models', l: [['biomap-research/scFoundation', 'https://github.com/biomap-research/scFoundation'], ['snap-stanford/UCE', 'https://github.com/snap-stanford/UCE'], ['OmicsML/CellPLM', 'https://github.com/OmicsML/CellPLM']] },
        { n: 'Nicheformer', t: 'Foundation model', d: 'Single-cell and spatial foundation model', l: [['theislab/nicheformer', 'https://github.com/theislab/nicheformer']] },
        { n: 'scLong', t: 'Foundation model', d: 'Billion-parameter model, Nature Communications 2026', l: [['doi.org', 'https://doi.org/10.1038/s41467-026-69102-y']] },
        { n: 'BMFM-RNA (IBM biomed-multi-omic)', t: 'Foundation model framework', d: 'Framework for training biomedical models', l: [['BiomedSciAI/biomed-multi-omic', 'https://github.com/BiomedSciAI/biomed-multi-omic']] },
        { n: 'CZI Virtual Cells Platform, Helical', t: 'Foundation model hub', d: 'Hosted model collections', l: [['virtualcellmodels.cziscience.com', 'https://virtualcellmodels.cziscience.com'], ['helicalAI/helical', 'https://github.com/helicalAI/helical']] },
        { n: 'Cell2Sentence (C2S-Scale), CellWhisperer', t: 'Cell\u2013language models', d: 'Cells represented as text for language models', l: [['vandijklab/cell2sentence', 'https://github.com/vandijklab/cell2sentence']] },
        { n: 'Harmonised benchmark of foundation models', t: 'Reality check', d: 'arXiv 2607.17227, a reality check on claimed gains', l: [['arXiv', 'https://arxiv.org/abs/2607.17227']] }
      ]
    },
    {
      name: 'Bulk transcriptomics',
      rows: [
        { n: 'FastQC, fastp, Trim Galore, MultiQC', t: 'Read QC / trimming', d: 'Read quality and adapter trimming', l: [['s-andrews/FastQC', 'https://github.com/s-andrews/FastQC'], ['OpenGene/fastp', 'https://github.com/OpenGene/fastp'], ['MultiQC/MultiQC', 'https://github.com/MultiQC/MultiQC']] },
        { n: 'STAR, HISAT2', t: 'Alignment', d: 'Spliced read aligners', l: [['alexdobin/STAR', 'https://github.com/alexdobin/STAR'], ['DaehwanKimLab/hisat2', 'https://github.com/DaehwanKimLab/hisat2']] },
        { n: 'Salmon, kallisto, featureCounts (Subread), RSEM', t: 'Quantification', d: 'Transcript and gene counting', l: [['COMBINE-lab/salmon', 'https://github.com/COMBINE-lab/salmon'], ['pachterlab/kallisto', 'https://github.com/pachterlab/kallisto'], ['deweylab/RSEM', 'https://github.com/deweylab/RSEM']] },
        { n: 'nf-core/rnaseq, nf-core/differentialabundance, Snakemake rna-seq-star-deseq2', t: 'End-to-end pipelines', d: 'Reproducible bulk RNA-seq workflows', l: [['nf-core/rnaseq', 'https://github.com/nf-core/rnaseq'], ['snakemake-workflows', 'https://github.com/snakemake-workflows/rna-seq-star-deseq2']] },
        { n: 'tximport / tximeta', t: 'Import', d: 'Imports transcript quantifications', l: [['bioconductor.org/packages/tximeta', 'https://bioconductor.org/packages/tximeta']] },
        { n: 'DESeq2, edgeR, limma-voom, PyDESeq2, dream', t: 'Differential expression', d: 'Standard bulk DE methods', l: [['thelovelab/DESeq2', 'https://github.com/thelovelab/DESeq2'], ['owkin/PyDESeq2', 'https://github.com/owkin/PyDESeq2']] },
        { n: 'ComBat-seq (sva), RUVSeq', t: 'Batch correction', d: 'Removes batch and unwanted variation', l: [['zhangyuqing/ComBat-seq', 'https://github.com/zhangyuqing/ComBat-seq']] },
        { n: 'clusterProfiler, fgsea, GSEA/MSigDB, g:Profiler, Enrichr', t: 'Enrichment', d: 'Gene-set and pathway enrichment', l: [['YuLab-SMU/clusterProfiler', 'https://github.com/YuLab-SMU/clusterProfiler'], ['gsea-msigdb.org', 'https://www.gsea-msigdb.org/gsea/index.jsp'], ['g:Profiler', 'https://biit.cs.ut.ee/gprofiler/'], ['Enrichr', 'https://maayanlab.cloud/Enrichr/']] },
        { n: 'WGCNA, hdWGCNA', t: 'Co-expression', d: 'Co-expression networks, including single-cell', l: [['smorabit/hdWGCNA', 'https://github.com/smorabit/hdWGCNA']] },
        { n: 'CIBERSORTx, MuSiC, BayesPrism, Bisque', t: 'Deconvolution of bulk', d: 'Cell-type proportions from bulk data', l: [['cibersortx.stanford.edu', 'https://cibersortx.stanford.edu'], ['xuranw/MuSiC', 'https://github.com/xuranw/MuSiC'], ['Danko-Lab/BayesPrism', 'https://github.com/Danko-Lab/BayesPrism']] },
        { n: 'rMATS, LeafCutter, SUPPA2, IsoformSwitchAnalyzeR', t: 'Splicing / isoforms', d: 'Alternative splicing analysis', l: [['Xinglab/rmats-turbo', 'https://github.com/Xinglab/rmats-turbo'], ['davidaknowles/leafcutter', 'https://github.com/davidaknowles/leafcutter']] },
        { n: 'IsoQuant, FLAIR, Bambu, nf-core/nanoseq, scNanoGPS', t: 'Long-read RNA', d: 'Long-read isoform discovery', l: [['ablab/IsoQuant', 'https://github.com/ablab/IsoQuant'], ['GoekeLab/bambu', 'https://github.com/GoekeLab/bambu']] },
        { n: 'STAR-Fusion, Arriba', t: 'Fusions', d: 'Gene fusion detection', l: [['suhrig/arriba', 'https://github.com/suhrig/arriba']] },
        { n: 'iDEP, DEBrowser, GEO2R', t: 'Interactive apps', d: 'Point-and-click bulk analysis', l: [['iDEP', 'https://bioinformatics.sdstate.edu/idep/']] }
      ]
    },
    {
      name: 'Data portals, atlases and repositories',
      rows: [
        { n: 'CZ CELLxGENE Discover + Census', d: 'Largest curated single-cell collection; API access to 100M+ cells', l: [['cellxgene.cziscience.com', 'https://cellxgene.cziscience.com'], ['cellxgene-census', 'https://github.com/chanzuckerberg/cellxgene-census']] },
        { n: 'Human Cell Atlas Data Portal', d: 'HCA consortium data across organs', l: [['data.humancellatlas.org', 'https://data.humancellatlas.org']] },
        { n: 'Arc Virtual Cell Atlas', d: 'Tahoe-100M + scBaseCount (230M+ cells, 21 organisms)', l: [['arcinstitute.org', 'https://arcinstitute.org/tools/virtualcellatlas']] },
        { n: 'Single Cell Portal (Broad)', d: 'Hundreds of studies with interactive viewing', l: [['singlecell.broadinstitute.org', 'https://singlecell.broadinstitute.org']] },
        { n: 'UCSC Cell Browser', d: 'Interactive browser for 1,000+ datasets', l: [['cells.ucsc.edu', 'https://cells.ucsc.edu']] },
        { n: 'EBI Single Cell Expression Atlas', d: 'Reprocessed, annotated scRNA-seq across species', l: [['ebi.ac.uk/gxa/sc', 'https://www.ebi.ac.uk/gxa/sc/home']] },
        { n: 'Human Protein Atlas \u2013 Single Cell', d: 'Cell-type expression for every human gene', l: [['proteinatlas.org', 'https://www.proteinatlas.org']] },
        { n: 'Tabula Sapiens / Muris / Microcebus', d: 'Multi-organ reference atlases', l: [['tabula-sapiens', 'https://tabula-sapiens.sf.czbiohub.org']] },
        { n: 'HuBMAP', d: 'Spatial and single-cell maps of healthy tissue', l: [['portal.hubmapconsortium.org', 'https://portal.hubmapconsortium.org']] },
        { n: 'HTAN', d: 'Human Tumor Atlas Network data', l: [['humantumoratlas.org', 'https://humantumoratlas.org']] },
        { n: 'TISCH2, DISCO, scDB, CancerSEA', d: 'Disease and cancer atlases', l: [['TISCH2', 'http://tisch.comp-genomics.org'], ['DISCO', 'https://disco.bii.a-star.edu.sg']] },
        { n: 'Allen Brain Cell Atlas', d: 'Whole mouse and human brain cell types, MERFISH', l: [['portal.brain-map.org', 'https://portal.brain-map.org']] },
        { n: 'BICCN / BICAN, NeMO', d: 'Brain initiative data archive', l: [['nemoarchive.org', 'https://nemoarchive.org']] },
        { n: 'Mouse Cell Atlas, MOCA, Fly Cell Atlas, Zebrahub', d: 'Mouse and developmental atlases. The Mouse Cell Atlas host was returning a temporary 503 when this was checked.', l: [['Mouse Cell Atlas', 'https://bis.zju.edu.cn/MCA/'], ['flycellatlas.org', 'https://flycellatlas.org'], ['zebrahub.org', 'https://zebrahub.ds.czbiohub.org']] },
        { n: 'Plant Cell Atlas, scPlantDB', d: 'Plant single-cell resources', l: [['plantcellatlas.org', 'https://www.plantcellatlas.org']] },
        { n: 'GEO, SRA, ArrayExpress / BioStudies, ENA, GSA', d: 'Raw data archives', l: [['GEO', 'https://www.ncbi.nlm.nih.gov/geo/'], ['BioStudies', 'https://www.ebi.ac.uk/biostudies/'], ['GSA', 'https://ngdc.cncb.ac.cn/gsa/']] },
        { n: 'dbGaP, EGA', d: 'Controlled-access human data', l: [['dbGaP', 'https://www.ncbi.nlm.nih.gov/gap/'], ['ega-archive.org', 'https://ega-archive.org']] },
        { n: 'Bioconductor scRNAseq / TENxPBMCData', d: 'Processed collections via package loaders', l: [['bioconductor.org/packages/scRNAseq', 'https://bioconductor.org/packages/scRNAseq']] },
        { n: 'GTEx, TCGA / GDC, recount3, ARCHS4, Expression Atlas', d: 'Bulk expression resources', l: [['gtexportal.org', 'https://gtexportal.org'], ['portal.gdc.cancer.gov', 'https://portal.gdc.cancer.gov'], ['recount3', 'https://rna.recount.bio'], ['ARCHS4', 'https://maayanlab.cloud/archs4/']] },
        { n: '10x Genomics, Parse, Vizgen, NanoString datasets', d: 'Vendor demo data', l: [['10xgenomics.com/datasets', 'https://www.10xgenomics.com/datasets']] },
        { n: 'Cell Ontology, Ensembl, GENCODE, MSigDB', d: 'Gene and ontology references', l: [['Cell Ontology', 'https://obofoundry.org/ontology/cl.html'], ['gencodegenes.org', 'https://www.gencodegenes.org']] }
      ]
    },
    {
      name: 'Learning, benchmarks and communities',
      note: 'To stay current, watch the monthly releases of awesome-single-cell and the scRNA-tools database, which pick up new tools as they are published.',
      rows: [
        { n: 'Single-cell Best Practices (Theis lab, Python)', t: 'Book', d: 'The standard modern walkthrough', l: [['sc-best-practices.org', 'https://www.sc-best-practices.org'], ['GitHub', 'https://github.com/theislab/single-cell-best-practices']] },
        { n: 'Orchestrating Single-Cell Analysis with Bioconductor (OSCA)', t: 'Book', d: 'The Bioconductor reference', l: [['bioconductor.org/books/release/OSCA', 'https://bioconductor.org/books/release/OSCA/']] },
        { n: 'Best Practices for Spatial Transcriptomics Analysis with Bioconductor', t: 'Book', d: 'Spatial workflows in R', l: [['lmweber.org/BestPracticesST', 'https://lmweber.org/BestPracticesST/']] },
        { n: 'Analysis of single cell RNA-seq data (Hemberg lab)', t: 'Book', d: 'Long-running course material', l: [['scrnaseq-course', 'https://www.singlecellcourse.org']] },
        { n: 'Seurat, Signac and Scanpy vignettes; scverse tutorials', t: 'Tutorials', d: 'Official package tutorials', l: [['satijalab.org/seurat', 'https://satijalab.org/seurat/'], ['scanpy.readthedocs.io', 'https://scanpy.readthedocs.io'], ['scverse.org/learn', 'https://scverse.org/learn/']] },
        { n: 'Galaxy Training Network single-cell track', t: 'Tutorials', d: 'No-code training materials', l: [['training.galaxyproject.org', 'https://training.galaxyproject.org']] },
        { n: 'HBC training (Harvard Chan Bioinformatics Core)', t: 'Course', d: 'Workshop materials', l: [['hbctraining.github.io', 'https://hbctraining.github.io/main/']] },
        { n: 'Sanger / EMBL-EBI / Cold Spring Harbor courses', t: 'Course', d: 'Institutional single-cell courses', l: [['ebi.ac.uk/training', 'https://www.ebi.ac.uk/training/']] },
        { n: 'NBIS single-cell workshop (SciLifeLab)', t: 'Course', d: 'Swedish national workshop materials', l: [['nbisweden.github.io', 'https://nbisweden.github.io/workshop-scRNAseq/']] },
        { n: 'ELIXIR / Physalia / Bioconductor workshops', t: 'Course', d: 'Scheduled training events', l: [['bioconductor.org/help/events', 'https://bioconductor.org/help/events/']] },
        { n: 'Open Problems in Single-Cell Analysis', t: 'Benchmarks', d: 'Living benchmarks across tasks', l: [['openproblems.bio', 'https://openproblems.bio'], ['GitHub', 'https://github.com/openproblems-bio']] },
        { n: 'scib, dynbenchmark, CellTypist benchmarks, Virtual Cell Challenge', t: 'Benchmarks', d: 'Task-specific comparisons', l: [['theislab/scib', 'https://github.com/theislab/scib'], ['dynverse/dynbenchmark', 'https://github.com/dynverse/dynbenchmark'], ['virtualcellchallenge.org', 'https://virtualcellchallenge.org']] },
        { n: 'scverse (forum, Zulip, conferences)', t: 'Community', d: 'The Python single-cell community', l: [['discourse.scverse.org', 'https://discourse.scverse.org'], ['scverse.org', 'https://scverse.org']] },
        { n: 'Biostars and Bioconductor support forums', t: 'Community', d: 'Question-and-answer forums', l: [['biostars.org', 'https://www.biostars.org'], ['support.bioconductor.org', 'https://support.bioconductor.org']] },
        { n: 'Human Cell Atlas, Single Cell Genomics Day, CZI Science', t: 'Community', d: 'Consortia and events', l: [['humancellatlas.org', 'https://www.humancellatlas.org'], ['chanzuckerberg.com/science', 'https://chanzuckerberg.com/science/']] },
        { n: 'Dave Tang\u2019s blog, Chatomics, Lior Pachter\u2019s blog', t: 'Blogs / newsletters', d: 'Working notes from practitioners', l: [['davetang.org', 'https://davetang.org'], ['Chatomics', 'https://divingintogeneticsandgenomics.com']] },
        { n: 'bioRxiv genomics and bioinformatics', t: 'Preprints', d: 'Where most of this appears first', l: [['biorxiv.org', 'https://www.biorxiv.org/collection/bioinformatics']] }
      ]
    }
  ]
};
