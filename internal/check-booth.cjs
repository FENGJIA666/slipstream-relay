const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');

const base = process.env.BOOTH_URL || 'http://127.0.0.1:8090/';
const label = id => 'Pilot ' + String(id).padStart(2, '0');
const state = (page, mode) => page.locator('#app[data-state="' + mode + '"]').waitFor({timeout: 6000});

async function fly(page, pilotId, input, onLaunch, previousShots) {
    await input();
    await state(page, 'flying');
    assert.equal(await page.locator('#run-score').innerText(), '000');
    assert.match(await page.locator('#gate-tag').innerText(), new RegExp(label(pilotId), 'i'));
    if (onLaunch) await onLaunch();
    for (let gate = 1; gate <= 5; gate++) {
        await page.locator('#app[data-gate="' + gate + '"] #action-label').filter({hasText: 'Ignite gate'}).waitFor({timeout: 5000});
        if (previousShots) {
            const ghost = page.locator('#ghost');
            assert(await ghost.isVisible());
            const x = await ghost.evaluate(el => parseFloat(el.style.left) / 100);
            assert(Math.abs(x - previousShots[gate - 1]) < 0.0001);
        }
        // Key and pointer events follow the rendered needle. Different passes create a varied leaderboard.
        const where = 0.17 + ((pilotId * 2 + gate) % 6) * 0.1;
        await page.waitForFunction(x => Number(document.querySelector('#timing').dataset.position) >= x, where, {timeout: 3800});
        await input();
    }
    await state(page, 'result');
    const total = Number(await page.locator('#run-score').innerText());
    const rows = await page.locator('#results .splits > div').allTextContents();
    const start = rows.indexOf(label(pilotId));
    assert(start > 0);
    const gates = rows.slice(start + 1, start + 6).map(Number);
    assert.equal(gates.reduce((a, b) => a + b, 0), total);
    const shots = await page.evaluate(() => JSON.parse(localStorage.getItem('slipstream.relay.station.v1')).last.shots.map(s => s.position));
    return {id: pilotId, total, gates, shots};
}

async function booth() {
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext({viewport: {width: 1280, height: 800}, timezoneId: 'Asia/Singapore'});
        const cockpit = await context.newPage(), board = await context.newPage(), errors = [];
        for (const page of [cockpit, board]) page.on('pageerror', err => errors.push(String(err)));
        await cockpit.clock.setFixedTime(new Date('2026-11-28T23:55:00+08:00'));
        await board.clock.setFixedTime(new Date('2026-11-28T23:55:00+08:00'));
        await cockpit.goto(base);
        const link = await cockpit.locator('#board-link').getAttribute('href');
        await board.goto(new URL(link, base).href);
        await context.setOffline(true);
        const flights = [];
        for (let id = 1; id <= 10; id++) {
            const input = id % 2 ? () => cockpit.keyboard.press('Space') : () => cockpit.locator('#action').click();
            const previous = flights[id - 2];
            const flight = await fly(cockpit, id, input, async () => {
                await board.locator('#live-flight h2').filter({hasText: label(id)}).waitFor({timeout: 3000});
                assert.match(await board.locator('#live-flight').innerText(), /ON COURSE/);
            }, previous?.shots);
            flights.push(flight);
            if (previous) {
                const pair = flight.gates.reduce((sum, n, i) => sum + Math.max(n, previous.gates[i]), 0);
                assert.equal(Number(await cockpit.locator('#crew-score').innerText()), pair);
            }
            await board.locator('#live-flight').filter({hasText: 'LATEST FINISH'}).waitFor({timeout: 2500});
            assert.match(await board.locator('#live-flight').innerText(), new RegExp(flight.total + ' / 500'));
            const best = flights.slice().sort((a, b) => b.total - a.total || a.id - b.id).slice(0, 5);
            const ranked = await board.locator('#rank-list li').allTextContents();
            assert.deepEqual(ranked.map(row => row.replace(/^\d+\s*\/\s*/, '').trim()), best.map(f => label(f.id) + f.total));
        }
        await context.setOffline(false);
        await board.reload();
        const persisted = await board.locator('#rank-list li').allTextContents();
        assert.equal(persisted.length, 5);
        const preMidnightPair = await board.locator('#pair-record p').innerText();
        const tomorrow = new Date('2026-11-29T00:00:03+08:00');
        await board.clock.setFixedTime(tomorrow);
        await cockpit.clock.setFixedTime(tomorrow);
        await state(cockpit, 'ready');
        await board.locator('#rank-list').filter({hasText: 'Awaiting the opening flight'}).waitFor({timeout: 6500});
        assert.match(await board.locator('#board-date').innerText(), /29 NOV/);
        assert.match(await board.locator('#pair-record').innerText(), /Two consecutive flights/);
        assert.equal(await cockpit.locator('#run-score').innerText(), '000');
        assert.equal(await cockpit.locator('#ghost').isVisible(), false);
        const firstNewDay = await fly(cockpit, 1, () => cockpit.keyboard.press('Space'));
        assert.match(await cockpit.locator('#results').innerText(), /OPENING LEG/);
        assert.deepEqual(errors, []);
        return {browser: browser.version(), flights: flights.map(f => [f.id, f.total]), preMidnightPair, persisted, firstNewDay: firstNewDay.total};
    } finally { await browser.close(); }
}

async function mobile() {
    const browser = await webkit.launch();
    try {
        const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
        const page = await context.newPage(), errors = [];
        page.on('pageerror', err => errors.push(String(err)));
        await page.goto(base);
        const bounds = await page.locator('#action').boundingBox();
        assert(bounds && bounds.y + bounds.height < 844);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const flight = await fly(page, 1, () => page.locator('#action').tap());
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(errors, []);
        return {browser: browser.version(), flight: flight.total, buttonBottom: Math.round(bounds.y + bounds.height)};
    } finally { await browser.close(); }
}

Promise.allSettled([booth(), mobile()]).then(results => {
    for (const [i, result] of results.entries()) {
        if (result.status === 'fulfilled') console.log(JSON.stringify({suite: ['desktop', 'mobile'][i], ...result.value}));
        else { console.error(result.reason); process.exitCode = 1; }
    }
});
