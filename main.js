const API_BASE = "http://localhost:3000";
const API_URL = `${API_BASE}/api`;

let productos = [];
let categorias = [];
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];

document.addEventListener("DOMContentLoaded", async () => {
  const filtroCategoria = document.getElementById("filtroCategoria");
  const formPago = document.getElementById("formPago");
  const metodoPago = document.getElementById("metodoPago");
  const tipoTarjeta = document.getElementById("tipoTarjeta");

  if (filtroCategoria) {
    filtroCategoria.addEventListener("change", renderizarProductos);
  }

  if (formPago) {
    formPago.addEventListener("submit", finalizarCompra);
  }

  if (metodoPago) {
    metodoPago.addEventListener("change", mostrarOpcionesPago);
  }

  if (tipoTarjeta) {
    tipoTarjeta.addEventListener("change", mostrarCuotasTarjeta);
  }

  await cargarCategorias();
  await cargarProductos();
  renderizarCarrito();
});

async function leerRespuesta(respuesta) {
  const texto = await respuesta.text();

  try {
    return texto ? JSON.parse(texto) : {};
  } catch {
    return { message: texto };
  }
}

function normalizarArray(data, posiblesCampos) {
  if (Array.isArray(data)) return data;

  for (const campo of posiblesCampos) {
    if (Array.isArray(data[campo])) return data[campo];
  }

  return [];
}

async function cargarProductos() {
  try {
    const respuesta = await fetch(`${API_URL}/products`);
    const data = await leerRespuesta(respuesta);

    if (!respuesta.ok) {
      throw new Error(data.message || "Error al obtener productos");
    }

    productos = normalizarArray(data, ["products", "productos", "data"]);

    renderizarProductos();
  } catch (error) {
    console.error(error);
    alert("No se pudieron cargar los productos. Revisá que la API esté funcionando.");
  }
}

async function cargarCategorias() {
  try {
    const respuesta = await fetch(`${API_URL}/categories`);
    const data = await leerRespuesta(respuesta);

    if (!respuesta.ok) {
      throw new Error(data.message || "Error al obtener categorías");
    }

    categorias = normalizarArray(data, ["categories", "categorias", "data"]);

    renderizarFiltroCategorias();
  } catch (error) {
    console.error(error);
    alert("No se pudieron cargar las categorías. Revisá que la API esté funcionando.");
  }
}

function renderizarFiltroCategorias() {
  const filtro = document.getElementById("filtroCategoria");

  if (!filtro) return;

  filtro.innerHTML = '<option value="todas">Todas</option>';

  categorias.forEach(categoria => {
    const option = document.createElement("option");

    option.value = categoria._id || categoria.id;
    option.textContent = categoria.name || categoria.nombre;

    filtro.appendChild(option);
  });
}

function renderizarProductos() {
  const contenedor = document.getElementById("listaProductos");
  const filtroCategoria = document.getElementById("filtroCategoria");

  if (!contenedor) return;

  const filtro = filtroCategoria ? filtroCategoria.value : "todas";

  contenedor.innerHTML = "";

  const productosFiltrados = filtro === "todas"
    ? productos
    : productos.filter(producto => obtenerIdCategoriaProducto(producto) === filtro);

  if (productosFiltrados.length === 0) {
    contenedor.innerHTML = "<p>No hay productos cargados.</p>";
    return;
  }

  productosFiltrados.forEach(producto => {
    const idProducto = producto._id || producto.id;
    const nombre = producto.name || producto.nombre || "Sin nombre";
    const descripcion = producto.description || producto.descripcion || "Sin descripción";
    const precio = producto.price ?? producto.precio ?? 0;
    const stock = producto.stock ?? 0;
    const categoria = obtenerNombreCategoriaProducto(producto);
    const imagen = obtenerImagenProducto(producto);

    const div = document.createElement("div");
    div.className = "producto";

    div.innerHTML = `
      <img src="${imagen}" alt="${nombre}" class="producto-img">

      <h3>${nombre}</h3>

      <p>${descripcion}</p>

      <p><strong>Categoría:</strong> ${categoria}</p>

      <p><strong>Stock:</strong> ${stock}</p>

      <p class="precio">$${precio}</p>

      <button onclick="agregarAlCarrito('${idProducto}')" ${stock <= 0 ? "disabled" : ""}>
        ${stock <= 0 ? "Sin stock" : "Agregar al carrito"}
      </button>
    `;

    contenedor.appendChild(div);
  });
}

