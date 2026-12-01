# Anticipa · versión académica ampliada
Proyecto de primer semestre, Introducción a la Ingeniería de Inteligencia Artificial.

## Ejecutar
Descomprime todo y abre index.html en Chrome, Edge o Firefox. No hay dependencias externas: los gráficos se dibujan con Canvas y se usa tipografía del sistema. Alternativamente, desde esta carpeta ejecuta `python -m http.server 8000` y abre http://localhost:8000. El almacenamiento depende del origen y navegador.

## Recorrido de sustentación
1. Panel: cuatro productos y 224 registros diarios sintéticos (56 días por producto), con mayor demanda de fin de semana. No son ventas reales.
2. Menú: alta, edición y eliminación de productos; stock manual y margen de seguridad ilustrativo.
3. Ventas: registro manual o CSV. Descarga la plantilla, selecciona un archivo, revisa vista previa e importa. El ejemplo tiene dos registros. Los productos deben existir. Se muestra un máximo de 100 registros recientes; la exportación contiene todos.
4. Predicción: selecciona Hamburguesa de la casa, Día, 7 periodos y Selección automática. El laboratorio compara cuatro métodos en las mismas ventanas históricas y elige el menor MAE. El calendario muestra fechas posteriores al último registro, no necesariamente a hoy.
5. Mueve el simulador a +20% para ver el efecto hipotético sobre inventario y compra.
6. Cómo funciona: explica datos, métodos, evaluación y recomendaciones.

## Métodos
Promedio histórico, móvil de 3 valores, promedio de hasta cuatro mismos días semanales (solo diario), regresión lineal por mínimos cuadrados y selector automático por MAE. La regresión ajusta una pendiente e intercepto a las ventas, un ejemplo básico de aprendizaje supervisado; los otros métodos son estadísticos. La evaluación temporal usa hasta 56 orígenes recientes, exige al menos tres ventanas completas y compara el horizonte solicitado sin incluir las ventas futuras en el ajuste de cada ventana. MAE y RMSE se expresan en unidades. Las ventanas pueden solaparse. La elección y la medición usan las mismas ventanas: no constituyen validación independiente.

## CSV y datos
UTF-8, coma o punto y coma; columnas producto,fecha,periodo,unidades. Fecha AAAA-MM-DD; periodo dia, semana o mes; unidades enteras no negativas. Registra explícitamente los ceros; no se imputan fechas faltantes. Consolida transacciones legítimas idénticas antes de importar: se omiten duplicados exactos producto/fecha/periodo/cantidad. Un registro inválido impide toda la importación; se informa el primer error. Límite de archivo: 4 MB; la cuota real de almacenamiento puede ser menor. La vista previa no modifica datos. Los datos se guardan en localStorage bajo anticipa_v2; la importación no modifica inventarios ni predicciones históricas. No mezcles frecuencias para representar las mismas ventas. Los totales del panel solo usan registros diarios para evitar duplicar datos de frecuencias diferentes. Exporta antes de reiniciar; restaurar demo borra los datos locales.

## Límites
Sin usuarios, nube, clima, festivos, inventario automático ni garantía de ahorro. Ventas observadas pueden subestimar demanda en caso de agotamiento. Los márgenes 5% y 10% y el umbral de exceso son reglas ilustrativas. Los promedios no modelan tendencias; la regresión lineal no modela estacionalidad. Los gráficos locales no tienen todas las interacciones de Chart.js. No se ha verificado visualmente la interfaz en navegador por bloqueo del entorno.

## Pruebas
Desde la carpeta del proyecto: `node pruebas/verificar.cjs`. Usa un DOM y localStorage simulados, no necesita paquetes. `pruebas/resultados.txt` registra la ejecución. Se intentó Chromium con archivo local y servidor local: ambos fueron bloqueados por la política del entorno. Prueba manual recomendada en tu navegador antes de entregar.
