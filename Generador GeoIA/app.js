/**
 * App Controller para Educación Secundaria (ESO)
 * Manages UI, Canvas Rendering, and specific Math Function Types
 */
class App {
    constructor() {
        this.canvas = document.getElementById('math-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.engine = new MathEngine();

        // View settings
        this.scale = 40; // pixels per unit
        this.offsetX = 0;
        this.offsetY = 0;

        // State
        this.type = 'affine';
        this.params = { m: 2, n: 1, a: 1, b: 0, c: 0, k: 3 };
        this.userPoints = []; // {x, y}

        this.isDragging = false;
        this.lastMousePos = { x: 0, y: 0 };
        this.mouseX = 0;
        this.mouseY = 0;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());

        this.setupEventListeners();
        this.updateUIForType();
        this.draw();

        // Sidebar toggle
        const sidebar = document.getElementById('sidebar');
        const reOpenBtn = document.getElementById('reopen-sidebar');

        document.getElementById('toggle-sidebar').addEventListener('click', () => {
            sidebar.classList.add('collapsed');
            reOpenBtn.style.display = 'flex';
            setTimeout(() => this.resize(), 350);
        });

        reOpenBtn.addEventListener('click', () => {
            sidebar.classList.remove('collapsed');
            reOpenBtn.style.display = 'none';
            setTimeout(() => this.resize(), 350);
        });

        if (window.lucide) lucide.createIcons();
    }

