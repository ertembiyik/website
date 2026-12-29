/** OKLab (to find flowers by colour) and the Display P3 colour a tone draws with. */
type Tone = [number, number, number, number, number, number];
type Cell = { char: string; col: number; row: number; tone: number };
type Spot = { col: number; row: number };
/** Where the pointer or finger is in the painting (`col`) and across the whole width (`x`), and how fast it moves
 * sideways (columns a second). */
type Hand = Spot & { x: number; speed: number };
type Plant = {
  cells: Array<Cell>;
  /** Top row of the plant, and the lowest row of its flower head. */
  crown: number;
  head: number;
  centre: number;
  /** Occupied columns per row at rest, for where the hand meets the plant. */
  extent: Map<number, [number, number]>;
  omega: number;
  /** Rows of stem from the ground up to the head. */
  length: number;
  /** The head's sideways offset (columns) and speed. Next to it the stem weighs nothing, so its shape follows. */
  y: number;
  v: number;
  /** The loads bending the stem, from the head and from the hand at height `at`: they give its shape. */
  load: number;
  push: number;
  at: number;
  /** The height the hand meets the plant at, and where there it meets it, easing toward the hand so pointer events
   * arriving in steps, or a landing finger, don't jump it. */
  grabbed: number;
  held: number;
  touching: boolean;
  /** Side the hand pushes from (1: from the left), 0 when untouched. */
  side: number;
  slipping: boolean;
  /** Per row: what's left of the stem's quick whip home after the hand lets go, and its speed. */
  whip: Float32Array;
  whipSpeed: Float32Array;
  whipping: boolean;
};
/** A bee flies across the whole width, not in the painting, so each is its own: `target` is a plant and `shift` the
 * repeat of the painting it stands in. */
type Bee = { col: number; row: number; vc: number; vr: number; target: number; shift: number; until: number; phase: number; trail: Array<Spot>; dropped: number };
/** A butterfly drifts between flowers on bobbing wingbeats, lands on a head and rests there opening and closing its
 * wings; `flap` is its wingbeat phase and `wing` its colour. Like a bee it flies across the whole width. */
type Butterfly = {
  col: number;
  row: number;
  vc: number;
  vr: number;
  target: number;
  shift: number;
  until: number;
  phase: number;
  flap: number;
  /** It flaps in bursts until `burst`, then glides with its wings held open until `glide`. */
  burst: number;
  glide: number;
  landed: boolean;
  wing: number;
};

const swayPeriodRangeS = [1.15, 1.5];
const bounce = 0.35;
const waveSpeedColsPerS = 55;
const waveDamping = 1.6;
const waveSettle = 6;
const handRadiusCols = 1.4;
const gripTimeS = 0.015;
/** The hand is a soft spring: a touched point gives firmness / (1 + firmness) of the way to it, against the stem. */
const firmness = 2;
const dragTimeS = 0.05;
const brushSlowColsPerS = 80;
const brushFastColsPerS = 250;
/** A swipe flicks a head no faster than this share of the speed it swings through rest at from full bend. */
const brushFlick = 0.7;
const whipRateRadPerS = 38;
const whipDampingRatio = 0.85;
const maxBendCols = 5;
const gustCycleS = 8;
const gustRunS = 3;
const overhangRows = 0.35;
const glowBlurPx = 3;
const glowStrength = 0.32;
/** Floats per instance: column, row, glyph, r, g, b, plant (-1 foliage, -2 placed freely), give, backed, alpha. */
const stride = 10;
const idleFps = 24;
const wingColoursP3 = [[0.46, 0.77, 1], [0.95, 0.97, 1], [1, 0.89, 0.43], [0.79, 0.63, 1]] as const;
const wingFrames = [
  [["\\", "/"], ["/", "\\"]],
  [["|", "|"], ["|", "|"]],
  [["'", "'"], [".", "."]],
] as const;
const restAfterMs = 8000;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, size: number) => ((value % size) + size) % size;
const rowCentre = (row: number) => row - 0.5;
const yieldToInput = () =>
  new Promise((resolve) => {
    setTimeout(resolve);
  });
// SOURCE: Euler–Bernoulli deflection at height `s` of a cantilever rooted at the ground, under a unit load at height `c`.
const flex = (s: number, c: number) => (s <= c ? (s * s * (3 * c - s)) / 6 : (c * c * (3 * s - c)) / 6);

const vertexSource = `#version 300 es
  layout(location = 0) in vec2 a_cell;
  layout(location = 1) in float a_glyph;
  layout(location = 2) in vec3 a_color;
  layout(location = 3) in float a_plant;
  layout(location = 4) in float a_give;
  layout(location = 5) in float a_backed;
  layout(location = 6) in float a_alpha;
  uniform sampler2D u_state;
  uniform vec2 u_cell;
  uniform vec2 u_slot;
  uniform vec2 u_lead;
  uniform float u_slotColumns;
  uniform vec2 u_atlasSize;
  uniform vec2 u_view;
  uniform float u_origin;
  out vec2 v_texel;
  out vec2 v_inCell;
  out vec3 v_color;
  out float v_alpha;
  flat out float v_backed;
  const vec2 corners[6] = vec2[6](vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0));
  void main() {
    vec2 corner = corners[gl_VertexID];
    float offset = 0.0;
    float drop = 0.0;
    if (a_plant >= 0.0) {
      offset = texelFetch(u_state, ivec2(int(a_plant), 1 + int(a_cell.y)), 0).r;
      // The head dips on its arc as one piece, by how far the top of the stem leans.
      float base = texelFetch(u_state, ivec2(int(a_plant), 1 + int(max(a_cell.y, a_give))), 0).r;
      drop = base * base * 0.015;
    } else if (a_plant > -1.5) {
      offset = texelFetch(u_state, ivec2(int(a_cell.x), 0), 0).r * a_give;
    }
    vec2 cell = vec2(u_origin + (a_cell.x + offset) * u_cell.x, (a_cell.y + drop) * u_cell.y);
    vec2 slot = floor(cell - u_lead + 0.5);
    gl_Position = vec4((slot + corner * u_slot) / u_view * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    vec2 atlasSlot = vec2(mod(a_glyph, u_slotColumns), floor(a_glyph / u_slotColumns)) * u_slot;
    v_texel = (atlasSlot + corner * u_slot) / u_atlasSize;
    v_inCell = (corner * u_slot - u_lead) / u_cell;
    v_color = a_color;
    v_alpha = a_alpha;
    v_backed = a_backed;
  }`;

