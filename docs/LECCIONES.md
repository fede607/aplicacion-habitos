# Lecciones aprendidas (leer antes de tocar la interfaz)

## 1. Ruido de colores y tarjetas repetidas al hacer scroll en Android (dic. 2026)

**Síntoma:** en Hoy, al hacer scroll rápido en el móvil, aparecían franjas de ruido de colores y copias estiradas de tarjetas. Solo en nuestra web, no en otras.

**Causa real:** las tarjetas de hábito en estado «No aplica» llevaban `opacity-70` sobre toda la tarjeta (`<li>`). Una opacidad sobre un elemento con hijos obliga al navegador a dibujarlo en una capa translúcida aparte; en algunos Android esa capa se corrompe al hacer scroll.

**Arreglo:** no usar `opacity` en contenedores con contenido. Atenuar con colores sólidos (`bg-surface-2`, `text-muted`, borde discontinuo).

**Por qué tardamos en verlo (y cómo hacerlo mejor):**
- Se probaron primero cambios «a ciegas» (quitar `backdrop-blur`, sombras, `dvh`→`svh`). Ninguno era la causa. Eran hipótesis, no pruebas.
- Las páginas de prueba no incluían el caso que fallaba (tarjetas «No aplica»). **Una prueba de aislamiento solo vale si reproduce los mismos estados que la pantalla real**: hecho, no hecho, no aplica, numérico, semanal.
- La pista decisiva estaba en las capturas del usuario: las tarjetas afectadas compartían un estado. **Mirar qué tienen en común los elementos afectados antes de cambiar nada.**

## Reglas para próximas actualizaciones de interfaz

1. **Nada de `opacity-*` en tarjetas o contenedores con contenido** (sí en iconos o botones pequeños deshabilitados). Para «apagado», usar colores sólidos.
2. **Evitar `backdrop-blur` y `blur` en elementos fijos o que se desplazan** (cabecera, barra inferior, listas). Usar fondos sólidos.
3. **Probar siempre todos los estados visuales** de un componente en móvil real, no solo el caso feliz: vacío, hecho, no hecho, no aplica, error, cargando.
4. **Un cambio a la vez** cuando se persigue un fallo visual, y comprobar con el usuario antes de encadenar otro.
5. **Pedir capturas y fijarse en el patrón** (¿qué estado, qué componente, qué zona?) antes de proponer arreglos.
6. **No declarar un fallo «arreglado»** sin que el usuario lo confirme en su dispositivo; el navegador de pruebas del servidor no reproduce fallos de GPU.
7. El hook de guardado (`useHabitSync`) acepta una `api` simulada: sirve para probar la pantalla Hoy sin base de datos ni sesión.
