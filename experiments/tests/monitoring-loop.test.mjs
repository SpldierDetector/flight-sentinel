import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { runMonitoringLoop } from '../../src/services/monitoring-loop.ts';

const emptyResult = {
    successful: [],
    failed: []
};

test('Run monitoring cycles sequentially', { timeout: 3000 }, async (t) => {
    const controller = new AbortController();
    const events = [];
    let completed = 0;

    t.after(() => controller.abort());

    const monitor = {
        async checkAllBookings() {
            events.push('check-start');
            await delay(5);
            events.push('check-end');

            return emptyResult;
        }
    };

    await runMonitoringLoop(monitor, {
        intervalMs: 5,
        signal: controller.signal,
        async onResult() {
            events.push('result');
            completed++;

            if (completed === 2) {
                controller.abort();
            }
        },
        onError: assert.fail
    });

    assert.deepEqual(events, [
        'check-start',
        'check-end',
        'result',
        'check-start',
        'check-end',
        'result'
    ]);
});

test('Stop monitoring during interval', { timeout: 3000 }, async (t) => {
    const controller = new AbortController();
    let calls = 0;

    t.after(() => controller.abort());

    const monitor = {
        async checkAllBookings() {
            calls++;
            return emptyResult;
        }
    };

    await runMonitoringLoop(monitor, {
        intervalMs: 60000,
        signal: controller.signal,
        onResult() {
            setImmediate(() => controller.abort());
        },
        onError: assert.fail
    });

    assert.equal(calls, 1);
});

test('Do not start cancelled monitoring', async () => {
    const controller = new AbortController();

    controller.abort();

    await runMonitoringLoop({
        async checkAllBookings() {
            assert.fail('Monitoring should not start');
        }
    }, {
        intervalMs: 5,
        signal: controller.signal,
        onResult: assert.fail,
        onError: assert.fail
    });
});

test('Continue monitoring after failure', { timeout: 3000 }, async (t) => {
    const controller = new AbortController();
    const errors = [];
    let calls = 0;

    t.after(() => controller.abort());

    const monitor = {
        async checkAllBookings() {
            calls++;

            if (calls === 1) {
                throw new Error('Monitoring failed');
            }

            return emptyResult;
        }
    };

    await runMonitoringLoop(monitor, {
        intervalMs: 5,
        signal: controller.signal,
        onResult() {
            controller.abort();
        },
        onError(error) {
            errors.push(error.message);
        }
    });

    assert.equal(calls, 2);
    assert.deepEqual(errors, ['Monitoring failed']);
});

test('Reject invalid monitoring interval', async () => {
    const controller = new AbortController();

    controller.abort();

    for (const intervalMs of [0, -1, 1.5, NaN, 2147483648]) {
        await assert.rejects(
            runMonitoringLoop({
                async checkAllBookings() {
                    return emptyResult;
                }
            }, {
                intervalMs,
                signal: controller.signal,
                onResult: assert.fail,
                onError: assert.fail
            }),
            /Invalid monitoring interval/
        );
    }
});