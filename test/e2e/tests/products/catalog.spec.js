const { test, expect, loadData, logger } = require("../../fixtures/test");

const cases = loadData("catalog");

test.describe("Catálogo de productos", () => {
  for (const data of cases.navigation) {
    test(`CAT-02 Navegación a "${data.enlace}" muestra solo sus productos`, async ({ pages }) => {
      await pages.home.open();

      await logger.step(`Pulsar "${data.enlace}" en la navegación principal`, () =>
        pages.home.header.goToCategory(data.enlace),
      );

      const catalog = pages.catalog(data.ruta);
      await logger.step("Se abre la colección correcta", async () => {
        await catalog.expectAt(data.ruta);
        await catalog.waitUntilReady();
        await catalog.expectHeading(data.titulo);
        // Las categorías dinámicas (/categoria/:slug) siempre titulan la pestaña
        // "Categoría | Distrito Cosmético" (ver DEF-02), así que solo se valida si el dato lo define.
        if (data.tituloPestana) await catalog.expectTitle(data.tituloPestana);
      });

      await logger.step("La grilla contiene exactamente los productos esperados", () =>
        catalog.grid.expectProducts(data.productos),
      );
    });
  }

  for (const data of cases.search) {
    test(`CAT-03 Búsqueda: ${data.caso}`, async ({ pages }) => {
      if (data.defectoConocido) {
        test.info().annotations.push({ type: "defecto", description: data.defectoConocido });
        test.fail(true, data.defectoConocido);
      }
      await pages.home.open();

      await logger.step(`Buscar "${data.termino}"`, () => pages.home.header.search(data.termino));

      await logger.step("Se muestran solo los productos coincidentes", () =>
        pages.home.allProducts.expectProducts(data.productos),
      );
    });
  }

  for (const data of cases.productDetail) {
    test(`CAT-04 Detalle de ${data.caso}`, async ({ pages }) => {
      const catalog = pages.catalog(`/categoria/${data.categoria.toLowerCase()}`);
      await catalog.open();

      if (!data.puedeAgregar) {
        await logger.step("La tarjeta indica que está agotado", () =>
          catalog.grid.expectOutOfStockBadge(data.producto),
        );
      }

      await logger.step(`Abrir el detalle de "${data.producto}"`, () => catalog.grid.openProduct(data.producto));

      await logger.step("El modal muestra nombre, categoría, precio y disponibilidad", () =>
        catalog.productModal.expectProduct({
          nombre: data.producto,
          categoria: data.categoria,
          precio: data.precio,
          disponibilidad: data.disponibilidad,
        }),
      );

      await logger.step("El botón de compra respeta la disponibilidad", async () => {
        if (data.puedeAgregar) await expect(catalog.productModal.addToCartButton).toBeEnabled();
        else await expect(catalog.productModal.addToCartButton).toBeDisabled();
      });

      await logger.step("Cerrar el detalle", () => catalog.productModal.close());
    });
  }
});
