# Autoevaluación y decisiones de mejora

## Estado inicial comprobado en el ZIP
Cuatro vistas, CRUD de productos, registro de ventas, 224 registros sintéticos, tres métodos estadísticos, gráficas con Chart.js desde CDN, alertas de inventario, importación/exportación CSV y almacenamiento local. No había regresión, evaluación de errores retrospectiva, comparación automática, simulador, calendario ni sección didáctica. La importación era atómica y omitía duplicados exactos, pero no tenía vista previa. El historial mostraba solo 100 filas sin advertencia. Las ventas de distintas frecuencias podían mezclarse en los indicadores. No se aceptaban ceros. Las alertas se referían a los siete días posteriores al historial, aunque no siempre eran los siete siguientes a la fecha actual.

## Mejoras indispensables
- Validación CSV y vista previa: baja dificultad, alta utilidad; enseña calidad de datos. Se conserva rechazo integral al primer error.
- Aceptar ceros, indicar alcance del historial y separar indicadores diarios: baja dificultad; mejora interpretación y evita confundir ausencia de ventas con ausencia de registros.
- Explicación de modelos y limitaciones: baja dificultad, alto impacto académico.
- Eliminar dependencias CDN: media dificultad; facilita la demostración sin internet. Se sustituyó Chart.js por gráficos Canvas sencillos.

## Mejoras innovadoras implementadas
- Regresión lineal: dificultad media; muestra aprendizaje supervisado básico mediante mínimos cuadrados.
- Comparación temporal con MAE/RMSE y selección automática: media; demuestra evaluación empírica y elección de modelos, no solo cálculo.
- Simulador +/-50%, calendario de demanda y compra sugerida: baja-media; conecta resultados con decisiones reales mediante reglas explícitas.
- Panel con productos de mayor y menor volumen diario y etiquetado de origen: baja; facilita lectura del historial. No normaliza por diferente cobertura histórica.
- Ajustes responsive y sección didáctica: baja-media; mejora presentación, pendiente de inspección visual real.

## Opcionales o futuras
Analizar festivos/promociones; combinar tendencia y estacionalidad; estudiar anomalías; exportar informes; ofrecer limpieza avanzada y errores múltiples por archivo; permitir inventario por recetas; respaldos completos; IndexedDB o servidor. Validar con datos reales y un periodo de prueba independiente. No se implementaron para mantener alcance introductorio.

## Pruebas y límites
La sintaxis JS y las pruebas automatizadas de lógica pasan. Se importaron 10.000 filas sintéticas en una prueba con almacenamiento simulado; no se demuestra capacidad equivalente en todos los navegadores. Chromium bloqueó la navegación local y HTTP local, por lo que no se certifican botones, diseño móvil ni renderizado visual. La prueba de lógica tampoco sustituye pruebas de rendimiento reales. Se conservó la arquitectura HTML/CSS/JS y no se requiere API ni pago. No se conoce la rúbrica docente; no se asigna una calificación inventada.
