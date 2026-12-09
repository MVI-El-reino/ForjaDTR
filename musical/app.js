// ==========================================
// 1. REPERTORIO DEMO PRECARGADO (AUTOCONTENIDO)
// ==========================================
const REPERTORIO_BASE = [
  {
    id: 1,
    titulo: "De Música Ligera - Soda Stereo",
    tono_original: "Bm",
    tempo: 124,
    categoria: "Clásicos",
    letra: `[Intro]
Bm | G | D | A

[Verso 1]
[Bm]Ella dur[G]mió al ca[D]lor de las [A]masas
[Bm]Y yo desper[G]té que[D]riendo so[A]ñarla
[Bm]Algún tiempo a[G]trás pen[D]sé en escri[A]birle
[Bm]Que nunca sor[G]teé las [D]trampas del a[A]mor

[Precoro]
[Bm]De aquel a[G]mor de [D]música li[A]gera
[Bm]Nada nos [G]libra, [D]nada más [A]queda

[Coro]
[Bm]No le envia[G]ré ce[D]nizas de [A]rosas
[Bm]Ni pienso evi[G]tar un [D]roce se[A]creto`
  },
  {
    id: 2,
    titulo: "Cuan Grande Es Dios - En Espíritu y En Verdad",
    tono_original: "G",
    tempo: 74,
    categoria: "Balada / Acústico",
    letra: `[Verso 1]
El esplen[G]dor de un Rey, ves[Em]tido en majestad
La tierra a[C]legre está, la tierra a[D]legre está
Cubierto es[G]tá de luz, ven[Em]ció la oscuridad
Y tiembla a [C]su voz, tiembla a [D]su voz

[Coro]
Cuán [G]grande es Dios, [D/F#*]cántale cuán [Em]grande es Dios
Y todos lo ve[C]rán, cuán [D]grande es [G]Dios

[Puente]
[G]Nombre sobre todo es, [Em]digno de alabar
Mi [C]ser dirá cuán [D]grande es [G]Dios`
  },
  {
    id: 3,
    titulo: "Rayando el Sol - Maná",
    tono_original: "G",
    tempo: 92,
    categoria: "Clásicos",
    letra: `[Verso 1]
Ra[G]yando el sol, [D]desespera[Em]ción
Es más [C]fácil llegar al [D]sol que a tu cora[G]zón [D]
Me [G]muero por ti, vi[D]viendo sin [Em]ti
Y no a[C]guanto, me duele [D]tanto estar a[G]sí

[Coro]
Ra[G]yando el sol, [D]oooh [Em]oooh [C]
Ra[G]yando el sol, [D]oooh [Em]oooh [C]`
  },
  {
    id: 4,
    titulo: "Alaba a Dios - Danny Berrios",
    tono_original: "C",
    tempo: 76,
    categoria: "Balada / Acústico",
    letra: `[Verso 1]
[C]Dios no rechaza ora[G/B*]ción, ora[Am]ción es alimento
[F]Nunca vi un justo sin res[Dm]puesta o quedar en sufri[G]miento
[C]Basta solamente espe[G/B*]rar lo que [Am]Dios irá a hacer
[F]Cuando Él levanta sus [Dm]manos, es [G]hora de ven[C]cer

[Coro]
Oh a[C]laba, simplemente a[G]laba
Estás llo[Am]rando, alaba, en la [F]prueba, alaba
Estás su[C]friendo, alaba, no im[G]porta, alaba
Tu ala[F]banza Él escu[G]chará`
  },
  {
    id: 5,
    titulo: "La Camisa Negra - Juanes",
    tono_original: "F#m",
    tempo: 98,
    categoria: "Ritmo / Fiesta",
    letra: `[Verso 1]
[F#m]Tengo la camisa negra, hoy mi a[C#]mor está de luto
Hoy tengo en el alma una pena y es por culpa de tu embru[F#m]jo
Hoy sé que tú ya no me quieres y eso es lo que más me hiere
Que [Bm]tenga la camisa negra y una [C#]pena que me due[F#m]le

[Coro]
[F#m]Mal parece que solo me quedé
Y fue pura toda tu men[C#]tira
Qué maldita mala suerte la mía
Que aquel día te encon[F#m]tré`
  }
];

// ==========================================
// 2. ESTADO GLOBAL Y PERSISTENCIA LOCAL
// ==========================================
const STORAGE_KEY_SONGS = "forjadtr_demo_canciones_v1";
const STORAGE_KEY_SETLIST = "forjadtr_demo_setlist_v1";

let canciones = cargarCanciones();
let setlist = cargarSetlist();
let vistaActiva = "catalogo"; // "catalogo" | "setlist"
let cancionSeleccionadaId = null;
let pasosTransposicion = 0;
let editandoId = null;
let escalaLetra = 1;

// Estado Modo Show
let showLista = [];
let showIndiceActivo = 0;
let bpmActual = 100;
let metroInterval = null;
let audioCtx = null;
let sonidoMetroActivo = false;
let autoScrollActivo = false;
let autoScrollVel = 18;
let autoScrollRaf = null;
let autoScrollUltimoTs = 0;
let autoScrollAcum = 0;
let wakeLockRef = null;

function cargarCanciones() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SONGS);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return JSON.parse(JSON.stringify(REPERTORIO_BASE));
}

