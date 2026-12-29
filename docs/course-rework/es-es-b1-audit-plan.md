# Español de España B1 — audit and rework plan

## Scope and safety
- Course: `Español de España B1`
- Production course ID: `5b2d5958-a256-4751-86e6-bcafabd65f21`
- Current published course: 60 lessons, `mova-universal-v1`
- Work branch: `course/es-b1-rework-preview`
- This document is planning only. Do not write to production Supabase or change published lesson rows as part of this work.

## Preserve
- All 60 lesson numbers and their existing thematic progression.
- Spain Spanish, including `vosotros` forms and Spain-specific usage.
- Existing universal lesson format and renderer.
- Student answers, progress, resume state, and synchronization.
- Optional spoken or typed responses wherever the task supports them.
- Existing DELE-oriented work in lessons 57–60, improving its quality rather than removing it.

## Audit findings (read-only production inspection)
- Lessons 1–20 generally contain 94 exercises each.
- Lessons 21–60 generally contain 26 exercises each.
- Lesson 1 contains 62 multiple-choice items, 12 dictations, 7 writing items, 4 ordering items, 6 matching items, one flashcard set, one memory set, and one speech item.
- Lessons 2–3 show the same high-volume pattern: over 60 multiple-choice items and 11–13 dictations each.
- From lesson 21 onward, sampled lessons commonly contain 13–15 dictation items, one flashcard set, one memory set, one matching set, a small number of ordering/writing items, and only 3 multiple-choice items.
- The sampled lesson records have no `dialogues` array content despite dialogue-first goals.
- The lesson topics already form a useful progression: biography and habits; past narration; housing/work/study; future and advice; health and everyday services; subjunctive, opinions and debate; technology/ecology; agreements and conflict; administration, banking and news; relationships, culture, Spain-specific colloquialisms and vosotros; formal correspondence, complaints and DELE practice.

## Pedagogical direction
Replace volume-for-volume repetition with a smaller number of purposeful, varied tasks. Each lesson should normally include:
1. A short communicative situation and a clear real-world outcome.
2. Contextual vocabulary in useful chunks, not isolated word drilling.
3. A natural dialogue or listening text with comprehension checks.
4. One focused language point taught through examples and immediate use.
5. Controlled practice with meaningful variation (not repeated copies of the same prompt).
6. A reconstruction, response-selection, or information-gap task.
7. A substantial speaking task with a typed alternative.
8. A short written transfer task where appropriate.
9. Brief feedback/explanations for likely errors and a retrieval/review task.

Use games (memory, matching, word search/letter soup) selectively as reinforcement, not as the bulk of a lesson. Ensure tasks test different skills and do not merely repeat the same vocabulary-answer pairs.

## Content quality checks
- Natural contemporary Spanish from Spain; use `vosotros` consistently where the context calls for it.
- Avoid accidentally introducing Latin-American-only forms or vocabulary into this course.
- Check CEFR B1 appropriateness, progression, answer keys, distractors, accents, punctuation, and Russian translations.
- Listening/speech tasks must have meaningful prompts and usable stimuli; do not label a text-only item as listening.
- Accept reasonable variants in free responses where the renderer supports them.
- Preserve stable exercise identities or provide an explicit migration strategy before changing task indices, so saved answers are not silently attached to different questions.

## Safe implementation sequence
1. Inspect the exact package schema and renderer validation rules.
2. Export the current 60-lesson package read-only and retain it as a baseline.
3. Map all lesson content and exercise identity before editing.
4. Rework a small pilot block first (lessons 1–3), validate the package locally/against tests, and inspect the Preview deployment.
5. Compare the pilot against the baseline for lesson numbering, task IDs, renderer compatibility, progress and resume behavior.
6. Extend the same reviewed pattern to lessons 4–60 in thematic batches.
7. Keep all database writes out of production. A future content import must target an isolated test database or remain a downloadable draft package until a safe target is available.
8. Do not merge or deploy content changes to production without explicit approval.

## Acceptance criteria
- Exactly 60 lessons; day numbers remain 1–60.
- Every lesson validates as `mova-universal-v1`.
- No unintended change to course identity, language, level, or published status.
- Meaningful balance of listening, reading, dialogue, speaking, writing, and focused practice.
- No mechanical repetition masquerading as lesson length.
- Student progress and saved work are not corrupted by changed task identities.
- Preview build and relevant automated tests pass.