const fragmentSource = `#version 300 es
  precision mediump float;
  uniform sampler2D u_atlas;
  uniform vec3 u_background;
  uniform float u_glow;
  uniform vec2 u_fade;
  in vec2 v_texel;
  in vec2 v_inCell;
  in vec3 v_color;
  in float v_alpha;
  flat in float v_backed;
  out vec4 colour;
  void main() {
    float coverage = texture(u_atlas, v_texel).a * v_alpha;
    bool inside = all(greaterThanEqual(v_inCell, vec2(0.0))) && all(lessThanEqual(v_inCell, vec2(1.0)));
    // Fade out toward the window edges here, so the page needs no CSS mask layer.
    float fade = clamp(min(gl_FragCoord.x, u_fade.x - gl_FragCoord.x) / u_fade.y, 0.0, 1.0);
    if (u_glow == 0.0 && v_backed > 0.5 && inside) {
      colour = vec4(mix(u_background, v_color, coverage), 1.0) * fade;
      return;
    }
    if (coverage < 0.004) discard;
    float strength = u_glow > 0.0 ? u_glow : 1.0;
    colour = vec4(v_color * coverage * strength, coverage * strength) * fade;
  }`;

const area = ([r0 = 0, c0 = 0, r1 = 0, c1 = 0]: Array<number>) => Math.max(0, r1 - r0 + 1) * Math.max(0, c1 - c0 + 1);

