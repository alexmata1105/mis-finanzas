# Instalar Mis Finanzas en tu iPhone desde un ordenador Windows

No hace falta Mac, Xcode ni cuenta de desarrollador. La app no caduca nunca.
Solo hay que subir esta carpeta a internet una vez (gratis, con GitHub Pages) y añadirla a la pantalla de inicio desde Safari.

## Paso 1 · Subir la app (una sola vez, desde el Lenovo)

1. Descomprime `MisFinanzas-web.zip`. Verás 11 archivos sueltos: `index.html`, `app.js`, `engine.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, los tres iconos `.png` e `INSTALAR.md`.
2. Entra en **https://github.com** y crea una cuenta gratuita (*Sign up*).
3. Arriba a la derecha pulsa **+ › New repository**:
   - *Repository name*: `mis-finanzas`
   - Marca **Public** (el plan gratuito solo publica webs de repositorios públicos).
   - Pulsa **Create repository**.
4. En la página del repositorio pulsa el enlace **uploading an existing file**.
5. Selecciona **todos los archivos** (Ctrl + A) y arrástralos a la ventana del navegador. Espera a que se suban y pulsa **Commit changes**.
6. Ve a **Settings › Pages**. En *Build and deployment › Source* elige **Deploy from a branch**, rama **main**, carpeta **/ (root)**, y pulsa **Save**.
7. Espera 1 o 2 minutos y recarga esa página: aparecerá tu dirección, del tipo
   `https://TU-USUARIO.github.io/mis-finanzas/`

> El **código** queda en público, pero **tus datos no**: se guardan solo en tu iPhone y nunca se envían a ningún sitio.

## Paso 2 · Instalarla en el iPhone 11

1. Abre esa dirección en **Safari** (tiene que ser Safari, no Chrome).
2. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba).
3. Baja y pulsa **Añadir a pantalla de inicio** → **Añadir**.
4. Ya tienes el icono **Finanzas**. Ábrela siempre desde ese icono: se abre a pantalla completa, funciona sin internet y no caduca.

## Cosas importantes

- **Usa siempre el icono.** Los datos de la app instalada son independientes de los de Safari.
- **Copia de seguridad:** Perfil › Copia de seguridad › *Guardar copia* y guárdala en Archivos › iCloud Drive. Hazlo de vez en cuando (la app te lo recuerda cada mes).
- **Si borras el icono, iOS borra sus datos.** Antes de borrarla o cambiar de móvil, guarda una copia y luego usa *Restaurar desde una copia*.
- **Actualizaciones:** si algún día cambias archivos, súbelos de nuevo al repositorio (mismos nombres). La app se actualiza sola al abrirla con conexión, sin perder tus datos.
- **Código de bloqueo:** Perfil › Bloqueo con código (4 cifras). Si lo olvidas, solo podrás entrar borrando la app, así que guarda antes una copia.

## Qué no puede hacer una web app en iPhone

Face ID, Siri, widgets, notificaciones en segundo plano y la lectura automática de pagos de Wallet solo están disponibles para apps nativas, que requieren Mac y una cuenta de desarrollador de pago. A cambio, la app avisa dentro de ella al llegar al 80 % y al 100 % de un presupuesto, y se protege con código propio.
