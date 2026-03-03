/**
 * MathEngine Class - ESO Specialization
 * Handles mathematical evaluation for Constant, Linear, Affine, and Quadratic functions.
 */
class MathEngine {
    constructor() {
        // Evaluate simple y values
    }

    /**
     * Get expression string based on type and params
     */
    getFormula(type, params) {
        if (type === 'constant') {
            return `${params.k}`;
        } else if (type === 'linear') {
            let mStr = params.m === 1 ? '' : (params.m === -1 ? '-' : params.m);
            return `${mStr}x`;
        } else if (type === 'affine') {
            let mStr = params.m === 1 ? '' : (params.m === -1 ? '-' : params.m);
            let nStr = params.n === 0 ? '' : (params.n > 0 ? ` + ${params.n}` : ` - ${Math.abs(params.n)}`);
            if (mStr === '0') return `${params.n}`;
            return `${mStr}x${nStr}`;
        } else if (type === 'quadratic') {
            let aStr = params.a === 1 ? '' : (params.a === -1 ? '-' : params.a);
            let bStr = params.b === 0 ? '' : (params.b > 0 ? ` + ${params.b}x` : ` - ${Math.abs(params.b)}x`);
            if (params.b === 1) bStr = " + x";
            if (params.b === -1) bStr = " - x";
            let cStr = params.c === 0 ? '' : (params.c > 0 ? ` + ${params.c}` : ` - ${Math.abs(params.c)}`);
            if (params.a === 0) {
                // degenerates to affine
                let m = params.b; let mS = m === 1 ? '' : (m === -1 ? '-' : m);
                if (m === 0) return `${params.c}`;
                return `${mS}x${cStr}`;
            }
            return `${aStr}x²${bStr}${cStr}`;
        }
        return '0';
    }

    evaluate(type, params, x) {
        if (type === 'from_points') return this.evaluateFromPoints(params, x);
        if (type === 'constant') return params.k;
        if (type === 'linear') return params.m * x;
        if (type === 'affine') return params.m * x + params.n;
        if (type === 'quadratic') return params.a * x * x + params.b * x + params.c;
        return 0;
    }

    evaluateFromPoints(params, x) {
        if (!params.points || params.points.length === 0) return 0;
        if (params.points.length === 1) return params.points[0].y; // constant
        if (params.points.length === 2) {
            // linear interpolation
            const p1 = params.points[0]; const p2 = params.points[1];
            if (p2.x - p1.x === 0) return p1.y;
            const m = (p2.y - p1.y) / (p2.x - p1.x);
            return m * (x - p1.x) + p1.y;
        }
        // Quadratic interpolation for 3 or more (we just use first 3 for simplicity)
        const p1 = params.points[0], p2 = params.points[1], p3 = params.points[2];
        const denom = (p1.x - p2.x) * (p1.x - p3.x) * (p2.x - p3.x);
        if (denom === 0) return 0; // fallback if points have same x
        const a = (p3.x * (p2.y - p1.y) + p2.x * (p1.y - p3.y) + p1.x * (p3.y - p2.y)) / denom;
        const b = (p3.x * p3.x * (p1.y - p2.y) + p2.x * p2.x * (p3.y - p1.y) + p1.x * p1.x * (p2.y - p3.y)) / denom;
        const c = (p2.x * p3.x * (p2.x - p3.x) * p1.y + p3.x * p1.x * (p3.x - p1.x) * p2.y + p1.x * p2.x * (p1.x - p2.x) * p3.y) / denom;
        return a * x * x + b * x + c;
    }

    getPoints(type, params, rangeX, step = 0.1) {
        const points = [];
        for (let x = rangeX.min; x <= rangeX.max; x += step) {
            const y = this.evaluate(type, params, x);
            points.push({ x, y });
        }
        return points;
    }

    getCharacteristics(type, params) {
        const chars = [];

        if (type === 'from_points') {
            chars.push({ label: 'Origen', value: 'Calculada desde puntos' });
            return chars;
        }

        if (type === 'constant') {
            chars.push({ label: 'Pendiente (m)', value: '0' });
            chars.push({ label: 'Corte con el eje de la Y', value: `(0, ${params.k})` });
            chars.push({ label: 'Dominio', value: 'Todos los Reales (ℝ)' });
            chars.push({ label: 'Corte con el eje X', value: params.k === 0 ? 'Infinitos (todo el eje X)' : 'No tiene' });
        }
        else if (type === 'linear') {
            chars.push({ label: 'Pendiente (m)', value: params.m });
            chars.push({ label: 'Corte con el eje de la Y', value: '(0, 0)' });
            chars.push({ label: 'Crecimiento', value: params.m > 0 ? 'Creciente' : (params.m < 0 ? 'Decreciente' : 'Constante') });
        }
        else if (type === 'affine') {
            chars.push({ label: 'Pendiente (m)', value: params.m });
            chars.push({ label: 'Corte con el eje de la Y', value: `(0, ${params.n})` });
            chars.push({ label: 'Crecimiento', value: params.m > 0 ? 'Creciente' : (params.m < 0 ? 'Decreciente' : 'Constante') });
            if (params.m !== 0) {
                const root = -params.n / params.m;
                chars.push({ label: 'Corte con eje X', value: `(${root.toFixed(2)}, 0)` });
            } else {
                chars.push({ label: 'Corte con eje X', value: params.n === 0 ? 'Infinitos' : 'No tiene' });
            }
        }
        else if (type === 'quadratic') {
            if (params.a === 0) {
                chars.push({ label: 'Tipo Real', value: 'Recta (a=0)' });
                return chars;
            }
            const vx = -params.b / (2 * params.a);
            const vy = this.evaluate('quadratic', params, vx);
            chars.push({ label: 'Vértice', value: `(${vx.toFixed(2)}, ${vy.toFixed(2)})` });
            chars.push({ label: 'Eje de Simetría', value: `x = ${vx.toFixed(2)}` });
            chars.push({ label: 'Forma', value: params.a > 0 ? 'Cóncava hacia arriba (U)' : 'Cóncava hacia abajo (∩)' });
            chars.push({ label: 'Corte con el eje de la Y', value: `(0, ${params.c})` });

            // Raíces
            const disc = params.b * params.b - 4 * params.a * params.c;
            if (disc > 0) {
                const x1 = (-params.b + Math.sqrt(disc)) / (2 * params.a);
                const x2 = (-params.b - Math.sqrt(disc)) / (2 * params.a);
                chars.push({ label: 'Cortes Eje X', value: `(${x1.toFixed(2)}, 0) y (${x2.toFixed(2)}, 0)` });
            } else if (Math.abs(disc) < 0.0001) {
                const x1 = -params.b / (2 * params.a);
                chars.push({ label: 'Corte Eje X', value: `(${x1.toFixed(2)}, 0) (doble)` });
            } else {
                chars.push({ label: 'Cortes Eje X', value: 'No tiene (raíces imaginarias)' });
            }
        }
        return chars;
    }
}