## Preferred interaction pattern: listen and reconstruct
A demonstrated exercise pattern worth retaining and expanding:
- Play a short spoken sentence or dictation.
- Present its words as separate, shuffled, tappable tiles.
- Let the learner assemble the sentence in the intended order.
- Provide clear `Reiniciar` and `Comprobar` actions.
- Show concise feedback after checking; allow another attempt.
- Keep the interaction compact and mobile-friendly.

Pedagogical use:
- Trains listening comprehension, phrase-level understanding, syntax, and word order together.
- Prefer natural B1 utterances in context (short exchanges, reactions, explanations, requests), not isolated artificial sentences.
- Gradually increase difficulty: shorter clauses first; then connectors, pronouns, subordinate clauses, past narration, and Spain-specific `vosotros` forms.
- Include distractors only when they test a clear listening distinction; avoid making the task a guessing puzzle.
- Vary voices/speeds where audio assets support it, and offer replay.
- Use this as one of several task types, not as another repetitive drill. Preserve the existing exercise identity/progress safeguards when editing tasks.

## Replacement priority
When an existing exercise is a low-value repetitive drill (for example, another isolated multiple-choice or simple vocabulary-recognition item that tests the same material again), prefer replacing it with the listen-and-reconstruct interaction above. The aim is not to convert every task into word tiles: retain varied reading, dialogue comprehension, meaningful choice, free response, speaking, and writing. Replace redundant items first, especially where several consecutive tasks test the same words or grammar point without adding a new skill. Keep the original lesson objective and difficulty, and protect saved-answer identity/progress before changing task order or indices.


## Pilot content prepared (draft branch only)
Three lesson drafts are now prepared under `docs/course-rework/es-es-b1/`:
- `day-01-biografia-pilot.json`: 12 varied tasks, including 6 listen-and-reconstruct sentence tasks, a dialogue, contextual comprehension, vocabulary, writing and NIKA speaking.
- `day-02-personalidad-pilot.json`: 11 tasks focused on ser/estar in personality and temporary states, with a natural dialogue and several listening reconstructions.
- `day-03-habitos-pilot.json`: 11 tasks focused on soler + infinitivo, frequency and routines, including `vosotros` practice and a natural dialogue.

All three drafts passed structural checks against the inspected `mova-universal-engine.js` contract: allowed task kinds, required prompts/answers, layout references, choice answer membership, order token/answer alignment, vocabulary/dialogue pairs, and dictation audio stimulus. This is a schema-level check only; it does not yet prove visual rendering, audio playback, scoring, or progress behavior in the browser.

The drafts are not imported and do not replace any published lesson. Existing production lessons and student progress remain untouched. Because the current progress key is based on lesson day and exercise index, replacing tasks in-place could attach old saved answers to different questions. A safe import requires a separate test course/database or a deliberate progress migration strategy.


## Expanded B1 pilot: lessons 01–14
The pilot now contains lesson drafts 01–14 in `docs/course-rework/es-es-b1/`. The drafts preserve the source course's day numbers and themes while increasing communicative and grammatical demand.

- 01–03: biography, personality, habits — richer self-description, ser/estar nuance, soler, connectors and sustained speaking.
- 04–07: childhood, experiences, today, unexpected events — imperfecto/indefinido contrast, present perfect in Peninsular Spanish, narration and problem-solving.
- 08–10: travel, memories, stories — hace/desde hace/llevar, pluscuamperfecto, narrative cohesion, contrast and consequence.
- 11–14: renting, neighbours, employment, university — relative clauses and subjunctive for non-specific needs, polite requests, por/para, interviews, project planning and duration structures.

Current draft inventory: 14 lessons, each with a focused grammar explanation, contextual vocabulary, a reading passage, a four-turn dialogue, NIKA conversation instructions, and 9–12 varied exercises. Most lessons include sentence reconstruction from TTS, contextual comprehension, controlled grammar, and a free production task.

A structural audit of all 14 JSON drafts passed: format, required fields, layout keys, vocabulary/dialogue pairs, choice options, order token alignment and dictation stimulus types. This is not browser QA and does not validate audio output, scoring or persistence.

