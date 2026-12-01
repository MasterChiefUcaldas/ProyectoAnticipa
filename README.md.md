# ANTICIPA 2.0 — Guía de estudio y sustentación

**Programa:** Ingeniería de Inteligencia Artificial · Primer semestre  
**Asignatura:** Introducción a la Ingeniería de Inteligencia Artificial  
**Proyecto:** Predicción de demanda y apoyo al abastecimiento de restaurantes y bares.

Esta guía se basa en el código y la documentación incluidos en `Anticipa_IA_Primer_Semestre.zip`. Su propósito es que puedas entender el proyecto, ejecutarlo, analizar sus resultados y defenderlo con tus propias palabras.

## 1. Problema y objetivo

Los restaurantes deben decidir cuánto comprar antes de conocer exactamente cuánto venderán. Comprar demasiado puede ocasionar desperdicio; comprar poco puede generar desabastecimiento y pérdida de ventas.

**Objetivo general propuesto:** desarrollar una aplicación web que estime la demanda futura de productos a partir de ventas históricas y genere recomendaciones de abastecimiento mediante métodos estadísticos y aprendizaje automático básico.

Objetivos específicos:
- Registrar, importar y organizar datos históricos.
- Reconocer patrones y tendencias de consumo.
- Comparar métodos predictivos mediante errores históricos.
- Traducir los pronósticos en recomendaciones de inventario.
- Explicar las limitaciones de los resultados.

No se ha demostrado todavía una reducción real de desperdicios o costos: estos son beneficios potenciales.

## 2. Cómo ejecutar el proyecto

1. Descomprime el ZIP completo.
2. Abre la carpeta `PrediccionDemanda`.
3. Abre `index.html` con Chrome, Edge o Firefox.
4. Explora el panel y los datos de demostración.

No necesitas instalar paquetes, contratar servicios ni utilizar una API. La aplicación usa HTML, CSS y JavaScript con gráficos Canvas nativos. Alternativamente, si tienes Python instalado, puedes ejecutar `python -m http.server 8000` desde la carpeta y abrir `http://localhost:8000`.

## 3. Estructura del código

```text
PrediccionDemanda/
├── index.html           Interfaz y estructura de las cinco vistas
├── Css/styles.css       Diseño visual y adaptación de pantallas
├── Js/app.js            Datos, inventario, ventas, CSV, gráficos y eventos
├── Js/models.js         Regresión lineal, evaluación y selección de modelos
├── ejemplo_ventas.csv   Dos registros de ejemplo
├── pruebas/
│   ├── verificar.cjs    Pruebas automatizadas de lógica
│   └── resultados.txt  Resultados registrados
├── README.md            Instrucciones técnicas originales
└── AUDITORIA.md          Justificación de las mejoras
```

HTML define qué aparece en pantalla; CSS define cómo se ve; JavaScript determina cómo responde la página y cómo se realizan los cálculos. No existe un servidor de procesamiento predictivo ni una base de datos externa.

## 4. Recorrido funcional

| Vista | Función |
|---|---|
| Panel de decisiones | Indicadores, ventas por producto, últimas predicciones y alertas de inventario. |
| Menú e insumos | Crear, editar y eliminar productos; indicar existencias y condición de perecedero. |
| Ventas históricas | Registrar ventas manualmente, importar CSV, descargar plantilla y exportar historial. |
| Predicción de demanda | Elegir producto, frecuencia, horizonte y método; consultar pronósticos y recomendaciones. |
| ¿Cómo funciona Anticipa? | Explicación de los fundamentos y proceso predictivo. |

Flujo de funcionamiento:

```text
Ventas históricas → Validación y agrupación → Modelo predictivo
                  → Evaluación de errores → Pronóstico
                  → Recomendación de inventario → Decisión humana
```

## 5. Datos y CSV

CSV significa *Comma-Separated Values* (valores separados por comas). Es un formato de texto tabular, no un algoritmo ni una base de datos. Un restaurante puede exportar sus registros desde una hoja de cálculo o sistema de facturación e importarlos en Anticipa.

```csv
producto,fecha,periodo,unidades
Hamburguesa de la casa,2026-11-30,dia,35
Mojito clásico,2026-11-30,dia,42
```

El programa admite UTF-8, comas o punto y coma. El producto debe existir, la fecha debe ser válida (AAAA-MM-DD), el periodo debe ser `dia`, `semana` o `mes` y las unidades deben ser enteras no negativas. La vista previa no modifica datos. Un error de validación cancela la importación completa; los duplicados exactos se omiten. Consolida transacciones legítimas idénticas antes de importar para no perder ventas. Registra explícitamente los días sin ventas con cero: una fecha ausente no equivale automáticamente a cero.

El CSV de ejemplo tiene dos filas; hipotéticamente otro CSV puede contener miles de filas. El código limita el archivo a 4 MB, pero la cuota real del navegador puede ser menor. El historial visual presenta hasta 100 registros recientes; la exportación incluye todos. No mezcles registros diarios, semanales y mensuales de las mismas ventas.

### Datos de demostración

