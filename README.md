# Virtual mouse atlas

**[Open the atlas](https://arhamali8585-ops.github.io/virtual-mouse-atlas/)**

Put any disease, gene or set of symptoms on a 3D virtual mouse and see which organs are affected. Compare two side by side, and explore a cluster map of 11,593 diseases and 12,048 mouse genes.

![Huntington disease and Duchenne muscular dystrophy side by side on the virtual mouse](docs/preview.jpg)

It runs entirely in the browser, with nothing to install and no server. To use it offline, download the repository and open `index.html`.

## How it is laid out

The interface follows the workbench pattern used by [Galaxy](https://galaxyproject.org): **tools on the left, the work in the middle, a history on the right.** No Galaxy code is used, and this is not a Galaxy server — there is no backend, no job queue and no account. Everything runs in your browser.

- **Tools** are grouped as Get data, Visualise, Analyse, Explore and Help, with a search box.
- **The step chain** across the top of the work area shows how the result was reached: input → evidence layer → organ score → model → focused organ.
- **History** keeps every result you open, numbered and newest first. Click one to reopen it; reopening moves it up rather than adding a copy. It is stored in your own browser and never sent anywhere.

On a narrow screen the two side panels become drawers behind the Tools and History buttons.

## What you can do

- Search 14,407 diseases and 16,337 mouse genes.
- Compare a disease with a healthy mouse or with a second disease.
- Switch between recorded human symptoms and mouse experiments.
- Click an organ to see the evidence behind its score.
- Build your own disorder from symptoms, genes or your own organ scores, and find the closest known diseases.
- See which organs a model expects to be involved, including organs no recorded symptom names.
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

## Predicting organ involvement

One L2-regularised logistic regression per organ, in [`pipeline/Predict.cs`](pipeline/Predict.cs), answering: *given this phenotype, is this organ involved?*

The task is only meaningful if the model cannot read the answer off its input. So for organ *o*, every symptom that maps to *o* is deleted **before** ancestor terms are derived. Deriving ancestors first leaks: "abnormality of the nervous system" is present only because a cerebellar symptom was, and the model would learn to follow that trail instead of the phenotype. Removing the leak dropped the score from 0.934 to 0.878, which is the difference between a flattering number and a real one.

- 12,883 diseases with at least one symptom; 3,855 features (HPO terms appearing in 20 or more diseases, with ancestors).
- Split 80/20. The L2 strength is chosen on a validation slice taken from the training half only; the held-out fifth (2,576 diseases) is scored once.
- Weights are rounded and pruned to what ships, then scored, so the published numbers are the ones the website produces.
- 26 of 28 organs have enough cases to report. Olfactory bulbs and tear glands do not, and no prediction is shown for them.

| | Macro-average AUC on 2,576 held-out diseases |
|---|---|
| Model | **0.878** |
| Counting symptoms only | 0.712 |
| Chance | 0.500 |

The second row matters: a disease with many symptoms is likelier to involve *any* organ, so symptom count alone scores 0.712. The model's margin over that is what it has actually learnt about phenotype structure. Per-organ AUC ranges from 0.83 (thyroid) to 0.93 (adrenal glands) and is shown in each row's tooltip. Full log: [`data/model-log.txt`](data/model-log.txt).

A prediction says the records may be incomplete. It is not evidence that an organ is affected.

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