export async function bindGarland(isCurrent: () => boolean) {
  const host = document.body.querySelector<HTMLElement>("[data-garland]");
  const box = host?.querySelector<HTMLElement>(".garland-art");
  const pre = box?.querySelector("pre");
  if (!host || !box || !pre || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tones: unknown = JSON.parse(host.dataset.tones ?? "[]");
  if (!Array.isArray(tones) || !tones.every((tone: unknown): tone is Tone =>
    Array.isArray(tone) && tone.length === 6 && tone.every(Number.isFinite)
  )) return;

  const read: Array<Cell> = [];
  let row = 0;
  let col = 0;
  let cols = 0;
  for (const node of pre.childNodes) {
    const tone = node instanceof HTMLElement ? Number(node.className.slice(1)) : -1;
    const text = node.textContent ?? "";
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === "\n") {
        row += 1;
        col = 0;
        continue;
      }
      if (tone >= 0 && char !== " ") read.push({ char, col, row, tone });
      col += 1;
      cols = Math.max(cols, col);
    }
  }
  const rows = row + 1;
  const ground = rows - 1;

  const green = tones.map(([, a, b]) => a < -0.03 && b > -0.02);
  const sameFlower = new Uint8Array(tones.length * tones.length);
  tones.forEach(([l1, a1, b1], x) =>
    tones.forEach(([l2, a2, b2], y) => {
      const turn = Math.abs(Math.atan2(b1, a1) - Math.atan2(b2, a2));
      const near =
        Math.hypot(a1, b1) < 0.025 || Math.hypot(a2, b2) < 0.025 ? Math.abs(l1 - l2) < 0.35 : Math.min(turn, 2 * Math.PI - turn) < 0.6;
      sameFlower[x * tones.length + y] = near ? 1 : 0;
    }),
  );
  const grid = new Map<number, number>();
  for (const cell of read) if (!green[cell.tone]) grid.set(cell.row * cols + cell.col, cell.tone);
  const patchOf = new Map<number, number>();
  const sizes: Array<number> = [];
  const bounds: Array<Array<number>> = [];
  for (const [start, tone] of grid) {
    if (patchOf.has(start)) continue;
    const id = sizes.length;
    const queue = [start];
    const extent = [Infinity, Infinity, -Infinity, -Infinity];
    patchOf.set(start, id);
    let size = 0;
    while (queue.length) {
      const cell = queue.pop()!;
      const r = Math.floor(cell / cols);
      const c = cell % cols;
      size += 1;
      extent[0] = Math.min(extent[0], r);
      extent[1] = Math.min(extent[1], c);
      extent[2] = Math.max(extent[2], r);
      extent[3] = Math.max(extent[3], c);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const next = (r + dr) * cols + c + dc;
          const other = grid.get(next);
          if (other === undefined || patchOf.has(next) || c + dc < 0 || c + dc >= cols || !sameFlower[tone * tones.length + other]) continue;
          patchOf.set(next, id);
          queue.push(next);
        }
      }
    }
    sizes.push(size);
    bounds.push(extent);
  }
  const parent = sizes.map((_, id) => id);
  const rootOf = (id: number): number => (parent[id] === id ? id : (parent[id] = rootOf(parent[id])));
  sizes.forEach((size, id) => {
    const inner = bounds[id];
    const outer = sizes.findIndex((other, j) => {
      if (j === id || other <= size) return false;
      const b = bounds[j];
      return area([Math.max(inner[0], b[0]), Math.max(inner[1], b[1]), Math.min(inner[2], b[2]), Math.min(inner[3], b[3])]) >= area(inner) * 0.7;
    });
    if (outer >= 0) parent[id] = outer;
  });
  const total = sizes.map(() => 0);
  sizes.forEach((size, id) => (total[rootOf(id)] += size));
  const flowerOf = new Int32Array(rows * cols).fill(-1);
  for (const [cell, id] of patchOf) if (total[rootOf(id)] >= 8) flowerOf[cell] = rootOf(id);
  const flowerAt = (cell: number) => flowerOf[cell];

  const indexOf = new Map<number, number>();
  const columnFlower = Array.from({ length: cols }, (_, c) => {
    const counts = new Map<number, number>();
    for (let r = 0; r < rows; r++) {
      const id = flowerAt(r * cols + c);
      if (id >= 0) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return [...counts].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1;
  });
  const owners = read.map((cell) => {
    const id = flowerAt(cell.row * cols + cell.col);
    const flower = id >= 0 ? id : columnFlower[cell.col];
    if (flower < 0) return -1;
    return indexOf.get(flower) ?? indexOf.set(flower, indexOf.size).get(flower)!;
  });
  const cellIndex = new Map(read.map((cell, i) => [cell.row * cols + cell.col, i]));
  read.forEach((cell, i) => {
    if (flowerAt(cell.row * cols + cell.col) >= 0) return;
    const petal = (step: number) => {
      for (let d = 1; d <= 2; d++) {
        const col = cell.col + step * d;
        const flower = col >= 0 && col < cols ? flowerAt(cell.row * cols + col) : -1;
        if (flower >= 0) return { flower, tone: read[cellIndex.get(cell.row * cols + col)!].tone };
      }
      return undefined;
    };
    const left = petal(-1);
    const right = petal(1);
    if (!left || !right || left.flower !== right.flower) return;
    owners[i] = indexOf.get(left.flower)!;
    cell.tone = left.tone;
  });
  const foliage = read.filter((_, i) => owners[i] === -1);
  const plantCells: Array<Array<Cell>> = Array.from({ length: indexOf.size }, () => []);
  read.forEach((cell, i) => plantCells[owners[i]]?.push(cell));
  const plants: Array<Plant> = plantCells.map((cells) => {
    const petals = cells.filter((cell) => flowerAt(cell.row * cols + cell.col) >= 0);
    const crown = Math.min(...cells.map((cell) => cell.row));
    const head = petals.length ? Math.max(...petals.map((cell) => cell.row)) : crown;
    const centre = cells.reduce((sum, cell) => sum + cell.col, 0) / cells.length;
    const extent = new Map<number, [number, number]>();
    for (const cell of cells) {
      const [l, r] = extent.get(cell.row) ?? [cell.col, cell.col];
      extent.set(cell.row, [Math.min(l, cell.col), Math.max(r, cell.col)]);
    }
    return {
      cells,
      crown,
      head,
      centre,
      extent,
      omega: (2 * Math.PI) / (swayPeriodRangeS[0] + (swayPeriodRangeS[1] - swayPeriodRangeS[0]) * (0.5 + 0.5 * Math.sin(centre * 0.04))),
      length: Math.max(2, ground - head),
      y: 0,
      v: 0,
      load: 0,
      push: 0,
      at: 0,
      grabbed: 0,
      held: 0,
      touching: false,
      side: 0,
      slipping: false,
      whip: new Float32Array(rows),
      whipSpeed: new Float32Array(rows),
      whipping: false,
    };
  });
  // INVARIANT: instances draw in order with no depth test over the opaque cells behind heads, so bigger flowers go first.
  const backToFront = [...plants].sort((a, b) => b.cells.length - a.cells.length);
  const bend = (plant: Plant, s: number) => {
    const { length, load, push, at } = plant;
    return s < length ? load * flex(s, length) + push * flex(s, at) : plant.y;
  };
  const offsetAt = (plant: Plant, r: number) => bend(plant, ground - r) + plant.whip[r];
  const outline = (plant: Plant, at: number): [number, number] | undefined => {
    const r = Math.floor(at);
    const f = at - r;
    const a = plant.extent.get(r);
    const b = plant.extent.get(r + 1);
    if (a && b) return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    return f < 0.5 ? a : b;
  };
  const foliageTop = Math.min(ground, ...foliage.map((cell) => cell.row));
  const foliageGive = (at: number) => 0.7 * Math.pow(clamp((ground - at) / Math.max(3, ground - foliageTop), 0, 1), 1.5);

  const glyphs = [...new Set([...read.map((cell) => cell.char), "8", "/", "\\", ".", "-", "|", "'", "i"])];
  const glyphIndex = new Map(glyphs.map((char, i) => [char, i]));
  const instance = (out: Float32Array, at: number, cell: Cell, plant: number, give: number, backed: boolean) => {
    const [, , , r = 1, g = 1, b = 1] = tones[cell.tone] ?? [];
    out.set([cell.col, cell.row, glyphIndex.get(cell.char) ?? 0, r, g, b, plant, give, backed ? 1 : 0, 1], at * stride);
  };
  const instances = new Float32Array(read.length * stride);
  let count = 0;
  for (const cell of foliage) instance(instances, count++, cell, -1, foliageGive(cell.row), false);
  for (const plant of backToFront) {
    const index = plants.indexOf(plant);
    for (const cell of plant.cells) instance(instances, count++, cell, index, plant.head, cell.row <= plant.head);
  }
  const colsPerBee = 90;
  const maxBees = 12;
  const colsPerButterfly = 160;
  const maxButterflies = 6;
  const glyphsPerBee = 7;
  const glyphsPerButterfly = 6;
  const beeSlots = maxBees * glyphsPerBee + maxButterflies * glyphsPerButterfly;
  const beeData = new Float32Array(beeSlots * stride);
  const stateWidth = Math.max(cols, plants.length);
  const stems = new Float32Array(plants.length * rows);

  await yieldToInput();
  if (!isCurrent()) return;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  if ("drawingBufferColorSpace" in gl) gl.drawingBufferColorSpace = "display-p3";
  canvas.className = "garland-canvas";
  // INVARIANT: the canvas draws its first frame in the task that inserts it, or the static art gives way to an empty one.
  host.append(canvas);

  type Graphics = {
    program: WebGLProgram;
    art: WebGLVertexArrayObject;
    bees: WebGLVertexArrayObject;
    beeBuffer: WebGLBuffer;
    stateTexture: WebGLTexture;
    atlas: WebGLTexture;
    glow: WebGLTexture;
    uniforms: Record<string, WebGLUniformLocation | null>;
  };
  let graphics: Graphics | undefined;
  let metrics = { advance: 0, line: 0, ratio: 1, size: 0, slot: [0, 0], lead: [0, 0], atlas: [0, 0], slotColumns: 8 };

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    // oxlint-disable-next-line no-console -- surfaces a shader compile error that would otherwise fail silently
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const vertexArray = (buffer: WebGLBuffer) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const layout: Array<[number, number, number]> = [[0, 2, 0], [1, 1, 2], [2, 3, 3], [3, 1, 6], [4, 1, 7], [5, 1, 8], [6, 1, 9]];
    for (const [location, size, offset] of layout) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.bindVertexArray(null);
    return vao;
  };
  const texture = () => {
    const handle = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return handle;
  };

  const setup = () => {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      // oxlint-disable-next-line no-console -- surfaces a shader link error that would otherwise fail silently
      console.error(gl.getProgramInfoLog(program));
      return;
    }
    const artBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, artBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, instances, gl.STATIC_DRAW);
    const beeBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, beeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, beeData.byteLength, gl.DYNAMIC_DRAW);
    const stateTexture = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, stateWidth, rows + 1, 0, gl.RED, gl.FLOAT, new Float32Array(stateWidth * (rows + 1)));
    const uniforms = Object.fromEntries(
      ["u_state", "u_atlas", "u_cell", "u_slot", "u_lead", "u_slotColumns", "u_atlasSize", "u_view", "u_origin", "u_background", "u_glow", "u_fade"].map((name) => [
        name,
        gl.getUniformLocation(program, name),
      ]),
    );
    graphics = { program, art: vertexArray(artBuffer), bees: vertexArray(beeBuffer), beeBuffer, stateTexture, atlas: texture(), glow: texture(), uniforms };
    metrics.size = 0;
    measure();
  };

  const rasterise = (size: number, ratio: number, family: string) => {
    if (!graphics) return;
    const probe = document.createElement("canvas").getContext("2d")!;
    const font = `700 ${size * ratio}px ${family}`;
    probe.font = font;
    const metricsText = probe.measureText("M");
    const advance = metricsText.width;
    const line = size * 0.975 * ratio;
    const margin = Math.ceil(glowBlurPx * 3 * ratio);
    const slot = [Math.ceil(advance) + margin * 2, Math.ceil(line * (1 + overhangRows * 2)) + margin * 2];
    const lead = [margin, margin + Math.round(line * overhangRows)];
    const slotColumns = 8;
    const atlas = [slot[0] * slotColumns, slot[1] * Math.ceil(glyphs.length / slotColumns)];
    const sharp = document.createElement("canvas");
    sharp.width = atlas[0]!;
    sharp.height = atlas[1]!;
    const ctx = sharp.getContext("2d")!;
    ctx.font = font;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    const baseline = (line - metricsText.fontBoundingBoxAscent - metricsText.fontBoundingBoxDescent) / 2 + metricsText.fontBoundingBoxAscent;
    glyphs.forEach((char, i) => {
      const x = (i % slotColumns) * slot[0] + lead[0];
      const y = Math.floor(i / slotColumns) * slot[1] + lead[1] + baseline;
      ctx.fillText(char, x, y);
    });
    const soft = document.createElement("canvas");
    soft.width = atlas[0]!;
    soft.height = atlas[1]!;
    const softCtx = soft.getContext("2d")!;
    softCtx.filter = `blur(${glowBlurPx * ratio}px)`;
    softCtx.drawImage(sharp, 0, 0);
    for (const [handle, source] of [[graphics.atlas, sharp], [graphics.glow, soft]] as const) {
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
    metrics = { advance: advance / ratio, line: line / ratio, ratio, size, slot, lead, atlas, slotColumns };
  };

  const measure = () => {
    const style = getComputedStyle(pre);
    const size = Number.parseFloat(style.fontSize);
    const ratio = devicePixelRatio || 1;
    if (size !== metrics.size || ratio !== metrics.ratio) rasterise(size, ratio, style.fontFamily);
    const width = host.clientWidth;
    const height = rows * metrics.line;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.cssText = `left:0;top:${box.offsetTop}px;width:${width}px;height:${height}px`;
  };

  const field = new Float32Array(cols);
  const fieldVelocity = new Float32Array(cols);
  const wind = (at: number, t: number) => {
    // INVARIANT: whole waves per repeat of the art, or the breeze breaks at the seam where the painting tiles.
    const phase = (at / cols) * 2 * Math.PI;
    const sway = 0.4 * Math.sin(t * 0.8 + phase * 3) + 0.2 * Math.sin(t * 1.9 + phase * 7 + 1.3);
    const run = (t % gustCycleS) / gustRunS;
    if (run > 1) return sway;
    const distance = wrap(at - run * cols + cols / 2, cols) - cols / 2;
    return sway + 1.4 * Math.sin(Math.PI * run) * Math.exp(-((distance / 18) ** 2));
  };
  let lively = 1;
  const breeze = new Float32Array(cols);
  const fieldAt = (at: number) => {
    const i = Math.floor(at);
    const t = at - i;
    return field[wrap(i, cols)] * (1 - t) + field[wrap(i + 1, cols)] * t;
  };
  const kick = (at: number, speed: (offset: number) => number, reach = 7) => {
    for (let i = Math.floor(at - reach); i < at + reach; i++) {
      const falloff = 1 - Math.abs(i - at) / reach;
      if (falloff > 0) fieldVelocity[wrap(i, cols)] += speed(i - at) * falloff * falloff;
    }
  };

  let hand: Hand | undefined;
  let view = { origin: 0, first: 0, last: cols };

  const visibleFlowers = () =>
    plants.flatMap((plant, target) => {
      const spots = [];
      for (let k = Math.floor(view.first / cols); k <= Math.floor(view.last / cols); k++) {
        const at = plant.centre + k * cols;
        if (at > view.first + 6 && at < view.last - 6) spots.push({ target, shift: k * cols });
      }
      return spots;
    });
  const bees: Array<Bee> = [];
  const butterflies: Array<Butterfly> = [];
  const pick = (flier?: Bee | Butterfly, away = 0, tall = false) => {
    const taken = (spot: { target: number; shift: number }) =>
      [...bees, ...butterflies].some((other) => other !== flier && other.target === spot.target && other.shift === spot.shift);
    const choices = visibleFlowers().filter((spot) => !tall || plants[spot.target].crown <= 14);
    const free = choices.filter((spot) => !taken(spot) && !(flier && spot.target === flier.target && spot.shift === flier.shift));
    const far = flier ? free.filter((spot) => Math.abs(plants[spot.target].centre + spot.shift - flier.col) >= away) : free;
    const pool = far.length ? far : free.length ? free : choices;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const wingFor = () => {
    const unused = wingColoursP3.map((_, i) => i).filter((i) => !butterflies.some((other) => other.wing === i));
    const pool = unused.length ? unused : wingColoursP3.map((_, i) => i);
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const flock = () => {
    const width = view.last - view.first;
    const wanted = clamp(Math.round(width / colsPerButterfly), 1, maxButterflies);
    butterflies.length = Math.min(butterflies.length, wanted);
    while (butterflies.length < wanted) {
      const spot = pick(undefined, 0, true);
      if (!spot) break;
      const plant = plants[spot.target];
      butterflies.push({
        col: plant.centre + spot.shift + (Math.random() - 0.5) * 20,
        row: plant.crown - 3 - Math.random() * 3,
        vc: 0,
        vr: 0,
        ...spot,
        until: performance.now() / 1000 + 2 + Math.random() * 5,
        phase: Math.random() * 10,
        flap: Math.random() * 6,
        burst: 0,
        glide: 0,
        landed: false,
        wing: wingFor(),
      });
    }
    const count = clamp(Math.round(width / colsPerBee), 1, maxBees);
    bees.length = Math.min(bees.length, count);
    while (bees.length < count) {
      const spot = pick();
      if (!spot) break;
      const plant = plants[spot.target];
      bees.push({
        col: plant.centre + spot.shift + (Math.random() - 0.5) * 12,
        row: plant.crown - 1 - Math.random() * 3,
        vc: 0,
        vr: 0,
        ...spot,
        until: performance.now() / 1000 + Math.random() * 4,
        phase: Math.random() * 10,
        trail: [],
        dropped: 0,
      });
    }
  };
  const fly = (t: number, h: number) => {
    for (const bee of bees) {
      const inView = bee.target < plants.length && plants[bee.target].centre + bee.shift > view.first && plants[bee.target].centre + bee.shift < view.last;
      if ((t > bee.until && lively > 0.5) || !inView) {
        Object.assign(bee, pick(bee) ?? {});
        bee.until = t + 2.5 + Math.random() * 3.5;
      }
      const plant = plants[bee.target];
      const aimCol = plant.centre + bee.shift + plant.y + Math.cos(t * 1.3 + bee.phase) * 3.2 * lively;
      const aimRow = plant.crown - 0.6 - (0.6 - Math.sin(t * 1.9 + bee.phase) * 1.4) * lively;
      let ac = (aimCol - bee.col) * 5 - bee.vc * 2.4 + Math.sin(t * 7.3 + bee.phase * 3) * 7 * lively;
      let ar = (aimRow - bee.row) * 5 - bee.vr * 2.4 + Math.cos(t * 6.1 + bee.phase) * 4 * lively;
      if (hand) {
        const dc = bee.col - hand.x;
        const dr = (bee.row - hand.row) * 1.6;
        const distance = Math.hypot(dc, dr) || 1;
        if (distance < 10) {
          ac += (dc / distance) * (10 - distance) * 30;
          ar += (dr / distance) * (10 - distance) * 14;
        }
      }
      bee.vc = clamp(bee.vc + ac * h, -30, 30);
      bee.vr = clamp(bee.vr + ar * h, -15, 15);
      bee.col += bee.vc * h;
      bee.row = clamp(bee.row + bee.vr * h, 0.5, ground - 2);
      if (t - bee.dropped > 0.09) {
        if (lively > 0.3) bee.trail.unshift({ col: bee.col, row: bee.row });
        bee.trail.length = Math.min(bee.trail.length, lively > 0.3 ? 4 : Math.max(0, bee.trail.length - 1));
        bee.dropped = t;
      }
    }
  };

  const flutter = (t: number, h: number) => {
    for (const butterfly of butterflies) {
      const inView = butterfly.target < plants.length && plants[butterfly.target].centre + butterfly.shift > view.first && plants[butterfly.target].centre + butterfly.shift < view.last;
      let flee = 0;
      let dc = 0;
      let dr = 0;
      if (hand) {
        dc = butterfly.col - hand.x;
        dr = (butterfly.row - hand.row) * 1.6;
        flee = Math.max(0, 12 - Math.hypot(dc, dr));
      }
      if (!inView || (butterfly.landed && (flee > 0 || (t > butterfly.until && lively > 0.5)))) {
        butterfly.landed = false;
        Object.assign(butterfly, pick(butterfly, 30, true) ?? {});
        butterfly.until = t + 4 + Math.random() * 5;
      }
      const plant = plants[butterfly.target];
      const headCol = plant.centre + butterfly.shift + plant.y;
      const headRow = plant.crown - 1.5;
      if (butterfly.landed) {
        const follow = 1 - Math.exp(-h * 12);
        butterfly.col += (headCol - butterfly.col) * follow;
        butterfly.row += (headRow - butterfly.row) * follow;
        butterfly.vc = butterfly.vr = 0;
        butterfly.flap += h * 2 * Math.PI * 0.45 * lively;
        continue;
      }
      const gliding = t < butterfly.glide && flee === 0;
      if (!gliding) {
        butterfly.flap += h * 2 * Math.PI * 5;
        if (t > butterfly.burst && Math.cos(butterfly.flap) > 0.97 && flee === 0) {
          butterfly.flap = 0;
          butterfly.glide = t + 0.25 + Math.random() * 0.45;
          butterfly.burst = butterfly.glide + 0.5 + Math.random() * 0.9;
        }
      }
      const landing = (t > butterfly.until || lively < 0.4) && flee === 0;
      const weave = landing ? 0 : Math.sin(t * 0.6 + butterfly.phase) * 7 + Math.sin(t * 1.7 + butterfly.phase * 2) * 3;
      const aimCol = headCol + weave;
      const aimRow = landing ? headRow : headRow - 3 - (1 + Math.sin(t * 0.8 + butterfly.phase)) * 2.5;
      let ac = (aimCol - butterfly.col) * 2 - butterfly.vc * 1.8 + Math.sin(t * 3.1 + butterfly.phase) * 4;
      let ar = (aimRow - butterfly.row) * 2.5 - butterfly.vr * 2.2 + (gliding ? 7 : 0);
      if (flee) {
        const distance = Math.hypot(dc, dr) || 1;
        ac += (dc / distance) * flee * 18;
        ar += (dr / distance) * flee * 8 - flee * 10;
      }
      butterfly.vc = clamp(butterfly.vc + ac * h, -14, 14);
      butterfly.vr = clamp(butterfly.vr + ar * h, -10, 10);
      butterfly.col += butterfly.vc * h;
      butterfly.row = clamp(butterfly.row + butterfly.vr * h, 1, ground - 2);
      if (landing && Math.abs(headCol - butterfly.col) < 1 && Math.abs(headRow - butterfly.row) < 0.6) {
        butterfly.landed = true;
        butterfly.until = t + 3 + Math.random() * 6;
      }
    }
  };

  const placeFliers = (t: number) => {
    beeData.fill(0);
    let slot = 0;
    const put = (char: string, at: Spot, [r, g, b]: [number, number, number], alpha: number) => {
      beeData.set([at.col, at.row, glyphIndex.get(char) ?? 0, r, g, b, -2, 0, 0, alpha], slot++ * stride);
    };
    for (const bee of bees) {
      bee.trail.forEach((spot, i) => put(".", spot, [1, 0.85, 0.4], 0.45 - i * 0.1));
      const up = Math.floor(t * 16 + bee.phase) % 2 === 0;
      const left = lively < 0.15 ? "-" : up ? "\\" : "/";
      const right = lively < 0.15 ? "-" : up ? "/" : "\\";
      put(left, { col: bee.col - 1, row: bee.row }, [0.92, 0.95, 1], 0.85);
      put(right, { col: bee.col + 1, row: bee.row }, [0.92, 0.95, 1], 0.85);
      put("8", bee, [1, 0.8, 0.25], 1);
    }
    for (const butterfly of butterflies) {
      const open = (1 + Math.cos(butterfly.flap)) / 2;
      const wings = wingFrames[lively < 0.15 || open > 0.66 ? 0 : open > 0.33 ? 1 : 2];
      const row = butterfly.row + (butterfly.landed || t < butterfly.glide ? 0 : Math.sin(butterfly.flap) * 0.3);
      const colour = [...wingColoursP3[butterfly.wing]] as [number, number, number];
      wings.forEach(([left, right], line) => {
        if (left) put(left, { col: butterfly.col - 1, row: row + line }, colour, line ? 0.85 : 1);
        if (right) put(right, { col: butterfly.col + 1, row: row + line }, colour, line ? 0.85 : 1);
      });
      put("i", { col: butterfly.col, row }, [0.86, 0.8, 0.7], 0.95);
      put("'", { col: butterfly.col, row: row + 1 }, [0.86, 0.8, 0.7], 0.8);
    }
    return slot;
  };

  const draw = (t: number) => {
    if (!graphics) return;
    const { program, art, bees: beeArray, beeBuffer, stateTexture, atlas, glow, uniforms } = graphics;
    const { advance, ratio, slot, lead, atlas: atlasSize, slotColumns } = metrics;
    const origin = box.getBoundingClientRect().left - host.getBoundingClientRect().left;
    view = { origin, first: -origin / advance, last: (canvas.width / ratio - origin) / advance };

    plants.forEach((plant, i) => {
      for (let r = plant.crown; r <= ground; r++) stems[r * plants.length + i] = offsetAt(plant, r);
    });
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, stateTexture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, 1, gl.RED, gl.FLOAT, field);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 1, plants.length, rows, gl.RED, gl.FLOAT, stems);
    const beeCount = placeFliers(t);
    gl.bindBuffer(gl.ARRAY_BUFFER, beeBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, beeData);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform1i(uniforms.u_state, 1);
    gl.uniform1i(uniforms.u_atlas, 0);
    gl.uniform2f(uniforms.u_cell, advance * ratio, metrics.line * ratio);
    gl.uniform2f(uniforms.u_slot, slot[0], slot[1]);
    gl.uniform2f(uniforms.u_lead, lead[0], lead[1]);
    gl.uniform1f(uniforms.u_slotColumns, slotColumns);
    gl.uniform2f(uniforms.u_atlasSize, atlasSize[0], atlasSize[1]);
    gl.uniform2f(uniforms.u_view, canvas.width, canvas.height);
    gl.uniform3f(uniforms.u_background, 10 / 255, 10 / 255, 10 / 255);
    gl.uniform2f(uniforms.u_fade, canvas.width, canvas.width * 0.1);
    gl.enable(gl.BLEND);

    const copies: Array<number> = [];
    for (let k = Math.floor(view.first / cols); k <= Math.floor(view.last / cols); k++) copies.push(k * cols);
    for (const [texture, strength] of [[atlas, 0], [glow, glowStrength]] as const) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1f(uniforms.u_glow, strength);
      if (strength) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(art);
      for (const shift of copies) {
        gl.uniform1f(uniforms.u_origin, (origin + shift * advance) * ratio);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
      }
      gl.uniform1f(uniforms.u_origin, origin * ratio);
      gl.bindVertexArray(beeArray);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, beeCount);
    }
    gl.bindVertexArray(null);
  };

  const press = (plant: Plant) => {
    const at = hand ? rowCentre(hand.row) : ground;
    const reach = outline(plant, at);
    if (!hand || !reach || at > ground - 1) {
      plant.side = 0;
      plant.slipping = false;
      return undefined;
    }
    const s = ground - at;
    const offset = bend(plant, s) + plant.whip[Math.round(at)];
    const left = reach[0] + offset;
    const right = reach[1] + 1 + offset;
    if (hand.col < left - handRadiusCols - 1 || hand.col > right + handRadiusCols + 1) {
      plant.side = 0;
      plant.slipping = false;
      return undefined;
    }
    if (plant.slipping || hand.col < left - handRadiusCols || hand.col > right + handRadiusCols) return undefined;
    plant.side ||= hand.col < (left + right) / 2 ? 1 : -1;
    const goal = plant.side > 0 ? hand.col + handRadiusCols - reach[0] : hand.col - handRadiusCols - reach[1] - 1;
    const { length } = plant;
    if (Math.abs(goal) > maxBendCols * (s < length ? flex(s, s) / flex(length, s) : 1)) {
      plant.slipping = true;
      return undefined;
    }
    return { s, goal };
  };

  const step = (t: number, h: number) => {
    for (let i = 0; i < cols; i++) {
      const laplacian = field[wrap(i - 1, cols)] + field[wrap(i + 1, cols)] - 2 * field[i];
      fieldVelocity[i] +=
        (waveSpeedColsPerS * waveSpeedColsPerS * laplacian - waveDamping * fieldVelocity[i] - waveSettle * (field[i] - breeze[i])) * h;
    }
    for (let i = 0; i < cols; i++) field[i] += fieldVelocity[i] * h;

    for (const plant of plants) {
      const { length } = plant;
      const w = plant.omega;
      const tip = flex(length, length);
      const mass = 1 / (tip * w * w);
      let stiffness = 1 / tip;
      let pull = fieldAt(plant.centre) / tip;
      const touch = press(plant);
      const was = plant.touching;
      let s = 0;
      let firm = 0;
      let reach = 0;
      let soft = 0;
      plant.touching = false;
      if (touch) {
        s = Math.min(touch.s, length);
        if (!was || Math.abs(s - plant.grabbed) > 1) plant.held = bend(plant, s);
        plant.grabbed = s;
        plant.held += (touch.goal - plant.held) * (1 - Math.exp(-h / gripTimeS));
        const low = flex(s, s);
        const cross = flex(length, s);
        reach = cross / tip;
        firm = firmness / low;
        soft = (firm * (tip * low - cross * cross)) / tip;
        if (plant.side * (plant.held - plant.y * reach) > 0) {
          plant.touching = true;
          stiffness += (firm * reach * reach) / (1 + soft);
          pull += (firm * reach * plant.held) / (1 + soft);
        }
      }
      // INVARIANT: the stiffness term stays implicit; an explicit step goes unstable under a firm hand.
      const speed = (plant.v + (h * (pull - stiffness * plant.y)) / mass) / (1 + 2 * (1 - bounce) * w * h + (h * h * stiffness) / mass);
      plant.v = clamp(speed, -maxBendCols * w, maxBendCols * w);
      plant.y = clamp(plant.y + plant.v * h, -maxBendCols * 1.5, maxBendCols * 1.5);
      let push = 0;
      if (plant.touching) {
        push = firm * (plant.held - (plant.y * reach + soft * plant.held) / (1 + soft));
        if (plant.side * push <= 0) plant.touching = false;
      }
      if (!plant.touching || s >= length) push = 0;
      const load = (plant.y - push * flex(length, s)) / tip;
      const at = push ? s : 0;
      const released = was && !plant.touching;
      if (released) for (let r = plant.crown; r <= ground; r++) plant.whip[r] += bend(plant, ground - r);
      plant.load = load;
      plant.push = push;
      plant.at = at;
      if (released) {
        for (let r = plant.crown; r <= ground; r++) plant.whip[r] -= bend(plant, ground - r);
        plant.whipping = true;
      }
      if (plant.whipping) {
        let moving = false;
        for (let r = plant.crown; r <= ground; r++) {
          plant.whipSpeed[r] -= (whipRateRadPerS * whipRateRadPerS * plant.whip[r] + 2 * whipDampingRatio * whipRateRadPerS * plant.whipSpeed[r]) * h;
          plant.whip[r] += plant.whipSpeed[r] * h;
          moving ||= Math.abs(plant.whip[r]) > 0.005 || Math.abs(plant.whipSpeed[r]) > 0.05;
        }
        if (!moving) {
          plant.whip.fill(0);
          plant.whipSpeed.fill(0);
          plant.whipping = false;
        }
      }
      if (plant.touching && hand) kick(plant.centre, () => hand!.speed * 0.01, 5);
    }
    fly(t, h);
    flutter(t, h);
  };

  let visible = false;
  let frame = 0;
  let timer = 0;
  let lastTime = 0;
  let lastActivity = performance.now();

  const still = () =>
    lively < 0.02 &&
    plants.every((plant) => Math.abs(plant.y) < 0.01 && Math.abs(plant.v) < 0.01 && !plant.whipping) &&
    field.every((value, i) => Math.abs(value) < 0.01 && Math.abs(fieldVelocity[i]) < 0.01) &&
    bees.every((bee) => Math.abs(bee.vc) < 0.05 && Math.abs(bee.vr) < 0.05) &&
    butterflies.every((butterfly) => butterfly.landed);

  const tick = (now: number) => {
    frame = 0;
    if (!visible) return;
    const dt = Math.min((now - lastTime) / 1000, 1 / 20);
    lastTime = now;
    const t = now / 1000;
    if (hand) hand.speed *= Math.exp(-dt * 10);
    const resting = !hand && now - lastActivity > restAfterMs;
    lively += ((resting ? 0 : 1) - lively) * (1 - Math.exp(-dt * 1.5));
    for (let i = 0; i < cols; i++) breeze[i] = wind(i, t) * lively;
    const substeps = Math.ceil(dt * 120);
    for (let s = 0; s < substeps; s++) step(t, dt / substeps);
    draw(t);
    if (resting && still()) return;
    if (hand) {
      frame = requestAnimationFrame(tick);
    } else {
      // WORKAROUND: requestAnimationFrame waits for the next display refresh after the timer fires, so it aims 8 ms early.
      timer = window.setTimeout(() => {
        timer = 0;
        frame = requestAnimationFrame(tick);
      }, Math.max(0, now + 1000 / idleFps - performance.now() - 8));
    }
  };
  const wake = () => {
    if (frame || !visible) return;
    if (timer) window.clearTimeout(timer);
    else lastTime = performance.now();
    timer = 0;
    frame = requestAnimationFrame(tick);
  };
  const stir = () => {
    lastActivity = performance.now();
    if (!timer) wake();
  };

  const brush = (from: number, to: number, row: number, speed: number) => {
    const pace = clamp((Math.abs(speed) - brushSlowColsPerS) / (brushFastColsPerS - brushSlowColsPerS), 0, 1);
    const at = rowCentre(row);
    if (!pace || at > ground - 1) return;
    const start = wrap(from, cols);
    const end = start + to - from;
    for (const plant of plants) {
      const reach = outline(plant, at);
      if (!reach) continue;
      const offset = bend(plant, ground - at);
      let overlap = 0;
      for (const shift of [-cols, 0, cols]) {
        const left = reach[0] + offset - handRadiusCols + shift;
        const right = reach[1] + 1 + offset + handRadiusCols + shift;
        overlap += Math.max(0, Math.min(Math.max(start, end), right) - Math.max(Math.min(start, end), left));
      }
      if (!overlap) continue;
      const s = Math.min(ground - at, plant.length);
      const share = flex(plant.length, s) / flex(plant.length, plant.length);
      const change = (speed * share - plant.v) * (1 - Math.exp(-overlap / Math.abs(speed) / dragTimeS)) * pace;
      const most = brushFlick * maxBendCols * plant.omega;
      const next = clamp(plant.v + change, -most, most);
      if (Math.sign(change) === Math.sign(speed) && Math.abs(next) > Math.abs(plant.v)) plant.v = next;
    }
  };

  let last = { col: 0, time: 0 };
  const place = (event: PointerEvent) => {
    const rect = box.getBoundingClientRect();
    const col = (event.clientX - rect.left) / metrics.advance;
    const elapsed = Math.max(8, event.timeStamp - last.time);
    const speed = last.time ? clamp(((col - last.col) / elapsed) * 1000, -120, 120) : 0;
    hand = { col: wrap(col, cols), x: col, row: (event.clientY - rect.top) / metrics.line, speed: hand ? 0.6 * speed + 0.4 * hand.speed : speed };
    if (last.time && hand.row > 0) {
      kick(hand.col, () => clamp(speed, -50, 50) * 0.12);
      brush(last.col, col, hand.row, ((col - last.col) / elapsed) * 1000);
    }
    last = { col, time: event.timeStamp };
    wake();
  };
  host.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" || hand) place(event);
  });
  host.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    last = { col: 0, time: 0 };
    place(event);
    if (hand) kick(hand.col, (offset) => Math.sign(offset) * 10, 10);
  });
  const release = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.type === "pointerleave") {
      hand = undefined;
      last = { col: 0, time: 0 };
    }
  };
  host.addEventListener("pointerup", release);
  host.addEventListener("pointercancel", release);
  host.addEventListener("pointerleave", release);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    graphics = undefined;
  });
  canvas.addEventListener("webglcontextrestored", () => setup());

  const life = new AbortController();
  const { signal } = life;
  for (const type of ["pointermove", "pointerdown", "scroll", "wheel", "keydown", "touchstart"] as const) {
    window.addEventListener(type, stir, { passive: true, signal });
  }

  const resize = new ResizeObserver(() => {
    if (!host.isConnected) return life.abort();
    measure();
    draw(performance.now() / 1000);
    flock();
  });
  resize.observe(box);
  resize.observe(host);
  const watch = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    wake();
  });
  watch.observe(host);
  signal.addEventListener("abort", () => {
    resize.disconnect();
    watch.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  });

  setup();
  if (!graphics) return;
  draw(performance.now() / 1000);
  flock();
  host.dataset.live = "";
}
