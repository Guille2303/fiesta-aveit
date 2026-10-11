# Fiesta AVEIT

Formulario de inscripción para la fiesta de AVEIT, viernes 4 de diciembre en la sede.

- `index.html`: la página (HTML, CSS y JS en un solo archivo). Se despliega en Vercel.
- `apps-script.gs`: script de Google que guarda cada inscripción como fila en una hoja de Google y el comprobante en Drive.

## Conectar la hoja de Google
1. Crear una hoja de Google. En Extensiones > Apps Script pegar `apps-script.gs`.
2. Implementar > Nueva implementación > Aplicación web. Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
3. Copiar la URL que termina en `/exec` y pegarla en `index.html` en `var ENDPOINT = "..."`.
4. Subir el cambio. Vercel vuelve a publicar solo.

El Excel se baja desde la hoja: Archivo > Descargar > Microsoft Excel.
