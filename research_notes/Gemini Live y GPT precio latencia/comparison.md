# Gemini Live vs GPT-Live para Ovr (2026-12-19)

Scope: precio total BYOK, free tier, latencia, calidad/visión/tools, implementación y privacidad. Fuentes primarias Google/OpenAI y docs del repo (`documentation/keys.md`, `engineering.md`, `product.md`).

## Costo total para el usuario bajo BYOK

### Takeaway
GPT-Live-1.2 cobra por tiempo de sesión ($0.05/min audio, $0.07/min con video, $0.02/min standby) y no tiene free tier; Gemini tiene free tier y, de pago, `gemini-4-live` cobra por tokens (con re-cobro acumulativo del contexto) y `gemini-live-duplex-1` cobra por tiempo ($0.09/min audio, $0.105/min audio+video). Para un demo de 2 min con video, GPT-Live cuesta ~$0.14 de sesión; el costo de Gemini de pago no se puede convertir a $/min exacto sin medir voz y turnos.

### Cited Findings
- GPT-Live-1.2: sesión activa $0.05/min audio, $0.07/min con video ($0.05 audio + $0.02 video), standby $0.02/min; factura por segundo; el costo de backend/modelo y tools se suma aparte - [Pricing](https://developers.openai.com/api/docs/pricing#live-session-duration), [GPT-Live-1.2 model page](https://developers.openai.com/api/docs/models/gpt-live-1.2).
- Crear una sesión WebRTC con `POST /v1/live/sessions` factura 15 s de voz por adelantado, acreditados contra la duración real (no se suman) - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live).
- Ejemplo oficial OpenAI: llamada activa de 2 min con 1 min de video cuesta $0.12 antes de backend/tools - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live).
- `gemini-4-live` paid: input $0.75/1M texto, $3.00/1M o $0.005/min audio, $1.00/1M o $0.002/min image/video; output $4.50/1M texto, $12.00/1M o $0.018/min audio - [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-live), [model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live).
- Los modelos Live facturados por tokens (`gemini-live-1`, `gemini-4-live`) re-cobran todo el contexto acumulado en cada turno; el historial de audio nativo se factura en cada turno; configuración `contextWindowCompression` ayuda a acotar - [Live API best practices](https://ai.google.dev/gemini-api/docs/live-api/best-practices). Proactive Audio está siempre activo en `gemini-4-live`: el audio de entrada se cobra todo el tiempo que la sesión escucha - misma fuente.
- `gemini-live-duplex-1` paid: $0.09/min audio, $0.105/min audio+video 1 FPS, facturado por segundo; standby $0.02/min “coming soon” (hoy una sesión abierta cobra tarifa completa aunque nadie hable); WebRTC sin conversación tiene mínimo 15 s; WebSocket sin mínimo - [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-live-duplex-1).
- Modelos de pointing candidatos `gemini-3.5-flash-lite` y `gemini-3.1-flash-lite` son gratis en free tier; de pago, $0.30/$2.50 y $0.25/$1.50 por 1M input/output respectivamente - [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite), [#gemini-3.1-flash-lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite).
- El repo adopta BYOK: el proyecto no paga sesiones; el usuario paga en su propia key y la pantalla de setup le pide crear una key solo para Ovr con límite de gasto - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:30), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:91).

### Inferences
- En un demo de 2 min con video, GPT-Live gasta ~$0.14 de sesión + tokens de backend/tools; a $0.07/min con cámara encendida, una hora continua cuesta ~$4.20.
- Gemini free tier permite desarrollo y demo a costo $0; Gemini de pago puede ser más barato o más caro que GPT-Live según cuánto hable el modelo, cuántos turnos haya (re-cobro de contexto) y si el video está activo, por lo que comparar “$/min” directamente sería engañoso sin medición.
- Para sesiones largas con cámara siempre encendida y mucho silencio, `gemini-live-duplex-1` ($0.105/min con video) es más caro que GPT-Live ($0.07/min), pero Gemini sigue teniendo free tier y GPT no.
- Con 20 testers, pedir GPT-Live obliga a cada uno a pagar y crear billing; Gemini free tier baja la barrera a solo crear una API key.