function obtenerImagenProducto(producto) {
  const imagen = producto.image || producto.imagen;

  if (!imagen) {
    return "https://via.placeholder.com/300x200?text=Sin+imagen";
  }

  if (imagen.startsWith("http")) {
    return imagen;
  }

  return `${API_BASE}${imagen}`;
}

function obtenerIdCategoriaProducto(producto) {
  const categoria = producto.category || producto.categoria;

  if (!categoria) return "";

  if (typeof categoria === "object") {
    return String(categoria._id || categoria.id);
  }

  return String(categoria);
}

function obtenerNombreCategoriaProducto(producto) {
  const categoria = producto.category || producto.categoria;

  if (!categoria) return "Sin categoría";

  if (typeof categoria === "object") {
    return categoria.name || categoria.nombre || "Sin categoría";
  }

  const encontrada = categorias.find(cat => {
    return String(cat._id || cat.id) === String(categoria);
  });

  return encontrada ? encontrada.name || encontrada.nombre : "Sin categoría";
}

async function agregarAlCarrito(id) {
  try {
    const producto = productos.find(item => String(item._id || item.id) === String(id));

    if (!producto) {
      alert("Producto no encontrado");
      return;
    }

    if (producto.stock <= 0) {
      alert("Producto sin stock");
      return;
    }

    const respuesta = await fetch(`${API_URL}/products/${id}/decrease-stock`, {
      method: "PATCH"
    });

    const data = await leerRespuesta(respuesta);

    if (!respuesta.ok) {
      alert(data.message || "No se pudo actualizar el stock");
      return;
    }

    producto.stock = Number(producto.stock) - 1;

    const itemCarrito = carrito.find(item => String(item._id || item.id) === String(id));

    if (itemCarrito) {
      itemCarrito.cantidad += 1;
      itemCarrito.stock = producto.stock;
    } else {
      carrito.push({
        ...producto,
        cantidad: 1
      });
    }

    guardarCarrito();
    renderizarProductos();
    renderizarCarrito();

    alert("Producto agregado al carrito");
  } catch (error) {
    console.error(error);
    alert("Error al agregar producto al carrito");
  }
}

function renderizarCarrito() {
  const tabla = document.getElementById("tablaCarrito");
  const total = document.getElementById("totalCarrito");

  if (!tabla || !total) return;

  tabla.innerHTML = "";

  if (carrito.length === 0) {
    tabla.innerHTML = `
      <tr>
        <td colspan="5">El carrito está vacío.</td>
      </tr>
    `;

    total.textContent = "Total: $0";

    const seccionPago = document.getElementById("pago");

    if (seccionPago) {
      seccionPago.style.display = "none";
    }

    return;
  }

  let totalCompra = 0;

  carrito.forEach(item => {
    const idProducto = item._id || item.id;
    const nombre = item.name || item.nombre || "Sin nombre";
    const precio = item.price ?? item.precio ?? 0;
    const cantidad = item.cantidad || 1;
    const subtotal = precio * cantidad;

    totalCompra += subtotal;

    const fila = document.createElement("tr");

    fila.innerHTML = `
      <td>${nombre}</td>
      <td>$${precio}</td>
      <td>${cantidad}</td>
      <td>$${subtotal}</td>
      <td>
        <button class="btn-eliminar" onclick="eliminarDelCarrito('${idProducto}')">
          Eliminar
        </button>
      </td>
    `;

    tabla.appendChild(fila);
  });

  total.textContent = `Total: $${totalCompra}`;
}

