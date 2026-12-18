# Virtual mouse atlas

**[Open the atlas](https://arhamali8585-ops.github.io/virtual-mouse-atlas/)**

Put any disease, gene or set of symptoms on a 3D virtual mouse and see which organs are affected. Compare two side by side, and explore a cluster map of 11,593 diseases and 12,048 mouse genes.

![Huntington disease and Duchenne muscular dystrophy side by side on the virtual mouse](docs/preview.jpg)

It runs entirely in the browser, with nothing to install and no server. To use it offline, download the repository and open `index.html`.

## What you can do

- Search 14,407 diseases and 16,337 mouse genes.
- Compare a disease with a healthy mouse or with a second disease.
- Switch between recorded human symptoms and mouse experiments.
- Click an organ to see the evidence behind its score.
- Build your own disorder from symptoms, genes or your own organ scores, and find the closest known diseases.
- Copy a link that reopens the same view.

## Data

The atlas reads 3,351,981 records. Files were downloaded on 18 December 2026.

| Source | Used for | Records | Terms |
|---|---|---|---|
| [IMPC](https://www.mousephenotype.org) statistical results | Knockout mouse tests from 13 research centres | 2,339,510 | CC BY 4.0 |
| IMPC genotype-phenotype assertions | Significant findings (overlaps with the tests above) | 83,166 | CC BY 4.0 |
| [Mouse Genome Informatics](https://www.informatics.jax.org) | Published mouse findings, disease genes, human-mouse gene pairs, Mammalian Phenotype Ontology | 286,424 findings | CC BY 4.0 |
| [Human Phenotype Ontology](https://hpo.jax.org), release 2026-12-09 | Disease symptoms and genes, from OMIM, Orphanet and DECIPHER entries | 623,026 | HPO terms of use |
| [Digimouse](https://neuroimage.usc.edu/neuro/Digimouse) | Mouse anatomy | 1 atlas | CC BY-SA 4.0 |

"Records" are individual rows, not separate studies. About 675,000 of the IMPC tests, such as body size and survival, do not belong to one organ; they count towards a gene's test total but not towards any organ.

## Method

1. Every symptom or finding is linked to one or more of 28 organs through its parent terms in the HPO or MP ontology. The mapping is in [`pipeline/organs.tsv`](pipeline/organs.tsv) and can be edited.
2. **Human symptom score:** the sum of information content times frequency for the symptoms in an organ, scaled so the top organ is 100. Symptoms with no stated frequency get full weight.
3. **Mouse experiment score:** the number of distinct published findings plus significant IMPC tests for the linked genes, scaled the same way.
4. **Clusters:** cosine similarity of information-weighted profiles, 15 nearest neighbours, Louvain communities, t-SNE layout.

**Check:** two diseases linked to the same gene share a cluster 40.3% of the time, against 5.8% by chance. Two mouse genes linked to the same disease do so 22.8% of the time, against 5.4% by chance.

## Limits

- Scores show where evidence has been recorded, not severity. Well-studied organs score higher.
- The glowing dots fill an organ in proportion to its score. They are not measured cells.
- The anatomy is one healthy mouse and does not change shape. Muscle is drawn on the jaw muscles only. Tissues such as the intestine and blood have no 3D shape here.
- Most human entries are rare diseases. Common diseases often have short symptom lists.
- For research and teaching only. Not for diagnosis or treatment.

## Rebuild the data

On Windows, with no extra software:

```powershell
powershell -ExecutionPolicy Bypass -File pipeline\build.ps1
```

This downloads about 700 MB and then takes around 10 minutes. Results will differ slightly as the sources are updated.

## Credit

The side-by-side whole-body view was inspired by MouseMapper: Kaltenecker et al., [A deep-learning framework reveals whole-body perturbations at cell level](https://doi.org/10.1038/s41586-026-10535-2), Nature (2026). This project is independent, uses none of its images, models or code, and is not endorsed by its authors.

Anatomy: Dogdas B, Stout D, Chatziioannou AF, Leahy RM. Digimouse: a 3D whole body mouse atlas from CT and cryosection data. Physics in Medicine and Biology (2007). Changes made: labels converted to smoothed surface meshes.

## License

Code: MIT. `data/mouse.js`: CC BY-SA 4.0, adapted from Digimouse. Other files in `data/` keep the terms of their sources.
