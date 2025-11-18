// Mauricio A. Sonda Cahuich
const API_URL = "https://fi.jcaguilar.dev/v1/escuela/persona";

const tabla = document.querySelector("#tablaPersonas tbody");
const mensajeCarga = document.getElementById("mensajeCarga");
const modal = document.getElementById("modal");
const form = document.getElementById("formPersona");

const btnNuevo = document.getElementById("btnNuevo");
const btnCargar = document.getElementById("btnCargar");
const btnCancelar = document.getElementById("btnCancelar");

const id_persona = document.getElementById("id_persona");
const nombre = document.getElementById("nombre");
const apellido = document.getElementById("apellido");
const fh_nac = document.getElementById("fh_nac");
const id_rol = document.getElementById("id_rol");

btnNuevo.title = "Agregar nueva persona";
btnCargar.title = "Recargar lista";

function pick(o, keys) {
  for (const k of keys) {
    if (o && Object.prototype.hasOwnProperty.call(o, k)) return o[k];
  }
  return undefined;
}

function mostrarCarga(on) {
  mensajeCarga.classList.toggle("oculto", !on);
}

function mostrarModal(titulo = "Nueva Persona") {
  document.getElementById("tituloModal").innerText = titulo;
  modal.classList.remove("oculto");
}

function ocultarModal() {
  modal.classList.add("oculto");
  form.reset();
  id_persona.value = "";
  document.querySelectorAll("input[name='sexo']").forEach(r => r.checked = false);
}

function textoRol(id) {
  const n = parseInt(id);
  switch (n) {
    case 1: return "Alumno";
    case 2: return "Profesor";
    case 3: return "Administrativo";
    case 4: return "Otro";
    default: return id ?? "";
  }
}

function extractList(json) {
  if (Array.isArray(json)) return json;
  if (json == null) return [];
  if (Array.isArray(json.data)) return json.data;
  if (Array.isArray(json.results)) return json.results;
  for (const k of Object.keys(json)) {
    if (Array.isArray(json[k])) return json[k];
  }
  return [];
}

// Cargar personas (GET)
async function cargarPersonas() {
  mostrarCarga(true);
  try {
    const res = await fetch(API_URL);
    const json = await res.json();
    console.log("Respuesta GET:", json);
    const lista = extractList(json);
    tabla.innerHTML = '';

    if (!lista.length) {
      tabla.innerHTML = `<tr><td colspan="7" style="text-align:center">No hay registros</td></tr>`;
      return;
    }

    lista.forEach(p => {
      const id = pick(p, ['id_persona','id','persona_id','person_id']);
      const rolId = pick(p, ['id_rol','rol','role']) ?? '';
      const nombreVal = pick(p, ['nombre']);
      const apellidoVal = pick(p, ['apellido']);
      const sexoVal = pick(p, ['sexo']);
      const fechaVal = pick(p, ['fh_nac']);

      const tr = document.createElement('tr');

      const tdId = document.createElement('td'); tdId.textContent = (id === undefined ? '' : id); tr.appendChild(tdId);
      const tdNom = document.createElement('td'); tdNom.textContent = nombreVal; tr.appendChild(tdNom);
      const tdApe = document.createElement('td'); tdApe.textContent = apellidoVal; tr.appendChild(tdApe);
      const tdSexo = document.createElement('td'); tdSexo.textContent = sexoVal; tr.appendChild(tdSexo);
      const tdFecha = document.createElement('td'); tdFecha.textContent = fechaVal; tr.appendChild(tdFecha);
      const tdRol = document.createElement('td'); tdRol.textContent = textoRol(rolId); tr.appendChild(tdRol);

      const tdAcc = document.createElement('td');

      // Boton editar
      const btnEdit = document.createElement('button');
      btnEdit.textContent = '✏️';
      btnEdit.title = 'Editar';
      btnEdit.classList.add('btnEditar');
      btnEdit.addEventListener('click', () => {
        //relleno automaticamente el formulario con los datos existentes
        id_persona.value = id ?? '';
        nombre.value = nombreVal;
        apellido.value = apellidoVal;
        fh_nac.value = fechaVal;
        id_rol.value = rolId ?? '';
        document.querySelectorAll("input[name='sexo']").forEach(r => r.checked = (r.value === sexoVal));
        mostrarModal('Editar Persona');
      });
      tdAcc.appendChild(btnEdit);

      // Boton eliminar
      const btnDel = document.createElement('button');
      btnDel.textContent = '🗑️';
      btnDel.title = 'Eliminar';
      btnDel.classList.add('btnEliminar');
      if (id === undefined) {
        btnDel.disabled = true;
        btnDel.title = 'ID no disponible';
        console.warn('Fila sin id, no se puede eliminar:', p);
      } else {
        btnDel.addEventListener('click', () => eliminarPersona(id));
      }
      tdAcc.appendChild(document.createTextNode(' '));
      tdAcc.appendChild(btnDel);

      tr.appendChild(tdAcc);
      tabla.appendChild(tr);
    });

  } catch (err) {
    console.error('Error en cargarPersonas():', err);
    alert('Error al cargar los datos');
  } finally {
    mostrarCarga(false);
  }
}

// Submit para CREATE / UPDATE
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const sexoSel = document.querySelector("input[name='sexo']:checked");
  if (!nombre.value || !apellido.value || !sexoSel || !fh_nac.value || !id_rol.value) {
    alert('Rellena todos los campos requeridos');
    return;
  }

  const payload = {
    nombre: nombre.value.trim(),
    apellido: apellido.value.trim(),
    sexo: sexoSel.value,
    fh_nac: fh_nac.value,
    id_rol: parseInt(id_rol.value)
  };

  mostrarCarga(true);
  try {
    if (!id_persona.value) {
      // CREATE (POST)
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const txt = await res.text();
      if (!res.ok) {
        console.error('POST error body:', txt);
        throw new Error(`POST falló: ${res.status} ${txt}`);
      }
    } else {
      // UPDATE (PATCH)
      payload.id_persona = parseInt(id_persona.value);
      const res = await fetch(API_URL, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const txt = await res.text();
      if (!res.ok) {
        console.error('PATCH error body:', txt);
        throw new Error(`PATCH falló: ${res.status} ${txt}`);
      }
    }

    ocultarModal();
    await cargarPersonas();
  } catch (err) {
    console.error('Error guardando:', err);
    alert('Error al guardar');
  } finally {
    mostrarCarga(false);
  }
});

// Eliminar (DELETE)
async function eliminarPersona(id) {
    if (!confirm('¿Eliminar este registro?')) return;
    mostrarCarga(true);
  
    try {
      const res = await fetch(API_URL, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_persona: parseInt(id) })
      });
  
      const text = await res.text();
  
      if (!res.ok) {
        console.error('DELETE error:', res.status, text);
        throw new Error(`Error ${res.status}: ${text}`);
      }
  
      console.log('DELETE ok:', text);
      await cargarPersonas();
  
    } catch (err) {
      console.error('Error al eliminar:', err);
      alert('Error al eliminar persona');
    } finally {
      mostrarCarga(false);
    }
  }

// Eventos
btnNuevo.addEventListener('click', () => { ocultarModal(); mostrarModal('Nueva Persona'); });
btnCancelar.addEventListener('click', ocultarModal);
btnCargar.addEventListener('click', cargarPersonas);

// Al iniciar carga automaticamente los datos con cargarPersonas()
window.addEventListener('DOMContentLoaded', () => {
  ocultarModal();
  cargarPersonas();
});