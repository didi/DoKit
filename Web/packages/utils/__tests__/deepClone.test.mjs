import test from 'node:test';
import assert from 'node:assert/strict';
import { clone } from '../src/deepClone.js';

test('clones an empty array as an independent native array', () => {
    const input = [];
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.deepEqual(output, []);
    assert.notEqual(output, input);
});

test('clones dense arrays without sharing nested objects', () => {
    const input = [1, { value: 2 }, 3];
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.deepEqual(output, input);
    assert.notEqual(output[1], input[1]);
    output[1].value = 9;
    assert.equal(input[1].value, 2);
});

test('preserves a self-reference in a native array', () => {
    const input = [];
    input.push(input);
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.equal(output[0], output);
    assert.notEqual(output, input);
});

test('clones nested arrays as native arrays', () => {
    const input = [[1, 2], [3]];
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.ok(Array.isArray(output[0]));
    assert.ok(Array.isArray(output[1]));
    assert.deepEqual(output, input);
    assert.notEqual(output[0], input[0]);
});

test('preserves shared array identity in an object graph', () => {
    const values = [1, 2];
    const output = clone({ first: values, second: values });
    assert.ok(Array.isArray(output.first));
    assert.equal(output.first, output.second);
    assert.notEqual(output.first, values);
});

test('retains native array subclass behavior', () => {
    class Values extends Array {}
    const input = new Values();
    input.push(1, 2);
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.ok(output instanceof Values);
    assert.equal(output.join(','), '1,2');
});

test('clones an empty map with usable native map methods', () => {
    const input = new Map();
    const output = clone(input);
    assert.equal(output.size, 0);
    output.set('added', 1);
    assert.equal(output.get('added'), 1);
    assert.equal(input.size, 0);
});

test('clones map values without sharing nested objects', () => {
    const value = { count: 2 };
    const input = new Map([['item', value]]);
    const output = clone(input);
    assert.equal(output.size, 1);
    assert.deepEqual(output.get('item'), value);
    assert.notEqual(output.get('item'), value);
    output.get('item').count = 9;
    assert.equal(value.count, 2);
});

test('retains the existing identity of map keys', () => {
    const key = { name: 'key' };
    const value = { count: 2 };
    const output = clone(new Map([[key, value]]));
    assert.equal(output.size, 1);
    assert.ok(output.has(key));
    assert.notEqual(output.get(key), value);
    assert.deepEqual(output.get(key), value);
});

test('preserves a map self-reference', () => {
    const input = new Map();
    input.set('self', input);
    const output = clone(input);
    assert.equal(output.size, 1);
    assert.equal(output.get('self'), output);
    assert.notEqual(output, input);
});

test('retains native map subclass behavior', () => {
    class Values extends Map {}
    const input = new Values([['item', { count: 2 }]]);
    const output = clone(input);
    assert.ok(output instanceof Values);
    assert.equal(output.size, 1);
    assert.deepEqual(output.get('item'), { count: 2 });
});

test('clones an empty set with usable native set methods', () => {
    const input = new Set();
    const output = clone(input);
    assert.equal(output.size, 0);
    output.add(1);
    assert.ok(output.has(1));
    assert.equal(input.size, 0);
});

test('clones set values without sharing nested objects', () => {
    const value = { count: 2 };
    const output = clone(new Set([value]));
    assert.equal(output.size, 1);
    const [copied] = output;
    assert.deepEqual(copied, value);
    assert.notEqual(copied, value);
});

test('preserves a set self-reference', () => {
    const input = new Set();
    input.add(input);
    const output = clone(input);
    assert.equal(output.size, 1);
    assert.ok(output.has(output));
    assert.notEqual(output, input);
});

test('retains native set subclass behavior', () => {
    class Values extends Set {}
    const input = new Values([1, 2]);
    const output = clone(input);
    assert.ok(output instanceof Values);
    assert.equal(output.size, 2);
    assert.ok(output.has(1));
    assert.ok(output.has(2));
});

