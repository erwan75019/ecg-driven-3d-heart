const {test} = require('node:test');
const assert = require('node:assert/strict');
const {matchIntervals, summarize, evaluateRecords} = require('../signal-processing/evaluate_pt_waves.cjs');

test('evaluation matches each reference once and counts duplicate predictions as false positives', () => {
    const score = matchIntervals([[1.01, 1.11], [1.02, 1.12], [3, 3.1]], [[1, 1.1], [2, 2.1]]);
    assert.equal(score.tp, 1);
    assert.equal(score.fp, 2);
    assert.equal(score.fn, 1);
    assert.ok(Math.abs(score.onsetErrorsMs[0] - 10) < 1e-10);
    assert.ok(Math.abs(score.offsetErrorsMs[0] - 10) < 1e-10);
    const stats = summarize(score);
    assert.equal(stats.sensitivityPercent, 50);
    assert.equal(stats.precisionPercent, 33.33);
    assert.equal(stats.onsetMaeMs, 10);
});

test('close but disjoint intervals and overlapping intervals with distant centers do not match', () => {
    assert.equal(matchIntervals([[1.06, 1.1]], [[1, 1.05]]).tp, 0);
    assert.equal(matchIntervals([[1.19, 1.4]], [[1, 1.2]]).tp, 0);
    const empty = summarize(matchIntervals([], []));
    assert.equal(empty.precisionPercent, null);
    assert.equal(empty.sensitivityPercent, null);
    assert.equal(empty.onsetMaeMs, null);
});

test('the midpoint cutoff includes exactly 100 ms even with floating-point rounding', () => {
    const reference = [[8.004, 8.158]];
    assert.equal(matchIntervals([[8.146, 8.216]], reference).tp, 1);
    assert.equal(matchIntervals([[8.146, 8.218]], reference).tp, 0);
});

test('QRS scoring uses estimated boundaries and counts a missed reference in record 110', () => {
    const {records: [record], summary} = evaluateRecords([110]);
    assert.deepEqual(record.coverageSeconds, [0.874, 9.216]);
    // The first detection starts before coverage but its midpoint is inside.
    assert.equal(record.detectedQrs, 13);
    assert.deepEqual(record.QRS, {
        tp: 12, fp: 0, fn: 1, sensitivityPercent: 92.31, precisionPercent: 100,
        onsetBiasMs: -14.83, onsetMaeMs: 20.83, offsetBiasMs: 42.67, offsetMaeMs: 42.67,
        ignoredOutsideCoverage: 1
    });
    assert.deepEqual(summary.QRS, record.QRS);
});

test('QRS scoring uses coverage from other phases and aggregates exclusions separately from FP', () => {
    const {records: [withoutQrsReferences, mixed], summary} = evaluateRecords([104, 111]);
    assert.deepEqual(withoutQrsReferences.coverageSeconds, [3.59, 6.526]);
    assert.equal(withoutQrsReferences.detectedQrs, 11);
    assert.deepEqual(withoutQrsReferences.QRS, {
        tp: 0, fp: 3, fn: 0, sensitivityPercent: null, precisionPercent: 0,
        onsetBiasMs: null, onsetMaeMs: null, offsetBiasMs: null, offsetMaeMs: null,
        ignoredOutsideCoverage: 8
    });
    assert.equal(mixed.QRS.ignoredOutsideCoverage, 2);
    const {tp, fp, fn, ignoredOutsideCoverage} = summary.QRS;
    assert.deepEqual({tp, fp, fn, ignoredOutsideCoverage}, {tp: 7, fp: 4, fn: 0, ignoredOutsideCoverage: 10});
});