### Gaps
- No hay precio oficial de `gemini-4-live` en $/min “todo incluido” para una sesión real de Ovr (voz + video + silencios + turnos); depende de tokens y re-cobro de contexto. Hay que medirlo.
- El costo total de GPT-Live con delegación backend (p. ej. `gpt-6-luna`) o tools no está cuantificado para el caso de Ovr.

## Free tier y límites

### Takeaway
Solo Gemini tiene free tier, y sus límites permiten prototipar/demostrar pero no uso intensivo: `gemini-4-live` no fija RPM ni RPD pero limita 65k TPM; `gemini-live-1` limita 5 RPM, 65k TPM, 20 RPD y 5 sesiones concurrentes; `gemini-live-duplex-1` limita 1 sesión concurrente, 5 RPM y 5 RPD. GPT-Live-1.2 no lista free tier.

### Cited Findings
- Free tier Gemini: “Content used to improve our products”; paid tier: “Content not used to improve our products” - [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing).
- `gemini-4-live` free: RPM not set, 65,000 TPM, RPD not set - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-4-live).
- `gemini-live-1` free: 5 RPM, 65,000 TPM, 20 RPD, y tope compartido de 5 sesiones concurrentes en Free tier - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-live-1).
- `gemini-live-duplex-1` free: 1 sesión concurrente, 5 RPM, 65,000 TPM, 5 RPD - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-live-duplex-1).
- `gemini-4-live` free tier no tiene RPM/RPD fijados y 65k TPM - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:84).
- GPT-Live no lista free tier en pricing ni en la página del modelo; el repo lo verificó también en OpenRouter (solo `openai/gpt-live-1`, sin 1.2) - [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:80).
- El repo fija Gemini free tier como primer motor live y GPT-Live detrás de la misma interfaz - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:130), [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:13).
- `gemini-live-1` es ahora el modelo Live de producción recomendado por Google; `gemini-4-live` sigue disponible para `BidiGenerateContent` sin fecha de shutdown anunciada - [Gemini 4 Live model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live).

### Inferences
- `gemini-4-live` free (sin RPM/RPD) es mejor para sesiones de demo repetidas que `gemini-live-1` free (20 RPD) y que `gemini-live-duplex-1` free (5 RPD).
- Los 65k TPM free pueden agotarse rápido si se configura mucha salida de audio/video o contextos largos; activar compresión de contexto reduce el riesgo de 429.
- El free tier sirve para el prototipo y la prueba de 20 personas, no para un producto en producción con uso diario; para eso haría falta paid tier (propia o del usuario).

### Gaps
- No se encontró un tope oficial de sesiones concurrentes específico para `gemini-4-live` free en la página de rate limits; solo TPM.
- No hay free tier de GPT-Live para comparar; no se encontró límite de rate del free tier de GPT-Live porque no existe.

## Latencia

### Takeaway
No hay benchmarks públicos comparables de first-word latency para ambos modelos; Google solo afirma una mejora relativa de `gemini-4-live` (“>3x” vs 3.8 Live en Time to First Audio) y OpenAI publica métricas y técnicas de medición pero no un número absoluto. Ovr debe medir time-to-first-word (P50/P95) - [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:85), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:71).