El programa genera 224 registros sintéticos: cuatro productos, 56 días por producto, del 5 de octubre al 29 de noviembre de 2026. Los productos son Hamburguesa de la casa, Mojito clásico, Cerveza artesanal y Brownie con helado. El patrón incorpora mayor consumo en fines de semana y una ligera tendencia semanal. No son datos de un restaurante real ni son evidencia de precisión comercial.

## 6. Métodos de predicción

### 6.1 Promedio histórico

Suma las ventas observadas y divide por el número de observaciones: `promedio = suma / n`. Con ventas de 20, 30 y 40 unidades, predice 30. Es útil como referencia simple, pero no representa tendencias ni patrones semanales.

### 6.2 Promedio móvil

Utiliza los últimos tres valores. Con 10, 20, 30 y 40 unidades, el siguiente pronóstico es `(20 + 30 + 40)/3 = 30`. Para los siguientes periodos, el código incorpora las estimaciones previas en la ventana. Responde a cambios recientes, pero no representa explícitamente la estacionalidad.

### 6.3 Mismo día de la semana

Promedia hasta cuatro observaciones recientes del mismo día semanal. Si los últimos sábados registraron 40, 50, 60 y 70 unidades, estima 55 para el siguiente sábado. Solo aplica a frecuencia diaria. Permite reconocer la repetición semanal sin utilizar una red neuronal.

### 6.4 Regresión lineal

Es el componente de aprendizaje supervisado básico. Ajusta una recta `y = a + b*x` por mínimos cuadrados, donde x es tiempo, y son ventas, a es intercepto y b es pendiente. En un ejemplo ideal, si los días 0, 1 y 2 registran 10, 20 y 30 unidades, el ajuste es `y = 10 + 10*x` y el día 3 se estima en 40. El programa evita pronósticos negativos limitándolos a cero.

El entrenamiento consiste en estimar los coeficientes a partir de ejemplos históricos conocidos. No usa redes neuronales ni un modelo generativo. Una recta puede capturar tendencias, pero no necesariamente ciclos semanales.

### 6.5 Selección automática

No es un quinto modelo independiente: compara los modelos disponibles y selecciona el de menor MAE en la evaluación retrospectiva. La elección depende del producto, la frecuencia, el horizonte y la información disponible.

## 7. Evaluación de modelos

El laboratorio utiliza ventanas temporales: ajusta cada método con datos anteriores y compara sus pronósticos con observaciones posteriores conocidas. Utiliza el mismo horizonte y las mismas ventanas completas para los competidores. Examina hasta 56 orígenes recientes y exige al menos tres ventanas completas. Las ventanas pueden solaparse.

**MAE:** promedio de los valores absolutos de los errores. **RMSE:** raíz cuadrada del promedio de los errores elevados al cuadrado. Ambas métricas se expresan en unidades de producto; cuanto menores, mejor desempeño en la evaluación realizada.

Ejemplo didáctico: ventas reales 20 y 30; pronósticos 18 y 34. Errores absolutos 2 y 4. MAE = 3; RMSE = raíz de [(4 + 16)/2] = 3.16 unidades aproximadamente.

Resultados registrados en `pruebas/resultados.txt` para hamburguesas, horizonte de siete días y datos sintéticos:

| Método | MAE | RMSE |
|---|---:|---:|
| Mismo día semanal | 1.68 | 2.04 |
| Histórico | 12.84 | 14.52 |
| Lineal | 13.48 | 14.91 |
| Móvil | 15.03 | 18.42 |

El método semanal gana en este ejemplo porque los datos fueron construidos con un patrón semanal. Esto no demuestra que siempre sea superior. La selección y medición utilizan las mismas ventanas: falta una prueba final independiente para estimar mejor la generalización. El gráfico de evaluación representa el último periodo de cada ventana, no todos los pares usados en las métricas.

## 8. Inventario y simulación

El programa suma los pronósticos del horizonte y aplica un margen de seguridad ilustrativo: 5% para productos marcados como perecederos y 10% para los demás. Las compras sugeridas son la diferencia positiva entre inventario objetivo e inventario disponible. El objetivo se redondea hacia arriba.

Ejemplo: demanda prevista de 200 unidades, margen 10%, stock 150. Inventario objetivo = 220; compra sugerida = 70. Si se simula una demanda 20% mayor, la demanda es 240, objetivo 264 y compra sugerida 114.

El simulador permite variaciones hipotéticas desde -50% hasta +50%. No aprende automáticamente el efecto de una promoción: aplica un porcentaje elegido por el usuario. El calendario muestra los periodos posteriores al último registro histórico, no necesariamente posteriores al día de hoy. Las alertas del panel usan el método semanal para siete días y requieren al menos 14 fechas diarias registradas.

## 9. Conceptos de IA que debes dominar

| Concepto | Aplicación en Anticipa |
|---|---|
| Datos de entrada | Fechas y unidades vendidas por producto. |
| Preprocesamiento | Validar, agrupar por fecha y ordenar registros. |
| Variable predictora | Tiempo en la regresión lineal. |
| Variable objetivo | Unidades vendidas. |
| Aprendizaje supervisado | Ajustar los coeficientes con ventas conocidas. |
| Inferencia | Estimar ventas futuras con el método ajustado. |
| Evaluación | Comparar valores estimados con observados. |
| Generalización | Capacidad de funcionar con datos futuros no vistos; aún requiere validación independiente. |
| Apoyo a decisiones | Convertir pronósticos en recomendaciones mediante reglas. |