Next work: continue reviewing the remaining source lesson themes in batches, build the next drafts with a gradual B1 progression, then create a separate test course/fixture and run browser-level checks. No production rows have been updated.


## Expanded B1 pilot: lessons 15–21
The next seven drafts are now prepared on the isolated content branch:
- 15: Repaso de los pasados — contrast of perfecto, indefinido, imperfecto and pluscuamperfecto in connected narration.
- 16: Planes y proyectos — future plans, negotiation and temporal clauses with present subjunctive.
- 17: Predicciones y probabilidad — present/future conjecture, probability markers and evidence-based inference.
- 18: Sueños y escenarios hipotéticos — conditional, imperfect subjunctive and hypothetical situations.
- 19: Consejos y recomendaciones — advice formulas, subjunctive after recommendations and register/softening.
- 20: Salud y bienestar — symptom description, polite consultation, imperatives and pronoun placement.
- 21: En la farmacia — instructions, prohibitions, clarification and checking comprehension.

Each lesson contains 9–10 varied exercises, contextual vocabulary with Russian glosses, a reading, a four-turn dialogue, and NIKA interaction guidance. The new batch retains Spain Spanish, including vosotros forms where contextually relevant.

A structural audit was run on all seven JSON files: format/day, exercise count, required fields, vocabulary pairs, dialogue structure, choice answer membership, order-task token alignment and TTS stimulus, plus layout references. One accent/token mismatch in lesson 18 was corrected and rechecked. This remains a structural audit only; browser rendering, audio playback, scoring, NIKA behavior and progress persistence still require isolated browser QA.

Current inventory: 21 of 60 lessons drafted on `course/es-b1-rework-preview`. No production lesson rows have been changed.


## Expanded B1 pilot: lessons 22–30
Nine additional drafts have been prepared on the isolated branch:
- 22: Cocina y recetas — sequencing instructions and direct/indirect object pronouns.
- 23: En un restaurante — polite requests, corrections to an order and combined object pronouns.
- 24: Cambios y devoluciones — passive-reflexive notices and consumer complaints.
- 25: Amistad y relaciones — present subjunctive after evaluation and requests; boundaries and reconciliation.
- 26: Deseos y celebraciones — infinitive vs subjunctive according to subject, invitations and wishes.
- 27: Emociones y reacciones — emotional reactions and perfect subjunctive for prior events.
- 28: Dudas y fiabilidad — indicative/subjunctive contrast and source verification.
- 29: Madrid y la vida urbana — integrated city navigation, plans, requests and vosotros instructions.
- 30: Evaluación integrada — integrated narration, proposals, negotiation and reflection.

Each draft contains 9 varied tasks, contextual vocabulary with Russian glosses, a reading, a four-turn bilingual dialogue, TTS reconstruction, written production, and a NIKA task with spoken or typed response. A structural audit checked format/day, required fields, vocabulary pairs, dialogue shape, answer membership, order-token alignment, TTS stimuli and layout references. A malformed dialogue split in lesson 28 was corrected.

Current inventory: 30 of 60 lessons drafted on `course/es-b1-rework-preview`. No production lesson rows have been changed. Browser QA and isolated-course testing remain outstanding.


## Progreso 31–45 (29 de diciembre de 2026)

Se añadены 15 borradores piloto para los días 31–45:
31 Opiniones; 32 Debate; 33 Redes sociales; 34 Tecnología; 35 Ecología; 36 Eventos; 37 Acuerdos; 38 Conflictos; 39 Incidencias de viaje; 40 Trámites; 41 Banco; 42 Noticias; 43 Rumores; 44 Teléfono; 45 Evaluación intermedia.

Cada lección incluye 9 actividades, vocabulario ES–RU, lectura contextual, diálogo de cuatro turnos, reconstrucción TTS, producción escrita/oral y guía de NIKA. Auditoría estructural ejecutada sobre los 15 archivos: formato y día, cantidad de actividades, pares de vocabulario, estructura del diálogo, correspondencia de respuestas, orden de palabras/TTS y referencias de layout. Resultado: 15/15 sin errores estructurales detectados.