### Cited Findings
- `gemini-4-live` fast default (`thinking_level` omitido o `MINIMAL`): corta Time to First Audio “by over 3x” comparado con Gemini 3.8 Live; soporta function calls blocking y non-blocking - [Gemini 4 Live model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live).
- Google recomienda enviar audio en chunks de 20–40 ms, no buffear input más de 20–100 ms, y usar WebRTC con echo cancellation para barge-in - [Live API best practices](https://ai.google.dev/gemini-api/docs/live-api/best-practices).
- OpenAI define Response latency (silencio desde fin del habla hasta primera respuesta hablada) y Task completion time; recomienda medir varias veces y reportar P50 y P90 - [Evaluating GPT-Live](https://developers.openai.com/api/training/gpt-live/8-evaluating-gpt-live.md).
- OpenAI ofrece `speech eagerness` para ajustar cuándo empieza a responder y recomienda medir time-to-first-word con dos sesiones- [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live).
- OpenAI recomienda delegación client-side con backend propio para respuestas más rápidas y permitir trabajo especulativo desde fragmentos de transcripción - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live).
- `gemini-live-1` / `gemini-4-live` en `BidiGenerateContent`: sesiones se cierran tras 120 s sin actividad, audio+video sin compresión limita a 2 min y audio a 15 min; límites de conexión ~60 min con `GoAway` ~57 min - [Live API best practices](https://ai.google.dev/gemini-api/docs/live-api/best-practices). Esto añade latencia de reconexión si no se gestiona.
- Arquitectura del repo: Gemini se conecta directo desde el browser; GPT-Live usa relay del Worker solo para intercambiar SDP con `POST /v1/live/sessions`, luego WebRTC - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:13), [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:19).

### Inferences
- El relay de GPT-Live añade un RTT de sesión (crear sesión vía Worker) pero no un salto por turno si el media WebRTC va browser↔OpenAI; el impacto de latencia conversational es probablemente pequeño frente a la inferencia, pero no está medido.
- La latencia de Gemini depende mucho de la configuración (thinking level, compresión, reconnections); con `MINIMAL` y chunks 20–40 ms debería ser su mejor caso.
- El objetivo de Ovr de <1 s hasta la primera palabra ([product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:91)) no está verificado para ninguno; en el issue #5 hay que medirlo en hardware real con el mismo guion y la misma red.
- Para marcas en 1.5–2.5 s, el cuello de botella puede ser el tool call + pointing model, no solo el live model; GPT-Live delega a backend (latencia extra de delegación) y Gemini llama tools en sesión (blocking/non-blocking).

### Gaps
- Sin benchmark oficial ni de terceros confiable de latencia absoluta para `gemini-4-live` vs `gpt-live-1.2` en condiciones equivalentes; no se encontró número oficial absoluto en las páginas de OpenAI (solo definiciones y metodología).
- Reportes de la comunidad de Google AI Developers Forum mencionan latencias variables (p. ej. 5–15 s en algunas sesiones), pero son anecdóticos y no verificables como benchmark; no se usan como conclusión.
- No se midió latencia real del relay en Cloudflare Workers ni de WebRTC desde el browser de Ovr.

## Calidad, visión y tool outcomes

### Takeaway
OpenAI documenta que GPT-Live-1.2 ve video en full-duplex pero muestrea/redimensiona frames y puede perder movimientos breves o mal leer texto pequeño, y no devuelve coordenadas; Gemini 4 Live soporta function calling (blocking/non-blocking), thinking configurable y Proactive Video, pero tampoco hay datos públicos de precisión de pointing para la tarea de Ovr en ninguno de los dos. Ambos necesitan el modelo de pointing propio para las marcas.

### Cited Findings
- GPT-Live-1.2: input audio/text/video, output audio/text; full-duplex, escucha mientras habla; video compartido por la misma conexión WebRTC y se puede prender/apagar la cámara en sesión - [model page](https://developers.openai.com/api/docs/models/gpt-live-1.2).
- GPT-Live-1.2 video: “samples and resizes incoming video frames. It may miss brief movements or misread small text, even when you stream high-resolution video”; no devuelve coordenadas, así que las marcas siguen necesitando el pointing model - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:82).
- GPT-Live delegación: en modo Responses delega a un modelo Responses (docs usan `gpt-6-luna`) con function tools, MCP, web search o file search; en modo client el backend de la app corre las tools y devuelve resultados con `session.commentary.append` o `session.thinking.append`; cambiar de modo requiere nueva sesión - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:83), [Delegation guide](https://developers.openai.com/api/docs/guides/live-delegation).
- Gemini 4 Live: function calling soportado (blocking y non-blocking; thinking `LOW/MEDIUM/HIGH` requiere NON_BLOCKING), Proactive Video (`proactive_video=True`) para hablar sin ser preguntado cuando cambia la cámara, actualización de instrucciones/tools a mitad de sesión con `send_context_update` - [model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live).
- Gemini 4 Live: Grounding con Google Search soportado; code execution, file search, structured outputs, URL context, image generation no soportados; context caching no soportado - [model page](https://ai.google.dev/gemini-api/docs/models/gemini-4-live).
- Ovr mide pointing accuracy como la métrica más importante, y el producto exige que el modelo pida aclaración cuando hay baja confianza (dos tornillos parecidos) - [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:77), [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:99).
- El repo indica que GPT-Live-1.2 “da calidad” y Gemini es el “free engine”; la decisión está condicionada a mediciones en el paso 1 - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:67), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:71).

