// =========================
// INITIAL DATA AND SETTINGS
// =========================

const $ = id => document.getElementById(id);

const years = Object.keys(HISTORY.years).sort();

let year = years.at(-1);
let D = HISTORY.years[year];
let all = D.ids.map((_, i) => i);
let names = D.names;
let V = D.values;


// =========================
// ROSEWOOD CLUSTER COLORS
// =========================

const colors = [
    '#518b83',
    '#937ba9',
    '#dfad60',
    '#c86475',
    '#7599b7',
    '#a8b76c',
    '#b37149'
];

const features = [
    'GDP per person',
    'Life expectancy',
    'Infant mortality',
    'Internet use',
    'Unemployment'
];

const codes = [
    'NY.GDP.PCAP.PP.KD',
    'SP.DYN.LE00.IN',
    'SP.DYN.IMRT.IN',
    'IT.NET.USER.ZS',
    'SL.UEM.TOTL.ZS'
];

const money = x =>
    'Intl$ ' + Math.round(x).toLocaleString('en-US');

const fmt = (i, j) =>
    j === 0
        ? money(V[i][j])
        : V[i][j].toFixed(1) +
          ['', ' yrs', ' / 1k', '%', '%'][j];

const dot = i =>
    `<i class="dot" style="background:${colors[i]}"></i>`;

let selected = D.ids.indexOf('POL');
let view = 'map';
let key = '01234';
let k = 5;
let yaw = 0.32;
let pitch = -0.12;


// =========================
// DATA SOURCES
// =========================

$('sources').innerHTML = codes.map((c, j) =>
    `<a href="https://data.worldbank.org/indicator/${c}">
        ${features[j]} ↗
    </a>`
).join(' &nbsp; · &nbsp; ');

document.querySelector('header a').onclick = () => {
    $('methods').open = true;
    stopTimer();
};


// =========================
// NAVIGATION
// =========================

function tab(id) {
    stopTimer();

    document.querySelectorAll('section').forEach(s => {
        s.hidden = s.id !== id;
    });

    document.querySelectorAll('[data-tab]').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === id);
    });
}

document.querySelectorAll('[data-tab]').forEach(b => {
    b.onclick = () => tab(b.dataset.tab);
});

document.querySelectorAll('[data-view]').forEach(b => {
    b.onclick = () => {
        view = b.dataset.view;
        render();
    };
});

$('k').onchange = e => {
    k = +e.target.value;
    render();
};

function select(i) {
    selected = i;
    render();
}

$('place').onchange = e => {
    select(+e.target.value);
};

$('reset').onclick = () => {
    key = '01234';
    k = 5;
    view = 'map';
    render();
};

$('gdp').onclick = () => {
    key = key.includes('0')
        ? key.slice(1)
        : '0' + key;

    render();
};


// =========================
// NEAREST NEIGHBORS
// =========================

function neighbors(features) {

    const dist = i =>
        [...features].reduce(
            (sum, j) =>
                sum + (D.z[selected][j] - D.z[i][j]) ** 2,
            0
        );

    return all
        .filter(i => i !== selected)
        .sort((a, b) => dist(a) - dist(b));
}


// =========================
// MAP INITIALIZATION
// =========================

const svg = d3.select('#plot');

const proj = d3.geoEqualEarth()
    .fitExtent(
        [[5, 5], [855, 433]],
        { type: 'Sphere' }
    );

const path = d3.geoPath(proj);

const land = LAND.filter(
    f => f.name !== 'Antarctica'
);

let positions = [];

function positionsForYear() {

    return all.map(i => {

        const code = D.ids[i];

        const f = land.find(r => r.id === code);

        return f
            ? path.centroid(f)
            : proj(HISTORY.points[code]);
    });
}


// =========================
// HOVER TOOLTIP
// =========================

function hover(e, i, labels) {

    const t = $('tip');

    t.textContent =
        names[i] +
        ' · Group ' +
        (labels[i] + 1) +
        ' · ' +
        fmt(i, 1);

    t.hidden = false;

    t.style.left = Math.min(
        innerWidth - t.offsetWidth - 8,
        e.clientX + 12
    ) + 'px';

    t.style.top = Math.min(
        innerHeight - t.offsetHeight - 8,
        e.clientY + 10
    ) + 'px';
}