Estado acumulado: 45 de 60 lecciones preparadas en la rama `course/es-b1-rework-preview`. Todos los archivos siguen marcados `PILOT_ONLY_NOT_FOR_PRODUCTION_IMPORT`. No se modificó producción ni progreso de estudiantes. Pendiente: días 46–60, pruebas de navegador/audio/NIKA/puntuación/persistencia y revisión pedagógica final. La auditoría estructural no equivale a QA funcional.


## Progreso 46–60: curso completo en borrador (29 de diciembre de 2026)

Se añadieron los últimos 15 borradores:
46 Relaciones; 47 Bienestar; 48 Cine; 49 Arte; 50 Humor; 51 Tradiciones; 52 Regiones; 53 Coloquialismos; 54 Vosotros; 55 Correspondencia; 56 Reclamaciones; 57 DELE: lectura y escritura; 58 DELE: comprensión auditiva; 59 DELE: expresión oral; 60 Evaluación final.

Cada lección contiene 9 actividades, vocabulario ES–RU, lectura contextual, diálogo de cuatro turnos, reconstrucción TTS, producción escrita/oral y guía de NIKA. Se mantuvo el foco en español peninsular, incluyendo formas de vosotros y expresiones coloquiales de España. Auditoría estructural ejecutada en los 15 archivos: formato/día, número de ejercicios, vocabulario, diálogo, respuestas de opción múltiple, orden de palabras/TTS y referencias de layout. Resultado: 15/15 sin errores estructurales detectados.

**Estado acumulado: 60 de 60 lecciones preparadas** en `course/es-b1-rework-preview`. Todos los materiales siguen marcados `PILOT_ONLY_NOT_FOR_PRODUCTION_IMPORT`. No se modificó producción ni el progreso de estudiantes.

Pendiente antes de cualquier importación: revisión pedagógica y lingüística humana, pruebas de navegador, audio/TTS, NIKA, puntuación y persistencia en un curso de prueba aislado. La auditoría estructural no demuestra que esas funciones se ejecuten correctamente.


## Standardización de cantidad de ejercicios (29 de diciembre de 2026)

Se fija un único estándar para el piloto completo: **9 ejercicios por lección × 60 lecciones = 540 ejercicios**. Se ajustaron los borradores de los días 1–7 y 15, que tenían entre 10 y 12 ejercicios o referencias de layout desalineadas. Los días 8–14 y 16–60 ya seguían el objetivo de nueve.

Al reducir el número no se recortaron bloques de contenido por longitud: se priorizaron actividades distintas y útiles. Se conservaron ejercicios de reconstrucción auditiva, comprensión contextual, práctica gramatical, producción escrita y respuesta oral/tecleada. Se actualizó el índice de layout para que cada ejercicio restante aparezca exactamente una vez. Los diálogos, el vocabulario y la interacción con NIKA permanecen como bloques propios del formato.

Se añadió `tests/es-es-b1-pilot-count.test.mjs`, que verifica:
- 60 archivos piloto, uno por día;
- exactamente 9 ejercicios por archivo;
- referencias de layout a los ejercicios 0–8, sin duplicados ni omisiones.

Este estándar se aplica a los borradores de preview. No se ha escrito en Supabase de producción ni se ha cambiado el progreso de estudiantes. Los borradores siguen sin estar aprobados para importación; antes de importar se requiere validar renderizado, audio, puntuación, NIKA y persistencia en un entorno aislado.


## Nuevo estándar de profundidad comunicativa B1 (29 de diciembre de 2026)

Se sustituye el objetivo anterior de nueve ejercicios breves por un estándar de calidad comunicativa. La cantidad de actividades no será el criterio principal: cada lección debe ofrecer suficiente exposición y producción de español real.

**Diálogos**
- Tres diálogos sustanciales por lección, con aproximadamente 12–18 intervenciones cada uno.
- Interacciones naturales con seguimiento, aclaraciones, matices, desacuerdo, justificaciones y cambios de tema.
- Contextos realistas y variados, no intercambios mecánicos de pregunta-respuesta.
- Traducción rusa de apoyo en el borrador, manteniendo el español como lengua principal de práctica.
- Actividades posteriores de comprensión, expresiones útiles y continuación/role-play.