### Inferences
- Para Ovr (tornillos y piezas pequeñas), la limitación de video de GPT-Live-1.2 (muestreo/redimensionado, texto pequeño) es un riesgo directo; conviene probar ambos con frames reales de la tarea antes de asumir que GPT-Live es mejor en visión.
- La delegación de GPT-Live es más potente para trabajo complejo de backend (Responses, MCP, tools), pero añade latencia y costo de tokens; Gemini hace tool calls dentro de la sesión, lo que puede ser más simple y rápido para `mark(object)`.
- El flujo de Ovr necesita coordinación determinista de pasos; ambos motores requieren código de la app (guía, step machine) y ninguno dibuja ni verifica pasos por sí solo.
- Proactive Video de Gemini podría ayudar a que el asistente reaccione a cambios de cámara, pero puede generar más turnos y costo; hay que medirlo contra la guía por pasos.

### Gaps
- No hay benchmarks públicos head-to-head de calidad de conversación, precisión de visión o tool-call success para `gemini-4-live` vs `gpt-live-1.2` en tareas de ensamblaje; hay que construir el set de evaluación del issue #5.
- No se encontró documentación oficial sobre precisión de coordenadas de Gemini Live para pointing (ni de GPT-Live, que explícitamente no las da); Ovr usa su propio pointing model en ambos casos.

## Implementación y privacidad

### Takeaway
Gemini es más simple (sin servidor, WebSocket directo del browser con la key del usuario) pero su free tier usa el contenido para mejorar productos de Google; GPT-Live exige un relay en Worker porque OpenAI pide key de proyecto en servidor confiable, lo que agrega confianza del usuario en el relay, aunque OpenAI API no entrena con datos enviados y ofrece retención de 30 días por defecto para abuse monitoring (ZDR con aprobación). La arquitectura del repo ya ordena Gemini primero y GPT-Live por relay solo si las mediciones lo justifican.

### Cited Findings
- OpenAI: crear sesión GPT-Live con `POST /v1/live/sessions` usando la API key del proyecto desde el servidor de confianza; “Keep the key and session configuration on your trusted server” - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live).
- Gemini Live acepta WebSocket desde el browser; tokens efímeros existen para proteger la key de un desarrollador, pero acá la key es del usuario - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:21), [ephemeral tokens](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens).
- Decisión del repo: Gemini directo desde el browser del usuario; GPT-Live detrás de un relay Worker que recibe la key del usuario una vez, la reenvía a OpenAI y no guarda ni loguea nada - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:28), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:20).
- OpenAI API: desde 2023-03-01 los datos enviados a la API no se usan para entrenar/mejorar modelos salvo opt-in; por defecto hay abuse monitoring logs retenidos hasta 30 días; ZDR/Modified Abuse Monitoring excluyen contenido de esos logs pero requieren aprobación previa - [Data controls](https://developers.openai.com/api/docs/guides/your-data). `POST /v1/live/sessions`: no se usa para training; retención de abuse monitoring 30 días; application state “None, or 30 days if stored”; elegible para ZDR con limitaciones - misma fuente.
- Gemini free tier: contenido usado para mejorar productos de Google; paid tier: no; la app debe avisar antes de la primera sesión - [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:23), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:103).
- Reglas del repo para la key: en memoria por defecto, “recordar en este dispositivo” opcional con `localStorage` y botón de borrar; nunca se loguea ni se pone en la URL de la app; CSP estricto sin scripts de terceros; pedir key solo para Ovr con spending limit - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:25).
- Nada almacena frames; no se guarda video ni fotos - [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:79), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:123).
- Stack: `@google/genai` pinneado a `v1beta` para live; GPT-Live después vía WebRTC sin SDK - [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:33).