No toda automatización es IA. Los promedios son métodos estadísticos; la regresión lineal es un modelo básico de aprendizaje supervisado; las reglas de abastecimiento y el simulador son cálculos programados. El proyecto combina estas herramientas.

## 10. Almacenamiento y limitaciones

Se utiliza `localStorage` con la clave `anticipa_v2`, que guarda productos, ventas y predicciones en el navegador. No sincroniza equipos ni usuarios. Exporta los datos antes de restaurar la demostración o borrar el almacenamiento. Importar ventas no descuenta automáticamente el inventario.

Otras limitaciones: no modela explícitamente festivos, clima o promociones; no imputa datos faltantes; las ventas observadas pueden subestimar demanda cuando se agota el stock; el margen de seguridad es una regla ilustrativa, no una optimización validada; no administra recetas ni costos de compra reales. El ranking usa volúmenes diarios acumulados sin normalizar por cobertura histórica.

## 11. Pruebas y verificación antes de entregar

El ZIP contiene resultados de pruebas automatizadas con DOM y almacenamiento simulados: inicialización, regresión, validación, vista previa, duplicados, persistencia, importación de 10.000 filas y llamadas de renderizado. Para repetirlas, si tienes Node.js, ejecuta `node pruebas/verificar.cjs` desde la carpeta del proyecto.

La prueba de 10.000 registros no equivale a una garantía de capacidad en un navegador real. La documentación original indica que la prueba visual con Chromium quedó bloqueada. Antes de entregar, comprueba manualmente navegación, edición de productos, importación del ejemplo, rechazo de un CSV inválido, predicción automática, simulador, exportación, recarga y visualización en celular. Esta guía no afirma que esas pruebas manuales ya se hayan realizado.

## 12. Guion para demostrar el proyecto

1. Explica el problema de abastecimiento y desperdicio.
2. Abre el panel y aclara que los datos iniciales son sintéticos.
3. Muestra cómo importar un CSV y revisar su vista previa.
4. Selecciona Hamburguesa de la casa, frecuencia Día, siete periodos y Selección automática.
5. Explica el MAE, el RMSE y por qué el modelo semanal gana en el ejemplo.
6. Selecciona regresión lineal y explica qué aprende la recta.
7. Mueve el simulador a +20% y muestra el cambio en compra sugerida.
8. Reconoce las limitaciones y propone validar con datos reales.

## 13. Preguntas probables del docente y respuestas para estudiar

**¿Por qué escogiste este problema?** Porque permite convertir datos históricos en información para anticipar decisiones de abastecimiento.

**¿Dónde está la IA?** En el ajuste supervisado de la regresión lineal y en el proceso de evaluación y selección de métodos; no en cada botón o cálculo de la página.

**¿El CSV es el modelo?** No. Es un mecanismo de intercambio de datos que alimenta los métodos de predicción.

**¿Por qué no utilizaste redes neuronales?** Un modelo básico es suficiente para enseñar aprendizaje a partir de datos, interpretación y evaluación en primer semestre. La complejidad por sí sola no garantiza mejor precisión.

**¿Cómo sabes cuál modelo es mejor?** Comparando sus errores en ventanas históricas equivalentes. El menor MAE determina la selección para esa evaluación, no una superioridad universal.

**¿La predicción es exacta?** No. Es una estimación condicionada a la calidad de los datos y a los supuestos del método.

**¿Puede funcionar sin internet?** El diseño no depende de librerías externas ni API. Debe comprobarse su ejecución local en el navegador que se utilizará para la exposición.

**¿Qué harías en una segunda versión?** Validaría con datos reales y un periodo de prueba independiente; después estudiaría festivos, promociones, inventario por recetas y almacenamiento más robusto.

## 14. Ejercicios de autoevaluación

- Calcula a mano un promedio histórico y un móvil de tres valores.
- Explica por qué una tendencia creciente no es igual a un patrón semanal.
- Calcula MAE con tres ventas reales y tres pronósticos inventados para el ejercicio.
- Describe qué pasaría si faltaran los datos de varios sábados.
- Explica cómo cambiaría la compra sugerida al variar el stock y el margen.
- Identifica qué funciones son estadísticas, cuáles son aprendizaje automático y cuáles son reglas.
- Localiza `linearFit`, `evaluateModels`, `importCSV` y `series` en el código y explica qué reciben y qué producen.

## 15. Fuentes internas de esta guía

`README.md`, `AUDITORIA.md`, `index.html`, `Js/app.js`, `Js/models.js` y `pruebas/resultados.txt` del ZIP Anticipa_IA_Primer_Semestre. Los ejemplos matemáticos y las preguntas de estudio se añadieron con finalidad pedagógica; no son resultados adicionales de pruebas. No se conoce la rúbrica oficial del docente.
