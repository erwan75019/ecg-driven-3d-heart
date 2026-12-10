# ECG-Driven 3D Heart

An educational web app for exploring how electrical activity relates to the
cardiac cycle. An ECG timeline drives the animation of an interactive 3D
heart. The project was developed by **Erwan Vangu** and **Clovis Tiemtore**
under the supervision of **Ali Ismail-Fawaz**.

## What you can do

- Play, pause, seek and zoom an ECG recording while the heart stays in sync.
- Compare the raw and filtered signals and inspect the P, QRS and T phases.
- Switch between eight heart models and two camera modes.
- Import a local CSV or JSON file, view import examples and open or print the
  analysis report. Files are processed in the browser and kept for the
  current page session.
- Use the interactive tour and user guide. Dark and light themes are
  available, with dark mode on the first visit.

## Run locally

Clone the repository and serve the `web/` directory from the repository root.
Use any static HTTP server, for example:

```text
git clone https://github.com/erwan75019/ecg-driven-3d-heart.git
cd ecg-driven-3d-heart
python -m http.server 8000 --directory web
```

Open `http://localhost:8000/`. The Python command is one way to serve the
files locally. VS Code Live Server also works when serving `web/`.

## Deploy on a website

1. Configure the static host to serve `web/`, preserving the directory
   structure and filenames.
2. Serve `index.html` at that directory's URL, such as
   `https://example.org/ecg-heart/`. Use the trailing slash for the directory
   URL so relative paths resolve from it.
3. Open an ECG, check that the default 3D model loads, and try **Import ECG**
   and **View report** on the hosted copy.

The app needs a static HTTP server and a modern browser with WebGL.
There is no backend, database, build step or runtime Node.js/Python
installation. If the host restricts third-party scripts, allow the
Three.js 0.160.0 ES modules and add-ons loaded from
[unpkg](https://unpkg.com/three@0.160.0/). The 3D viewer requires access to
that CDN. ECG records, samples and GLB model files are served locally from
the deployed directory. Serve JavaScript as JavaScript and JSON as JSON.
The software license is in [`LICENSE`](LICENSE) at the repository root.
Keep the asset and data credits when deploying the site.

## Architecture and documentation

| Path | Role |
| --- | --- |
| `web/` | Static site built with HTML, CSS, native JavaScript, Canvas 2D and Three.js. |
| `web/data/ludb/` and `web/assets/models/` | Bundled recordings, annotations, data notice and 3D models. |
| `web/examples/` | Importable CSV and JSON format examples. |
| `signal-processing/` | Offline Python filtering, CSV conversion and LUDB export, plus the Node.js P/QRS/T evaluator. |
| `docs/` and `tests/` | Technical documentation, evaluation and automated tests. |

- [Signal processing, 3D synchronization and Python tools](docs/implementation.md)
- [P/QRS/T evaluation protocol, results and limitations](docs/pt-detection-evaluation.md)

## Data and scientific limitations

The site includes 200 single-channel JSON exports from the annotated
[Lobachevsky University Electrocardiography Database (LUDB) v1.0.1](https://physionet.org/content/ludb/1.0.1/)
by Kalyakulina et al. (2021), distributed through PhysioNet under
[ODC Attribution 1.0](https://physionet.org/content/ludb/view-license/1.0.1/).
The [data notice](web/data/ludb/NOTICE.md) gives the citations and distinguishes
the four synthetic demonstrations from LUDB.

Wave estimates on imported signals are experimental and may miss or
misidentify intervals. The animation uses P/QRS/T timing and filtered QRS
amplitude as visual cues. ECG amplitude does not measure mechanical
contractility, and the 3D poses have no physiological validation. The app
is for education and is not a medical diagnostic tool.

## Tests

From the repository root, with Node.js and Python available:

```text
node --test tests/*.test.cjs
python -B -m unittest discover -s signal-processing -p "test_*.py" -v
```

## Licenses and credits

The original application code is under the [MIT license](LICENSE).
The LUDB records and 3D models use the separate licenses listed here.

### 3D models

The eight GLB files in `web/assets/models/` came from the Sketchfab listings
linked below. The listings identify the files as
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
When redistributing a model, keep the creator attribution, source link and
license terms. The website's **Credits** tab also provides these links.

### General anatomy and external views

- **External heart**, `animated-beating-heart.glb` — [Animated Beating Heart](https://sketchfab.com/3d-models/animated-beating-heart-335cd677c2014ca19e89efd65c7ddc55) by [nitwit.friends](https://sketchfab.com/nitwit.friends).
- **Animated anatomical heart**, `anatomical-heart.glb` — [heart](https://sketchfab.com/3d-models/heart-0bf594670b6a45db802b57d531e490a6) by [shooogp](https://sketchfab.com/shooogp).
- **Closed anatomical heart**, `closed-heart.glb` — [Closed Heart](https://sketchfab.com/3d-models/closed-heart-b995082afacf4498bc22048061b04390) by [Ali.Zorays](https://sketchfab.com/Ali.Zorays).
- **Animated human heart**, `human-heart-animated.glb` — [Human Heart.](https://sketchfab.com/3d-models/human-heart-d0c176d08c884d5d8a4657c200a0c9bf) by [Ricardo Joel Arana](https://sketchfab.com/Ricardo47291).
- **Realistic animated heart**, `realistic-heart-animated.glb` — [Realistic Heart Animated](https://sketchfab.com/3d-models/realistic-heart-animated-913988af9ae74d40aacd95927dc0936f) by [Pixio x AI Tutor](https://sketchfab.com/tsiorg).

### Internal views and pathology

- **Morphological heart**, `beating-heart-3d.glb` — [Beating heart 3D](https://sketchfab.com/3d-models/beating-heart-3d-85d48e7526dd4e73aaf2f22f22f169db) by [soufiane oujihi](https://sketchfab.com/soufianeoujihi).
- **Open anatomical heart**, `open-heart.glb` — [Open Heart](https://sketchfab.com/3d-models/open-heart-2819aadc83c54011bfb9cfd972fe1c87) by [Ali.Zorays](https://sketchfab.com/Ali.Zorays).
- **Pathological heart (mitral stenosis)**, `mitral-stenosis-heart.glb` — [Heart Mitral Stenosis](https://sketchfab.com/3d-models/heart-mitral-stenosis-76b535535e054dc4a1b9ef64794428f2) by [Edwin3dArtist](https://sketchfab.com/edwinaldanadesign).
