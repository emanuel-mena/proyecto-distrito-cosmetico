// Autenticación programática: genera con la utilidad real del backend el mismo
// token que devuelve /api/auth/login. Evita repetir el login por UI en pruebas
// que no validan el login y no consume el límite de intentos de /api/auth.
require("./env");
const sign = require("../../../src/utils/jwt");

// Debe coincidir con SESSION_KEY de distrito-cosmetico-frontend/src/api/client.js.
const SESSION_KEY = "dcApiSessionV1";

function sessionFor(user) {
  return {
    token: sign({ _id: user._id, rol: user.rol }),
    user: { id: user.id, nombre: user.nombre, correo: user.correo, rol: user.rol },
  };
}

/** storageState de Playwright con la sesión del usuario ya guardada en localStorage. */
function storageStateFor(user, baseURL) {
  return {
    cookies: [],
    origins: [
      {
        origin: new URL(baseURL).origin,
        localStorage: [{ name: SESSION_KEY, value: JSON.stringify(sessionFor(user)) }],
      },
    ],
  };
}

module.exports = { SESSION_KEY, sessionFor, storageStateFor };
