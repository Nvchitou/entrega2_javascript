const IVA = 0.21;
const DESCUENTO_EFECTIVO = 0.10;
const RECARGO_TARJETA_3 = 0.12;

let catalogo = [];
let carrito = [];

const listaProductos = document.getElementById('lista-productos');
const carritoContenedor = document.getElementById('carrito-contenedor');
const resumenDiv = document.getElementById('resumen');
const vaciarBtn = document.getElementById('vaciar-carrito');
const guardarBtn = document.getElementById('guardar-carrito');
const cargarBtn = document.getElementById('cargar-carrito');
const formCheckout = document.getElementById('form-checkout');
const mensajeCheckout = document.getElementById('mensaje-checkout');

// cargar productos desde data file
fetch('./data/products.json')
  .then(resp => resp.json())
  .then(data => {
    catalogo = data;
    renderCatalogo();
    cargarCarritoDesdeLocalStorage();
  })
  .catch(err => {
    console.error('Error cargando productos', err);
    catalogo = [];
    renderCatalogo();
  });

function renderCatalogo() {
  listaProductos.innerHTML = '';
  for (const p of catalogo) {
    const card = document.createElement('div');
    card.className = 'product';
    card.innerHTML = `
      <h3>${p.nombre}</h3>
      <div class="price">$${p.precio}</div>
      <div>Categoria: ${p.categoria}</div>
      <div class="controls">
        <input type="number" min="1" value="1" aria-label="cantidad-${p.id}" />
        <button data-id="${p.id}" class="add">Agregar</button>
      </div>
    `;
    listaProductos.appendChild(card);
  }
  listaProductos.querySelectorAll('button.add').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.dataset.id);
      const input = e.currentTarget.parentElement.querySelector('input[type=number]');
      const cantidad = Number(input.value) || 1;
      agregarAlCarrito(id, cantidad);
    });
  });
}

function agregarAlCarrito(id, cantidad) {
  const producto = catalogo.find(p => p.id === id);
  if (!producto) return;
  const existente = carrito.find(l => l.id === id);
  if (existente) existente.cantidad += cantidad;
  else carrito.push({id:producto.id, nombre:producto.nombre, precio:producto.precio, cantidad});
  renderCarrito();
}

function renderCarrito() {
  carritoContenedor.innerHTML = '';
  if (carrito.length === 0) {
    carritoContenedor.innerHTML = '<p>Carrito vacío</p>';
    resumenDiv.textContent = '';
    return;
  }
  for (const l of carrito) {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div>${l.cantidad} x ${l.nombre}</div>
      <div>$${l.precio * l.cantidad}</div>
      <div><button class="secondary remove" data-id="${l.id}">Eliminar</button></div>
    `;
    carritoContenedor.appendChild(row);
  }
  carritoContenedor.querySelectorAll('button.remove').forEach(b => {
    b.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.dataset.id);
      eliminarDelCarrito(id);
    });
  });
  const subtotal = calcularSubtotal();
  resumenDiv.textContent = `Subtotal: $${Math.round(subtotal)}`;
}

function eliminarDelCarrito(id) {
  carrito = carrito.filter(l => l.id !== id);
  renderCarrito();
}

function calcularSubtotal() {
  let total = 0;
  for (const l of carrito) total += l.precio * l.cantidad;
  return total;
}

function calcularTotal(metodo) {
  const neto = calcularSubtotal();
  const iva = neto * IVA;
  let ajuste = 0;
  if (metodo === 'efectivo') ajuste = -(neto + iva) * DESCUENTO_EFECTIVO;
  else if (metodo === 'tarjeta3') ajuste = (neto + iva) * RECARGO_TARJETA_3;
  const total = neto + iva + ajuste;
  return { neto, iva, ajuste, total };
}

function guardarCarritoEnLocalStorage() {
  localStorage.setItem('miCarrito', JSON.stringify(carrito));
  // aviso sencillo en DOM
  mensajeCheckout.textContent = 'Carrito guardado en localStorage.';
  setTimeout(()=> mensajeCheckout.textContent='', 1500);
}

function cargarCarritoDesdeLocalStorage() {
  const raw = localStorage.getItem('miCarrito');
  if (!raw) return;
  try {
    carrito = JSON.parse(raw);
    renderCarrito();
  } catch(e) {
    console.error('Error parseando localStorage', e);
  }
}

function vaciarCarrito() {
  carrito = [];
  renderCarrito();
}

vaciarBtn.addEventListener('click', () => vaciarCarrito());
guardarBtn.addEventListener('click', () => guardarCarritoEnLocalStorage());
cargarBtn.addEventListener('click', () => cargarCarritoDesdeLocalStorage());

formCheckout.addEventListener('submit', (e) => {
  e.preventDefault();
  if (carrito.length === 0) {
    mensajeCheckout.textContent = 'El carrito está vacío. Agregá productos antes de pagar.';
    return;
  }
  const nombre = document.getElementById('input-nombre').value.trim();
  const metodo = document.getElementById('select-pago').value;
  const { neto, iva, ajuste, total } = calcularTotal(metodo);
  const texto = `Gracias ${nombre}. Total a pagar: $${Math.round(total)} (Neto: $${Math.round(neto)}, IVA: $${Math.round(iva)})`;
  mensajeCheckout.textContent = texto;
  const historial = JSON.parse(localStorage.getItem('historialCompras') || '[]');
  historial.push({ nombre, fecha: new Date().toISOString(), total: Math.round(total), items: carrito });
  localStorage.setItem('historialCompras', JSON.stringify(historial));
  vaciarCarrito();
});