    resize() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        this.draw();
    }

    setupEventListeners() {
        // Function Type Change
        document.getElementById('function-type').addEventListener('change', (e) => {
            this.type = e.target.value;
            this.updateUIForType();
            this.draw();
        });

        // Points Table
        document.getElementById('add-point-btn').addEventListener('click', () => {
            this.userPoints.push({ x: 0, y: 0 });
            this.renderPointsTable();
            this.draw();
        });

        // Generate function from points
        document.getElementById('generate-from-points-btn').addEventListener('click', () => {
            if (this.userPoints.length === 0) return alert('Añade al menos un punto.');
            document.getElementById('function-type').value = 'from_points';
            this.type = 'from_points';
            this.params.points = [...this.userPoints];
            this.updateUIForType();
            this.draw();
        });

        // Zoom & Reset
        document.getElementById('zoom-in').addEventListener('click', () => { this.scale *= 1.2; this.draw(); });
        document.getElementById('zoom-out').addEventListener('click', () => { this.scale /= 1.2; this.draw(); });
        document.getElementById('reset-view').addEventListener('click', () => {
            this.scale = 40;
            this.offsetX = 0;
            this.offsetY = 0;
            this.draw();
        });

        // Mouse Interactions
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMousePos = { x: e.clientX, y: e.clientY };
            document.getElementById('graph-tooltip').classList.add('hidden');
        });

        window.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        window.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const rawX = e.clientX - rect.left;
            const rawY = e.clientY - rect.top;

            this.mouseX = (rawX - this.canvas.width / 2 - this.offsetX) / this.scale;
            this.mouseY = -(rawY - this.canvas.height / 2 - this.offsetY) / this.scale;

            if (this.isDragging) {
                this.offsetX += e.clientX - this.lastMousePos.x;
                this.offsetY += e.clientY - this.lastMousePos.y;
                this.lastMousePos = { x: e.clientX, y: e.clientY };
                this.draw();
            } else {
                // Determine if mouse is hovering over the curve
                const tooltip = document.getElementById('graph-tooltip');
                const funcY = this.engine.evaluate(this.type, this.params, this.mouseX);

                // check distance in pixels
                const distYpx = Math.abs(funcY - this.mouseY) * this.scale;

                if (distYpx < 10) {
                    tooltip.innerHTML = `Punto de Gráfica:<br>X = ${this.mouseX.toFixed(2)}<br>Y = ${funcY.toFixed(2)}`;
                    tooltip.style.left = (e.clientX + 15) + 'px';
                    tooltip.style.top = (e.clientY - 25) + 'px';
                    tooltip.classList.remove('hidden');
                } else {
                    tooltip.classList.add('hidden');
                }
            }
        });

        // AI Explainer logic
        document.getElementById('help-btn').addEventListener('click', () => {
            this.showAIExplainer();
        });
        document.getElementById('close-ai').addEventListener('click', () => {
            document.getElementById('ai-explainer').classList.add('hidden');
        });
    }

    updateUIForType() {
        const container = document.getElementById('sliders-container');
        container.innerHTML = '';

        const createSlider = (id, label, min, max, val) => {
            const div = document.createElement('div');
            div.className = 'slider-item';
            div.innerHTML = `
                <div class="slider-header">
                    <label>${label}</label>
                    <input type="number" class="param-input" id="input-${id}" value="${val}">
                </div>
                <input type="range" class="param-slider" id="slider-${id}" min="${min}" max="${max}" step="0.1" value="${val}">
            `;
            container.appendChild(div);

            const slider = document.getElementById(`slider-${id}`);
            const input = document.getElementById(`input-${id}`);

            const sync = (value) => {
                let v = parseFloat(value);
                if (isNaN(v)) v = 0;
                this.params[id] = v;
                slider.value = v;
                input.value = v;
                // Keep points array logic safe
                if (this.type === 'from_points') this.params.points = [...this.userPoints];
                this.updateAnalysis();
                this.draw();
            };

            slider.addEventListener('input', (e) => sync(e.target.value));
            input.addEventListener('change', (e) => sync(e.target.value));
        };

        if (this.type === 'from_points') {
            container.innerHTML = '<p style="font-size: 0.85rem; color: var(--text-dim)">Función generada matemáticamente interpolando los puntos de la tabla.</p>';
        } else if (this.type === 'constant') {
            createSlider('k', 'Valor Constante (k)', -10, 10, this.params.k);
        } else if (this.type === 'linear') {
            createSlider('m', 'Pendiente (m)', -10, 10, this.params.m);
        } else if (this.type === 'affine') {
            createSlider('m', 'Pendiente (m)', -10, 10, this.params.m);
            createSlider('n', 'Ordenada en el origen (n)', -10, 10, this.params.n);
        } else if (this.type === 'quadratic') {
            createSlider('a', 'Coef. Cuadrático (a)', -5, 5, this.params.a);
            createSlider('b', 'Coef. Lineal (b)', -10, 10, this.params.b);
            createSlider('c', 'Término Indep. (c)', -10, 10, this.params.c);
        }

        this.updateAnalysis();
        this.renderPointsTable();
    }

    updateAnalysis() {
        // Update formula text
        let formulaArr = [];
        if (this.type === 'constant') {
            document.getElementById('current-formula').innerText = this.params.k;
        } else if (this.type === 'linear') {
            document.getElementById('current-formula').innerText = `${this.params.m}x`;
        } else if (this.type === 'affine') {
            document.getElementById('current-formula').innerText = `${this.params.m}x ${this.params.n >= 0 ? '+' : ''} ${this.params.n}`;
        } else if (this.type === 'quadratic') {
            document.getElementById('current-formula').innerText = `${this.params.a}x² ${this.params.b >= 0 ? '+' : ''} ${this.params.b}x ${this.params.c >= 0 ? '+' : ''} ${this.params.c}`;
        }

        const chars = this.engine.getCharacteristics(this.type, this.params);
        const list = document.getElementById('characteristics-list');
        list.innerHTML = chars.map(c => `
            <li><span class="label">${c.label}</span> <span class="val">${c.value}</span></li>
        `).join('');
    }

    renderPointsTable() {
        const tbody = document.getElementById('points-table-body');
        tbody.innerHTML = '';
        this.userPoints.forEach((p, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input type="number" step="0.1" value="${p.x}" class="point-input pt-x" data-idx="${idx}"></td>
                <td><input type="number" step="0.1" value="${p.y}" class="point-input pt-y" data-idx="${idx}"></td>
                <td><button class="remove-row-btn" data-idx="${idx}"><i data-lucide="x-circle"></i></button></td>
            `;
            tbody.appendChild(tr);
        });

        if (window.lucide) lucide.createIcons();

        document.querySelectorAll('.pt-x').forEach(el => {
            el.addEventListener('change', (e) => {
                this.userPoints[e.target.dataset.idx].x = parseFloat(e.target.value) || 0;
                this.draw();
            });
        });
        document.querySelectorAll('.pt-y').forEach(el => {
            el.addEventListener('change', (e) => {
                this.userPoints[e.target.dataset.idx].y = parseFloat(e.target.value) || 0;
                this.draw();
            });
        });
        document.querySelectorAll('.remove-row-btn').forEach(el => {
            el.addEventListener('click', (e) => {
                let current = e.target;
                while (!current.dataset.idx) current = current.parentElement;
                this.userPoints.splice(current.dataset.idx, 1);
                this.renderPointsTable();
                this.draw();
            });
        });
    }

    showAIExplainer() {
        const explainer = document.getElementById('ai-explainer');
        const content = document.getElementById('ai-content');
        explainer.classList.remove('hidden');

        let text = "";
        if (this.type === 'constant') {
            text = "Una <b>Función Constante</b> tiene la forma <b>y = k</b>. No cambia; su pendiente es 0. Piénsalo como una tarifa plana o un abono de transporte. Corta el eje de la Y siempre en la altura de <b>k</b>, y nunca tiene discontinuidades (es un trazo recto que no se interrumpe).";
        } else if (this.type === 'linear') {
            text = "Una <b>Función Lineal</b> tiene la forma <b>y = m · x</b> e indica una proporción directa. Por ejemplo: si compras entradas a 5€, pagarás <b>y = 5x</b>. Su pendiente es <b>m</b>, que indica qué tan rápido sube (si m > 0) o baja (si m < 0). ¡Siempre pasa por el Origen (0,0) y por tanto ahí es donde corta el eje Y!";
        } else if (this.type === 'affine') {
            text = "La <b>Función Afín</b> (<b>y = m · x + n</b>) es una recta desplazada que no pasa por (0,0). La Letra <b>n</b> (<b>Ordenada en el origen</b>) te indica exactamente dónde corta el Eje de las Y, es decir, su valor inicial. Un ejemplo clásico: el coste de un taxi (n = bajada de bandera, m = coste que sube por km).";
        } else if (this.type === 'quadratic') {
            text = "Una <b>Parábola</b> (<b>y = ax² + bx + c</b>) es una curva que asciende y desciende. El valor <b>c</b> marca el corte con el eje Y. El punto máximo o inferior se llama <b>Vértice</b>. Todas estas funciones son polinómicas y <b>continuas</b>: no tienen discontinuidades o roturas porque puedes dibujarlas sin levantar el lápiz.";
        } else if (this.type === 'from_points') {
            text = "<b>Generando una Función desde Puntos:</b> Aquí no eliges tú el tipo, sino que la inteligencia del programa infiere una función polinómica que intenta pasar justamente por los valores de (X, Y) que le has dado. Fíjate cómo los valores de la recta o parábola encajan como un puzzle mágico con los puntitos introducidos.";
        }

        content.innerHTML = `<p style="line-height: 1.5; font-size: 0.9rem;">${text}</p><p style="margin-top:10px; font-size: 0.8rem; color: var(--accent-primary);">💡 Truco: Observa cómo el punto de corte en eje Y coincide siempre con el valor aislado (k, n o c).</p>`;
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const centerX = this.canvas.width / 2 + this.offsetX;
        const centerY = this.canvas.height / 2 + this.offsetY;

        this.drawGrid(centerX, centerY);
        this.drawAxes(centerX, centerY);

        this.drawFunction(centerX, centerY);
        this.drawUserPoints(centerX, centerY);
    }

    drawGrid(cx, cy) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;

        const step = this.scale;

        let startX = (cx % step) - step;
        if (startX > 0) startX -= step;
        for (let x = startX; x < this.canvas.width + step; x += step) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        let startY = (cy % step) - step;
        if (startY > 0) startY -= step;
        for (let y = startY; y < this.canvas.height + step; y += step) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawAxes(cx, cy) {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.font = '12px Outfit';
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';

        // X Axis
        this.ctx.beginPath();
        this.ctx.moveTo(0, cy);
        this.ctx.lineTo(this.canvas.width, cy);
        this.ctx.stroke();

        // Y Axis
        this.ctx.beginPath();
        this.ctx.moveTo(cx, 0);
        this.ctx.lineTo(cx, this.canvas.height);
        this.ctx.stroke();

        // Labels
        const step = this.scale;
        const minVal = Math.floor(-cx / step);
        const maxVal = Math.ceil((this.canvas.width - cx) / step);
        const yMinVal = Math.floor((cy - this.canvas.height) / step);
        const yMaxVal = Math.ceil(cy / step);

        const labelStep = Math.max(1, Math.floor(50 / step));

        for (let i = minVal; i <= maxVal; i++) {
            if (i === 0 || i % labelStep !== 0) continue;
            this.ctx.fillText(i, cx + i * step - 5, cy + 18);
        }

        for (let i = yMinVal; i <= yMaxVal; i++) {
            if (i === 0 || i % labelStep !== 0) continue;
            this.ctx.fillText(-i, cx - 25, cy + i * step + 5);
        }
    }

    drawFunction(cx, cy) {
        const rangeMin = (-cx) / this.scale - 2;
        const rangeMax = (this.canvas.width - cx) / this.scale + 2;
        const points = this.engine.getPoints(this.type, this.params, { min: rangeMin, max: rangeMax }, 0.1);

        if (points.length < 2) return;

        // Draw the curve
        this.ctx.strokeStyle = 'var(--neon-cyan, #ffaa00)';
        this.ctx.lineWidth = 4;
        this.ctx.shadowBlur = 12;
        this.ctx.shadowColor = '#ffaa00'; // Gold

        this.ctx.beginPath();
        let isDrawing = false;

        points.forEach(p => {
            const screenX = cx + p.x * this.scale;
            const screenY = cy - p.y * this.scale;

            if (!isDrawing) {
                this.ctx.beginPath();
                this.ctx.moveTo(screenX, screenY);
                isDrawing = true;
            } else {
                this.ctx.lineTo(screenX, screenY);
            }
        });
        if (isDrawing) this.ctx.stroke();

        this.ctx.shadowBlur = 0; // Reset shadow
    }

    drawUserPoints(cx, cy) {
        this.userPoints.forEach(p => {
            const screenX = cx + p.x * this.scale;
            const screenY = cy - p.y * this.scale;

            this.ctx.fillStyle = '#ff3333'; // Red
            this.ctx.beginPath();
            this.ctx.arc(screenX, screenY, 6, 0, Math.PI * 2);
            this.ctx.fill();

            // Outline for point
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // Evaluate how close it is to the function
            const expectedY = this.engine.evaluate(this.type, this.params, p.x);
            if (Math.abs(expectedY - p.y) < 0.1) {
                this.ctx.fillStyle = '#39ff14'; // green text if it's on the line
                this.ctx.fillText(`✓ (${p.x}, ${p.y})`, screenX + 10, screenY - 10);
            } else {
                this.ctx.fillStyle = '#fff';
                this.ctx.fillText(`(${p.x}, ${p.y})`, screenX + 10, screenY - 10);
            }
        });
    }
}

// Start app
window.onload = () => {
    window.app = new App();
};
