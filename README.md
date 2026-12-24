# NimboTweaks

Aplicación de escritorio para Windows 10 y 11. Incluye perfiles reversibles, limpieza de temporales y gestión de programas de inicio.

Las versiones descargables se publican por separado. La carpeta web-demo/ contiene una demo de la interfaz con datos simulados.

## Funciones

- 13 perfiles con vista previa antes de aplicar, y aviso si Windows revierte ajustes.
- Punto de restauración, copias automáticas y deshacer.
- Limpieza con recordatorio semanal, archivos grandes y duplicados (solo muestra).
- Comparador de DNS, lista de juegos de Steam y Epic, gráfica de la última hora.
- Icono en la bandeja, atajos de teclado, favoritos y tema según Windows.
- Espacio por carpeta y apps que usan la red.
- Limpieza de cachés de navegadores, Discord y gráficos, con confirmación.
- Estado del equipo en Inicio y pruebas de Wi-Fi, pérdida de paquetes y velocidad (usan Cloudflare al pulsarlas).
- Más de 200 ajustes reversibles; parte de sus valores viene de Win11Debloat y Winhance.

## Desarrollo

```powershell
npm install
npm start
npm test
npm run dist
```