async function eliminarDelCarrito(id) {
  try {
    const itemCarrito = carrito.find(item => String(item._id || item.id) === String(id));

    if (!itemCarrito) {
      alert("Producto no encontrado en el carrito");
      return;
    }

    const cantidadADevolver = itemCarrito.cantidad || 1;

    const respuesta = await fetch(`${API_URL}/products/${id}/increase-stock`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        quantity: cantidadADevolver
      })
    });

    const data = await leerRespuesta(respuesta);

    if (!respuesta.ok) {
      alert(data.message || "No se pudo devolver el stock");
      return;
    }

    carrito = carrito.filter(item => String(item._id || item.id) !== String(id));

    const producto = productos.find(item => String(item._id || item.id) === String(id));

    if (producto) {
      producto.stock = Number(producto.stock) + cantidadADevolver;
    }

    guardarCarrito();
    renderizarProductos();
    renderizarCarrito();

    alert("Producto eliminado del carrito y stock devuelto");
  } catch (error) {
    console.error(error);
    alert("Error al eliminar producto del carrito");
  }
}

async function vaciarCarrito() {
  try {
    if (carrito.length === 0) {
      alert("El carrito ya está vacío");
      return;
    }

    const carritoActual = [...carrito];

    for (const item of carritoActual) {
      const id = item._id || item.id;
      const cantidadADevolver = item.cantidad || 1;

      const respuesta = await fetch(`${API_URL}/products/${id}/increase-stock`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          quantity: cantidadADevolver
        })
      });

      const data = await leerRespuesta(respuesta);

      if (!respuesta.ok) {
        alert(data.message || "No se pudo devolver el stock de un producto");
        return;
      }

      const producto = productos.find(prod => String(prod._id || prod.id) === String(id));

      if (producto) {
        producto.stock = Number(producto.stock) + cantidadADevolver;
      }
    }

    carrito = [];

    guardarCarrito();
    renderizarProductos();
    renderizarCarrito();

    alert("Carrito vaciado y stock devuelto");
  } catch (error) {
    console.error(error);
    alert("Error al vaciar carrito");
  }
}

function mostrarPago() {
  if (carrito.length === 0) {
    alert("Primero agregá productos al carrito");
    return;
  }

  const seccionPago = document.getElementById("pago");
  const mensajeCompra = document.getElementById("mensajeCompra");

  if (mensajeCompra) {
    mensajeCompra.style.display = "none";
    mensajeCompra.innerHTML = "";
  }

  if (seccionPago) {
    seccionPago.style.display = "block";
    seccionPago.scrollIntoView({
      behavior: "smooth"
    });
  }
}

function mostrarOpcionesPago() {
  const metodoPago = document.getElementById("metodoPago").value;
  const datosTarjeta = document.getElementById("datosTarjeta");
  const datosTransferencia = document.getElementById("datosTransferencia");

  if (datosTarjeta) {
    if (metodoPago === "Tarjeta") {
      datosTarjeta.style.display = "block";
    } else {
      datosTarjeta.style.display = "none";
      limpiarDatosTarjeta();
    }
  }

  if (datosTransferencia) {
    if (metodoPago === "Transferencia") {
      datosTransferencia.style.display = "block";
    } else {
      datosTransferencia.style.display = "none";
      document.getElementById("comprobanteTransferencia").value = "";
    }
  }
}

function mostrarCuotasTarjeta() {
  const tipoTarjeta = document.getElementById("tipoTarjeta").value;
  const cuotasTarjeta = document.getElementById("cuotasTarjeta");

  if (!cuotasTarjeta) return;

  if (tipoTarjeta === "Crédito") {
    cuotasTarjeta.style.display = "block";
  } else {
    cuotasTarjeta.style.display = "none";
    document.getElementById("cantidadCuotas").value = "";
  }
}

