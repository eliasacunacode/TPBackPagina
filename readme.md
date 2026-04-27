Tienda de Plantas

Esta es una página frontend para una tienda de plantas.

La página muestra productos cargados desde una API hecha con Node.js, Express y MongoDB.  
Para que funcione correctamente, primero hay que tener corriendo la API en la computadora.

Importante

Esta página se conecta a la API usando esta URL:

const API_BASE = "http://localhost:3000";


Por eso, antes de abrir la página, la API tiene que estar funcionando en:


http://localhost:3000

Cómo usar la página

1. Clonar o descargar la API

Primero hay que descargar el proyecto de la API:

bash
git clone https://github.com/eliasacunacode/TPBack.git


Instalar dependencias:

bash
npm install

Ejecutar la API:

bash
npm run dev


O también:

bash
npm start


La API queda funcionando en:

http://localhost:3000


2. Abrir la página de la tienda

Después hay que abrir este proyecto de la tienda.

Se puede abrir el archivo index.html con Live Server desde Visual Studio Code.

Funciones de la página

La página permite:

- Ver las plantas disponibles.
- Filtrar productos por categoría.
- Agregar productos al carrito.
- Ver el total de la compra.
- Eliminar productos del carrito.
- Vaciar el carrito.
- Ir a pagar.
- Simular pago en efectivo.
- Simular pago por transferencia.
- Simular pago con tarjeta de débito o crédito.
- Elegir cuotas si se paga con tarjeta de crédito.

Funcionamiento del stock

Cuando se agrega un producto al carrito, baja el stock en la API.

Cuando se elimina un producto del carrito, el stock vuelve.

Cuando se vacía el carrito, también vuelve el stock.

Cuando se finaliza la compra, el stock no vuelve porque la compra se considera realizada.

