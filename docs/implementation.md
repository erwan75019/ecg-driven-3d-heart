# Signal processing and offline tools

This document describes the browser's data handling, animation mapping and
offline commands for maintaining the reference dataset. See the [README](../README.md)
for deployment and the [P/QRS/T evaluation](pt-detection-evaluation.md) for the
detector method, evaluation protocol and results.

## Import an ECG
Use **Import ECG** to open a local CSV or JSON file. The plot displays **Local
ECG** for the selected import. Local recordings remain selectable until you
reload. File contents stay on the device and do not change the bundled index.

- For CSV, enter the actual sampling rate and choose the signal column,
  separator and header setting. Columns are numbered from **1** in the browser.
  The import preview shows the table dimensions. The selected column must
  contain consecutive samples down the rows. If rows represent separate
  recordings, export one recording as a single column first.
- For JSON, provide `fs` and the numeric `ecg` array. The optional `label` names
  the record. Annotations in `intervals` are start/end pairs in seconds for P,
  QRS and T. A non-empty supplied QRS array and any explicit P/T arrays are
  preserved. Missing or empty QRS and omitted P/T keys can be estimated. An
  explicit empty P/T array stays empty.
- The browser accepts files up to 10 MB, 28 to 100,000 samples and a sampling
  rate above 80 Hz and at most 10,000 Hz. **View format examples** in the import
  window shows valid single-column CSV, multi-column CSV and annotated JSON.

CSV import estimates P, QRS and T from signal samples. The estimates are
experimental. Review questionable intervals and consult the
[P/T detection method, P/QRS/T evaluation and limits](pt-detection-evaluation.md).
Imported plots fit the raw and filtered signals. Bundled records keep at least
the usual [-1.2, 1.2] vertical range and expand it when needed.

## ECG processing and heart synchronization

The fourth-order Butterworth band-pass filter uses a 0.5–40 Hz pass band.
P/QRS/T boundaries align the clip to the ECG timeline. Model-specific cycle
profiles account for the timing and number of beats in each clip. The
contraction anchor was estimated by sampling each model's animation. Pose
alignment is illustrative and has not been validated physiologically.

Filtered QRS amplitude is measured against a local baseline using the 95th
percentile of excursions. A beat is active when its excursion exceeds three
times the local noise scale (1.4826 × MAD). If MAD collapses on a quantized
baseline, the 95th percentile of baseline excursions is used instead. Active
beats use model-specific weights between 0.35 and 1. Absent or invalid
amplitude metadata and inactive beats yield the reference pose. Electrical
amplitude does not directly measure mechanical contractility.

## Python tools

Install the requirements if you plan to run the Python processing tools.
The first two lines in each example create and activate an optional virtual
environment.

**Windows (PowerShell)**

```text
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r signal-processing/requirements.txt
python signal-processing/filter_ecg.py --record 1
```

**Linux / macOS**

```text
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r signal-processing/requirements.txt
python signal-processing/filter_ecg.py --record 1
```

The filter writes `record-1-filtered.json` and `record-1-comparison.png` into
`data/processed/`. Configure it with `--low 0.5 --high 40 --order 4`.
It uses the local LUDB source when present. On a fresh clone it reads the
bundled LUDB JSON, so the filtering example needs no separate data download.

### Convert an external CSV

The offline CSV converter uses only the Python standard library. It converts
one channel and reads the first column by default. `--column` uses a zero-based
index, `--skip-header` skips the first row and `--label` names the output record.
Specify the original sampling rate with `--fs`. This example uses ID 201 after
the 200 LUDB records:

```text
python signal-processing/convert_ecg_csv.py recordings/sample.csv web/data/ludb/records/record-201.json --fs 500 --label "Sample ECG" --column 1 --skip-header
```

The output includes `label`, `fs`, the raw `ecg` samples and `intervals`.
By default, the P/QRS/T arrays are empty.
Use `--annotations path/to/annotations.json` for supplied intervals or
`--detect-qrs` to estimate QRS. These flags are mutually exclusive.

For `--annotations`, use P/QRS/T arrays of start/end times in seconds within
the recording duration, for example:

```json
{
  "P": [[0.10, 0.18]],
  "QRS": [[0.20, 0.28]],
  "T": [[0.35, 0.50]]
}
```

The offline [Pan and Tompkins adaptation](https://doi.org/10.1109/TBME.1985.325532) uses
5–15 Hz floating-point filtering, differentiation, squaring, 150 ms centered
integration, adaptive thresholds, a 200 ms refractory period, T-wave
discrimination and RR searchback. Floating-point filtering and centered
integration replace the original 200 Hz integer filters. QRS bounds use
estimated windows from 60 ms before to 80 ms after each R peak. The metadata
records the method and peak times. The converter leaves P and T empty when
estimating QRS. Inspect the estimates, especially for weak, noisy or atypical
beats. The browser import also validates files and can estimate omitted P/T.

The converter protects existing output files unless `--overwrite` is given.
To bundle a recording permanently, add a unique `record-ID.json` to
`web/data/ludb/records/` and register its ID and label in
`web/data/ludb/index.json`. Update the index manually. Check usage and privacy
requirements before bundling or distributing any external recordings.
The browser's **Adding ECG data** guide describes the data format.

### Inspect or regenerate the bundled dataset

- `signal-processing/read_ludb.py` inspects the project's local single-channel
  source at `data/ludb/data.json`. That file is a project-specific intermediate,
  kept outside version control. The original PhysioNet release uses a different
  format. The supplied web records are sufficient for normal use and evaluation.
- `signal-processing/export_ludb_for_web.py` converts that intermediate to
  `web/data/ludb/records/` and rebuilds `index.json` from the source. It overwrites
  the indexed LUDB records and leaves out separately registered records, including
  synthetic demos 202–205. If regenerating the dataset, use a separate checkout
  and restore those entries before publishing a new web copy.
- `signal-processing/read_ecg.py` is an earlier standalone WFDB plotting example.
  It requires the optional WFDB library and a local `data/raw/sel100` record.
  The current app, tests and LUDB export workflow have no dependency on it.

Keep raw inputs and generated `data/processed/` filter outputs local.
See the [LUDB attribution notice](../web/data/ludb/NOTICE.md) for dataset credits.