function bind(nodes, labels) {

    nodes
        .on('pointermove', (e, i) => {
            hover(e, i, labels);
        })
        .on('pointerleave', () => {
            $('tip').hidden = true;
        })
        .on('click', (e, i) => {
            if (i >= 0) {
                select(i);
            }
        });
}


// =========================
// WORLD MAP
// =========================

function drawMap(labels, twin) {

    svg.on('.drag', null)
        .style('touch-action', 'pan-y');

    if (svg.select('.world').empty()) {

        svg.selectAll('*').remove();

        svg.append('path')
            .attr('d', path(d3.geoGraticule10()))
            .attr('stroke', '#d9dde6')
            .attr('fill', 'none')
            .attr('stroke-width', 0.55);

        const world = svg.append('g')
            .attr('class', 'world');

        for (const f of land) {

            const i = D.ids.indexOf(f.id);

            world.append('path')
                .datum(i)
                .attr('d', path(f))
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 0.7);
        }

        for (const code of D.ids.filter(
            id => !land.some(f => f.id === id)
        )) {

            const i = D.ids.indexOf(code);

            world.append('circle')
                .datum(i)
                .attr('cx', positions[i][0])
                .attr('cy', positions[i][1])
                .attr('r', 2.7)
                .attr('stroke', '#ffffff');
        }
    }

    const shapes = svg
        .select('.world')
        .selectAll('path,circle')
        .attr(
            'fill',
            i => i < 0
                ? '#e1e3eb'
                : colors[labels[i]]
        );

    bind(
        shapes.filter(i => i >= 0),
        labels
    );

    svg.selectAll('.pointer').remove();

    const g = svg.append('g')
        .attr('class', 'pointer')
        .attr('pointer-events', 'none');

    const [x, y] = positions[selected];
    const [u, v] = positions[twin];

    const curveHeight = Math.max(
        5,
        Math.min(y, v) - Math.abs(x - u) * 0.35
    );

    g.append('path')
        .attr(
            'd',
            `M${x},${y} Q${(x + u) / 2},${curveHeight} ${u},${v}`
        )
        .attr('stroke', 'var(--ink)')
        .attr('stroke-width', 1.6)
        .attr('stroke-dasharray', '4 3')
        .attr('fill', 'none');

    for (const i of [selected, twin]) {

        const [a, b] = positions[i];

        g.append('circle')
            .attr('cx', a)
            .attr('cy', b)
            .attr('r', i === selected ? 6 : 4)
            .attr('fill', '#241e37')
            .attr('stroke', 'white')
            .attr('stroke-width', 2);
    }

    const xx = Math.min(
        825,
        Math.max(35, x)
    );

    const yy = y < 50
        ? y + 36
        : y - 37;

    g.append('rect')
        .attr('x', xx - 24)
        .attr('y', yy - 14)
        .attr('width', 48)
        .attr('height', 24)
        .attr('rx', 6)
        .attr('fill', 'var(--ink)');

    g.append('text')
        .attr('x', xx)
        .attr('y', yy + 3)
        .attr('text-anchor', 'middle')
        .attr('font-size', 13)
        .attr('fill', 'white')
        .attr('font-weight', 700)
        .text(D.ids[selected]);
}


// =========================
// PCA AND UMAP VISUALIZATION
// =========================

