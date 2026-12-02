# Pruebas E2E de interfaz (Playwright)

Suite End-to-End que valida Distrito Cosmético desde el navegador: la SPA en Vue, la API
Express y MongoDB funcionando juntas. Forma parte de la batería de pruebas del repositorio
junto con las pruebas unitarias (`test/unit`), de API (`test/api-tests`) y de rendimiento
(`test/jmeter`), y se ejecuta en GitHub Actions en cada push y pull request.

## Ejecución

```bash
npm ci
npx playwright install chromium   # solo la primera vez
npm run test:e2e                  # suite completa (headless)
npm run test:e2e:headed           # con el navegador visible
npm run test:e2e:ui               # modo interactivo de Playwright
npm run test:e2e:report           # abre el último reporte HTML
```

La suite levanta su propio servidor (`test/e2e/utils/start-server.js`): si `public/` no
existe compila la SPA con `npm run build`, y arranca Express (API + SPA en el mismo origen)
contra una base aislada. Antes de cada prueba esa base se reinicia con `data/seed.json`, y
al terminar la suite se elimina.

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `E2E_MONGODB_URI` | Servidor MongoDB para la suite | `MONGODB_URI` o `mongodb://127.0.0.1:27017` |
| `E2E_DB_NAME` | Base aislada; debe contener `e2e` o `test` | `distrito-cosmetico-e2e` |
| `E2E_PORT` | Puerto del servidor de pruebas | `3100` |
| `E2E_BASE_URL` | Probar un servidor ya desplegado (no se levanta uno propio) | — |
| `E2E_DATA_DIR` | Carpeta alternativa con los JSON de datos | `test/e2e/data` |
| `E2E_BUILD=1` | Fuerza recompilar la SPA antes de probar | — |
| `E2E_KEEP_DB=1` | Conserva la base al terminar para depurar | — |

## Arquitectura

```text
test/
|-- config/playwright.config.js   # configuración: servidor, reporteros, evidencias
`-- e2e/
    |-- global-setup.js           # valida entorno y conectividad con la base
    |-- global-teardown.js        # elimina la base E2E
    |-- data/                     # datos externos (data-driven), un JSON por dominio
    |-- fixtures/test.js          # fixtures: base reiniciada, Page Objects, sesiones
    |-- pages/                    # Page Object Model: una clase por página
    |   `-- components/           # componentes compartidos (header, modal, toast...)
    |-- tests/                    # especificaciones por flujo de negocio
    |   |-- login/  products/  cart/  checkout/  admin/
    |   `-- smoke.spec.js
    `-- utils/                    # entorno, base de datos, sesión, logger, montos
```

**Page Object Model.** Cada vista de la SPA es una clase (`HomePage`, `CatalogPage`,
`LoginPage`, `CartPage`, `AccountPage`, `AdminPage`) que hereda de `BasePage`. Los
localizadores se declaran en el constructor, las acciones son métodos (`login`,
`addProductToCart`, `checkout`, `changeOrderStatus`...) y las verificaciones reutilizables
empiezan por `expect`. Los elementos presentes en varias vistas son componentes
(`HeaderComponent`, `ProductGridComponent`, `ProductModalComponent`, `ToastComponent`,
`ConfirmDialogComponent`). Las pruebas solo orquestan pasos y nunca contienen selectores.

**Localizadores.** Se priorizan roles y textos accesibles (`getByRole`, `getByLabel`) tal
como los percibe el usuario, sin modificar el frontend. Las clases CSS solo se usan donde
la SPA no expone un rol (tarjetas, montos, toasts) y quedan encapsuladas en los Page
Objects.

**Data-driven.** Los escenarios se generan a partir de `data/*.json`: agregar un objeto a
un arreglo crea una prueba nueva sin tocar código. `E2E_DATA_DIR` permite ejecutar la misma
suite con otro juego de datos.

| Archivo | Contenido |
| --- | --- |
| `seed.json` | Usuarios, categorías, productos y órdenes con que se reinicia la base |
| `auth.json` | Logins válidos/inválidos, validaciones de formularios, registro, rutas protegidas |
| `catalog.json` | Secciones de inicio, navegación, búsquedas, detalle y moneda |
| `cart.json` | Productos y mensajes de los flujos de carrito |
| `checkout.json` | Compras, datos de entrega inválidos y stock insuficiente |
| `admin.json` | Producto, categoría y cambio de estado de orden |

**Esperas y elementos dinámicos.** No hay esperas fijas. Se usan aserciones web-first de
Playwright (reintentan hasta el timeout), `waitForResponse`/`waitForRequest` cuando el
resultado depende de una llamada a la API (búsqueda con debounce, guardado en el panel) y
`expect.poll` para montos recalculados y para verificar persistencia en MongoDB.

**Aislamiento.** Las pruebas comparten una base, por eso corren con un worker y cada una
parte de `seed.json` (fixture automático `seed`). Para no repetir el login por UI fuera de
las pruebas de autenticación, `sessionAs(usuario)` abre un contexto nuevo con la sesión ya
guardada, usando el mismo generador de JWT del backend. Esto también evita el límite de 20
intentos cada 15 minutos de `/api/auth`.