### Inferences
- Gemini gana en simplicidad y confianza: la key nunca pasa por Ovr; GPT-Live crea un punto de confianza extra (el Worker ve la key en memoria), aunque el código sea open source y el relay no persista nada.
- GPT-Live ofrece a cambio un transporte WebRTC gestionado con media directo a OpenAI y video H.264; Gemini WebSocket directo es suficiente para el prototipo y evita CORS/relay.
- Para la prueba de 20 personas, Gemini free tier es la única opción sin que cada tester tenga que pagar; GPT-Live solo tendría sentido si las mediciones muestran una ventaja clara de calidad/visión/tools que justifique el relay y el costo por minuto.
- Si se agrega GPT-Live, hay que documentar al usuario que la key pasa por el Worker y que OpenAI retiene logs de abuse monitoring hasta 30 días salvo ZDR aprobado; si se usa Gemini free, avisar que Google usa el contenido para mejorar productos.

### Gaps
- No está verificado si el browser puede llamar `POST /v1/live/sessions` directamente con la key del usuario (el repo lo marca como no verificado) - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:21).
- No se encontró si OpenAI permite crear sesiones Live con claves de usuario no-proyecto (BYOK de un tercero) sin cuenta de organización; la guía asume API key de proyecto. Esto puede afectar la experiencia de testers con cuentas personales.
- No se verificó si Gemini Live free tier tiene revisión humana de contenido ni plazos de retención específicos más allá de la cláusula de “used to improve our products”.

## Recomendación por etapas

### Takeaway
Mantener la decisión del repo: **Gemini 4 Live free primero**, directo desde el browser, y añadir **GPT-Live-1.2 solo tras medir** en el issue #5; no construir el relay antes de tener datos que justifiquen su costo y su riesgo de confianza.

### Cited Findings
- Orden ya decidido: Gemini free tier primero (key screen → live adapter → pointing → guides), GPT-Live relay solo si las mediciones lo justifican - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:50), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:130).
- El contrato de interfaz live debe mantener ambos motores posibles desde el inicio - [keys.md](/home/francogalfre/Documentos/dev/ovr/documentation/keys.md:17), [engineering.md](/home/francogalfre/Documentos/dev/ovr/documentation/engineering.md:67).
- Producto exige medir en hardware real antes de afirmar latencia y medir pointing accuracy y time-to-first-word P50/P95 - [product.md](/home/francogalfre/Documentos/dev/ovr/documentation/product.md:85).

### Inferences
- **Etapa 1 (ahora, costo $0):** `gemini-4-live` free con `thinking_level` MINIMAL, audio chunks 20–40 ms, compresión de contexto, `@google/genai` v1beta, key en memoria, aviso de free-tier data use. Medir time-to-first-word P50/P95, duración típica de sesión, tokens TPM consumidos, y precisión de pointing con `gemini-3.5-flash-lite`/`gemini-3.1-flash-lite` free.
- **Etapa 2 (si Gemini free no alcanza):** cambiar a Gemini paid (misma key, billing) o `gemini-live-duplex-1` si se necesita full-duplex real; comparar costo real por sesión contra GPT-Live.
- **Etapa 3 (solo si hay evidencia):** agregar GPT-Live-1.2 vía relay Worker sin estado; presupuestar ~$0.07/min con video + backend tokens; avisar al usuario que la key pasa por el relay y que OpenAI retiene logs hasta 30 días por defecto. Criterio de adopción: mejor time-to-first-word/tool outcomes/pointing check lo suficiente para justificar el costo y el relay.
- No elegir GPT-Live de entrada: no tiene free tier, cuesta por minuto, añade relay y su video tiene limitaciones documentadas para texto pequeño/movimientos breves, que es justo el caso de tornillos y piezas pequeñas.

### Gaps
- Falta el benchmark real del issue #5 para decidir si GPT-Live reemplaza o complementa a Gemini; sin eso, cualquier orden distinto es especulación.