**Comprensión auditiva**
- Dos textos originales por lección, orientativamente 250–400 palabras cada uno.
- Géneros variados: entrevista, experiencia personal, conversación, reportaje breve, explicación y opinión.
- Cada audio debe tener varias preguntas que comprueben idea global, información concreta, intención, inferencias y postura del hablante.
- El texto completo debe estar vinculado al estímulo de audio; no llamar «audición» a una pregunta que solo presenta texto escrito.
- Incluir repetición y reconstrucción de fragmentos cuando la interfaz lo permita.

**Producción y variedad**
- La práctica oral debe exigir respuestas desarrolladas, explicar motivos, comparar opciones, narrar experiencias y reaccionar a otra persona.
- Mantener alternativa escrita cuando el alumno no pueda o no quiera grabar audio.
- Integrar lectura, vocabulario en contexto, gramática funcional y tareas de transferencia.
- Evitar inflar el número con ejercicios repetidos o distractores triviales.

**Primer ejemplo de aplicación**
El borrador del día 1 se amplió con tres diálogos bilingües de mayor desarrollo y seis preguntas de comprensión vinculadas a dos textos de escucha originales (247 y 222 palabras en esta primera versión). El día 1 queda en 15 ejercicios. Esta ampliación es el primer ejemplo de trabajo, no la finalización del resto de las 60 lecciones. Los textos de escucha deben ampliarse y revisarse hasta el rango objetivo antes de dar por aprobado el contenido.

Todo sigue en la rama de preview. No se ha modificado la base de datos de producción ni el progreso de estudiantes.


## Ampliación aplicada: días 01–05 (29 de diciembre de 2026)

Se ampliaron los borradores de los días 1–5 en la rama de preview:
- Día 1: tres diálogos extensos y seis tareas de comprensión añadidas; total 15 ejercicios.
- Día 2: tres diálogos extensos y dos textos de escucha con preguntas de comprensión; total 15 ejercicios.
- Día 3: tres diálogos extensos sobre rutinas, convivencia y cambio de hábitos; dos testimonios de escucha y tareas de comprensión/producción; total 15 ejercicios.
- Día 4: tres diálogos extensos sobre recuerdos y diferencias de infancia; dos relatos de escucha; total 15 ejercicios.
- Día 5: tres diálogos extensos sobre viajes e imprevistos; dos relatos de escucha; total 15 ejercicios.

Los textos de escucha de los días 2–5 están actualmente entre 192 y 221 palabras; el día 1 entre 222 y 247 palabras. Por tanto, son una primera ampliación sustancial, pero todavía deben crecer hasta el objetivo de 250–400 palabras por texto y pasar revisión lingüística y funcional. No se presenta esta fase como terminada.

Estado de trabajo: días 01–05 actualizados; días 06–60 pendientes de esta ampliación. No se han modificado datos de producción ni el progreso de estudiantes.


## Ampliación aplicada: días 06–10 (29 de diciembre de 2026)

Se actualizaron los días 06–10 con tres diálogos bilingües de mayor desarrollo por lección y seis tareas nuevas de comprensión/producción basadas en dos textos de escucha originales por día. Cada uno queda con 15 ejercicios y referencias de layout para los tres diálogos y las actividades añadidas.

- 06 Hoy: actualizaciones de trabajo, tareas pendientes, coordinación y comunicación de plazos.
- 07 Imprevistos: averías, incidencias en edificios, reacción ante problemas y búsqueda de soluciones.
- 08 Viajes: negociación de itinerarios, presupuesto, transporte y flexibilidad.
- 09 Recuerdos: secuencia de hechos, malentendidos y recuerdos compartidos.
- 10 Historias: narración con giro, selección de detalles y estructura del relato.

Los textos de escucha de esta tanda están aproximadamente entre 189 y 226 palabras. Son materiales ampliados, pero todavía inferiores al objetivo de 250–400 palabras; quedan pendientes de ampliación y revisión. No se considera completado el estándar de audio por longitud.

Estado acumulado de esta fase: días 01–10 ampliados; días 11–60 pendientes. Todo permanece en preview; producción y progreso de estudiantes no se han modificado.

## Corrección de presentación y organización del curso (29 de diciembre de 2026)

**El curso B1 no debe presentarse al alumno como un calendario de 60 días ni dividirse en «Día 1», «Día 2» y así sucesivamente.** La numeración day-01…day-60 se conserva únicamente como identificador técnico interno de los registros existentes, porque el motor y la persistencia actuales se apoyan en esos identificadores. No debe convertirse en la navegación ni en la experiencia pedagógica visible.