function drawCloud(model, labels, twin) {

    svg.selectAll('*').remove();

    const coords = model[view];

    const center = [0, 1, 2].map(
        j => d3.mean(coords, r => r[j])
    );

    const pts = coords.map(r =>
        r.map((v, j) => v - center[j])
    );

    const scale = 195 / d3.max(
        pts,
        p => Math.hypot(...p)
    );

    const nodes = svg
        .selectAll('circle')
        .data(all)
        .join('circle')
        .attr('fill', i => colors[labels[i]])
        .attr(
            'stroke',
            i => [selected, twin].includes(i)
                ? 'var(--ink)'
                : '#ffffff'
        )
        .attr(
            'stroke-width',
            i => [selected, twin].includes(i)
                ? 3
                : 1
        );

    bind(nodes, labels);

    const text = svg.append('g')
        .selectAll('text')
        .data([selected, twin])
        .join('text')
        .attr('fill', 'var(--ink)')
        .attr('paint-order', 'stroke')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 4)
        .attr('pointer-events', 'none')
        .text(i => D.ids[i]);

    function rotate() {

        const loc = pts.map(([x, y, z]) => {

            const a =
                x * Math.cos(yaw) -
                z * Math.sin(yaw);

            const b =
                z * Math.cos(yaw) +
                x * Math.sin(yaw);

            return [
                430 + a * scale,

                219 + scale * (
                    y * Math.cos(pitch) -
                    b * Math.sin(pitch)
                ),

                b * Math.cos(pitch) +
                y * Math.sin(pitch)
            ];
        });

        nodes
            .attr('cx', i => loc[i][0])
            .attr('cy', i => loc[i][1])
            .attr(
                'r',
                i => [selected, twin].includes(i)
                    ? 9
                    : 5 + loc[i][2] * scale / 95
            )
            .sort(
                (a, b) => loc[a][2] - loc[b][2]
            );

        text
            .attr('x', i => loc[i][0] + 12)
            .attr(
                'y',
                i => loc[i][1] +
                    (i === selected ? -10 : 20)
            );
    }

    svg.call(
        d3.drag()
            .clickDistance(3)
            .on('drag', e => {
                yaw += e.dx * 0.012;
                pitch += e.dy * 0.012;
                rotate();
            })
    );

    rotate();
}


// =========================
// MAIN DASHBOARD RENDER
// =========================

function render() {

    $('tip').hidden = true;

    const model = D.models[key];

    const [labels, sil] = model[k];

    const near = neighbors(key);

    const t = near[0];

    const has = key.includes('0');

    $('place').value = selected;
    $('k').value = k;

    const alt = has
        ? key.slice(1)
        : '0' + key;

    const can = alt.length >= 3;

    $('gdp').disabled = !can;

    $('gdp').textContent = has
        ? 'Remove GDP  −'
        : 'Bring GDP back  +';

    $('summary').textContent =
        `Explore ${all.length} economies by ${key.length} indicators. ` +
        (has
            ? 'Remove GDP to see which relationships change.'
            : 'GDP is excluded from the calculations.');


    // Indicator checkboxes

    $('checks').innerHTML = features.map((f, j) => {

        const checked = key.includes(String(j));

        const disabled = checked && key.length === 3;

        return `
            <label>
                <input
                    type="checkbox"
                    value="${j}"
                    ${checked ? 'checked' : ''}
                    ${disabled ? 'disabled' : ''}
                >
                ${f}
            </label>
        `;

    }).join('');

    $('checks').onchange = () => {

        key = [
            ...$('checks').querySelectorAll(':checked')
        ]
            .map(c => c.value)
            .join('');

        render();
    };


    // GDP comparison insight

    if (can) {

        const other = D.models[alt][k][0];

        const flips = all.filter(
            i => labels[i] !== other[i]
        );

        const newTwin = neighbors(alt)[0];

        $('changed').textContent =
            `${flips.length} of ${all.length} change group ` +
            `${has ? 'without' : 'with'} GDP. ` +
            `${names[selected]}’s closest match ` +
            (
                newTwin === t
                    ? `stays ${names[t]}`
                    : `would shift from ${names[t]} to ${names[newTwin]}`
            ) +
            '.';

    } else {

        $('changed').textContent =
            'Enable a fourth indicator to compare this configuration without GDP.';
    }


    // Country profile and side-by-side values

    const nextClosest = near
        .slice(1, 3)
        .map(i => `
            <button data-id="${i}">
                ${names[i]}
            </button>
        `)
        .join('');

    const metricRows = [...key].map(j => {

        const values = [selected, t].map(i => {

            const value = fmt(i, +j)
                .replace('Intl$ ', '')
                .replace(' / 1k', '');

            return `<b>${value}</b>`;

        }).join('');

        return `
            <span>${features[j]}</span>
            ${values}
        `;

    }).join('');

    const units = [
        key.includes('0')
            ? 'GDP in 2021 international dollars'
            : '',

        key.includes('2')
            ? 'Infant deaths per 1,000 live births'
            : ''
    ]
        .filter(Boolean)
        .join(' · ');

    $('profile').innerHTML = `

        <div class="peer">

            <span>
                ${dot(labels[selected])}
                Group ${labels[selected] + 1}
            </span>

            <span>
                ${D.ids[selected]} · ${year}
            </span>

        </div>

        <hr>

        <small>CLOSEST MATCH</small>

        <div class="twin">
            ${names[t]}
        </div>

        <div class="peer">

            Next closest

            ${nextClosest}

        </div>

        <hr>

        <div class="peer">

            <b>Side by side</b>

            <button id="swap">
                Switch
            </button>

        </div>

        <div class="metrics">

            <span>Indicator</span>

            <strong>${D.ids[selected]}</strong>

            <strong>${D.ids[t]}</strong>

            ${metricRows}

        </div>

        <div class="units">
            ${units}
        </div>
    `;

    $('swap').onclick = () => select(t);

    document.querySelectorAll('[data-id]').forEach(b => {
        b.onclick = () => select(+b.dataset.id);
    });


    // Cluster legend

    $('legend').innerHTML = Array.from(
        { length: k },
        (_, j) => `
            <span>
                ${dot(j)}
                Group ${j + 1} ·
                ${labels.filter(i => i === j).length}
            </span>
        `
    ).join('') + (
        view === 'map'
            ? '<span style="color:#635f73">Gray · no data</span>'
            : ''
    );


    // Model quality

    $('sil').textContent =
        'Silhouette  ' + sil.toFixed(3);


    // Visualization instructions

    $('guide').textContent =
        view === 'map'
            ? 'Select a country · Markers show your selection and its nearest match'
            : view === 'pca'
                ? `Drag to rotate · ${model.variance}% of variance retained`
                : 'Drag to rotate · Local neighborhoods';

    document.querySelectorAll('[data-view]').forEach(b => {

        b.classList.toggle(
            'active',
            b.dataset.view === view
        );

    });

    if (view === 'map') {

        drawMap(labels, t);

    } else {

        drawCloud(model, labels, t);
    }
}


