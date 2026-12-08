// PRODUCCIÓN: lo usa `ng build` (configuración production, la que despliega GitHub Actions).
// En desarrollo (`ng serve`) Angular lo reemplaza por environment.development.ts (ver angular.json).
export const environment = {
  production: true,

  apiUrl: 'https://cementerios-portoviejo.duckdns.org/api', //prod => usando oracle (usando duckdns)
};