for (const [name, value] of [
    ['undefined', undefined],
    ['null', null],
    ['zero', 0],
    ['negative number', -2],
    ['false', false],
    ['true', true],
    ['empty string', ''],
    ['ordinary string', 'value'],
    ['symbol', Symbol('value')],
]) {
    test(`preserves primitive ${name}`, () => {
        assert.equal(clone(value), value);
    });
}

test('preserves a NaN primitive', () => {
    assert.ok(Number.isNaN(clone(NaN)));
});

test('clones ordinary nested objects independently', () => {
    const input = { first: { count: 2 }, second: 'value' };
    const output = clone(input);
    assert.deepEqual(output, input);
    assert.notEqual(output, input);
    assert.notEqual(output.first, input.first);
});

test('preserves shared object identity', () => {
    const value = { count: 2 };
    const output = clone({ first: value, second: value });
    assert.equal(output.first, output.second);
    assert.notEqual(output.first, value);
});

test('preserves an ordinary object self-reference', () => {
    const input = {};
    input.self = input;
    const output = clone(input);
    assert.equal(output.self, output);
    assert.notEqual(output, input);
});

test('keeps object prototypes without calling their constructors again', () => {
    let constructed = 0;
    class Value {
        constructor() {
            constructed += 1;
            this.count = 2;
        }
        getCount() {
            return this.count;
        }
    }
    const input = new Value();
    const output = clone(input);
    assert.ok(output instanceof Value);
    assert.equal(output.getCount(), 2);
    assert.equal(constructed, 1);
    assert.notEqual(output, input);
});

test('clones a cleared array without restoring subclass constructor defaults', () => {
    let constructed = 0;
    class Values extends Array {
        constructor() {
            super('default');
            constructed += 1;
        }
    }
    const input = new Values();
    input.length = 0;
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.equal(Object.getPrototypeOf(output), Object.getPrototypeOf(input));
    assert.equal(output.length, 0);
    assert.notEqual(output, input);
    assert.equal(constructed, 1);
});

test('clones a cleared map without restoring subclass constructor defaults', () => {
    let constructed = 0;
    class Values extends Map {
        constructor() {
            super([['default', 'value']]);
            constructed += 1;
        }
    }
    const input = new Values();
    input.clear();
    const output = clone(input);
    assert.equal(Object.getPrototypeOf(output), Object.getPrototypeOf(input));
    assert.equal(output.size, 0);
    assert.notEqual(output, input);
    output.set('copied', 1);
    assert.equal(input.size, 0);
    assert.equal(constructed, 1);
});

test('clones a cleared set without restoring subclass constructor defaults', () => {
    let constructed = 0;
    class Values extends Set {
        constructor() {
            super(['default']);
            constructed += 1;
        }
    }
    const input = new Values();
    input.clear();
    const output = clone(input);
    assert.equal(Object.getPrototypeOf(output), Object.getPrototypeOf(input));
    assert.equal(output.size, 0);
    assert.notEqual(output, input);
    output.add('copied');
    assert.equal(input.size, 0);
    assert.equal(constructed, 1);
});

test('copies a nonempty array without invoking subclass construction or species', () => {
    let constructed = 0;
    let speciesRead = 0;
    class Values extends Array {
        constructor(...values) {
            super(...values);
            constructed += 1;
        }
        static get [Symbol.species]() {
            speciesRead += 1;
            throw new Error('clone must not access Array Symbol.species');
        }
    }
    const value = { count: 2 };
    const input = new Values(1, value);
    const output = clone(input);
    assert.ok(Array.isArray(output));
    assert.equal(Object.getPrototypeOf(output), Object.getPrototypeOf(input));
    assert.equal(output.length, 2);
    assert.equal(output[0], 1);
    assert.deepEqual(output[1], value);
    assert.notEqual(output[1], value);
    assert.equal(constructed, 1);
    assert.equal(speciesRead, 0);
});