**Dependencia externa.** `/api/currency/convert` consulta un servicio público de tipos de
cambio; `CUR-01` simula solo esa respuesta con `page.route` para que el resultado sea
repetible. El resto de los flujos usa el backend real.

**Reportes y evidencias** (en `reports/e2e/`, publicados como artefacto en GitHub Actions):

- `html/`: reporte HTML con pasos (`test.step`), capturas de cada prueba, traza y video de
  los fallos.
- `junit.xml` y `results.json`: resultados para CI.
- `execution.log`: log cronológico de pasos, resultados y errores del navegador.
- Consola: reportero `list`.

## Casos mínimos del sistema

El conjunto mínimo se derivó de las reglas de negocio que implementa el sistema (vistas,
stores, guardas del router y controladores), no del mínimo de la consigna: cada caso cubre
una regla que ningún otro caso verifica. Son 24 casos que, con sus variantes de datos,
producen 39 ejecuciones.

| ID | Caso | Tipo | Regla del sistema que protege |
| --- | --- | --- | --- |
| CAT-01 | La tienda carga con encabezado, banners y secciones | + | Disponibilidad básica (smoke) |
| AUTH-01 | Login exitoso (cliente / administrador) | + | JWT, saludo, enlace Admin según rol, sesión persistente |
| AUTH-02 | Login rechazado (contraseña incorrecta / usuario inexistente) | − | 401 sin revelar cuál dato falló |
| AUTH-03 | Validación del formulario de login (3 variantes) | − | Validación en cliente sin llamar a la API |
| AUTH-04 | Registro exitoso y primer login | + | Alta como `cliente`, contraseña cifrada |
| AUTH-05 | Registro con correo duplicado | − | 409 y aviso al usuario |
| AUTH-06 | Validación del formulario de registro (4 variantes) | − | Nombre, correo, longitud y confirmación de contraseña |
| AUTH-07 | Ruta protegida exige login y regresa al destino | + | Guarda `requiresAuth` y parámetro `redirect` |
| AUTH-08 | Cerrar sesión | + | Limpieza de sesión y re-protección de rutas |
| AUTH-09 | Cliente no entra al panel de administración | − | Guarda `requiresAdmin` |
| CAT-02 | Navegación por colección (2 categorías + promociones) | + | Filtros por categoría y promoción |
| CAT-03 | Búsqueda (coincidencia, sin resultados, sin tildes) | +/− | Búsqueda en cliente y en API |
| CAT-04 | Detalle de producto (disponible / agotado) | +/− | Precio, disponibilidad y bloqueo de compra sin stock |
| CUR-01 | Cambio de moneda (servicio OK / caído) | +/− | Conversión, respaldo a colones y preferencia persistente |
| CART-01 | Invitado agrega producto y persiste al recargar | + | Carrito de invitado en `localStorage` |
| CART-02 | Cantidades y tope de stock | +/− | Recalcular subtotal/total y no superar el stock |
| CART-03 | Eliminar línea y vaciar carrito (con cancelación) | + | Carrito persistente en MongoDB y confirmación |
| CART-04 | Invitado debe iniciar sesión para comprar | − | Redirección a login y fusión del carrito invitado |
| CHK-01 | Compra exitosa | + | Orden creada, stock descontado, carrito vacío, historial |
| CHK-02 | Datos de entrega obligatorios (3 variantes) | − | Teléfono y dirección requeridos |
| CHK-03 | Stock insuficiente al confirmar | − | Compra concurrente: 409, sin orden y sin perder el carrito |
| ADM-01 | Crear producto | + | CRUD de productos visible en el catálogo público |
| ADM-02 | Crear categoría | + | Categoría activa aparece en la navegación |
| ADM-03 | Cambiar estado de una orden | + | Estado persistido y visible para el cliente |

Validaciones obligatorias de la consigna y dónde se cubren:

- **Elementos visibles en UI:** CAT-01, CAT-04, AUTH-09, CART-02 (botón deshabilitado).
- **Mensajes de error o éxito:** AUTH-02/03/04/05/06, CART-01/03/04, CHK-01/02/03, CUR-01.
- **Navegación entre páginas:** AUTH-01/07/08/09, CAT-02, CART-01/04, CHK-01, ADM-02.
- **Persistencia de datos en el flujo:** AUTH-01, AUTH-04, CART-01/03/04, CHK-01/03, ADM-01/02/03, CUR-01.

## Defectos detectados

| ID | Defecto | Prueba |
| --- | --- | --- |
| DEF-01 | Buscar "serum" muestra un instante el "Sérum Hidratante..." y luego "No encontramos productos". La SPA filtra sin tildes y sin distinguir mayúsculas, pero 300 ms después reemplaza la lista con la respuesta de `/api/products?search=`, que usa una expresión regular sensible a tildes y solo busca por nombre. | `CAT-03 Búsqueda: término sin tildes`, marcada con `test.fail()`: pasa mientras el defecto exista y avisará cuando se corrija. |
| DEF-02 | Severidad baja: las categorías dinámicas (`/categoria/:slug`) titulan la pestaña siempre "Categoría \| Distrito Cosmético" en lugar del nombre de la categoría, porque el router usa el `meta.title` fijo de la ruta. | `CAT-02` valida el título solo cuando el dato define `tituloPestana` (Promociones). |
