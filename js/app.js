/* Academia Refuerzo Escolar · formulario por pasos (varios alumnos), mapa */

// Horario de cada etapa (provisional): cámbialo aquí y en la sección "Horario" del index.html
const HORARIOS = {
  Primaria: "16:30 a 18:00",
  ESO: "18:00 a 19:30",
  Bachillerato: "19:30 a 21:00"
};
const MAX_ALUMNOS = 5;

document.documentElement.classList.add("js");

(function () {
  const form = document.getElementById("form-reserva");
  if (!form) return;
  const $ = (id) => document.getElementById(id);

  const pasos = [...form.querySelectorAll(".paso")];
  const indicadores = [...document.querySelectorAll("[data-paso-indicador]")];
  const barra = document.querySelector(".barra i");
  const nav = form.querySelector(".navegacion");
  const btnAtras = $("btn-atras"), btnSig = $("btn-siguiente"), btnEnviar = $("btn-enviar");
  const tarjeta = document.querySelector(".tarjeta-form");
  const avisoFranja = $("aviso-franja");
  const bloqueCurso = $("bloque-curso");
  const contador = $("contador-dias");

  let actual = 1;
  let alumnos = [];      // alumnos ya guardados
  let editando = null;   // índice del alumno que se está editando, o null si es nuevo
  let cargado = null;    // índice del último alumno guardado (sus datos siguen en los campos)

  const valor = (n) => (form.querySelector(`[name="${n}"]:checked`) || {}).value || "";
  const marcados = (n) => [...form.querySelectorAll(`[name="${n}"]:checked`)].map((i) => i.value);
  const error = (p, t) => { form.querySelector(`[data-error="${p}"]`).textContent = t || ""; };

  /* ---------- Navegación ---------- */
  function mostrar(p, enfocar) {
    actual = p;
    pasos.forEach((el) => el.classList.toggle("visible", Number(el.dataset.paso) === p));
    indicadores.forEach((li) => {
      const n = Number(li.dataset.pasoIndicador);
      li.classList.toggle("activo", n === p);
      li.classList.toggle("hecho", n < p);
      if (n === p) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    barra.style.width = (p / pasos.length) * 100 + "%";
    nav.classList.toggle("final", p === pasos.length);
    nav.classList.toggle("paso-3", p === 3 && editando === null && alumnos.length < MAX_ALUMNOS - 0);
    $("aviso-hermanos").hidden = alumnos.length > 0 || editando !== null;
    nav.classList.toggle("con-atras", p > 1 || (p === 1 && alumnos.length > 0));
    btnAtras.textContent = p === 1 && alumnos.length ? "Cancelar" : "Atrás";
    if (p === 1) {
      const n = editando !== null ? editando + 1 : alumnos.length + 1;
      $("num-alumno").textContent = n > 1 ? `Paso 1 de 4 · Alumno ${n}` : "Paso 1 de 4";
      $("titulo-paso1").textContent = n > 1 ? (editando !== null ? "Editar alumno" : "¿Quién más viene a clase?") : "¿Quién viene a clase?";
    }
    if (p === pasos.length) pintarLista();
    if (enfocar) {
      const top = tarjeta.getBoundingClientRect().top + window.scrollY - 20;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
      const lg = pasos[p - 1].querySelector("legend");
      lg.setAttribute("tabindex", "-1");
      lg.focus({ preventScroll: true });
    }
  }

  /* ---------- Paso 1: el curso depende de la etapa ---------- */
  function filtrarCursos() {
    const etapa = valor("etapa");
    bloqueCurso.classList.toggle("esperando", !etapa);
    form.querySelectorAll("#chips-curso .chip").forEach((chip) => {
      const ok = chip.dataset.etapa === etapa;
      chip.hidden = !ok && !!etapa;
      if (!ok) chip.querySelector("input").checked = false;
    });
    actualizarFranja();
  }
  form.querySelectorAll('[name="etapa"]').forEach((r) => r.addEventListener("change", () => { filtrarCursos(); error(1); }));

  /* ---------- Paso 3: tantos días como se haya elegido ---------- */
  function limitarDias() {
    const max = parseInt(valor("dias_por_semana"), 10) || 0;
    const sel = marcados("dias[]").length;
    form.querySelectorAll('[name="dias[]"]').forEach((c) => { c.disabled = max > 0 && !c.checked && sel >= max; });
    contador.textContent = max ? `${sel} de ${max}` : "";
  }
  form.querySelectorAll('[name="dias_por_semana"], [name="dias[]"]').forEach((i) => i.addEventListener("change", () => {
    if (i.name === "dias_por_semana") {
      const max = parseInt(i.value, 10);
      [...form.querySelectorAll('[name="dias[]"]:checked')].slice(max).forEach((c) => (c.checked = false));
    }
    limitarDias(); error(3);
  }));

  function actualizarFranja() {
    const etapa = valor("etapa");
    $("campo-franja").value = etapa ? HORARIOS[etapa] : "";
    avisoFranja.hidden = !etapa;
    if (etapa) {
      $("franja-etapa").textContent = etapa;
      $("franja-horas").textContent = HORARIOS[etapa];
    }
  }
  document.querySelectorAll("[data-horario]").forEach((dd) => {
    const etapa = { primaria: "Primaria", eso: "ESO", bachillerato: "Bachillerato" }[dd.dataset.horario];
    if (HORARIOS[etapa]) dd.firstChild.textContent = HORARIOS[etapa];
  });

  form.querySelectorAll('[name="materias[]"]').forEach((c) => c.addEventListener("change", () => error(2)));
  form.querySelectorAll('[name="curso"]').forEach((c) => c.addEventListener("change", () => error(1)));

  /* ---------- Alumno actual <-> campos ---------- */
  function leerAlumno() {
    return {
      nombre: form.elements.nombre_alumno.value.trim(),
      etapa: valor("etapa"),
      curso: valor("curso"),
      materias: marcados("materias[]"),
      diasSemana: valor("dias_por_semana"),
      dias: marcados("dias[]"),
      franja: HORARIOS[valor("etapa")] || ""
    };
  }
  function cargarAlumno(a) {
    form.elements.nombre_alumno.value = a ? a.nombre : "";
    form.elements.nombre_alumno.removeAttribute("aria-invalid");
    form.querySelectorAll('[name="etapa"]').forEach((i) => (i.checked = !!a && i.value === a.etapa));
    filtrarCursos();
    form.querySelectorAll('[name="curso"]').forEach((i) => (i.checked = !!a && i.value === a.curso));
    form.querySelectorAll('[name="materias[]"]').forEach((i) => (i.checked = !!a && a.materias.includes(i.value)));
    form.querySelectorAll('[name="dias_por_semana"]').forEach((i) => (i.checked = !!a && i.value === a.diasSemana));
    form.querySelectorAll('[name="dias[]"]').forEach((i) => { i.disabled = false; i.checked = !!a && a.dias.includes(i.value); });
    limitarDias();
    [1, 2, 3].forEach((p) => error(p));
  }
  function guardarAlumno() {
    const a = leerAlumno();
    if (editando !== null) alumnos[editando] = a; else alumnos.push(a);
    cargado = editando !== null ? editando : alumnos.length - 1;
    editando = null;
  }
  const textoAlumno = (a) => `${a.nombre} · ${a.curso} · ${a.materias.join(", ")} · ${a.diasSemana} (${a.dias.join(", ")}) · ${a.franja}`;

  /* ---------- Paso 4: lista de alumnos ---------- */
  function pintarLista() {
    const lista = $("lista-alumnos");
    lista.replaceChildren();
    alumnos.forEach((a, i) => {
      const art = document.createElement("article");
      art.className = "ficha-alumno";
      const cab = document.createElement("div");
      cab.className = "ficha-cab";
      const nombre = document.createElement("h4");
      nombre.textContent = a.nombre;
      const curso = document.createElement("span");
      curso.className = "insignia";
      curso.textContent = a.curso;
      cab.append(nombre, curso);
      const datos = document.createElement("dl");
      [["Asignaturas", a.materias.join(", ")], ["Días", a.dias.join(", ")], ["Horario", a.franja]].forEach(([k, v]) => {
        const d = document.createElement("div");
        const dt = document.createElement("dt"); dt.textContent = k;
        const dd = document.createElement("dd"); dd.textContent = v;
        d.append(dt, dd); datos.appendChild(d);
      });
      const acciones = document.createElement("div");
      acciones.className = "ficha-acciones";
      const editar = document.createElement("button");
      editar.type = "button"; editar.textContent = "Editar";
      editar.setAttribute("aria-label", `Editar a ${a.nombre}`);
      editar.addEventListener("click", () => { editando = i; cargarAlumno(a); mostrar(1, true); });
      acciones.appendChild(editar);
      if (alumnos.length > 1) {
        const quitar = document.createElement("button");
        quitar.type = "button"; quitar.textContent = "Quitar";
        quitar.setAttribute("aria-label", `Quitar a ${a.nombre}`);
        quitar.addEventListener("click", () => { alumnos.splice(i, 1); pintarLista(); });
        acciones.appendChild(quitar);
      }
      art.append(cab, datos, acciones);
      lista.appendChild(art);
    });
    $("btn-anadir").hidden = alumnos.length >= MAX_ALUMNOS;
  }
  $("btn-anadir").addEventListener("click", () => {
    editando = null; cargarAlumno(null); mostrar(1, true);
    form.elements.nombre_alumno.focus();
  });

  /* ---------- Validación ---------- */
  function validar(p) {
    if (p === 1) {
      const n = form.elements.nombre_alumno;
      if (!n.value.trim()) { n.setAttribute("aria-invalid", "true"); n.focus(); return error(1, "Escribe el nombre del alumno o alumna."), false; }
      if (!valor("etapa")) return error(1, "Elige la etapa para continuar."), false;
      if (!valor("curso")) return error(1, "Elige el curso para continuar."), false;
    }
    if (p === 2 && !marcados("materias[]").length) return error(2, "Marca al menos una asignatura (o «No lo sé»)."), false;
    if (p === 3) {
      const max = parseInt(valor("dias_por_semana"), 10);
      if (!max) return error(3, "Elige cuántos días a la semana."), false;
      if (marcados("dias[]").length !== max) return error(3, `Marca ${max} días de la semana.`), false;
    }
    if (p === 4) {
      if (!alumnos.length) return error(4, "Añade al menos un alumno."), false;
      const campos = ["nombre_familiar", "telefono"].map((n) => form.elements[n]);
      let primero = null;
      campos.forEach((c) => {
        const mal = !c.value.trim() || (c.name === "telefono" && c.value.replace(/\D/g, "").length < 9);
        c.setAttribute("aria-invalid", mal ? "true" : "false");
        if (mal && !primero) primero = c;
      });
      if (primero) { primero.focus(); return error(4, primero.name === "telefono" && primero.value.trim() ? "Revisa el teléfono: debe tener al menos 9 cifras." : "Rellena los campos que faltan."), false; }
      const email = form.elements.email;
      if (email.value.trim() && !email.checkValidity()) { email.setAttribute("aria-invalid", "true"); email.focus(); return error(4, "Revisa el email o déjalo vacío."), false; }
      if (!form.elements.privacidad.checked) return error(4, "Para enviarlo, acepta la política de privacidad."), false;
    }
    error(p);
    return true;
  }
  form.querySelectorAll(".campos input").forEach((c) => c.addEventListener("input", () => {
    c.removeAttribute("aria-invalid"); error(c.name === "nombre_alumno" ? 1 : 4);
  }));

  btnSig.addEventListener("click", () => {
    if (!validar(actual)) return;
    if (actual === 3) guardarAlumno();
    mostrar(actual + 1, true);
  });
  $("btn-otro").addEventListener("click", () => {
    if (!validar(3)) return;
    guardarAlumno();
    if (alumnos.length >= MAX_ALUMNOS) { mostrar(4, true); return; }
    cargarAlumno(null);
    mostrar(1, true);
    form.elements.nombre_alumno.focus();
  });
  btnAtras.addEventListener("click", () => {
    if (actual === 1 && alumnos.length) { editando = null; mostrar(4, true); return; } // cancelar el alumno nuevo
    if (actual === 4 && cargado !== null) { editando = cargado; cargarAlumno(alumnos[cargado]); } // volver a editar el último
    mostrar(actual - 1, true);
  });
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && actual < pasos.length) { e.preventDefault(); btnSig.click(); }
  });

  /* ---------- Envío ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (actual !== pasos.length) return btnSig.click();
    if (!validar(4)) return;

    const datos = new FormData(form);
    // Los campos del "editor" de alumno no se envían: van ya resumidos en alumno_1, alumno_2…
    ["nombre_alumno", "etapa", "curso", "materias[]", "dias_por_semana", "dias[]", "franja"].forEach((n) => datos.delete(n));
    datos.set("total_alumnos", String(alumnos.length));
    for (let i = 0; i < MAX_ALUMNOS; i++) datos.set(`alumno_${i + 1}`, alumnos[i] ? textoAlumno(alumnos[i]) : "");
    datos.set("resumen", alumnos.map(textoAlumno).join(" | "));
    datos.set("nombre_alumno", alumnos.map((a) => a.nombre).join(", "));

    btnEnviar.disabled = true;
    const original = btnEnviar.innerHTML;
    btnEnviar.textContent = "Enviando…";
    try {
      datos.delete("redirect");
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: datos
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.success) throw new Error(r.message || res.status);
      const nombres = alumnos.map((a) => a.nombre);
      $("exito-nombre").textContent = nombres.length > 1 ? nombres.slice(0, -1).join(", ") + " y " + nombres.at(-1) : nombres[0];
      form.hidden = true;
      document.querySelector(".progreso").hidden = true;
      document.querySelector(".barra").hidden = true;
      const ok = $("exito");
      ok.hidden = false;
      ok.focus();
    } catch (err) {
      error(4, "No se ha podido enviar. Prueba otra vez o escríbenos por WhatsApp al 648 75 02 06.");
      btnEnviar.disabled = false;
      btnEnviar.innerHTML = original;
    }
  });

  filtrarCursos();
  limitarDias();
  mostrar(1, false);
})();

// Menú desplegable en móvil
(function () {
  const boton = document.querySelector(".menu-boton");
  const nav = document.getElementById("menu-principal");
  if (!boton || !nav) return;
  const cerrar = () => { nav.classList.remove("abierta"); boton.setAttribute("aria-expanded", "false"); };
  boton.addEventListener("click", () => {
    const abrir = !nav.classList.contains("abierta");
    nav.classList.toggle("abierta", abrir);
    boton.setAttribute("aria-expanded", String(abrir));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".barra-nav")) cerrar(); });
})();

// Plano: en pantallas estrechas se acerca a la academia para que se lean las calles
(function () {
  const plano = document.querySelector(".plano[data-vb-movil]");
  if (!plano) return;
  const ancho = plano.getAttribute("viewBox"), movil = plano.dataset.vbMovil;
  const mq = matchMedia("(max-width: 600px)");
  const poner = () => plano.setAttribute("viewBox", mq.matches ? movil : ancho);
  poner(); mq.addEventListener("change", poner);
})();