La experiencia del alumno debe ser un curso continuo organizado por **módulos temáticos y objetivos comunicativos**, con una secuencia progresiva. Cada módulo puede contener varias sesiones o bloques de práctica, pero sin imponer un ritmo diario ni presentar el contenido como 60 días consecutivos. El alumno debe poder continuar desde su progreso guardado y elegir cuándo estudiar.

Criterios obligatorios para la reorganización:
- La navegación visible utiliza nombres de módulos y temas, no etiquetas «Día N».
- Los temas se agrupan en unidades coherentes y progresivas; se evitan saltos artificiales entre temas.
- Los bloques de aprendizaje mantienen un formato uniforme, pero el número de actividades no se confunde con la división temporal.
- Los 15 ejercicios constituyen el estándar actual de profundidad para el bloque piloto, no una indicación de que cada bloque sea un día.
- Los tres diálogos extensos y los dos textos de comprensión auditiva se integran en el flujo del módulo; no se presentan como tareas diarias aisladas.
- Se mantienen los identificadores internos y se protege el progreso del alumno; no renumerar registros ni cambiar claves de persistencia sin migración probada.
- Antes de modificar la navegación real, localizar el componente que muestra las etiquetas de día y probar el agrupamiento en preview. No escribir en producción ni desplegar sin aprobación explícita.

Propuesta inicial de agrupación temática:
1. Identidad, personalidad y experiencias: biografía, hábitos, infancia, recuerdos y narración.
2. Vida cotidiana y decisiones: vivienda, vecindario, trabajo, estudios, salud, servicios y consumo.
3. Planes, hipótesis y deseos: futuro, probabilidad, condicional, subjuntivo y recomendaciones.
4. Comunicación y pensamiento crítico: opiniones, debates, redes, tecnología, ecología, noticias y rumores.
5. Relaciones y vida social: acuerdos, conflictos, amistad, bienestar, cultura, humor y tradiciones.
6. España en contexto: regiones, coloquialismos, vosotros y situaciones cotidianas peninsulares.
7. Comunicación formal y certificación: correspondencia, reclamaciones y preparación integrada para DELE B1.

Esta agrupación es la estructura visible propuesta; los registros internos existentes se mantienen intactos hasta validar la correspondencia módulo–contenido y la navegación en preview.

## Mapa temático de navegación B1 (29 de diciembre de 2026)

Se creó `docs/course-rework/es-es-b1-course-map.json` con siete módulos visibles y una correspondencia uno a uno con los 60 identificadores internos:
- Identidad y experiencias.
- Vida cotidiana y decisiones.
- Planes, hipótesis y deseos.
- Comunicación y pensamiento crítico.
- Relaciones y vida social.
- España en contexto.
- Comunicación formal y DELE B1.

Se añadió `tests/es-es-b1-course-map.test.mjs` para comprobar que la navegación declarada es por módulos, que los 60 identificadores internos aparecen exactamente una vez y que el mapa sigue marcado como preview. La prueba protege la numeración técnica y no modifica claves de progreso.

**Límite importante:** el mapa y la prueba ya están en la rama de trabajo, pero todavía no están conectados al componente de navegación de alumnos. No se cambia la navegación del curso publicado ni se escribe en producción. El siguiente paso técnico es crear una vista previa de módulos que lea este mapa y abra el registro interno correspondiente, y después comprobar restauración de progreso y navegación móvil.



## Ampliación de diálogos: días 11–60 (29 de diciembre de 2026)

Se sustituyeron los intercambios breves de los días 11–60 por tres diálogos más desarrollados en cada lección, con doce intervenciones por diálogo (36 intervenciones por lección). Los temas siguen el objetivo comunicativo y la progresión gramatical de cada unidad: vivienda, vecindario, empleo, universidad, viajes, salud, consumo, relaciones, pensamiento crítico, tecnología, cultura, trámites y tareas DELE.

Se conserva la estructura de pares ES–RU en el contenido de diálogo. Los diálogos incluyen seguimiento, aclaraciones, justificación de opiniones, negociación, resolución de problemas y cambios de registro. En el bloque de España se mantiene el uso peninsular y las formas de vosotros cuando corresponde.

