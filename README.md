# MarioPass

Extensión de navegador para la gestión de contraseñas.

<img width="757" height="566" alt="marioPass" src="https://github.com/user-attachments/assets/c80f38e1-9b52-47fe-a88a-354121508883" />

## Características

Puedes almacenar hasta 9 contraseñas por personaje/bloque y tienes 9 personajes totales.

*Usuarios:*
al abrir la extensión sale una cuadrícula 3×3 con 9 huecos. Pulsas el número del hueco para entrar en un usuario o crearlo escribiendo solo su nombre y pulsando Enter. Hay un máximo de 9 bloques por usuario.

*Cambiar y borrar usuarios:*
abajo hay un botón «Usuarios» para volver a la selección y otro «Eliminar usuario».

*Personajes:*
cada hueco tiene su personaje fijo: 1 Mario, 2 Luigi, 3 Mario rosa, 4 Yoshi, 5 Princesa, 6 Seta verde, 7 Estrella, 8 Goomba, 9 Bowser.

*Exportar contraseñas*

Dentro de un usuario hay un botón verde «Exportar» en la barra inferior.
Se abre una ventana que muestra una contraseña aleatoria de 24 caracteres.
El botón «Exportar JSON» está deshabilitado hasta que el copiado al portapapeles funcione.
La contraseña solo existe mientras la ventana está abierta. Al cerrarla, se descarta, y la siguiente exportación genera otra distinta.
Al exportar se descarga mariopass-<usuario>-<fecha>.json.
Si el usuario no tiene bloques, avisa y no abre la ventana.

*Importar contraseñas*

En la pantalla de selección de usuario hay un botón azul «Importar JSON». Eliges el archivo, escribes la contraseña y se restaura como un usuario nuevo.
Se coloca en su hueco original si está libre. Si no, usa el primer hueco libre, y avisa si no queda ninguno.
Si la contraseña es incorrecta o el archivo está dañado, lo rechaza sin tocar tus datos.

*Cifrado*

Usa AES-256-GCM con la clave derivada de la contraseña mediante PBKDF2 con 600.000 iteraciones.
El archivo solo guarda los parámetros de cifrado y los datos cifrados, nada en claro.
Con una contraseña de 24 caracteres aleatorios, el punto débil deja de ser la contraseña y pasa a ser dónde la guardas.

## Instalación (modo desarrollador)

1. Clona el repositorio:
   git clone https://github.com/imiliano/marioPass.git

2. Abre Chrome y entra en chrome://extensions
3. Activa el interruptor Developer mode (esquina superior derecha)
4. Haz clic en Load unpacked
5. Selecciona la carpeta que contiene manifest.json (no la carpeta padre)
6. La extensión aparecerá en la lista con su nombre, icono y versión.
7. Refresca la pagina.
