# Fiesta AVEIT

Formulario de inscripción para la fiesta de AVEIT: viernes 4 de diciembre, en la sede.

## Estructura
- `index.html`: contenido de la página.
- `css/styles.css`: estilos.
- `js/app.js`: formulario (validación, comprobante, envío). La configuración está al principio del bloque "Configuración": `ENDPOINT`, `MODO_PRUEBA`.
- `js/confetti.js`: confeti de entrada (se desactiva con "reducir movimiento").
- `apps-script.gs`: script de Google que valida cada inscripción, la agrega a la hoja y guarda el comprobante en Drive.
- `vercel.json`: encabezados de seguridad (CSP, X-Frame-Options, etc.).

## Conectar la hoja de Google
1. Crear una hoja de Google. En Extensiones > Apps Script pegar `apps-script.gs`.
2. Implementar > Nueva implementación > Aplicación web. Ejecutar como: Yo. Acceso: Cualquier usuario.
3. Copiar la URL que termina en `/exec` y pegarla en `js/app.js` (`ENDPOINT`).
4. Cada vez que se cambie el script: Implementar > Administrar implementaciones > editar > Nueva versión.

El Excel se baja desde la hoja: Archivo > Descargar > Microsoft Excel.

## Antes de compartir el enlace
- Poner `MODO_PRUEBA = false` en `js/app.js`. Con `true` se puede enviar varias veces.
- Borrar las filas y los comprobantes de prueba.

## Límites conocidos
- La restricción de una sola inscripción compara nombre y apellido y recuerda al navegador; no hay cuentas de usuario.
- El estado del pago queda en "Revisar": hay que mirar cada comprobante.
- El comprobante se acepta solo como imagen.
