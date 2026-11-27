(() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const GATES = [
        {name: 'Vapor Rise', target: .51, sweep: 1550},
        {name: 'Switchback', target: .70, sweep: 1380},
        {name: 'Blue Hour', target: .37, sweep: 1250},
        {name: 'Crosswind', target: .59, sweep: 1130},
        {name: 'Zenith', target: .44, sweep: 1010}
    ];
    const RECORD = 'slipstream.relay.station.v1', LIVE = RECORD + '.live';
    const CLOCK = 6400, TRANSIT = 670, HANDOFF = 30000;
    const app = byId('app'), timing = byId('timing'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const needle = byId('needle'), soundButton = byId('sound'), actionLabel = byId('action-label');
    let channel;
    try {
        channel = new BroadcastChannel(RECORD);
    } catch {
    }

    function get(key) {
        try {
            return JSON.parse(localStorage.getItem(key))
        } catch {
            return null
        }
    }

    function put(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value))
        } catch {
        }
    }

    function localDay(date = new Date()) {
        return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
    }

    const emptyRecord = () => ({date: localDay(), count: 0, last: null, leaders: [], bestPair: null});

    function validFlight(flight) {
        return flight && Number.isSafeInteger(flight.id) && Array.isArray(flight.shots) && flight.shots.length === 5 &&
            flight.shots.every(s => s && (s.position === null || Number.isFinite(s.position) && s.position >= 0 && s.position <= 1) &&
                Number.isInteger(s.points) && s.points >= 0 && s.points <= 100) &&
            flight.total === flight.shots.reduce((n, s) => n + s.points, 0);
    }

    function readRecord() {
        const r = get(RECORD);
        if (!r || r.date !== localDay() || !Number.isSafeInteger(r.count) || r.count < 0 || !Array.isArray(r.leaders)) return emptyRecord();
        const pair = r.bestPair;
        return {
            date: r.date, count: r.count, last: validFlight(r.last) ? r.last : null,
            leaders: r.leaders.filter(v => Number.isSafeInteger(v.id) && Number.isInteger(v.total) && v.total >= 0 && v.total <= 500).slice(0, 5),
            bestPair: pair && [pair.first, pair.second, pair.total].every(Number.isSafeInteger) ? pair : null
        };
    }

    const pad = n => String(n).padStart(3, '0');
    const pilot = n => 'Pilot ' + String(n).padStart(2, '0');
    const range = n => Math.min(1, Math.max(0, n));
    const total = shots => shots.reduce((sum, shot) => sum + shot.points, 0);

    function pairSplits(a, b) {
        return a.shots.map((s, i) => Math.max(s.points, b.shots[i].points))
    }

    function announce(message) {
        byId('announcer').textContent = message
    }

    const isBoard = new URLSearchParams(location.search).get('board') === '1';
    let station = readRecord(), live = get(LIVE);

    function drawBoard() {
        if (station.date !== localDay()) {
            station = readRecord();
            live = get(LIVE)
        }
        byId('board-date').textContent = 'TODAY  /  ' + new Date().toLocaleDateString('en-GB', {
            month: 'short',
            day: 'numeric'
        }).toUpperCase();
        const holder = byId('live-flight'),
            active = live && live.date === station.date && Number.isFinite(live.time) && Date.now() - live.time < 18000 && live.state === 'flying';
        holder.replaceChildren();
        const label = document.createElement('div');
        label.className = 'board-eyebrow';
        const heading = document.createElement('h2'), desc = document.createElement('p');
        if (active) {
            label.textContent = 'ON COURSE  /  GATE ' + (live.gate + 1) + ' OF 5';
            heading.textContent = pilot(live.id);
            desc.textContent = GATES[live.gate]?.name + '  ·  ' + live.points + ' flight points';
        } else if (station.last) {
            label.textContent = 'LATEST FINISH';
            heading.textContent = pilot(station.last.id);
            desc.textContent = station.last.total + ' / 500 flight points';
        } else {
            label.textContent = 'FLIGHT LINE OPEN';
            heading.textContent = 'First flight';
            desc.textContent = 'Launch at the flight deck to open the leaderboard.';
        }
        holder.append(label, heading, desc);
        const ranking = byId('rank-list');
        ranking.replaceChildren();
        if (!station.leaders.length) {
            const row = document.createElement('li');
            row.textContent = 'Awaiting the opening flight';
            ranking.append(row)
        }
        station.leaders.forEach((entry, i) => {
            const row = document.createElement('li'), points = document.createElement('strong');
            row.append(String(i + 1).padStart(2, '0') + '  /  ' + pilot(entry.id));
            points.textContent = entry.total;
            row.append(points);
            ranking.append(row);
        });
        const record = byId('pair-record');
        record.replaceChildren();
        const title = document.createElement('h2'), line = document.createElement('p');
        title.textContent = 'Today’s best pair';
        const best = station.bestPair;
        line.textContent = best ? pilot(best.first) + ' + ' + pilot(best.second) + '  ·  ' + best.total + ' / 500 points' : 'Two consecutive flights set the first pair score.';
        record.append(title, line);
    }

    if (isBoard) {
        app.dataset.state = 'board';
        byId('cockpit').hidden = true;
        byId('board').hidden = false;
        byId('board-link').hidden = true;
        soundButton.hidden = true;
        window.addEventListener('storage', e => {
            if (e.key === RECORD) station = readRecord();
            if (e.key === LIVE) live = get(LIVE);
            drawBoard()
        });
        if (channel) channel.onmessage = e => {
            if (e.data?.record) station = e.data.record;
            if (e.data?.live) live = e.data.live;
            drawBoard()
        };
        drawBoard();
        setInterval(drawBoard, 3000);
        return;
    }
    const paint = window.FlightScenery(byId('scene'));
    const pips = GATES.map(() => {
        const i = document.createElement('i');
        byId('pips').append(i);
        return i
    });
    let mode = 'ready', gate = 0, previous = station.last, shots = [], flightId = station.count + 1;
    let started = 0, locked = 0, lastSpark = -1000, finished = 0, lastPulse = 0, displayTick = -1, lastPaint = -100,
        currentPosition = .2;
    let sound = false, audio;

    function tone(hz, duration, delay = 0) {
        if (!sound || !audio) return;
        try {
            const oscillator = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + delay;
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(hz, start);
            gain.gain.setValueAtTime(.0001, start);
            gain.gain.exponentialRampToValueAtTime(.075, start + .012);
            gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start(start);
            oscillator.stop(start + duration + .012);
        } catch {
        }
    }

    soundButton.addEventListener('click', () => {
        try {
            const Audio = window.AudioContext || Reflect.get(window, 'webkitAudioContext');
            if (!Audio) return;
            audio ||= new Audio();
            audio.resume().catch(() => {
            });
            sound = !sound;
            soundButton.setAttribute('aria-pressed', String(sound));
            soundButton.textContent = sound ? 'Sound on' : 'Sound off';
            tone(520, .12)
        } catch {
        }
    });

    function publish() {
        const data = {date: localDay(), time: Date.now(), state: mode, gate, id: flightId, points: total(shots)};
        put(LIVE, data);
        if (channel) channel.postMessage({live: data, record: station});
    }

    function state(next) {
        mode = next;
        app.dataset.state = next;
        byId('intro').hidden = next !== 'ready';
        byId('fly-caption').hidden = next === 'ready';
        byId('results').hidden = next !== 'result';
        byId('flight-telemetry').hidden = next === 'result';
    }

    function moveNeedle(pos) {
        currentPosition = pos;
        timing.dataset.position = pos.toFixed(4);
        needle.style.left = (pos * 100) + '%';
    }

    function setScore(n, pair) {
        byId('run-score').textContent = pad(n);
        byId('crew-score').textContent = pair == null ? '—' : pad(pair)
    }

    function progress() {
        return previous && shots.length ? shots.reduce((sum, shot, i) => sum + Math.max(shot.points, previous.shots[i].points), 0) : null;
    }

    function updateGate() {
        app.dataset.gate = String(gate + 1);
        const def = GATES[gate], mark = previous?.shots[gate]?.position;
        timing.dataset.target = String(def.target);
        byId('target').style.left = (def.target * 100) + '%';
        byId('ghost').hidden = mark == null;
        byId('ghost-key').hidden = mark == null;
        if (mark != null) byId('ghost').style.left = (mark * 100) + '%';
        byId('gate-tag').textContent = pilot(flightId).toUpperCase() + '   /   GATE 0' + (gate + 1);
        byId('gate-title').textContent = def.name;
        byId('scene-counter').textContent = 'ROUTE 01  /  GATE 0' + (gate + 1);
        byId('control-meta').textContent = '0' + (gate + 1) + ' / 05';
        pips.forEach((p, i) => p.className = i < gate ? 'lit' : i === gate ? 'here' : '');
        if (mode === 'flying') {
            byId('control-title').textContent = 'Ignition timing';
            actionLabel.textContent = 'Ignite gate';
        }
    }

    function ready() {
        const saved = readRecord();
        if (saved.date !== station.date || saved.count >= station.count) station = saved;
        previous = station.last;
        flightId = station.count + 1;
        gate = 0;
        shots = [];
        locked = 0;
        state('ready');
        updateGate();
        byId('scene-counter').textContent = 'ROUTE 01 / 05 GATES';
        byId('control-title').textContent = 'Flight controls';
        actionLabel.textContent = previous ? 'Launch next flight' : 'Launch flight';
        byId('instruction').textContent = previous ? 'Meet the mint target. The gold diamond marks the previous pilot’s ignition.' : 'Time your ignition as the white needle crosses the mint target.';
        byId('station').textContent = 'RELAY STATION  /  ' + pilot(flightId).toUpperCase();
        byId('results').replaceChildren();
        setScore(0, null);
        moveNeedle(.21);
        pips.forEach(p => p.className = '');
        publish();
    }

    function launch(now) {
        previous = station.last;
        flightId = station.count + 1;
        shots = [];
        gate = 0;
        started = now;
        locked = 0;
        lastSpark = -1000;
        displayTick = -1;
        state('flying');
        updateGate();
        setScore(0, null);
        moveNeedle(0);
        byId('last-hit').textContent = previous ? 'Chase the gold ghost of ' + pilot(previous.id) + '.' : 'Set the first ghost on this circuit.';
        byId('station').textContent = 'RELAY STATION  /  ' + pilot(flightId).toUpperCase();
        tone(330, .12);
        tone(520, .15, .11);
        announce('Flight started. Gate one.');
        publish();
    }

    function positionAt(now) {
        const phase = Math.max(0, now - started) / GATES[gate].sweep;
        return 1 - Math.abs(phase % 2 - 1);
    }

    function hit(now, automatic = false) {
        if (locked) return;
        const position = automatic ? null : positionAt(now),
            distance = position == null ? 1 : Math.abs(position - GATES[gate].target);
        const points = automatic ? 0 : Math.max(0, Math.round(100 * (1 - distance * 1.85)));
        shots.push({position, points});
        locked = now + TRANSIT;
        if (!automatic) {
            lastSpark = now;
            moveNeedle(position);
            tone(350 + points * 4, .13);
            if (points >= 90) tone(900, .13, .08)
        }
        const verdict = automatic ? 'Gate passed' : points >= 90 ? 'On target' : points >= 70 ? 'Close pass' : 'Ignition logged';
        const feedback = verdict + ' · +' + points;
        byId('last-hit').textContent = feedback;
        actionLabel.textContent = gate === 4 ? 'Finishing…' : 'Gate crossed';
        byId('instruction').textContent = feedback;
        announce(feedback);
        setScore(total(shots), progress());
        publish();
    }

    function results(flight, pair) {
        const box = byId('results');
        box.replaceChildren();
        const head = document.createElement('div');
        head.className = 'result-strip';
        const title = document.createElement('strong');
        title.textContent = pair ? 'Pair score ' + pair.total + ' / 500' : 'Ghost recorded';
        head.append(title);
        head.append(pair ? pilot(previous.id) + ' + ' + pilot(flight.id) : pilot(flight.id) + '  /  OPENING LEG');
        const desc = document.createElement('p');
        desc.className = 'result-desc';
        desc.textContent = pair ? 'The higher score at each gate makes your pair score. Pass the controls to send this flight’s ghost ahead.' : 'Pass the controls. The next pilot will see your ignition marks and build a pair score with you.';
        const grid = document.createElement('div');
        grid.className = 'splits';
        grid.setAttribute('role', 'table');
        grid.setAttribute('aria-label', 'Scores across the five gates');

        function row(label, values, cls = '') {
            [label, ...values].forEach((v, i) => {
                const cell = document.createElement('div');
                cell.className = cls + (i === 0 ? ' row-label' : '');
                cell.textContent = v;
                grid.append(cell)
            });
        }

        row('GATE', GATES.map((_, i) => '0' + (i + 1)), 'split-header');
        if (previous) row(pilot(previous.id), previous.shots.map(s => s.points));
        row(pilot(flight.id), flight.shots.map(s => s.points));
        if (pair) row('Pair best', pairSplits(previous, flight), 'pair-cell');
        box.append(head, desc, grid);
    }

    function finish(now) {
        if (shots.every(s => s.position === null)) {
            ready();
            return
        }
        const flight = {id: flightId, shots: shots.slice(), total: total(shots)};
        const pair = previous ? {
            first: previous.id,
            second: flight.id,
            total: pairSplits(previous, flight).reduce((a, b) => a + b, 0)
        } : null;
        const bestPair = pair && (!station.bestPair || pair.total > station.bestPair.total) ? pair : station.bestPair;
        const leaders = [...station.leaders, {
            id: flight.id,
            total: flight.total
        }].sort((a, b) => b.total - a.total || a.id - b.id).slice(0, 5);
        station = {date: localDay(), count: flightId, last: flight, leaders, bestPair};
        put(RECORD, station);
        state('result');
        locked = 0;
        finished = now;
        byId('gate-tag').textContent = pilot(flightId).toUpperCase() + '   /   FLIGHT COMPLETE';
        byId('gate-title').textContent = 'Relay complete';
        byId('last-hit').textContent = pair ? 'Five gates. Two pilots. One pair score.' : 'Your ghost is ready for the next pilot.';
        actionLabel.textContent = 'Pass the controls';
        byId('scene-counter').textContent = '05 / 05 GATES';
        pips.forEach(p => p.className = 'lit');
        setScore(flight.total, pair?.total);
        results(flight, pair);
        announce('Flight complete. ' + flight.total + ' points. Pass the controls.');
        tone(440, .14);
        tone(554, .14, .11);
        tone(660, .20, .22);
        publish();
    }

    function act() {
        const now = performance.now();
        if (mode === 'ready' || mode === 'result') launch(now); else if (mode === 'flying') hit(now);
    }

    byId('action').addEventListener('click', act);
    window.addEventListener('keydown', e => {
        if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.target.closest('input,textarea,select,button:not(#action),a,[contenteditable=true]')) return;
        e.preventDefault();
        if (!e.repeat) act();
    });
    let lastDayCheck = -1000;

    function tick(now) {
        if (now - lastDayCheck >= 1000) {
            lastDayCheck = now;
            if (station.date !== localDay()) ready();
        }
        if (mode === 'ready') {
            if (!reduced) moveNeedle((1 - Math.cos(now / 1400)) * .5);
        } else if (mode === 'flying') {
            if (locked && now >= locked) {
                if (gate === 4) finish(now);
                else {
                    gate++;
                    started = now;
                    locked = 0;
                    displayTick = -1;
                    updateGate();
                    publish()
                }
            }
            if (mode === 'flying' && !locked) {
                const elapsed = now - started;
                if (elapsed >= CLOCK) hit(now, true);
                else {
                    moveNeedle(positionAt(now));
                    const seconds = Math.ceil((CLOCK - elapsed) / 1000);
                    if (displayTick !== seconds) {
                        displayTick = seconds;
                        byId('instruction').textContent = 'Ignite on the mint target  ·  ' + seconds + 's to cross';
                    }
                }
            }
            if (now - lastPulse > 3500) {
                lastPulse = now;
                publish()
            }
        } else if (mode === 'result' && now - finished > HANDOFF) {
            ready()
        }
        if (now - lastPaint >= (reduced ? 90 : 25)) {
            paint(now, {gate, still: reduced, boost: reduced ? 0 : range(1 - (now - lastSpark) / 660)});
            lastPaint = now;
        }
        requestAnimationFrame(tick);
    }

    ready();
    requestAnimationFrame(tick);
})();