Se añadió `tests/es-es-b1-dialogue-depth.test.mjs`, que comprueba en los días 11–60 tres diálogos de doce turnos por lección y la presencia de texto español en cada intervención. Esta prueba es estructural: no sustituye una revisión lingüística humana ni una comprobación visual del diálogo en el navegador.

**Estado de diálogo:** días 11–60 cumplen el nuevo estándar 3 × 12. Los días 01–10 ya contienen tres diálogos desarrollados, pero su longitud varía; quedan para una revisión de uniformidad y calidad, sin recortar contenido útil.

## Audio español: arquitectura encontrada y siguiente verificación

El repositorio contiene `mova-tts.js` y `mova-spanish-audio.mjs`. El primero solicita audio al endpoint autenticado `mova-tts` y puede reproducir un MP3 generado por el servicio; si el endpoint no está disponible para una lengua no rusa, el código actual contempla una alternativa de síntesis del navegador. `mova-spanish-audio.mjs` solicita español con locale `es-MX`, por lo que no debe reutilizarse sin revisar la selección de voz y locale para este curso de España.

No se ha generado ni conectado todavía un paquete de MP3 específico para los 60 diálogos B1. Próximos pasos: verificar qué locales/voices admite el endpoint, seleccionar una voz de español peninsular, generar los audios en un lote controlado, revisar pronunciación y velocidad, y enlazarlos a los estímulos de escucha sin cambiar los identificadores de ejercicios. Hasta completar esas pruebas, no se debe presentar el audio existente como ya validado para España.


## Escucha y voz peninsular: primera corrección técnica (29 de diciembre de 2026)

Se ampliaron los dos textos largos de comprensión auditiva de los días 01–10. Los veinte textos únicos quedan aproximadamente entre 258 y 384 palabras, y las preguntas existentes siguen apuntando al mismo contenido porque las ampliaciones se añadieron al final de cada texto sin cambiar sus identificadores ni las respuestas. Se verificaron también los días 11–25: cada uno contiene dos estímulos largos de escucha de al menos 250 palabras; los días 12 y 19 tenían un segundo texto ligeramente corto y se ampliaron.

Se inspeccionó la Edge Function activa `mova-tts`. El servicio usa OpenAI `gpt-4o-mini-tts`, guarda MP3 en Storage y actualmente instruye explícitamente al modelo para hablar con acento mexicano cuando recibe español. Por tanto, enviar simplemente `es-ES` desde el navegador no bastaba: la instrucción del servidor habría seguido solicitando español mexicano.

Cambios preparados en la rama de código:
- `supabase/functions/mova-tts/index.ts`: copia versionada de la función activa con selección explícita de `es-ES`, pronunciación peninsular y distinción /θ/; mantiene `es-MX` como comportamiento separado. La clave de caché incluye las instrucciones de voz y se evita reutilizar la caché antigua mexicana para `es-ES`.
- `mova-spanish-b1-audio.mjs`: funciones específicas del B1 para reproducir, preparar y descargar audio con locale `es-ES`.
- `mova-spanish-audio.mjs`: conserva `es-MX` como valor predeterminado para no cambiar los cursos de español de México; admite un locale explícito.
- `mova-tts.js`: el fallback del navegador prioriza una voz cuyo locale coincida exactamente antes de elegir cualquier voz del mismo idioma.
- `tests/es-es-b1-audio-locale.test.mjs`: comprueba la separación de locales y la selección de voz.

**No se desplegó la Edge Function ni se generaron MP3 de producción.** La función activa sigue en su versión 17; el archivo versionado de la rama es una propuesta revisable, no un cambio en vivo. Antes de desplegar hay que revisar el diff, ejecutar pruebas de audio con una cuenta autorizada, comprobar que el proveedor produce realmente acento peninsular y verificar los MP3 resultantes. No se deben regenerar ni sobrescribir audios compartidos de los cursos mexicanos.

La comprobación de longitud de escucha está completa para los días 01–25. Queda auditar 26–60, comprobar que cada texto tiene preguntas suficientes de comprensión global, detalle e inferencia, y validar reproducción real en navegador. Los textos largos y la generación TTS no se consideran audio funcional validado hasta escuchar los MP3.
