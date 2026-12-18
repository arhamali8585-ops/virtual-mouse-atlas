# Rebuilds everything in ../data from the original public sources.
#   powershell -ExecutionPolicy Bypass -File pipeline\build.ps1
# Needs about 1 GB of disk for the raw downloads and 4 GB of free memory.
param(
  [string]$Raw = (Join-Path $PSScriptRoot 'raw'),
  [ValidateSet('all', 'mesh', 'evidence')][string]$Only = 'all'
)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$out = Join-Path (Split-Path $PSScriptRoot) 'data'
New-Item -ItemType Directory -Force $Raw, $out | Out-Null

$mgi = 'https://www.informatics.jax.org/downloads/reports/'
$obo = 'https://purl.obolibrary.org/obo/'
$impc = 'https://ftp.ebi.ac.uk/pub/databases/impc/all-data-releases/latest/results/'
$files = [ordered]@{
  'atlas.zip'                  = 'https://neuroimage.usc.edu/mouse_atlas/atlas.zip'
  'MGI_GenePheno.rpt'          = $mgi + 'MGI_GenePheno.rpt'
  'MGI_DO.rpt'                 = $mgi + 'MGI_DO.rpt'
  'HOM_MouseHumanSequence.rpt' = $mgi + 'HOM_MouseHumanSequence.rpt'
  'mp.obo'                     = $obo + 'mp.obo'
  'hp.obo'                     = $obo + 'hp.obo'
  'phenotype.hpoa'             = $obo + 'hp/hpoa/phenotype.hpoa'
  'genes_to_phenotype.txt'     = $obo + 'hp/hpoa/genes_to_phenotype.txt'
  'impc_assertions.csv.gz'     = $impc + 'genotype-phenotype-assertions-ALL.csv.gz'
  'impc_stats.csv.gz'          = $impc + 'statistical-results-ALL.csv.gz'
}
foreach ($f in $files.Keys) {
  $p = Join-Path $Raw $f
  if (-not (Test-Path $p)) {
    Write-Host "Downloading $f"
    (New-Object Net.WebClient).DownloadFile($files[$f], "$p.part")
    Move-Item "$p.part" $p
  }
}

$organs = Join-Path $PSScriptRoot 'organs.tsv'
if ($Only -ne 'evidence') {
  $atlas = Join-Path $Raw 'atlas'
  if (-not (Test-Path $atlas)) { Expand-Archive (Join-Path $Raw 'atlas.zip') $atlas }
  $img = (Get-ChildItem $atlas -Recurse -Filter 'atlas_380x992x208.img')[0].FullName
  Add-Type -TypeDefinition (Get-Content (Join-Path $PSScriptRoot 'MouseMesh.cs') -Raw)
  [MouseMesh]::Run($img, $organs, (Join-Path $out 'mouse.js'))
}
if ($Only -ne 'mesh') {
  $cp = New-Object CodeDom.Compiler.CompilerParameters
  $cp.CompilerOptions = '/optimize+'
  $cp.ReferencedAssemblies.AddRange(@('System.dll', 'System.Core.dll'))
  Add-Type -TypeDefinition (Get-Content (Join-Path $PSScriptRoot 'Evidence.cs') -Raw) -CompilerParameters $cp
  [Evidence]::Run($Raw, $organs, $out) | Tee-Object (Join-Path $out 'build-log.txt')
}
Get-ChildItem $out | Select-Object Name, Length