// =========================
// INCOME PEERS
// =========================

const pairs = [];

const gap = ([i, j]) =>
    Math.abs(V[i][1] - V[j][1]);

function resetPairs() {

    pairs.length = 0;

    for (const i of all) {

        for (let j = 0; j < i; j++) {

            const higherGDP = Math.max(
                V[i][0],
                V[j][0]
            );

            const lowerGDP = Math.min(
                V[i][0],
                V[j][0]
            );

            if (higherGDP / lowerGDP <= 1.05) {
                pairs.push([i, j]);
            }
        }
    }

    pairs.sort(
        (a, b) => gap(b) - gap(a)
    );

    $('peers').replaceChildren();

    pairs.forEach(([i, j], n) => {

        $('peers').add(
            new Option(
                names[i] + ' / ' + names[j],
                n
            )
        );

    });

    $('peers').onchange();
}


// =========================
// COMPARISON TABLES
// =========================

function table(pair, blind = false) {

    const units = [
        'International $ (2021 PPP)',
        'Years',
        'Deaths per 1,000 live births',
        '% of population',
        '% of labor force'
    ];

    const number = (i, j) => {

        if (j === 0) {

            return Math.round(
                V[i][j]
            ).toLocaleString('en-US');
        }

        return V[i][j].toFixed(1) +
            (j >= 3 ? '%' : '');
    };

    const heading = pair.map((i, n) => {

        const title = blind
            ? 'Profile ' + 'AB'[n]
            : names[i];

        return `
            <th scope="col">
                ${title}
            </th>
        `;

    }).join('');

    const rows = features.map((f, j) => {

        if (blind && j === 0) {
            return '';
        }

        const cells = pair.map(i => `
            <td>
                ${number(i, j)}
            </td>
        `).join('');

        return `
            <tr>

                <th scope="row">

                    ${f}

                    <span class="unit">
                        ${units[j]}
                    </span>

                </th>

                ${cells}

            </tr>
        `;

    }).join('');

    return `
        <table>

            <thead>

                <tr>

                    <th scope="col">
                        Indicator
                    </th>

                    ${heading}

                </tr>

            </thead>

            <tbody>

                ${rows}

            </tbody>

        </table>
    `;
}