function limpiarDatosTarjeta() {
  document.getElementById("tipoTarjeta").value = "";
  document.getElementById("cantidadCuotas").value = "";
  document.getElementById("nombreTarjeta").value = "";
  document.getElementById("numeroTarjeta").value = "";
  document.getElementById("vencimientoTarjeta").value = "";
  document.getElementById("codigoTarjeta").value = "";

  const cuotasTarjeta = document.getElementById("cuotasTarjeta");

  if (cuotasTarjeta) {
    cuotasTarjeta.style.display = "none";
  }
}

function finalizarCompra(evento) {
  evento.preventDefault();

  if (carrito.length === 0) {
    alert("No hay productos en el carrito");
    return;
  }

  const nombre = document.getElementById("nombreComprador").value;
  const email = document.getElementById("emailComprador").value;
  const direccion = document.getElementById("direccionComprador").value;
  const metodoPago = document.getElementById("metodoPago").value;
  const mensajeCompra = document.getElementById("mensajeCompra");

  if (!nombre || !email || !direccion || !metodoPago) {
    alert("Completá todos los datos para finalizar la compra");
    return;
  }

  let detallePago = "";

  if (metodoPago === "Tarjeta") {
    const tipoTarjeta = document.getElementById("tipoTarjeta").value;
    const cantidadCuotas = document.getElementById("cantidadCuotas").value;
    const nombreTarjeta = document.getElementById("nombreTarjeta").value;
    const numeroTarjeta = document.getElementById("numeroTarjeta").value;
    const vencimientoTarjeta = document.getElementById("vencimientoTarjeta").value;
    const codigoTarjeta = document.getElementById("codigoTarjeta").value;

    if (!tipoTarjeta) {
      alert("Seleccioná si la tarjeta es débito o crédito");
      return;
    }

    if (tipoTarjeta === "Crédito" && !cantidadCuotas) {
      alert("Seleccioná la cantidad de cuotas");
      return;
    }

    if (!nombreTarjeta || !numeroTarjeta || !vencimientoTarjeta || !codigoTarjeta) {
      alert("Completá todos los datos de la tarjeta");
      return;
    }

    if (numeroTarjeta.length < 12) {
      alert("El número de tarjeta no es válido");
      return;
    }

    if (codigoTarjeta.length < 3) {
      alert("El código de seguridad no es válido");
      return;
    }

    const ultimosNumeros = numeroTarjeta.slice(-4);

    detallePago = `<br>Tipo de tarjeta: ${tipoTarjeta}`;

    if (tipoTarjeta === "Crédito") {
      detallePago += `<br>Cuotas: ${cantidadCuotas}`;
    }

    detallePago += `<br>Tarjeta terminada en: ${ultimosNumeros}`;
  }

  if (metodoPago === "Transferencia") {
    const comprobante = document.getElementById("comprobanteTransferencia").value;

    if (!comprobante) {
      alert("Ingresá el número de comprobante de la transferencia");
      return;
    }

    detallePago = `<br>Comprobante de transferencia: ${comprobante}`;
  }

  let totalCompra = 0;

  carrito.forEach(item => {
    const precio = item.price ?? item.precio ?? 0;
    const cantidad = item.cantidad || 1;

    totalCompra += precio * cantidad;
  });

  const numeroPedido = Math.floor(Math.random() * 100000);

  mensajeCompra.style.display = "block";
  mensajeCompra.innerHTML = `
    Compra realizada correctamente.<br>
    Número de pedido: #${numeroPedido}<br>
    Cliente: ${nombre}<br>
    Email: ${email}<br>
    Dirección: ${direccion}<br>
    Método de pago: ${metodoPago}
    ${detallePago}<br>
    Total pagado: $${totalCompra}
  `;

  carrito = [];

  guardarCarrito();
  renderizarCarrito();

  const seccionPago = document.getElementById("pago");

  if (seccionPago) {
    seccionPago.style.display = "block";
  }

  document.getElementById("formPago").reset();

  document.getElementById("datosTarjeta").style.display = "none";
  document.getElementById("datosTransferencia").style.display = "none";
  document.getElementById("cuotasTarjeta").style.display = "none";

  alert("Compra finalizada correctamente");
}

function guardarCarrito() {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}