function guardarCanciones() {
  try {
    localStorage.setItem(STORAGE_KEY_SONGS, JSON.stringify(canciones));
  } catch (_) {}
}

function cargarSetlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETLIST);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  // Precargamos 2 canciones en distinto tono para demostrar el puente armónico al instante
  return [
    { id: 1, pasos: 0 },
    { id: 2, pasos: 0 }
  ];
}

function guardarSetlist() {
  try {
    localStorage.setItem(STORAGE_KEY_SETLIST, JSON.stringify(setlist));
  } catch (_) {}
  actualizarContadoresSetlist();
}

// ==========================================
// 3. MOTOR MUSICAL (TRANSPOSICIÓN Y PUENTES)
// ==========================================
const ESCALA = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const EQUIV = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };

function transponerNota(nota, pasos) {
  const norm = EQUIV[nota] || nota;
  const idx = ESCALA.indexOf(norm);
  if (idx === -1) return nota;
  const nuevo = (((idx + pasos) % 12) + 12) % 12;
  return ESCALA[nuevo];
}

function transponerAcordeStr(acorde, pasos) {
  if (!pasos || !acorde) return acorde;
  return acorde.replace(/([A-G][#b]?)/g, (m) => transponerNota(m, pasos));
}

const REGEX_SECCION = /^(?:intro|verso|estrofa|pre[\s\-]?coro|coro|puente|interludio|solo|final|outro)(?:\s*[\dA-Za-z]+)*$/i;

function esTokenAcorde(contenido) {
  const limpio = String(contenido || "").trim();
  if (!limpio || REGEX_SECCION.test(limpio)) return false;
  const partes = limpio.split(/[\s\-–—|]+/).filter(Boolean);
  const regex = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus[24]?|add\d+|\d+)*(?:\/[A-G][#b]?)?\*?$/;
  return partes.length > 0 && partes.every((p) => regex.test(p));
}

function transponerLetra(letra, pasos) {
  if (!pasos || !letra) return letra;
  return letra.split("\n").map((linea) => {
    const trim = linea.trim();
    if (/^\[([^\[\]]+)\]$/.test(trim) && !esTokenAcorde(trim.slice(1, -1))) {
      return linea;
    }
    return linea.replace(/\[([^\[\]]+)\]/g, (match, contenido) => {
      if (!esTokenAcorde(contenido)) return match;
      return `[${transponerAcordeStr(contenido, pasos)}]`;
    });
  }).join("\n");
}

function extraerAcordes(letra) {
  if (!letra) return [];
  const lista = [];
  const regex = /\[([A-G][#b]?(?:m|maj|min|dim|aug|sus[24]?|add\d+|\d+)*(?:\/[A-G][#b]?)?)\*?\]/g;
  letra.split("\n").forEach((linea) => {
    const trim = linea.trim();
    if (!trim || /^\[[^\[\]]+\]$/.test(trim)) return;
    let m;
    while ((m = regex.exec(trim)) !== null) {
      lista.push(m[1]);
    }
  });
  return lista;
}

function sugerirPuenteMusical(acordeFinal, acordeDestino) {
  if (!acordeFinal || !acordeDestino) return null;
  const norm = (n) => {
    const m = String(n).match(/^([A-G][#b]?)/);
    return m ? (EQUIV[m[1]] || m[1]) : n;
  };
  if (norm(acordeFinal) === norm(acordeDestino)) return null;
  const idx = ESCALA.indexOf(norm(acordeDestino));
  if (idx === -1) return null;
  const ii = ESCALA[(idx + 2) % 12] + "m7";
  const v = ESCALA[(idx + 7) % 12] + "7sus4";
  return `${acordeFinal} → ${ii} → ${v} → ${acordeDestino}`;
}

// ==========================================
// 4. RENDERIZADO VISUAL DE LETRA (<RUBY>)
// ==========================================
function escaparHTML(txt) {
  return String(txt || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function esLineaInstrumental(linea) {
  const tokens = linea.trim().replace(/[|•·\-–—]/g, " ").split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  const regex = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus[24]?|add\d+|\d+)*(?:\/[A-G][#b]?)?\*?$/;
  return tokens.every((t) => regex.test(t));
}

function renderLineaRuby(linea) {
  const partes = linea.split(/(\[[^\[\]]+\])/);
  const segs = [];
  partes.forEach((p) => {
    if (!p) return;
    if (/^\[[^\[\]]+\]$/.test(p)) {
      segs.push({ acorde: p.slice(1, -1), texto: "" });
    } else if (segs.length === 0) {
      segs.push({ acorde: null, texto: p });
    } else {
      segs[segs.length - 1].texto += p;
    }
  });

  return segs.map((s) => {
    if (s.acorde === null) return escaparHTML(s.texto);
    const esPaso = s.acorde.endsWith("*");
    const acLimpio = esPaso ? s.acorde.slice(0, -1) : s.acorde;
    const match = s.texto.match(/^(\s*\S+)([\s\S]*)$/);
    const base = match ? escaparHTML(match[1]) : "\u00a0";
    const resto = match ? escaparHTML(match[2]) : "";
    const cls = esPaso ? "acorde-ruby acorde-paso" : "acorde-ruby";
    return `<ruby class="${cls}">${base}<rt>${escaparHTML(acLimpio)}</rt></ruby>${resto}`;
  }).join("");
}

function procesarLetraHTML(letraCruda) {
  return String(letraCruda || "").split(/\n\s*\n/).map((estrofa) => {
    let html = '<div class="estrofa-musical">';
    estrofa.split("\n").forEach((linea) => {
      const trim = linea.trim();
      if (!trim) return;
      if (/^\[[^\[\]]+\]$/.test(trim)) {
        html += `<span class="marcador-seccion">${escaparHTML(trim)}</span>`;
      } else if (esLineaInstrumental(trim)) {
        const badges = trim.replace(/[|•·\-–—]/g, " ").split(/\s+/).filter(Boolean)
          .map((n) => `<span class="badge-acorde">${escaparHTML(n.replace(/\*$/, ""))}</span>`).join("");
        html += `<div class="linea-instrumental">${badges}</div>`;
      } else if (linea.includes("[")) {
        html += `<div class="linea-musical">${renderLineaRuby(linea)}</div>`;
      } else {
        html += `<div class="linea-musical">${escaparHTML(linea)}</div>`;
      }
    });
    return html + "</div>";
  }).join("");
}

// ==========================================
// 5. NAVEGACIÓN, BÚSQUEDA Y SETLIST
// ==========================================
function normalizar(txt) {
  return String(txt || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function obtenerFragmento(cancion, q) {
  if (!q || normalizar(cancion.titulo).includes(q)) return "";
  const idx = normalizar(cancion.letra).indexOf(q);
  if (idx === -1) return "";
  const inicio = Math.max(0, idx - 22);
  const fin = Math.min(cancion.letra.length, idx + q.length + 28);
  const trozo = cancion.letra.slice(inicio, fin).replace(/\[[^\[\]]*\]/g, "").replace(/\s+/g, " ").trim();
  return `<div class="fragmento-coincidencia">“...${escaparHTML(trozo)}...”</div>`;
}

function renderListaIzquierda() {
  const ul = document.getElementById("lista-items");
  ul.innerHTML = "";

  if (vistaActiva === "catalogo") {
    const q = normalizar(document.getElementById("input-buscador").value);
    const cat = document.getElementById("select-categoria").value;

    const filtradas = canciones.filter((c) => {
      const matchTxt = !q || normalizar(c.titulo).includes(q) || normalizar(c.letra).includes(q);
      const matchCat = cat === "todas" || c.categoria === cat;
      return matchTxt && matchCat;
    });

    if (filtradas.length === 0) {
      ul.innerHTML = `<li class="estado-vacio">No hay coincidencias con "${escaparHTML(q)}".</li>`;
      return;
    }

    filtradas.forEach((c) => {
      const enSetlist = setlist.some((s) => s.id === c.id);
      const li = document.createElement("li");
      li.className = "song-card" + (c.id === cancionSeleccionadaId ? " activa" : "");
      li.innerHTML = `
        <div class="song-meta">
          <div class="song-title">${escaparHTML(c.titulo)}</div>
          <div class="song-tags">
            <span class="pill">${escaparHTML(c.tono_original)}</span>
            <span>${c.tempo ? c.tempo + " BPM" : ""}</span>
            <span>· ${escaparHTML(c.categoria)}</span>
          </div>
          ${obtenerFragmento(c, q)}
        </div>
        <button type="button" class="btn ${enSetlist ? "btn-accent" : ""}" data-quick-add="${c.id}" style="min-height:36px; padding:4px 10px;">
          ${enSetlist ? "✓" : "+"}
        </button>
      `;

      li.addEventListener("click", (e) => {
        if (e.target.closest("[data-quick-add]")) {
          e.stopPropagation();
          toggleEnSetlist(c.id);
          return;
        }
        abrirCancion(c.id, 0);
      });
      ul.appendChild(li);
    });
  } else {
    // Vista Setlist
    if (setlist.length === 0) {
      ul.innerHTML = `<li class="estado-vacio">Tu setlist está vacío.<br>Agrega canciones desde el Repertorio para armar tu evento.</li>`;
      return;
    }

    setlist.forEach((item, idx) => {
      const base = canciones.find((c) => c.id === item.id);
      if (!base) return;
      const tonoActual = transponerAcordeStr(base.tono_original, item.pasos);

      const li = document.createElement("li");
      li.className = "song-card" + (base.id === cancionSeleccionadaId ? " activa" : "");
      li.innerHTML = `
        <div class="song-meta">
          <div class="song-title">${idx + 1}. ${escaparHTML(base.titulo)}</div>
          <div class="song-tags">
            <span class="pill">Tono: ${escaparHTML(tonoActual)}</span>
            <span>${base.tempo ? base.tempo + " BPM" : ""}</span>
          </div>
        </div>
        <div style="display:flex; gap:4px; align-items:center;">
          <button type="button" class="btn" data-move="-1" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} style="min-height:34px; padding:4px 8px;">▲</button>
          <button type="button" class="btn" data-move="1" data-idx="${idx}" ${idx === setlist.length - 1 ? "disabled" : ""} style="min-height:34px; padding:4px 8px;">▼</button>
          <button type="button" class="btn" data-del="${idx}" style="min-height:34px; padding:4px 8px; color:#f87171;">✖</button>
        </div>
      `;

      li.addEventListener("click", (e) => {
        const btnMove = e.target.closest("[data-move]");
        if (btnMove) {
          e.stopPropagation();
          const i = Number(btnMove.dataset.idx);
          const dir = Number(btnMove.dataset.move);
          const tmp = setlist[i];
          setlist[i] = setlist[i + dir];
          setlist[i + dir] = tmp;
          guardarSetlist();
          renderListaIzquierda();
          return;
        }
        const btnDel = e.target.closest("[data-del]");
        if (btnDel) {
          e.stopPropagation();
          setlist.splice(Number(btnDel.dataset.del), 1);
          guardarSetlist();
          renderListaIzquierda();
          actualizarBotonSetlistVisor();
          return;
        }
        abrirCancion(base.id, item.pasos);
      });
      ul.appendChild(li);
    });
  }
}

function abrirCancion(id, pasosIniciales = 0) {
  cancionSeleccionadaId = id;
  pasosTransposicion = pasosIniciales;
  document.body.classList.add("movil-viendo-cancion");
  document.getElementById("visor-vacio").style.display = "none";
  document.getElementById("visor-activo").style.display = "block";
  renderVisorCancion();
  renderListaIzquierda();
}

function renderVisorCancion() {
  const base = canciones.find((c) => c.id === cancionSeleccionadaId);
  if (!base) return;
  const tono = transponerAcordeStr(base.tono_original, pasosTransposicion);
  const letra = transponerLetra(base.letra, pasosTransposicion);

  document.getElementById("visor-titulo").textContent = base.titulo;
  document.getElementById("visor-tono").textContent = `Tono: ${tono}`;
  document.getElementById("print-titulo").textContent = base.titulo;
  document.getElementById("print-tono").textContent = `Tono: ${tono}${base.tempo ? ` · ${base.tempo} BPM` : ""}`;
  document.getElementById("hoja-letra").innerHTML = procesarLetraHTML(letra);
  actualizarBotonSetlistVisor();
}

function actualizarBotonSetlistVisor() {
  const btn = document.getElementById("btn-toggle-setlist");
  if (!btn || !cancionSeleccionadaId) return;
  const existe = setlist.some((s) => s.id === cancionSeleccionadaId);
  btn.textContent = existe ? "✓ En Setlist" : "+ Al Setlist";
  btn.classList.toggle("btn-accent", !existe);
}

function toggleEnSetlist(id) {
  const idx = setlist.findIndex((s) => s.id === id);
  if (idx >= 0) {
    setlist.splice(idx, 1);
  } else {
    setlist.push({ id, pasos: id === cancionSeleccionadaId ? pasosTransposicion : 0 });
  }
  guardarSetlist();
  renderListaIzquierda();
  actualizarBotonSetlistVisor();
}

function actualizarContadoresSetlist() {
  document.getElementById("count-setlist").textContent = setlist.length;
  document.getElementById("badge-show-count").textContent = setlist.length;
}

// ==========================================
// 6. DICCIONARIO VISUAL DE ACORDES (SVG + PIANO)
// ==========================================
const DIAGRAMAS_GUITARRA = {
  C: [-1, 3, 2, 0, 1, 0], Cm: [-1, 3, 5, 5, 4, 3], C7: [-1, 3, 2, 3, 1, 0],
  D: [-1, -1, 0, 2, 3, 2], Dm: [-1, -1, 0, 2, 3, 1], D7: [-1, -1, 0, 2, 1, 2],
  "D/F#": [2, -1, 0, 2, 3, 2],
  E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], E7: [0, 2, 0, 1, 0, 0],
  F: [1, 3, 3, 2, 1, 1], Fm: [1, 3, 3, 1, 1, 1], "F#m": [2, 4, 4, 2, 2, 2],
  G: [3, 2, 0, 0, 0, 3], Gm: [3, 5, 5, 3, 3, 3], G7: [3, 2, 0, 0, 0, 1],
  "G/B": [-1, 2, 0, 0, 3, 3],
  A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], A7: [-1, 0, 2, 0, 2, 0],
  B: [-1, 2, 4, 4, 4, 2], Bm: [-1, 2, 4, 4, 3, 2], B7: [-1, 2, 1, 2, 0, 2],
  Bb: [-1, 1, 3, 3, 3, 1], Eb: [-1, -1, 1, 3, 4, 3],
  "C#": [-1, 4, 6, 6, 6, 4], "C#m": [-1, 4, 6, 6, 5, 4], "G#m": [4, 6, 6, 4, 4, 4]
};

const NOTAS_PIANO = {
  C: ["C", "E", "G"], Cm: ["C", "D#", "G"], C7: ["C", "E", "G", "A#"],
  D: ["D", "F#", "A"], Dm: ["D", "F", "A"], D7: ["D", "F#", "A", "C"], "D/F#": ["F#", "A", "D"],
  E: ["E", "G#", "B"], Em: ["E", "G", "B"], E7: ["E", "G#", "B", "D"],
  F: ["F", "A", "C"], Fm: ["F", "G#", "C"], "F#m": ["F#", "A", "C#"],
  G: ["G", "B", "D"], Gm: ["G", "A#", "D"], G7: ["G", "B", "D", "F"], "G/B": ["B", "D", "G"],
  A: ["A", "C#", "E"], Am: ["A", "C", "E"], A7: ["A", "C#", "E", "G"],
  B: ["B", "D#", "F#"], Bm: ["B", "D", "F#"], B7: ["B", "D#", "F#", "A"],
  Bb: ["A#", "D", "F"], Eb: ["D#", "G", "A#"],
  "C#": ["C#", "F", "G#"], "C#m": ["C#", "E", "G#"], "G#m": ["G#", "B", "D#"]
};

function svgGuitarra(trastes) {
  if (!trastes) return `<div style="font-size:0.75rem; color:#94a3b8; padding:18px 0;">Sin diagrama</div>`;
  const activos = trastes.filter((t) => t > 0);
  const minT = activos.length ? Math.min(...activos) : 1;
  const maxT = activos.length ? Math.max(...activos) : 4;
  const baseTraste = maxT > 4 ? minT : 1;

  let svg = `<svg width="96" height="104" viewBox="0 0 96 104" style="display:block; margin:0 auto;">`;
  // Cejilla o indicador de traste
  if (baseTraste === 1) {
    svg += `<rect x="16" y="16" width="64" height="4" fill="#fbbf24" />`;
  } else {
    svg += `<text x="4" y="30" fill="#fbbf24" font-size="10" font-weight="bold">${baseTraste}fr</text>`;
  }
  // Trastes horizontales
  for (let f = 0; f <= 4; f++) {
    const y = 18 + f * 18;
    svg += `<line x1="16" y1="${y}" x2="80" y2="${y}" stroke="#64748b" stroke-width="1.2" />`;
  }
  // 6 cuerdas verticales + puntos
  for (let s = 0; s < 6; s++) {
    const x = 16 + s * 12.8;
    svg += `<line x1="${x}" y1="18" x2="${x}" y2="90" stroke="#94a3b8" stroke-width="1.2" />`;
    const val = trastes[s];
    if (val === -1) {
      svg += `<text x="${x}" y="12" text-anchor="middle" fill="#f87171" font-size="10" font-weight="bold">×</text>`;
    } else if (val === 0) {
      svg += `<circle cx="${x}" cy="9" r="3.2" fill="none" stroke="#4ade80" stroke-width="1.4" />`;
    } else {
      const rel = val - baseTraste + 1;
      const cy = 18 + (rel - 0.5) * 18;
      svg += `<circle cx="${x}" cy="${cy}" r="5.2" fill="#f97316" />`;
    }
  }
  return svg + `</svg>`;
}

function htmlPiano(notas) {
  if (!notas) return "";
  const blancas = ["C", "D", "E", "F", "G", "A", "B"];
  const negras = [
    { n: "C#", left: "10%" }, { n: "D#", left: "24%" },
    { n: "F#", left: "53%" }, { n: "G#", left: "67%" }, { n: "A#", left: "81%" }
  ];
  let html = `<div style="position:relative; width:104px; height:44px; margin:8px auto 4px; display:flex; border:1px solid #475569; border-radius:4px; overflow:hidden; background:#fff;">`;
  blancas.forEach((b) => {
    const on = notas.includes(b);
    html += `<div style="flex:1; border-right:1px solid #cbd5e1; background:${on ? "#f97316" : "#fff"};"></div>`;
  });
  negras.forEach((ng) => {
    const on = notas.includes(ng.n);
    html += `<div style="position:absolute; width:10%; height:58%; top:0; left:${ng.left}; background:${on ? "#fbbf24" : "#1e293b"}; border-radius:0 0 2px 2px;"></div>`;
  });
  return html + `</div><div style="font-size:0.72rem; color:#94a3b8;">${notas.join(" - ")}</div>`;
}

function abrirDiccionario() {
  const base = canciones.find((c) => c.id === cancionSeleccionadaId);
  if (!base) return;
  const letra = transponerLetra(base.letra, pasosTransposicion);
  const acordes = [...new Set(extraerAcordes(letra))];
  const cont = document.getElementById("contenedor-diagramas");

  if (acordes.length === 0) {
    cont.innerHTML = `<p style="color:#94a3b8;">Esta canción no tiene acordes registrados.</p>`;
  } else {
    cont.innerHTML = acordes.map((ac) => `
      <div class="tarjeta-diagrama">
        <div style="font-weight:800; color:var(--gold); font-size:1.1rem; margin-bottom:4px;">${escaparHTML(ac)}</div>
        ${svgGuitarra(DIAGRAMAS_GUITARRA[ac])}
        ${htmlPiano(NOTAS_PIANO[ac])}
      </div>
    `).join("");
  }
  document.getElementById("modal-diccionario").classList.add("abierto");
}

// ==========================================
// 7. EDITOR RÁPIDO (NUEVA / EDITAR)
// ==========================================
function abrirEditor(cancion = null) {
  editandoId = cancion ? cancion.id : null;
  document.getElementById("editor-modal-titulo").textContent = cancion ? "Editar canción" : "Nueva canción de prueba";
  document.getElementById("edit-titulo").value = cancion ? cancion.titulo : "";
  document.getElementById("edit-tono").value = cancion ? cancion.tono_original : "G";
  document.getElementById("edit-bpm").value = cancion ? (cancion.tempo || 100) : 100;
  document.getElementById("edit-categoria").value = cancion ? cancion.categoria : "Ritmo / Fiesta";
  document.getElementById("edit-letra").value = cancion ? cancion.letra : "[Verso 1]\n[G]Escribe aquí tu letra con [D]acordes";
  document.getElementById("modal-editor").classList.add("abierto");
}

function guardarEdicion() {
  const titulo = document.getElementById("edit-titulo").value.trim();
  const tono = document.getElementById("edit-tono").value.trim() || "C";
  const tempo = Number(document.getElementById("edit-bpm").value) || 100;
  const categoria = document.getElementById("edit-categoria").value;
  const letra = document.getElementById("edit-letra").value;

  if (!titulo) {
    alert("Escribe el título de la canción.");
    return;
  }

  if (editandoId) {
    const idx = canciones.findIndex((c) => c.id === editandoId);
    if (idx !== -1) {
      canciones[idx] = { ...canciones[idx], titulo, tono_original: tono, tempo, categoria, letra };
    }
  } else {
    const nuevoId = canciones.length ? Math.max(...canciones.map((c) => c.id)) + 1 : 1;
    canciones.unshift({ id: nuevoId, titulo, tono_original: tono, tempo, categoria, letra });
    cancionSeleccionadaId = nuevoId;
    pasosTransposicion = 0;
  }

  guardarCanciones();
  document.getElementById("modal-editor").classList.remove("abierto");
  renderListaIzquierda();
  if (cancionSeleccionadaId) abrirCancion(cancionSeleccionadaId, pasosTransposicion);
}

// ==========================================
// 8. MODO SHOW EN VIVO (PUENTES + BPM + SCROLL)
// ==========================================
function abrirModoShow() {
  const origen = setlist.length > 0
    ? setlist
    : canciones.slice(0, 3).map((c) => ({ id: c.id, pasos: 0 }));

  showLista = origen.map((item) => {
    const base = canciones.find((c) => c.id === item.id);
    if (!base) return null;
    return {
      ...base,
      tono_actual: transponerAcordeStr(base.tono_original, item.pasos),
      letra_actual: transponerLetra(base.letra, item.pasos)
    };
  }).filter(Boolean);

  const area = document.getElementById("show-scroll-area");
  const WHATSAPP_FORJA = "522711700530
  const msgDemo = encodeURIComponent("Hola Forja DTR, probé el demo de Repertorio Musical en Vivo y me interesa cotizar uno personalizado para mi proyecto.");

  const tarjetasCanciones = showLista.map((c, idx) => {
    let puenteHTML = "";
    if (idx < showLista.length - 1) {
      const sig = showLista[idx + 1];
      const acActual = extraerAcordes(c.letra_actual);
      const acSig = extraerAcordes(sig.letra_actual);
      const puente = sugerirPuenteMusical(
        acActual[acActual.length - 1] || c.tono_actual,
        acSig[0] || sig.tono_actual
      );
      if (puente) {
        puenteHTML = `<div class="puente-pill">🎹 Puente armónico sugerido: ${escaparHTML(puente)}</div>`;
      }
    }

    return `
      <article class="hoja-musical show-song-card ${idx === 0 ? "en-foco" : ""}" data-show-idx="${idx}">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid var(--accent); padding-bottom:6px; margin-bottom:12px; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:1.15rem;">${idx + 1}. ${escaparHTML(c.titulo)}</strong>
          <div style="display:flex; gap:6px;">
            <span class="pill">Tono: ${escaparHTML(c.tono_actual)}</span>
            <span class="pill">⏱ ${c.tempo || 100} BPM</span>
          </div>
        </div>
        ${procesarLetraHTML(c.letra_actual)}
      </article>
      ${puenteHTML}
    `;
  }).join("");

  const tarjetaCierreForja = `
    <aside class="forja-cta-card">
      <span class="forja-cta-badge">Forja DTR · Desarrollo Web</span>
      <h3>¿Te gustaría esta app con tu propio logo y repertorio?</h3>
      <p>
        La entregamos configurada con los colores de tu banda, grupo versátil o ministerio, lista para abrirse desde cualquier celular o tablet sin pagar suscripciones mensuales.
      </p>
      <div class="forja-cta-actions">
        <a href="https://wa.me/${WHATSAPP_FORJA}?text=${msgDemo}" target="_blank" rel="noopener" class="btn btn-accent" style="text-decoration:none;">
          📲 Cotizar por WhatsApp
        </a>
        <a href="https://forjadtr.vercel.app" target="_blank" rel="noopener" class="btn" style="text-decoration:none;">
          Ver más demos de Forja DTR
        </a>
      </div>
    </aside>
  `;

  area.innerHTML = tarjetasCanciones + tarjetaCierreForja;

  document.getElementById("vista-show").classList.add("abierto");
  activarCancionShow(0);
  gestionarWakeLock(true);
}

function cerrarModoShow() {
  detenerMetronomo();
  detenerAutoScroll();
  gestionarWakeLock(false);
  document.getElementById("vista-show").classList.remove("abierto");
}

function activarCancionShow(idx) {
  const c = showLista[idx];
  if (!c) return;
  showIndiceActivo = idx;
  document.querySelectorAll(".show-song-card").forEach((el, i) => {
    el.classList.toggle("en-foco", i === idx);
  });
  document.getElementById("show-cancion-activa").textContent = `${idx + 1}. ${c.titulo} (${c.tono_actual})`;
  establecerBpm(c.tempo || 100);
}

function establecerBpm(nuevo) {
  bpmActual = Math.max(40, Math.min(240, Math.round(nuevo)));
  document.getElementById("show-bpm-valor").textContent = `${bpmActual} BPM`;
  iniciarMetronomo();
}

function iniciarMetronomo() {
  detenerMetronomo();
  const ms = 60000 / bpmActual;
  const led = document.getElementById("show-led");
  let beat = 0;

  const pulso = () => {
    beat = (beat % 4) + 1;
    led.classList.add("on");
    setTimeout(() => led.classList.remove("on"), Math.min(110, ms * 0.35));
    if (sonidoMetroActivo) tocarClick(beat === 1);
  };

  pulso();
  metroInterval = setInterval(pulso, ms);
}

function detenerMetronomo() {
  if (metroInterval) clearInterval(metroInterval);
  metroInterval = null;
}

function tocarClick(esUno) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = esUno ? 1150 : 820;
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.045);
  } catch (_) {}
}

function iniciarAutoScroll() {
  autoScrollActivo = true;
  autoScrollUltimoTs = 0;
  autoScrollAcum = 0;
  document.getElementById("btn-show-autoscroll").textContent = `📜 ${autoScrollVel} px/s`;
  document.getElementById("btn-show-vel-menos").style.display = "inline-flex";
  document.getElementById("btn-show-vel-mas").style.display = "inline-flex";

  const loop = (ts) => {
    if (!autoScrollActivo) return;
    if (!autoScrollUltimoTs) autoScrollUltimoTs = ts;
    const dt = (ts - autoScrollUltimoTs) / 1000;
    autoScrollUltimoTs = ts;
    const area = document.getElementById("show-scroll-area");
    autoScrollAcum += autoScrollVel * dt;
    if (autoScrollAcum >= 1) {
      const px = Math.floor(autoScrollAcum);
      area.scrollTop += px;
      autoScrollAcum -= px;
    }
    autoScrollRaf = requestAnimationFrame(loop);
  };
  autoScrollRaf = requestAnimationFrame(loop);
}

function detenerAutoScroll() {
  autoScrollActivo = false;
  cancelAnimationFrame(autoScrollRaf);
  document.getElementById("btn-show-autoscroll").textContent = "📜 Scroll OFF";
  document.getElementById("btn-show-vel-menos").style.display = "none";
  document.getElementById("btn-show-vel-mas").style.display = "none";
}

async function gestionarWakeLock(activar) {
  try {
    if (activar && "wakeLock" in navigator && !wakeLockRef) {
      wakeLockRef = await navigator.wakeLock.request("screen");
    } else if (!activar && wakeLockRef) {
      await wakeLockRef.release();
      wakeLockRef = null;
    }
  } catch (_) {}
}

// ==========================================
// 9. EVENTOS E INICIALIZACIÓN
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  actualizarContadoresSetlist();
  renderListaIzquierda();

  // En tablets/PC abrimos la primera canción de inmediato para lucir la interfaz
  if (window.innerWidth >= 820 && canciones.length > 0) {
    abrirCancion(canciones[0].id, 0);
  }

  document.getElementById("tab-catalogo").addEventListener("click", () => {
    vistaActiva = "catalogo";
    document.getElementById("tab-catalogo").classList.add("activo");
    document.getElementById("tab-setlist").classList.remove("activo");
    document.getElementById("controles-catalogo").style.display = "flex";
    document.getElementById("controles-setlist").style.display = "none";
    renderListaIzquierda();
  });

  document.getElementById("btn-imprimir-pdf").addEventListener("click", () => {
    if (!cancionSeleccionadaId) return;
    window.print();
  });

  document.getElementById("tab-setlist").addEventListener("click", () => {
    vistaActiva = "setlist";
    document.getElementById("tab-setlist").classList.add("activo");
    document.getElementById("tab-catalogo").classList.remove("activo");
    document.getElementById("controles-catalogo").style.display = "none";
    document.getElementById("controles-setlist").style.display = "flex";
    renderListaIzquierda();
  });

  document.getElementById("input-buscador").addEventListener("input", renderListaIzquierda);
  document.getElementById("select-categoria").addEventListener("change", renderListaIzquierda);

  document.getElementById("btn-volver-movil").addEventListener("click", () => {
    document.body.classList.remove("movil-viendo-cancion");
    cancionSeleccionadaId = null;
    renderListaIzquierda();
  });

  document.getElementById("btn-tono-menos").addEventListener("click", () => {
    pasosTransposicion -= 1;
    const item = setlist.find((s) => s.id === cancionSeleccionadaId);
    if (item) { item.pasos = pasosTransposicion; guardarSetlist(); }
    renderVisorCancion();
  });

  document.getElementById("btn-tono-mas").addEventListener("click", () => {
    pasosTransposicion += 1;
    const item = setlist.find((s) => s.id === cancionSeleccionadaId);
    if (item) { item.pasos = pasosTransposicion; guardarSetlist(); }
    renderVisorCancion();
  });

  document.getElementById("btn-zoom-menos").addEventListener("click", () => {
    escalaLetra = Math.max(0.8, Number((escalaLetra - 0.1).toFixed(1)));
    document.documentElement.style.setProperty("--escala-letra", escalaLetra);
    document.getElementById("txt-zoom").textContent = `${Math.round(escalaLetra * 100)}%`;
  });

  document.getElementById("btn-zoom-mas").addEventListener("click", () => {
    escalaLetra = Math.min(1.6, Number((escalaLetra + 0.1).toFixed(1)));
    document.documentElement.style.setProperty("--escala-letra", escalaLetra);
    document.getElementById("txt-zoom").textContent = `${Math.round(escalaLetra * 100)}%`;
  });

  document.getElementById("btn-tema-hoja").addEventListener("click", (e) => {
    const oscuro = document.body.classList.toggle("tema-oscuro-hoja");
    e.currentTarget.textContent = oscuro ? "🌙 Escenario" : "☀️ Día";
  });

  document.getElementById("btn-toggle-setlist").addEventListener("click", () => {
    if (cancionSeleccionadaId) toggleEnSetlist(cancionSeleccionadaId);
  });

  document.getElementById("btn-diccionario").addEventListener("click", abrirDiccionario);
  document.getElementById("btn-cerrar-diccionario").addEventListener("click", () => {
    document.getElementById("modal-diccionario").classList.remove("abierto");
  });

  document.getElementById("btn-nueva-cancion").addEventListener("click", () => abrirEditor(null));
  document.getElementById("btn-editar-actual").addEventListener("click", () => {
    const base = canciones.find((c) => c.id === cancionSeleccionadaId);
    if (base) abrirEditor(base);
  });
  document.getElementById("btn-cerrar-editor").addEventListener("click", () => {
    document.getElementById("modal-editor").classList.remove("abierto");
  });
  document.getElementById("btn-cancelar-editor").addEventListener("click", () => {
    document.getElementById("modal-editor").classList.remove("abierto");
  });
  document.getElementById("btn-guardar-editor").addEventListener("click", guardarEdicion);

  document.getElementById("btn-limpiar-setlist").addEventListener("click", () => {
    setlist = [];
    guardarSetlist();
    renderListaIzquierda();
    actualizarBotonSetlistVisor();
  });

  document.getElementById("btn-wa-setlist").addEventListener("click", () => {
    if (setlist.length === 0) return;
    const lineas = setlist.map((item, i) => {
      const base = canciones.find((c) => c.id === item.id);
      if (!base) return "";
      const tono = transponerAcordeStr(base.tono_original, item.pasos);
      return `${i + 1}. *${base.titulo}* — Tono: *${tono}* (${base.tempo || 100} BPM)`;
    }).filter(Boolean);
    const msg = `🎶 *Repertorio del Evento*\n\n${lineas.join("\n")}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY_SONGS);
    localStorage.removeItem(STORAGE_KEY_SETLIST);
    canciones = cargarCanciones();
    setlist = cargarSetlist();
    actualizarContadoresSetlist();
    renderListaIzquierda();
    if (canciones.length > 0) abrirCancion(canciones[0].id, 0);
  });

  // Controles Modo Show
  document.getElementById("btn-abrir-show").addEventListener("click", abrirModoShow);
  document.getElementById("btn-salir-show").addEventListener("click", cerrarModoShow);
  document.getElementById("btn-bpm-menos").addEventListener("click", () => establecerBpm(bpmActual - 2));
  document.getElementById("btn-bpm-mas").addEventListener("click", () => establecerBpm(bpmActual + 2));

  let taps = [];
  document.getElementById("btn-bpm-tap").addEventListener("click", () => {
    const ahora = Date.now();
    if (taps.length && ahora - taps[taps.length - 1] > 2200) taps = [];
    taps.push(ahora);
    if (taps.length > 4) taps.shift();
    if (taps.length >= 2) {
      let suma = 0;
      for (let i = 1; i < taps.length; i++) suma += taps[i] - taps[i - 1];
      establecerBpm(60000 / (suma / (taps.length - 1)));
    }
  });

  document.getElementById("btn-bpm-sonido").addEventListener("click", (e) => {
    sonidoMetroActivo = !sonidoMetroActivo;
    e.currentTarget.textContent = sonidoMetroActivo ? "🔊 Click" : "🔇 Click";
    if (sonidoMetroActivo) tocarClick(true);
  });

  document.getElementById("btn-show-autoscroll").addEventListener("click", () => {
    if (autoScrollActivo) detenerAutoScroll();
    else iniciarAutoScroll();
  });
  document.getElementById("btn-show-vel-menos").addEventListener("click", () => {
    autoScrollVel = Math.max(8, autoScrollVel - 4);
    document.getElementById("btn-show-autoscroll").textContent = `📜 ${autoScrollVel} px/s`;
  });
  document.getElementById("btn-show-vel-mas").addEventListener("click", () => {
    autoScrollVel = Math.min(60, autoScrollVel + 4);
    document.getElementById("btn-show-autoscroll").textContent = `📜 ${autoScrollVel} px/s`;
  });

  document.getElementById("show-scroll-area").addEventListener("scroll", (e) => {
    const area = e.currentTarget;
    const linea = area.getBoundingClientRect().top + area.clientHeight * 0.32;
    const tarjetas = area.querySelectorAll(".show-song-card");
    let visible = 0;
    tarjetas.forEach((t, i) => {
      if (t.getBoundingClientRect().top <= linea) visible = i;
    });
    if (visible !== showIndiceActivo) activarCancionShow(visible);
  });
});