$('peers').onchange = () => {

    const pair = pairs[+$('peers').value];

    if (!pair) {

        $('compare').innerHTML =
            '<p>No qualifying pairs for this year.</p>';

        return;
    }

    $('compare').innerHTML = `
        ${table(pair)}

        <p>
            Life expectancy differs by
            ${gap(pair).toFixed(1)} years.
        </p>
    `;
};


// =========================
// BLIND COMPARISON GAME
// =========================

let rounds = 0;
let wins = 0;

function play() {

    const pair = d3.shuffle([...all]).slice(0, 2);

    $('choices').innerHTML = `

        ${table(pair, true)}

        <div class="row">

            <button class="primary" id="a">
                Choose A
            </button>

            <button class="primary" id="b">
                Choose B
            </button>

        </div>
    `;

    $('reveal').innerHTML = '';

    function choose(n) {

        const i = pair[n];

        rounds++;

        wins += Number(
            V[i][0] > V[pair[1 - n]][0]
        );

        $('choices').innerHTML = table(pair);

        $('reveal').innerHTML = `

            <p>
                You chose ${names[i]}.

                The higher-GDP profile was your pick in
                ${wins} of ${rounds} rounds this session.
            </p>

            <button id="again">
                Another pair →
            </button>
        `;

        $('again').onclick = play;
    }

    $('a').onclick = () => choose(0);

    $('b').onclick = () => choose(1);
}


// =========================
// HISTORICAL TIMELINE
// =========================

let timer = null;

const slider = $('slider');

slider.max = years.length - 1;

$('first').textContent = years[0];

$('last').textContent = years.at(-1);

$('fresh').textContent =
    'Data checked ' +
    HISTORY.updated +
    ' UTC  ·  Latest year ' +
    years.at(-1);

$('releases').textContent =
    'World Bank source release dates: ' +
    features.map(
        (f, j) =>
            `${f} (${HISTORY.sources[codes[j]]})`
    ).join(', ') +
    '.';

function stopTimer() {

    clearInterval(timer);

    timer = null;

    $('animate').textContent = 'Play';
}

function switchYear(n) {

    const old = D.ids[selected];

    const oldName = names[selected];

    year = years[n];

    D = HISTORY.years[year];

    names = D.names;

    V = D.values;

    all = D.ids.map((_, i) => i);

    const missing = !D.ids.includes(old);

    selected = missing
        ? Math.max(0, D.ids.indexOf('POL'))
        : D.ids.indexOf(old);

    if (missing) {
        stopTimer();
    }

    $('notice').textContent = missing
        ? `${oldName} has incomplete data for ${year}. Showing ${names[selected]}.`
        : '';

    slider.value = n;

    slider.setAttribute(
        'aria-valuetext',
        year
    );

    $('now').textContent = year;

    $('latest').disabled = n === years.length - 1;

    $('count').textContent = all.length;

    document.querySelectorAll('.year').forEach(el => {
        el.textContent = year;
    });

    $('place').replaceChildren();

    for (const i of all) {

        $('place').add(
            new Option(names[i], i)
        );
    }

    positions = positionsForYear();

    svg.selectAll('*').remove();

    resetPairs();

    play();

    render();
}

slider.oninput = () => {

    stopTimer();

    switchYear(+slider.value);
};

$('latest').onclick = () => {

    stopTimer();

    switchYear(years.length - 1);
};

$('animate').onclick = () => {

    if (timer) {

        stopTimer();

        return;
    }

    if (+slider.value === years.length - 1) {

        switchYear(0);

        if ($('notice').textContent) {
            return;
        }
    }

    $('animate').textContent = 'Pause';

    timer = setInterval(() => {

        switchYear(+slider.value + 1);

        if (+slider.value === years.length - 1) {
            stopTimer();
        }

    }, 1350);
};


// =========================
// START APPLICATION
// =========================

tab('atlas');

switchYear(years.length - 1);
