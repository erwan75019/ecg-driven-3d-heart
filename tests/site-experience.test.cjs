const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {parseRecord} = require('../web/js/ecg-import.js');

const read = file => readFileSync(resolve(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');

test('all downloadable examples import with the documented settings', () => {
    const example = (name, options) => parseRecord(read(`web/examples/${name}`), name, options);
    const json = example('annotated-ecg.json');
    const single = example('single-column.csv', {fs: 100, column: 0});
    const multi = example('multi-column.csv', {fs: 100, column: 1, skipHeader: true});
    assert.equal(json.fs, 100);
    assert.deepEqual(single.ecg, json.ecg);
    assert.deepEqual(multi.ecg, json.ecg);
    assert.deepEqual(json.intervals, JSON.parse(read('web/examples/annotated-ecg.json')).intervals);
});
