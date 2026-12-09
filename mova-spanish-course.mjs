import {
  spanishWorldScenes,
  spanishWorldDays,
} from "./content/es/world-missions.mjs?v=2";
/** Испанский курс: уроки, задания, диалоги, игры и оценивание. */
export function installSpanishCourse(context) {
  const ES_COURSE = "cd50a2b0-6b97-48d3-acef-34d8a7c2b3bb";
  let esRun = 0;
  async function openSpanish(student = null, name = "") {
    if (
      !student &&
      !window.movaCourseOwner &&
      window.movaCourseLanguage !== "es"
    ) {
      try {
        await window.movaChooseLanguage("es");
      } catch (e) {
        alert(e.message || "No se pudo cambiar el idioma");
        return;
      }
    }
    const uid = context.currentUser,
      owner = window.movaCourseOwner,
      review = !!student,
      run = ++esRun;
    if (!uid || (review && !owner)) return;
    const valid = () =>
      uid === context.currentUser &&
      run === esRun &&
      (!review || window.movaCourseOwner);
    document.getElementById("mova-es-panel")?.remove();
    const modal = document.createElement("section");
    modal.id = "mova-es-panel";
    modal.className = "view active";
    const previousView = document.querySelector(".view.active");
    const host = document.getElementById("lesson-view").parentElement;
    host.append(modal);
    document
      .querySelectorAll(".view")
      .forEach((v) => v.classList.toggle("active", v === modal));
    document.querySelector(".sidebar")?.classList.remove("open");
    const { e, b: button } = window.MovaLessonCore;
    const back = button(
      modal,
      "← " + (review ? "Mis alumnos" : "Todos los cursos"),
      () => {
        cleanup();
        show(review ? "admin" : "courses");
      },
    );
    back.className = "back-course";
    const hero = e("div", "", modal);
    hero.className = "lesson-hero";
    const title = e("div", "", hero);
    e("p", "A1 · MINI CURSO · 30 DÍAS", title).className = "eyebrow";
    e("h2", "Español desde cero", title);
    e(
      "p",
      "Lección diaria con vocabulario, conversación, práctica y juego.",
      title,
    );
    const logo = e("div", "MOVA", hero);
    logo.className = "lesson-logo";
    e("small", "COMUNICA · APRENDE · CONECTA", logo);
    const layout = e("div", "", modal);
    layout.className = "lesson-layout";
    const aside = e("aside", "", layout);
    aside.className = "day-list";
    const program = e("details", "", aside);
    e("summary", "Tu programa", program);
    const content = e("article", "", layout);
    content.className = "lesson-content";
    const status = e("p", "Consultando…", content);
    if (review) e("p", "Vista pedagógica · " + name, content);
    const cleanup = () => {
      if (run === esRun) esRun++;
      observer.disconnect();
      modal.remove();
      window.removeEventListener("mova-nika-account-change", cleanup);
      window.speechSynthesis?.cancel();
    };
    const observer = new MutationObserver(() => {
      if (!modal.classList.contains("active")) cleanup();
    });
    observer.observe(modal, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("mova-nika-account-change", cleanup);
    document.getElementById("page-title").textContent = "Mi lección";
    window.scrollTo(0, 0);
    try {
      const [l, a] = await Promise.all([
        context.client
          .from("mova_language_lessons")
          .select("day,content")
          .eq("course_id", ES_COURSE)
          .order("day"),
        window.MovaLearningStore.create(context.client).readAll("answers", {
          userId: student || uid,
          courseId: ES_COURSE,
          columns: "day,task,answer,correct",
          isCurrent: valid,
        }),
      ]);
      if (!valid()) return;
      if (l.error || a.error) throw Error("No se pudo cargar el curso");
      if (!l.data.length) throw Error("Curso no disponible");
      if (!owner && !review) window.movaRememberCourse?.(ES_COURSE);
      const answers = new Map(a.data.map((x) => [x.day + ":" + x.task, x]));
      const preview = owner && !review;
      const readOnly = review || preview;
      const membership =
        review || preview
          ? null
          : await context.client
              .from("mova_student_memberships")
              .select("access_type")
              .eq("user_id", uid)
              .maybeSingle();
      if (!valid()) return;
      const independent =
        !membership?.error &&
        ["demo", "subscription"].includes(membership?.data?.access_type);
      const [artResult, reviewResult] = await Promise.all([
        window.MovaLearningStore.create(context.client).readAll("artifacts", {
          userId: student || uid,
          courseId: ES_COURSE,
          columns: "day,kind,item,payload",
          isCurrent: valid,
        }),
        window.MovaLearningStore.create(context.client)
          .select("reviews", "*")
          .eq("course_id", ES_COURSE)
          .eq("user_id", student || uid),
      ]);
      if (!valid()) return;
      if (artResult.error || reviewResult.error)
        throw Error("No se pudo cargar el progreso adicional");
      const artifacts = new Map(
        artResult.data.map((x) => [
          x.day + ":" + x.kind + ":" + x.item,
          x.payload,
        ]),
      );
      const reviews = new Map(reviewResult.data.map((x) => [x.day, x]));
      async function saveArtifact(day, kind, item, payload) {
        if (!valid() || review) return false;
        if (preview) {
          artifacts.set(day + ":" + kind + ":" + item, payload);
          return true;
        }
        const q = await window.MovaLearningStore.create(context.client).save(
          "artifacts",
          {
            user_id: uid,
            course_id: ES_COURSE,
            day,
            kind,
            item,
            payload,
            updated_at: new Date().toISOString(),
          },
        );
        if (q.error) throw q.error;
        artifacts.set(day + ":" + kind + ":" + item, payload);
        return true;
      }
      const norm = (s) =>
        String(s)
          .trim()
          .toLocaleLowerCase("es")
          .replace(/[¿?¡!.,]/g, "")
          .replace(/\s+/g, " ");
      const counts = [
        17, 17, 17, 17, 25, 30, 28, 28, 26, 30, 30, 30, 30, 30, 30, 30, 30, 30,
        68, 30, 30, 38, 34, 34, 34, 34, 56, 20, 16, 38,
      ];
      const count = (d) => counts[d - 1];
      const rounds = (d) => (d === 30 ? 1 : 6);
      const taskKey = (d, i, j) => (j === 0 ? i : 1000 + i * 6 + j);
      const lessonState = (d) =>
        window.MovaLessonCore.roundState({
          count: count(d),
          rounds: rounds(d),
          key: (i, j) => taskKey(d, i, j),
          read: (k) => answers.get(d + ":" + k),
        });
      const blockDone = (d, i) => lessonState(d).blockDone(i);
      const completed = (d) => lessonState(d).finished();
      const nextDay = () => l.data.find((x) => !completed(x.day))?.day || 30;
      const dayList = e("div", "", program);
      dayList.className = "mova-spanish-day-list";
      const body = e("div", "", content);
      const dayButtons = new Map();
      let selectedDay = review || preview ? 1 : nextDay();
      let selectedPage = 0;
      let keepPos = 0,
        keepDialog = 0;
      function chooseDay(day) {
        if (!valid() || !dayButtons.has(day)) return;
        keepPos = 0;
        keepDialog = 0;
        selectedPage = day === 30 ? 3 : 0;
        selectedDay = day;
        draw(day);
        if (matchMedia("(max-width:900px)").matches) program.open = false;
      }
      program.open = !matchMedia("(max-width:900px)").matches;
      const refresh = () => {
        status.textContent =
          (review ? "Solo lectura · " : preview ? "Vista previa · " : "") +
          Math.floor(
            ([...answers.values()].filter((x) => x.correct).length /
              counts.reduce((a, b, i) => a + b * rounds(i + 1), 0)) *
              100,
          ) +
          "% · " +
          l.data.filter((x) => completed(x.day)).length +
          "/" +
          l.data.length +
          " lecciones";
        for (const [d, item] of dayButtons) {
          item.button.disabled = false;
          item.button.classList.toggle("active", d === selectedDay);
          item.button.setAttribute(
            "aria-current",
            d === selectedDay ? "step" : "false",
          );
        }
      };
      for (const x of l.data) {
        const item = button(dayList, "", () => chooseDay(x.day));
        item.className = "day-item";
        e("b", String(x.day), item);
        const label = e("span", "Día " + x.day, item);
        const subtitle = e("small", x.content.title, label);
        dayButtons.set(x.day, { button: item, subtitle });
      }
      function stopEsAudio() {
        window.movaTTSStop?.();
      }
      const audio = (t) => {
        if (valid()) return window.movaTTS(t, { lang: "es-MX", voice: "nova" });
      };
      const audioWatch = new MutationObserver(() => {
        if (!modal.isConnected) {
          stopEsAudio();
          audioWatch.disconnect();
        }
      });
      audioWatch.observe(host, { childList: true });
      async function downloadEs(t, btn) {
        btn.disabled = true;
        try {
          const blob = await window.movaFetchAudio(t, { voice: "nova" });
          if (!valid()) return;
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download =
            "MOVA-ES-" +
            String(t)
              .slice(0, 40)
              .replace(/[^\p{L}\p{N}]+/gu, "-") +
            ".mp3";
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (err) {
          btn.textContent = "Ошибка · повторить";
        } finally {
          btn.disabled = false;
        }
      }
      const block = (t) => {
        const b = e("section", "", body);
        b.className = "lesson-block";
        e("h3", t, b);
        return b;
      };
      function draw(d) {
        if (!valid()) return;
        selectedDay = d;
        refresh();
        body.replaceChildren();
        const lesson = l.data.find((x) => x.day === d)?.content;
        if (!lesson) return;
        const editAllowed = owner && !review;
        async function persistLesson(next) {
          if (!editAllowed || !valid()) return false;
          await window.MovaLessonEditor.update(
            context.client,
            ES_COURSE,
            d,
            next,
          );
          if (!valid()) return false;
          Object.assign(lesson, next);
          return true;
        }
        function addRevisionTools(parent) {
          return window.MovaLessonEditor.history(parent, {
            client: () => context.client,
            course: ES_COURSE,
            day: d,
            snapshot: () => ({ course_id: ES_COURSE, day: d, content: lesson }),
            save: persistLesson,
            redraw: () => draw(d),
            allowed: () => editAllowed && valid(),
            language: "es",
          });
        }
        function editFields(parent, label, fields, apply, redraw) {
          return window.MovaLessonEditor.fields(parent, {
            label,
            fields,
            snapshot: () => JSON.parse(JSON.stringify(lesson)),
            apply,
            save: persistLesson,
            redraw,
            allowed: () => editAllowed && valid(),
          });
        }
        e(
          "p",
          "DAY " + d + " · A1 · " + (d === 30 ? "75–90" : "45–60") + " MIN",
          body,
        ).className = "eyebrow";
        e("h2", lesson.title, body);
        e("p", lesson.subtitle, body);
        addRevisionTools(body);
        editFields(
          body,
          "Editar título",
          [
            ["Título", lesson.title],
            ["Traducción", lesson.subtitle],
          ],
          (n, v) => {
            if (!v[0].trim()) throw Error("Título requerido");
            [n.title, n.subtitle] = v;
          },
          () => {
            dayButtons.get(d).subtitle.textContent = lesson.title;
            draw(d);
          },
        );
        if (editAllowed) {
          const audioTools = e("section", "", body);
          audioTools.className = "lesson-block";
          e("h3", "Подготовка аудио урока", audioTools);
          const progress = e("p", "", audioTools);
          const prepare = button(
            audioTools,
            "Preparar audio IA · Día " + d,
            async () => {
              prepare.disabled = true;
              const plain = (t) => (Array.isArray(t) ? t[0] : t);
              const phrases = audioPhrases();
              let done = 0;
              try {
                done = await window.movaPrepareAudio({
                  values: phrases,
                  isCurrent: () => valid() && audioTools.isConnected,
                  onProgress: (count, total) => {
                    done = count;
                    progress.textContent = count + " / " + total;
                  },
                });
                progress.textContent =
                  done +
                  " / " +
                  phrases.length +
                  (done === phrases.length
                    ? " · Audio preparado"
                    : " · Interrumpido");
              } catch (err) {
                progress.textContent =
                  done +
                  " / " +
                  phrases.length +
                  " · " +
                  (err.message || "Error de audio");
              } finally {
                prepare.disabled = false;
              }
            },
          );
        }
        const menu = e("nav", "", body);
        menu.style.cssText =
          "display:flex;gap:8px;flex-wrap:wrap;margin:16px 0";
        const vocab = block("02 · Слова и выражения");
        let pos = Math.min(keepPos, lesson.v.length - 1),
          hideEs = false,
          hideRu = false;
        const vc = e("div", "", vocab);
        button(vocab, "Скрыть / показать испанский", () => {
          hideEs = !hideEs;
          drawCard();
        });
        button(vocab, "Скрыть / показать русский", () => {
          hideRu = !hideRu;
          drawCard();
        });
        const card = e("article", "", vocab);
        card.className = "word-card";
        card.style.cssText =
          "width:100%;box-sizing:border-box;padding:24px;text-align:center;border:1px solid #9acbd1;border-radius:16px";
        const pict = {
          Agua: "💧",
          Pan: "🍞",
          Arroz: "🍚",
          Pollo: "🍗",
          Manzana: "🍎",
          Jugo: "🧃",
          Banco: "🏦",
          Parque: "🌳",
          Farmacia: "💊",
          Hospital: "🏥",
          Escuela: "🏫",
          Mercado: "🛒",
          Autobús: "🚌",
          Taxi: "🚕",
          Tren: "🚆",
          Avión: "✈️",
          Boleto: "🎫",
          Llave: "🔑",
          Habitación: "🛏️",
          "Un café": "☕",
          "Un té": "🍵",
          "El gato": "🐈",
          "La gata": "🐈",
          "La mesa": "🪑",
          "El libro": "📕",
          "La ventana": "🪟",
        };
        const colors = {
          Rojo: "#e74c3c",
          Azul: "#307bcc",
          Verde: "#369554",
          Blanco: "#fff",
          Negro: "#222",
          Amarillo: "#edce37",
        };
        function drawCard() {
          keepPos = pos;
          vc.textContent = "Карточка " + (pos + 1) + " / " + lesson.v.length;
          card.replaceChildren();
          const [es, ru] = lesson.v[pos];
          if (pict[es]) e("p", pict[es], card).style.fontSize = "54px";
          if (colors[es])
            e("div", "", card).style.cssText =
              "width:90px;height:70px;margin:auto;border:1px solid #9acbd1;border-radius:16px;background:" +
              colors[es];
          if (!hideEs) e("h2", es, card);
          if (!hideRu) e("p", ru, card);
          button(card, "🔊 Прослушать", () => audio(es));
          if (!review) {
            const saveWord = button(
              card,
              artifacts.has(d + ":dictionary:" + pos)
                ? "✓ В словаре"
                : "＋ В мой словарь",
              async () => {
                try {
                  if (
                    await saveArtifact(d, "dictionary", String(pos), { es, ru })
                  )
                    saveWord.textContent = "✓ В словаре";
                } catch (err) {
                  saveWord.textContent = "Ошибка сохранения";
                }
              },
            );
          }
          const idx = pos;
          editFields(
            card,
            "Editar tarjeta",
            [
              ["Español", es],
              ["Русский", ru],
            ],
            (n, v) => {
              if (v.some((x) => !x.trim()))
                throw Error("Completa ambos campos");
              n.v[idx] = v;
            },
            drawCard,
          );
        }
        button(vocab, "← Назад", () => {
          pos = (pos + lesson.v.length - 1) % lesson.v.length;
          drawCard();
        });
        button(vocab, "Далее →", () => {
          pos = (pos + 1) % lesson.v.length;
          drawCard();
        });
        drawCard();
        const gram = block("01 · Грамматика");
        const detailedGrammar = [
          [
            "Приветствие и знакомство",
            "Hola подходит почти в любой неофициальной ситуации. Buenos días, buenas tardes и buenas noches — вежливые приветствия в зависимости от времени суток.",
            "Me llamo + имя; soy + имя. В испанском местоимение yo часто опускают.",
            "Hola, me llamo Ana. — Привет, меня зовут Ана.|Soy Pablo. — Я Пабло.|¿Cómo te llamas? — Как тебя зовут?|¿Cómo se llama usted? — Как Вас зовут?",
            "Не говори «Me llamo es Ana»: глагол llamarse уже означает «зваться».",
          ],
          [
            "Состояние и настроение",
            "Estar описывает состояние: estoy, estás, está, estamos, están.",
            "Прилагательные cansado/cansada, contento/contenta согласуются с родом. Bien и mal не меняются.",
            "Estoy cansada. — Я устала.|¿Cómo estás? — Как ты?|Estamos bien. — У нас всё хорошо.",
            "Не используй soy cansado для временной усталости.",
          ],
          [
            "Гласные и чтение",
            "В испанском пять гласных a, e, i, o, u. Они обычно произносятся чётко даже без ударения.",
            "Слова на гласную, n или s обычно имеют ударение на предпоследнем слоге; другие — на последнем. Знак ударения показывает исключение.",
            "casa — дом|mesa — стол|teléfono — телефон",
            "Не сокращай безударные гласные по привычке русского языка.",
          ],
          [
            "Согласные и орфография",
            "H обычно не произносится; ñ обозначает отдельный звук. В мексиканском испанском c перед e/i и z произносятся как s.",
            "Que/qui: u не произносится; gue/gui также обычно без звука u; güe/güi — с u. R и rr различаются.",
            "hola — привет|niño — мальчик|queso — сыр|pero / perro — но / собака",
            "Не читай h в hola и u в queso.",
          ],
          [
            "Артикли и род",
            "El, la, los, las — определённые артикли; un, una, unos, unas — неопределённые.",
            "Часто -o обозначает мужской род, -a женский, но есть исключения. Множественное число: гласная + s, согласная + es.",
            "el libro / los libros — книга / книги|una mesa / unas mesas — стол / несколько столов|el problema — проблема",
            "Род слова не всегда совпадает с русским: la mesa — стол.",
          ],
          [
            "Числа 1–10",
            "Число uno перед мужским существительным превращается в un; с женским — una.",
            "После двух и больше существительное ставится во множественном числе. ¿Cuántos? / ¿Cuántas? согласуется с существительным.",
            "un libro — одна книга|una silla — один стул|dos libros — две книги|¿Cuántas mesas hay? — Сколько столов?",
            "Не говори dos libro.",
          ],
          [
            "Числа 10–99",
            "11–15 имеют особые формы; 16–19 начинаются с dieci-, 21–29 с veinti-.",
            "С 31 используется десяток + y + единица. Возраст выражается tener + число + años.",
            "veintidós — двадцать два|treinta y cinco — тридцать пять|Tengo veinte años. — Мне двадцать лет.",
            "Не используй soy veinte años.",
          ],
          [
            "Сотни и тысячи",
            "Cien — ровно 100; ciento — перед другими числами. 200–900 согласуются в роде с существительным.",
            "Mil не меняется во множественном числе в составных числах.",
            "ciento veinte — 120|doscientas personas — 200 человек|mil pesos — 1000 песо",
            "Не говори un mil для числа 1000.",
          ],
          [
            "Еда и вкусы",
            "Querer: quiero, quieres, quiere, queremos, quieren. Для еды и напитков часто используется quiero + существительное.",
            "Gustar согласуется с тем, что нравится: me gusta el pan, me gustan las manzanas. С инфинитивом — gusta.",
            "Quiero agua. — Я хочу воды.|Me gusta cocinar. — Мне нравится готовить.|Me gustan las fresas. — Мне нравится клубника.",
            "Не говори yo gusto el pan в значении «мне нравится хлеб».",
          ],
          [
            "Вежливый заказ",
            "Quisiera + предмет или инфинитив — вежливая просьба; ¿Me trae...? — просьба принести.",
            "Con означает «с», sin — «без». Para llevar — с собой.",
            "Quisiera un café. — Я хотел бы кофе.|Sin azúcar, por favor. — Без сахара, пожалуйста.|¿Me trae la cuenta? — Принесите счёт?",
            "В формальном общении используй ¿Me trae...? вместо приказа.",
          ],
          [
            "Местоположение",
            "Estar обозначает местонахождение известного объекта. Hay — наличие чего-либо.",
            "Cerca de, lejos de, al lado de требуют de перед ориентиром. A la derecha/izquierda — направление.",
            "¿Dónde está el banco? — Где банк?|Hay un banco aquí. — Здесь есть банк.|Está al lado del parque. — Он рядом с парком.",
            "Не заменяй hay формой está при вопросе о наличии.",
          ],
          [
            "Город и места",
            "En — нахождение в месте; a — направление движения. A + el = al; de + el = del.",
            "Hay не меняется перед множественным числом; estar согласуется с субъектом.",
            "Vivo en la ciudad. — Я живу в городе.|Voy al mercado. — Иду на рынок.|Hay dos parques. — Есть два парка.",
            "Не говори voy en el mercado, когда имеется в виду направление.",
          ],
          [
            "Транспорт",
            "Ir: voy, vas, va, vamos, van. Ir a + место, ir en + транспорт; a pie — пешком.",
            "Para может обозначать направление или назначение билета.",
            "Voy en autobús. — Еду на автобусе.|Vamos al aeropuerto. — Едем в аэропорт.|Un boleto para México. — Билет в Мексику.",
            "Не говори en pie вместо a pie.",
          ],
          [
            "Покупки",
            "Este/esta/estos/estas согласуются с предметом. Adjetivo обычно ставится после существительного.",
            "Costar: cuesta для одного предмета, cuestan для нескольких. Querer и poder помогают сформулировать просьбу.",
            "¿Cuánto cuesta esta camisa? — Сколько стоит эта рубашка?|¿Cuánto cuestan estos zapatos? — Сколько стоят эти туфли?|Me lo llevo. — Я это беру.",
            "Не говори esta zapatos.",
          ],
          [
            "Практика в ситуациях",
            "Вопросы строятся с qué, dónde, cuánto, cómo; на письме используются начальный и конечный вопросительные знаки.",
            "Выбирай usted для вежливого общения и tú для знакомых.",
            "¿Dónde está la farmacia?|¿Cuánto cuesta el boleto?|¿Me trae un café, por favor?",
            "Не забывай ударение в вопросительных словах.",
          ],
          [
            "Цвета",
            "Цвета rojo, blanco, negro, amarillo согласуются в роде и числе. Azul, verde, gris не меняются по роду, но имеют множественное число.",
            "Ser используется для характеристики цвета.",
            "una camisa roja — красная рубашка|unos zapatos negros — чёрные туфли|dos bolsas verdes — две зелёные сумки",
            "Не говори camisa rojo.",
          ],
          [
            "Дни недели",
            "Дни недели пишутся со строчной буквы. El lunes — в понедельник, los lunes — по понедельникам.",
            "De lunes a viernes обозначает интервал; hoy, mañana, ayer обычно без предлога.",
            "Trabajo los lunes. — Работаю по понедельникам.|Hoy es martes. — Сегодня вторник.|Estoy libre el viernes. — Свободен в пятницу.",
            "Не добавляй en перед el lunes.",
          ],
          [
            "Месяцы и времена года",
            "Месяцы и сезоны пишутся со строчной буквы. En + месяц или время года.",
            "Дата: число + de + месяц. Cumpleaños употребляется с ser для даты.",
            "Mi cumpleaños es el 19 de febrero. — Мой день рождения 19 февраля.|En julio viajo. — В июле путешествую.|Es primavera. — Весна.",
            "Не говори en el julio в обычном указании месяца.",
          ],
          [
            "Распорядок и время",
            "Возвратные глаголы: me levanto, te levantas, se levanta, nos levantamos, se levantan.",
            "Es la una, son las dos...; a la una, a las dos... для времени действия.",
            "Me levanto a las siete. — Встаю в семь.|Son las ocho. — Восемь часов.|Trabajo por la mañana. — Работаю утром.",
            "Не путай son las ocho и a las ocho.",
          ],
          [
            "Погода",
            "Hace + calor/frío/sol/viento; está + nublado/soleado. Llueve и nieva — безличные глаголы.",
            "Hay используется с niebla и tormenta; temperatura выражается числом и grados.",
            "Hace frío. — Холодно.|Está nublado. — Облачно.|Hay niebla. — Туман.",
            "Не говори hace llueve.",
          ],
          [
            "Прогноз погоды",
            "Ir a + инфинитив выражает запланированное или ожидаемое будущее. Для погоды используется va a.",
            "Для прогноза также можно использовать простое будущее: lloverá, hará.",
            "Va a llover mañana. — Завтра будет дождь.|Va a hacer calor. — Будет жарко.|Mañana hará frío. — Завтра будет холодно.",
            "Не говори va a llueve: после a нужен инфинитив.",
          ],
          [
            "Отель и кафе",
            "Tener: tengo, tienes, tiene, tenemos, tienen. Necesitar + предмет или инфинитив.",
            "Quisiera и ¿Tiene...? подходят для регистрации и заказа; incluido/incluida согласуется с существительным.",
            "Tengo una reserva. — У меня бронь.|¿Tiene una habitación doble? — Есть двухместный номер?|¿Está incluido el desayuno? — Завтрак включён?",
            "Не говори soy una reserva.",
          ],
          [
            "Здоровье",
            "Doler работает как gustar: me duele la cabeza, me duelen los pies.",
            "Tener + fiebre/tos; sentirse описывает самочувствие: me siento, te sientes, se siente.",
            "Me duele la garganta. — Болит горло.|Tengo fiebre. — У меня температура.|Me siento mejor. — Мне лучше.",
            "Не говори me duele los pies.",
          ],
          [
            "Телефон и общение",
            "Poder: puedo, puedes, puede, podemos, pueden. После poder используется инфинитив.",
            "Местоимения me/te/le могут стоять перед спрягаемым глаголом: te llamo, me escuchas.",
            "¿Puedes repetir? — Можешь повторить?|Te llamo mañana. — Позвоню тебе завтра.|No te escucho. — Не слышу тебя.",
            "Не ставь два спрягаемых глагола подряд: puedes repetir, не puedes repites.",
          ],
          [
            "Характер и друзья",
            "Ser описывает устойчивые характеристики, estar — временное состояние.",
            "Прилагательные согласуются с существительным; многие на -e одинаковы для обоих родов.",
            "Es amable. — Он добрый.|Son simpáticas. — Они приятные.|Está triste hoy. — Сегодня ему грустно.",
            "Не путай es tranquilo (характер) и está tranquilo (состояние).",
          ],
          [
            "Свободное время",
            "Me gusta + инфинитив; me gustan + множественное существительное. Preferir: prefiero, prefieres, prefiere, preferimos, prefieren.",
            "Hacer: hago, haces, hace, hacemos, hacen. Jugar: juego, juegas, juega, jugamos, juegan.",
            "Me gusta bailar. — Люблю танцевать.|Prefiero leer. — Предпочитаю читать.|Juego al fútbol. — Играю в футбол.",
            "Не говори me gustan bailar.",
          ],
          [
            "Повторение",
            "Ser — личность и характеристики; estar — состояние и местоположение; hay — наличие; tener — обладание и возраст.",
            "Ir a/en, querer + инфинитив, gustar, возвратные глаголы и согласование помогают строить бытовые фразы.",
            "Soy estudiante. — Я студент.|Estoy en casa. — Я дома.|Hay una tienda. — Есть магазин.|Tengo dos hermanos. — У меня два брата.",
            "Выбирай глагол по смыслу, а не по русскому слову «есть».",
          ],
          [
            "Разговорный интенсив",
            "Для уточнения используй ¿Puedes repetir?, ¿Qué significa...? и ¿Cómo se dice...?",
            "Creo que + предложение выражает мнение; prefiero + инфинитив — предпочтение.",
            "Creo que es cerca. — Думаю, это близко.|¿Te parece bien? — Тебе подходит?|Prefiero ir mañana. — Предпочитаю идти завтра.",
            "Не нужно переводить каждое слово буквально; используй готовые выражения.",
          ],
          [
            "Один день в Мексике",
            "Вежливые формы ¿Me da...? и ¿Me cobra? естественны при покупке и оплате.",
            "В Мексике употребляются boleto, celular, jugo; sin/con уточняют заказ.",
            "¿Me da dos tacos? — Дайте два тако.|Sin picante, por favor. — Без острого.|¿Cuánto le debo? — Сколько я должен?",
            "Не смешивай tú и usted в одной вежливой просьбе.",
          ],
          [
            "Итоговое повторение",
            "Проверь артикли и согласование, presente, ser/estar/hay/tener, ir a/en, gustar, возвратные глаголы и время.",
            "В экзамене отвечай самостоятельно; в устной части используй полные фразы и уточняющие вопросы.",
            "Me llamo Ana y soy de Rusia.|Vivo en México y trabajo en una oficina.|Mañana voy a viajar.",
            "Не считай знание отдельных слов заменой умению строить фразы.",
          ],
        ];
        const rules = lesson.grammar_details || detailedGrammar[d - 1];
        e("h4", "NIKA · Введение в урок", gram);
        e(
          "p",
          "Сегодня: " +
            rules[0] +
            ". Прочитай объяснение, прослушай примеры и переходи к практике.",
          gram,
        );
        for (const [label, txt] of [
          ["Основное правило", rules[1]],
          ["Как строить фразы", rules[2]],
        ]) {
          const sub = e("section", "", gram);
          sub.style.cssText =
            "padding:14px;border:1px solid #9acbd1;border-radius:14px;margin:12px 0";
          e("h4", label, sub);
          e("p", txt, sub);
        }
        const examples = e("section", "", gram);
        examples.style.cssText =
          "padding:14px;border:1px solid #9acbd1;border-radius:14px;margin:12px 0";
        e("h4", "Примеры", examples);
        for (const example of rules[3].split("|")) {
          const row = e("p", example, examples);
          button(row, "🔊", () => audio(example.split(" — ")[0]));
        }
        e("h4", "Частая ошибка", gram);
        e("p", rules[4], gram);
        editFields(
          gram,
          "Editar gramática",
          rules.map((v, i) => [
            [
              "Tema",
              "Regla",
              "Construcción",
              "Ejemplos separados por |",
              "Error frecuente",
            ][i],
            v,
          ]),
          (n, v) => {
            n.grammar_details = v;
          },
          () => draw(d),
        );
        if (d !== 30) {
          const grammarDrill = e("div", "", gram);
          e("h4", "Проверь себя", grammarDrill);
          button(grammarDrill, "6 грамматических заданий →", () => {
            page(3);
            startPractice();
          });
        }
        const dia = block("03 · Диалоги");
        let dialogIndex = keepDialog;
        const dialogs = lesson.dialogs || [lesson.dialog];
        const dialogBody = e("div", "", dia);
        function drawDialog() {
          keepDialog = dialogIndex;
          dialogBody.replaceChildren();
          e(
            "h4",
            "Диалог " + (dialogIndex + 1) + " / " + dialogs.length,
            dialogBody,
          );
          const lines = dialogs[dialogIndex];
          for (const t of lines) {
            const p = e("p", Array.isArray(t) ? t[0] : t, dialogBody);
            p.style.cssText =
              "padding:12px;border-radius:12px;background:rgba(0,150,170,.09)";
            if (Array.isArray(t) && !hideRu) e("small", t[1], p);
            button(p, "🔊", () => audio(Array.isArray(t) ? t[0] : t));
          }
          button(dialogBody, "Прослушать весь диалог", () =>
            audio(lines.map((t) => (Array.isArray(t) ? t[0] : t)).join(". ")),
          );
          const idx = dialogIndex;
          editFields(
            dialogBody,
            "Editar diálogo",
            lines.map((t, i) => [
              "Frase " + (i + 1),
              Array.isArray(t) ? t.join(" | ") : t,
            ]),
            (n, v) => {
              n.dialogs = n.dialogs || [n.dialog];
              n.dialogs[idx] = v.map((t) =>
                t.includes(" | ") ? t.split(" | ") : t,
              );
            },
            () => {
              dialogs[idx] = lesson.dialogs[idx];
              drawDialog();
            },
          );
        }
        drawDialog();
        window.MovaLessonUI.dialoguePager(dia, {
          count: dialogs.length,
          getIndex: () => dialogIndex,
          setIndex: (i) => {
            dialogIndex = i;
          },
          redraw: drawDialog,
          onExercises: () => page(3),
          language: "es",
        });
        const practice = block(
          d === 30 ? "Итоговый экзамен · 38 вопросов" : "Практика шаг за шагом",
        );
        const game = block("05 · Игры MOVA");
        const gameNav = e("div", "", game);
        gameNav.style.cssText =
          "display:flex;gap:8px;flex-wrap:wrap;margin:12px 0";
        const gameBody = e("div", "", game);
        const shuffle = window.MovaLessonCore.shuffleItems;
        let gameEpoch = 0;
        const gameButtons = new Map();
        function refreshGameBadges() {
          for (const [id, { btn, label }] of gameButtons) {
            const result = artifacts.get(d + ":game:" + id);
            const complete =
              !!result && result.total > 0 && result.score >= result.total;
            btn.textContent = (complete ? "✓ " : "") + label;
            btn.style.borderColor = complete ? "#239b70" : "";
            btn.style.color = complete ? "#125c32" : "";
            btn.style.background = complete ? "#d5f5df" : "";
            btn.style.fontWeight = complete ? "700" : "";
            btn.setAttribute(
              "aria-label",
              label + (complete ? " — пройдено" : ""),
            );
          }
        }
        async function recordGame(name, score, total) {
          try {
            if (await saveArtifact(d, "game", name, { score, total }))
              refreshGameBadges();
          } catch (err) {
            if (gameBody.isConnected)
              e("p", "Не удалось сохранить результат", gameBody);
          }
        }
        function gameStart(title) {
          gameEpoch++;
          gameBody.replaceChildren();
          e("h4", title, gameBody);
          return gameEpoch;
        }
        function gameGrid(p, n) {
          const grid = e("div", "", p);
          grid.style.cssText =
            "display:grid;grid-template-columns:repeat(" +
            n +
            ",minmax(0,1fr));gap:6px;margin:12px 0";
          return grid;
        }
        function matchGame() {
          gameStart("Найди перевод");
          let i = 0;
          const pool = shuffle(lesson.v).slice(0, 12);
          function round() {
            gameBody.replaceChildren();
            if (i >= pool.length) {
              e("h3", "✓ " + i + " / " + pool.length, gameBody);
              recordGame("translation", i, pool.length);
              button(gameBody, "Играть снова", matchGame);
              return;
            }
            const w = pool[i];
            e("p", "Раунд " + (i + 1) + " / " + pool.length, gameBody);
            e("h2", w[1], gameBody);
            const msg = e("p", "", gameBody);
            for (const v of shuffle([
              w[0],
              ...shuffle(lesson.v.filter((x) => x[0] !== w[0]))
                .slice(0, 3)
                .map((x) => x[0]),
            ]))
              button(gameBody, v, () => {
                if (v === w[0]) {
                  i++;
                  round();
                } else msg.textContent = "Попробуй ещё раз";
              });
          }
          round();
        }
        function memoryGame() {
          const epoch = gameStart("Memory · найди пары");
          const pool = shuffle(lesson.v).slice(0, 6);
          const cards = shuffle(
            pool.flatMap((w, i) => [
              { id: i, text: w[0], lang: "es" },
              { id: i, text: w[1], lang: "ru" },
            ]),
          );
          const msg = e("p", "Найди испанское слово и его перевод.", gameBody);
          window.MovaSpecialExercises.memory(gameBody, {
            cards,
            total: pool.length,
            columns: 3,
            delay: 900,
            isCurrent: () => epoch === gameEpoch && gameBody.isConnected,
            onReveal: (card, btn) => {
              btn.style.background = "#d8f4f4";
              if (card.lang === "es") audio(card.text);
            },
            onMatch: (done, attempts, a, b) => {
              a.style.background = b.style.background = "#c8efdc";
              msg.textContent =
                done + " / " + pool.length + " пар · " + attempts + " попыток";
            },
            onFinish: (done, total) => {
              e("h3", "✓ Все пары найдены!", gameBody);
              recordGame("memory", done, total);
            },
            decorate: (btn) => {
              btn.style.cssText =
                "min-height:76px;padding:6px;white-space:normal;overflow-wrap:anywhere;font-size:14px;border:1px solid #9acbd1;border-radius:12px";
            },
          });
          button(gameBody, "Новая игра", memoryGame);
        }
        function soupGame() {
          gameStart("Sopa de letras · суп из букв");
          const clean = (t) =>
            t
              .toUpperCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^A-Z]/g, "");
          const candidates = shuffle([
            ...new Set(
              lesson.v
                .flatMap((w) => w[0].split(/\s+/).map(clean))
                .filter((w) => w.length >= 3 && w.length <= 9),
            ),
          ]).slice(0, 6);
          const N = 10,
            board = Array(N * N).fill(""),
            placed = [];
          for (const word of candidates) {
            for (let tries = 0; tries < 150; tries++) {
              const dir = shuffle([
                  [0, 1],
                  [1, 0],
                  [1, 1],
                  [0, -1],
                  [-1, 0],
                ])[0],
                r = Math.floor(Math.random() * N),
                col = Math.floor(Math.random() * N),
                cells = [];
              for (let k = 0; k < word.length; k++) {
                const y = r + dir[0] * k,
                  x = col + dir[1] * k;
                if (y < 0 || y >= N || x < 0 || x >= N) break;
                cells.push(y * N + x);
              }
              if (
                cells.length !== word.length ||
                cells.some((v, k) => board[v] && board[v] !== word[k])
              )
                continue;
              cells.forEach((v, k) => (board[v] = word[k]));
              placed.push({ word, cells });
              break;
            }
          }
          if (!placed.length) {
            e("p", "Для этой темы нет подходящих слов.", gameBody);
            return;
          }
          const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
          board.forEach((v, i) => {
            if (!v)
              board[i] = alphabet[Math.floor(Math.random() * alphabet.length)];
          });
          e(
            "p",
            "Нажми первую и последнюю буквы слова. В сетке акценты не используются.",
            gameBody,
          );
          const list = e("div", "", gameBody);
          const labels = placed.map((p) => e("span", p.word + "  ", list));
          const msg = e("p", "", gameBody),
            grid = gameGrid(gameBody, N);
          grid.style.gap = "2px";
          let start = null;
          const found = new Set(),
            cellsFound = new Set();
          const buttons = board.map((letter, i) => {
            const btn = button(grid, letter, () => {
              if (start === null) {
                start = i;
                btn.style.background = "#b8e9ee";
                msg.textContent = "Выбери последнюю букву";
                return;
              }
              const p = placed.find(
                (x) =>
                  !found.has(x.word) &&
                  ((x.cells[0] === start && x.cells.at(-1) === i) ||
                    (x.cells.at(-1) === start && x.cells[0] === i)),
              );
              if (p) {
                found.add(p.word);
                p.cells.forEach((x) => cellsFound.add(x));
                labels[placed.indexOf(p)].style.textDecoration = "line-through";
                msg.textContent = "✓ " + found.size + " / " + placed.length;
                if (found.size === placed.length) {
                  msg.textContent += " · Все слова найдены!";
                  recordGame("soup", found.size, placed.length);
                }
              } else msg.textContent = "Попробуй ещё раз";
              start = null;
              buttons.forEach(
                (b, k) =>
                  (b.style.background = cellsFound.has(k)
                    ? "#bcebd4"
                    : "transparent"),
              );
            });
            btn.style.cssText =
              "padding:0!important;min-width:0!important;width:100%;min-height:28px!important;aspect-ratio:1;border:1px solid #9acbd1;border-radius:5px!important;font-size:12px;background:transparent";
            return btn;
          });
          button(gameBody, "Новая сетка", soupGame);
        }
        function lettersGame() {
          gameStart("Собери слово");
          const pool = shuffle(
            lesson.v.filter((w) => Array.from(w[0]).length <= 35),
          ).slice(0, 10);
          let idx = 0;
          function round() {
            gameBody.replaceChildren();
            if (idx >= pool.length) {
              e("h3", "✓ Все слова собраны!", gameBody);
              recordGame("letters", idx, pool.length);
              button(gameBody, "Играть снова", lettersGame);
              return;
            }
            const w = pool[idx];
            e("p", "Раунд " + (idx + 1) + " / " + pool.length, gameBody);
            e("h2", w[1], gameBody);
            const output = e("p", "", gameBody);
            const tileBox = e("div", "", gameBody);
            const chars = shuffle(Array.from(w[0]));
            let value = "";
            function reset() {
              value = "";
              output.textContent = "";
              tileBox
                .querySelectorAll("button")
                .forEach((b) => (b.disabled = false));
            }
            chars.forEach((ch) =>
              button(tileBox, ch === " " ? "Пробел ␣" : ch, () => {
                value += ch;
                output.textContent = value;
                eventTile(ch);
              }),
            );
            function eventTile(ch) {
              const tile = [...tileBox.querySelectorAll("button")].find(
                (b) =>
                  !b.disabled &&
                  b.textContent === (ch === " " ? "Пробел ␣" : ch),
              );
              if (tile) tile.disabled = true;
            }
            const msg = e("p", "", gameBody);
            button(gameBody, "Сбросить", reset);
            button(gameBody, "Проверить", () => {
              if (norm(value) === norm(w[0])) {
                audio(w[0]);
                idx++;
                round();
              } else msg.textContent = "Попробуй ещё раз";
            });
          }
          round();
        }
        function listenGame() {
          gameStart("Услышь и выбери");
          const pool = shuffle(lesson.v).slice(0, 10);
          let idx = 0;
          function round() {
            gameBody.replaceChildren();
            if (idx >= pool.length) {
              e("h3", "✓ " + idx + " / " + pool.length, gameBody);
              recordGame("listen", idx, pool.length);
              button(gameBody, "Играть снова", listenGame);
              return;
            }
            const w = pool[idx];
            e("p", "Раунд " + (idx + 1) + " / " + pool.length, gameBody);
            button(gameBody, "🔊 Прослушать", () => audio(w[0]));
            const msg = e("p", "", gameBody);
            for (const v of shuffle([
              w[1],
              ...shuffle(lesson.v.filter((x) => x[1] !== w[1]))
                .slice(0, 3)
                .map((x) => x[1]),
            ]))
              button(gameBody, v, () => {
                if (v === w[1]) {
                  idx++;
                  round();
                } else msg.textContent = "Попробуй ещё раз";
              });
          }
          round();
        }
        function themedWorld() {
          const run = gameStart("MOVA World · " + lesson.title);
          const scenes = spanishWorldDays[d].map((id) =>
            spanishWorldScenes.find((s) => s.id === id),
          );
          const alive = () =>
            valid() && gameEpoch === run && gameBody.isConnected;
          const key = (s) => "world-v2-" + s.id,
            read = (s) => artifacts.get(d + ":game:" + key(s)) || {};
          const stepOf = (s) =>
            Math.max(
              0,
              Math.min(
                s.questions.length,
                Math.floor(Number(read(s).step) || 0),
              ),
            );
          function home() {
            if (!alive()) return;
            gameBody.replaceChildren();
            e(
              "h3",
              d === 29
                ? "MOVA World · Un día en México"
                : "MOVA World · " + lesson.title,
              gameBody,
            );
            e(
              "p",
              "Выбери локацию, выполни миссию и поговори с NIKA.",
              gameBody,
            );
            e(
              "p",
              scenes.reduce((a, s) => a + stepOf(s), 0) +
                " / " +
                scenes.reduce((a, s) => a + s.questions.length, 0) +
                " вопросов",
              gameBody,
            );
            for (const s of scenes) {
              const card = e("article", "", gameBody);
              card.className = "word-card";
              card.style.cssText =
                "display:block;margin:12px 0;padding:18px;border:1px solid #9acbd1;border-radius:18px";
              e("h3", s.icon + " " + s.title + " · " + s.ru, card);
              e(
                "p",
                stepOf(s) +
                  " / " +
                  s.questions.length +
                  " · " +
                  (read(s).oral ? "Разговор пройден" : "Разговор с NIKA"),
                card,
              );
              button(card, "Войти →", () => play(s));
              button(card, "🎙 Поговорить с NIKA", () => voice(s));
            }
          }
          function room(s) {
            const banner = e("div", "", gameBody);
            banner.style.cssText =
              "position:relative;height:245px;overflow:hidden;border-radius:22px;background:linear-gradient(160deg,#d6e8e8,#f8f1df);perspective:600px;color:#173e49;text-align:center";
            const floor = e("div", "", banner);
            floor.style.cssText =
              "position:absolute;bottom:-50px;left:-30%;width:160%;height:150px;background:repeating-linear-gradient(90deg,#c4a98a 0 40px,#d8c2a4 40px 80px);transform:rotateX(55deg)";
            const sign = e("h4", s.icon + " " + s.title, banner);
            sign.style.cssText = "position:absolute;top:12px;left:0;right:0";
            const avatar = e("img", "", banner);
            avatar.src = "nika-v1.png";
            avatar.alt = "NIKA";
            avatar.style.cssText =
              "position:absolute;left:50%;top:55px;transform:translateX(-50%);width:112px;height:145px;object-fit:cover;border-radius:55px 55px 20px 20px";
            const desk = e("div", "NIKA · " + s.role, banner);
            desk.style.cssText =
              "position:absolute;bottom:20px;left:12%;width:76%;padding:20px 0;background:#267c83;color:white;border-radius:8px";
          }
          function play(s) {
            if (!alive()) return;
            gameBody.replaceChildren();
            button(gameBody, "← Все локации", home);
            if (d !== 29 || !window.MovaLessonWorld) room(s);
            const step = stepOf(s);
            if (step >= s.questions.length) {
              e("h3", "✓ Миссия выполнена", gameBody);
              button(gameBody, "🎙 Поговорить с NIKA", () => voice(s));
              button(gameBody, "Повторить миссию", async () => {
                try {
                  await saveArtifact(d, "game", key(s), {
                    ...read(s),
                    step: 0,
                    score: 0,
                    total: s.questions.length,
                  });
                  if (alive()) play(s);
                } catch {
                  e("p", "Ошибка сохранения", gameBody);
                }
              });
              return;
            }
            const q = s.questions[step];
            e(
              "p",
              "Вопрос " + (step + 1) + " / " + s.questions.length,
              gameBody,
            );
            if (d === 29 && window.MovaLessonWorld) {
              window.MovaLessonWorld.mount(gameBody, {
                lang: "es",
                kind: s.id,
                question: q.question,
                translation: q.translation,
                options: q.options,
                correct: q.correct,
                isCurrent: () => alive() && !game.hidden,
                onCorrect: async () => {
                  await saveArtifact(d, "game", key(s), {
                    ...read(s),
                    step: step + 1,
                    score: step + 1,
                    total: s.questions.length,
                  });
                  if (alive()) play(s);
                },
              });
              return;
            }
            e("h3", q.question, gameBody);
            button(gameBody, "🔊 Прослушать", () => audio(q.question));
            button(gameBody, "Показать перевод", () =>
              e("p", q.translation, gameBody),
            );
            const feedback = e("p", "Выбери подходящий ответ", gameBody),
              opts = e("div", "", gameBody);
            let busy = false;
            for (const i of shuffle([0, 1, 2])) {
              const b = button(opts, q.options[i], async () => {
                if (busy || !alive() || !opts.isConnected) return;
                if (i !== q.correct) {
                  feedback.textContent = "Попробуй ещё раз";
                  return;
                }
                busy = true;
                opts
                  .querySelectorAll("button")
                  .forEach((x) => (x.disabled = true));
                feedback.textContent = "✓ Правильно";
                try {
                  await saveArtifact(d, "game", key(s), {
                    ...read(s),
                    step: step + 1,
                    score: step + 1,
                    total: s.questions.length,
                  });
                  if (alive() && opts.isConnected) {
                    audio(q.options[i]);
                    play(s);
                  }
                } catch {
                  busy = false;
                  opts
                    .querySelectorAll("button")
                    .forEach((x) => (x.disabled = false));
                  feedback.textContent = "Ошибка сохранения. Попробуй ещё раз.";
                }
              });
              b.style.cssText =
                "display:block;width:100%;text-align:left;margin:8px 0";
            }
          }
          function voice(s) {
            if (!alive()) return;
            gameBody.replaceChildren();
            button(gameBody, "← Все локации", home);
            const scene = e("div", "", gameBody);
            const parent = e("section", "", gameBody);
            if (d === 29 && window.MovaLessonWorld?.mountVoice) {
              parent.hidden = true;
              window.MovaLessonWorld.mountVoice(scene, {
                lang: "es",
                kind: s.id,
                isCurrent: () => alive() && scene.isConnected,
                onTalk: () => {
                  parent.hidden = false;
                  parent.scrollIntoView({
                    block: "nearest",
                    behavior: "smooth",
                  });
                },
              });
            } else {
              scene.remove();
              room(s);
              gameBody.append(parent);
            }
            e(
              "p",
              "Разыграй ситуацию: " +
                s.ru +
                ". Ответь на вопросы NIKA по-испански.",
              parent,
            );
            const status = e("p", "Готова к разговору", parent),
              transcript = e("div", "", parent),
              player = e("audio", "", parent);
            player.autoplay = true;
            player.setAttribute("playsinline", "");
            window.MovaNikaVoice.mount({
              parent,
              root: modal,
              player,
              status,
              transcript,
              button,
              element: e,
              readOnly: review,
              isCurrent: () => alive() && parent.isConnected && !game.hidden,
              language: "ru",
              getSession: async () =>
                (await context.client.auth.getSession()).data.session,
              instructions:
                "Ты NIKA, преподаватель испанского A1 для русскоязычного ученика. Играй роль " +
                s.role +
                " в локации " +
                s.title +
                ". Общайся на мексиканском испанском. Задавай по одному вопросу, исправляй ошибки по-русски. Не выдавай медицинских рекомендаций. Тренируй бытовые ситуации.",
              firstPrompt:
                "Кратко объясни по-русски ситуацию " +
                s.ru +
                " и задай первый вопрос на испанском.",
              minimumTurns: 3,
              onComplete: async () => {
                try {
                  await saveArtifact(d, "game", key(s), {
                    ...read(s),
                    oral: true,
                    score: stepOf(s),
                    total: s.questions.length,
                  });
                  if (alive() && parent.isConnected)
                    e("p", "✓ Разговорная миссия пройдена", parent);
                } catch {
                  if (parent.isConnected) e("p", "Ошибка сохранения", parent);
                }
              },
            });
          }
          home();
        }
        function immersiveGame(restart = false) {
          if (spanishWorldDays[d]) return themedWorld();
          gameStart("MOVA World · " + lesson.title);
          const scenes = [
            "Знакомство",
            "Встреча с другом",
            "Школа",
            "Библиотека",
            "Дом",
            "Магазин",
            "Касса",
            "Рынок",
            "Ресторан",
            "Кафе",
            "Улица",
            "Город",
            "Транспорт",
            "Магазин одежды",
            "Путешествие",
            "Магазин одежды",
            "Календарь",
            "Планирование поездки",
            "Дом и работа",
            "Парк",
            "Прогноз погоды",
            "Отель",
            "Клиника",
            "Телефон",
            "Встреча друзей",
            "Свободное время",
            "Город",
            "Разговор",
            "Мексика",
            "Итоговая практика",
          ];
          const dialogs = lesson.dialogs || [lesson.dialog];
          const worldState = window.MovaLessonCore.createSceneState(
            dialogs,
            restart ? {} : artifacts.get(d + ":game:world-checkpoint"),
          );
          const pool = worldState.scenes;
          const plain = (x) => (Array.isArray(x) ? x[0] : x);
          const art = [
            "👋",
            "🤝",
            "🏫",
            "📚",
            "🏠",
            "🛒",
            "💳",
            "🛍️",
            "🍽️",
            "☕",
            "🗺️",
            "🏙️",
            "🚌",
            "👕",
            "✈️",
            "🎨",
            "📅",
            "🗓️",
            "⏰",
            "🌤️",
            "🌦️",
            "🏨",
            "🏥",
            "📱",
            "🧑‍🤝‍🧑",
            "🎬",
            "🏙️",
            "💬",
            "🇲🇽",
            "🎓",
          ];
          function play() {
            gameBody.replaceChildren();
            if (!worldState.current) {
              e("h3", "✓ Все ситуации пройдены", gameBody);
              recordGame("world", pool.length, pool.length);
              button(gameBody, "Начать заново", () => immersiveGame(true));
              return;
            }
            const { scene, turn, lines } = worldState.current;
            const banner = e("div", "", gameBody);
            banner.style.cssText =
              "position:relative;height:245px;overflow:hidden;border-radius:22px;background:linear-gradient(160deg,#d6e8e8,#f8f1df);perspective:600px;color:#173e49;text-align:center";
            const floor = e("div", "", banner);
            floor.style.cssText =
              "position:absolute;bottom:-50px;left:-30%;width:160%;height:150px;background:repeating-linear-gradient(90deg,#c4a98a 0 40px,#d8c2a4 40px 80px);transform:rotateX(55deg)";
            const sign = e("h4", art[d - 1] + " " + scenes[d - 1], banner);
            sign.style.cssText = "position:absolute;top:12px;left:0;right:0";
            const avatar = e("img", "", banner);
            avatar.src = "nika-v1.png";
            avatar.alt = "NIKA";
            avatar.style.cssText =
              "position:absolute;left:50%;top:55px;transform:translateX(-50%);width:112px;height:145px;object-fit:cover;border-radius:55px 55px 20px 20px";
            const desk = e("div", "NIKA · MOVA", banner);
            desk.style.cssText =
              "position:absolute;bottom:20px;left:12%;width:76%;padding:20px 0;background:#267c83;color:white;border-radius:8px";
            e("p", "Ситуация " + (scene + 1) + " / " + pool.length, gameBody);
            const question = plain(lines[turn]),
              expected = plain(lines[turn + 1]);
            e("p", "Собеседник: " + question, gameBody);
            button(gameBody, "🔊 Прослушать", () => audio(question));
            e("p", "Выбери подходящий ответ:", gameBody);
            const distractors = [
              ...new Set(
                pool
                  .filter((_, i) => i !== scene)
                  .map((x) => plain(x[Math.min(turn + 1, x.length - 1)]))
                  .filter((x) => x && x !== expected),
              ),
            ];
            const feedback = e("p", "", gameBody);
            for (const v of shuffle([
              expected,
              ...shuffle(distractors).slice(0, 3),
            ])) {
              button(gameBody, v, async () => {
                if (v !== expected) {
                  feedback.textContent = "Попробуй другой ответ";
                  return;
                }
                if (
                  worldState.current?.scene !== scene ||
                  worldState.current?.turn !== turn
                )
                  return;
                for (const b of feedback.parentElement.querySelectorAll(
                  "button",
                ))
                  b.disabled = true;
                audio(v);
                worldState.advance();
                try {
                  await saveArtifact(
                    d,
                    "game",
                    "world-checkpoint",
                    worldState.snapshot,
                  );
                  if (feedback.isConnected && valid()) play();
                } catch (err) {
                  feedback.textContent =
                    "Не удалось сохранить. Открой игру снова.";
                }
              });
            }
          }
          play();
        }
        if (!review) {
          for (const [id, label, fn] of [
            ["translation", "Перевод", matchGame],
            ["memory", "Memory", memoryGame],
            ["soup", "Суп из букв", soupGame],
            ["letters", "Собери слово", lettersGame],
            ["listen", "Аудиоигра", listenGame],
            ["world", "MOVA World", () => immersiveGame(false)],
          ]) {
            gameButtons.set(id, { btn: button(gameNav, label, fn), label });
          }
          refreshGameBadges();
          if (spanishWorldDays[d]) themedWorld();
          else matchGame();
        } else e("p", "Игры доступны в режиме ученика.", game);
        function audioPhrases() {
          const plain = (t) => (Array.isArray(t) ? t[0] : t);
          const pool =
            d === 30
              ? l.data.filter((x) => x.day < 30).flatMap((x) => x.content.v)
              : lesson.v;
          const practiceAudio = [];
          for (let i = 0; i < count(d); i++)
            for (let j = 0; j < rounds(d); j++) {
              const w =
                pool[
                  d === 30 ? (i * 13 + 7) % pool.length : (i + j) % pool.length
                ];
              const edit = lesson.exercise_edits?.[taskKey(d, i, j)];
              if (w) practiceAudio.push(edit?.audio || w[0]);
              const lines = dialogs.flat().map(plain);
              const phrase = lines[(i * 6 + j) % lines.length];
              if (phrase) practiceAudio.push(phrase);
              const dialogue = dialogs[(i + j) % dialogs.length];
              if (dialogue) {
                const k =
                  (Math.floor(j / 2) * 2) % Math.max(2, dialogue.length - 1);
                practiceAudio.push(plain(dialogue[k]), plain(dialogue[k + 1]));
              }
            }
          return [
            ...lesson.v.map((w) => w[0]),
            ...practiceAudio,
            ...dialogs.flat().map(plain),
            ...dialogs.map((lines) => lines.map(plain).join(". ")),
            ...String(rules[3] || "")
              .split("|")
              .map((t) => t.split(" — ")[0]),
            ...Object.values(lesson.exercise_edits || {}).map((x) => x.audio),
            ...(spanishWorldDays[d] || []).flatMap((id) =>
              (
                spanishWorldScenes.find((s) => s.id === id)?.questions || []
              ).flatMap((q) => [q.question, ...q.options]),
            ),
            ...(d === 30
              ? l.data
                  .filter((x) => x.day < 30)
                  .flatMap((x) => x.content.v.map((w) => w[0]))
              : []),
          ].filter((t) => typeof t === "string" && t.trim());
        }
        const audioBlock = block("06 · Аудиотека");
        for (const t of audioPhrases()) {
          const row = e("p", t, audioBlock);
          button(row, "🔊", () => audio(t));
          if (editAllowed) {
            const dl = button(row, "↓ MP3", () => downloadEs(t, dl));
          }
        }
        const pages = [gram, vocab, dia, practice, game, audioBlock];
        let practiceReady = false;
        function page(n) {
          selectedPage = n;
          window.MovaLessonCore.bindPageNavigation(
            pages,
            menu.querySelectorAll("button"),
            n,
          );
          if (n === 3 && practiceReady) startPractice();
        }
        [
          "01 · Начало",
          "02 · Слова",
          "03 · Диалоги",
          "04 · Практика",
          "05 · Игры",
          "Аудио",
        ].forEach((t, i) => button(menu, t, () => page(i)));
        page(
          d === 30 && selectedPage === 0
            ? 3
            : Math.min(selectedPage, pages.length - 1),
        );
        window.MovaLessonUI?.attach(menu, d, { review, language: "es" });
        const examPool = l.data
          .filter((x) => x.day < 30)
          .flatMap((x) => x.content.v);
        const examGrammar = [
          ["Yo ___ de Rusia.", "soy", ["soy", "estoy", "tengo"]],
          ["La farmacia ___ cerca.", "está", ["es", "está", "hay"]],
          ["En la calle ___ un banco.", "hay", ["hay", "está", "son"]],
          ["Tengo dos ___ .", "libros", ["libro", "libros", "libres"]],
          [
            "Necesito una camisa ___ .",
            "blanca",
            ["blanco", "blanca", "blancos"],
          ],
          [
            "Nosotros ___ español.",
            "estudiamos",
            ["estudian", "estudio", "estudiamos"],
          ],
          [
            "Yo ___ a las siete.",
            "me levanto",
            ["me levanto", "se levanta", "te levantas"],
          ],
          ["Trabajo ___ las ocho.", "a", ["en", "a", "de"]],
          ["Voy ___ autobús.", "en", ["a", "en", "por"]],
          ["Me ___ los libros.", "gustan", ["gusta", "gustan", "gusto"]],
        ];
        const examTopics = [
          "Лексика · 12",
          "Грамматика · 10",
          "Аудирование · 8",
          "Письмо · 8",
        ];
        const practiceProgress = e("progress", "", practice);
        practiceProgress.max = count(d);
        practiceProgress.style.cssText = "width:100%;accent-color:#087f9c";
        const practiceLabel = e("p", "", practice);
        const stage = e("article", "", practice);
        stage.style.cssText =
          "background:var(--mova-practice-card,#fff);border-radius:20px;padding:16px;min-width:0";
        const controls = e("div", "", practice);
        controls.style.cssText =
          "display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:14px";
        let bi = 0,
          ri = 0,
          initializingPractice = true,
          positionWrite = Promise.resolve();
        const temp = new Map(),
          attempts = new Map();
        const current = (k) =>
          preview ? temp.get(k) : answers.get(d + ":" + k);
        const guidedState = window.MovaLessonCore.roundState({
          count: count(d),
          rounds: rounds(d),
          key: (i, j) => taskKey(d, i, j),
          read: current,
        });
        const blockComplete = (i) => guidedState.blockDone(i);
        const names = [
          "Узнай перевод",
          "Напиши по-испански",
          "Аудирование",
          "Найди соответствие",
          "Собери фразу",
          "Диктант",
          "Выбери ответ",
          "Переведи",
          "Слушай и выбирай",
          "Заполни пропуск",
          "Повтори лексику",
          "Порядок слов",
          "Контекст",
          "Сопоставление",
          "Письменная практика",
          "Закрепление",
          "Проверка знаний",
        ];
        function updatePractice() {
          const n = guidedState.completedCount();
          practiceProgress.value = n;
          practiceLabel.textContent =
            n +
            " / " +
            count(d) +
            " · " +
            Math.round((n / count(d)) * 100) +
            "%";
        }
        function firstPendingPosition() {
          for (let i = 0; i < count(d); i++) {
            for (let j = 0; j < rounds(d); j++) {
              const saved = current(taskKey(d, i, j));
              if (!saved?.correct) return [i, j];
            }
          }
          return [0, 0];
        }
        const practicePositionKey = d + ":practice:cursor";
        function savedPracticePosition() {
          const p = artifacts.get(practicePositionKey);
          if (
            p &&
            Number.isInteger(p.block) &&
            Number.isInteger(p.round) &&
            p.block >= 0 &&
            p.block < count(d) &&
            p.round >= 0 &&
            p.round < rounds(d)
          )
            return [p.block, p.round];
          return firstPendingPosition();
        }
        const cursor = window.MovaLessonCore.createGuidedCursor({
          count: count(d),
          rounds: rounds(d),
          onChange: (i, j) => {
            bi = i;
            ri = j;
            drawRound();
            if (initializingPractice) return;
            const position = {
              block: i,
              round: j,
              saved_at: new Date().toISOString(),
            };
            artifacts.set(practicePositionKey, position);
            positionWrite = positionWrite
              .catch(() => {})
              .then(() => saveArtifact(d, "practice", "cursor", position))
              .catch(() => {
                if (valid())
                  practiceLabel.textContent =
                    "No se pudo guardar tu posición. Revisa tu conexión.";
              });
            if (!practice.hidden) {
              window.MovaLessonCore.scrollToExercise(stage);
            }
          },
          onFinish: () => {
            stage.replaceChildren();
            e("h3", "Результаты практики", stage);
            updatePractice();
            e("p", practiceLabel.textContent, stage);
            button(stage, "Вернуться к упражнениям", () => go(0));
          },
        });
        function go(i, j = 0) {
          cursor.go(i, j);
        }
        function startPractice() {
          const [i, j] = savedPracticePosition();
          go(i, j);
        }
        function forward() {
          cursor.next();
        }
        function drawRound() {
          if (!valid()) return;
          stage.replaceChildren();
          controls.replaceChildren();
          updatePractice();
          const i = bi,
            j = ri,
            k = taskKey(d, i, j),
            pool = d === 30 ? examPool : lesson.v;
          const w =
            d === 30
              ? pool[(i * 13 + 7) % pool.length]
              : pool[(i + j) % pool.length];
          const grammar =
            d === 30 && i >= 12 && i < 22 ? examGrammar[i - 12] : null;
          const thematic =
            d !== 30 && i === 9 ? lesson.grammar_practice?.[j] : null;
          const oldMode =
            i < 17 ? (i < 6 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3) : i % 5;
          const types = [0, 5, 1, 2, 3, 2, 0, 1, 5, 7, 0, 8, 9, 3, 1, 7, 9];
          const mode =
            d === 30
              ? i < 12
                ? 0
                : i < 22
                  ? 4
                  : i < 30
                    ? 2
                    : 1
              : j === 0
                ? oldMode
                : types[i % types.length];
          const lines = (lesson.dialogs || [lesson.dialog]).flatMap((x) =>
            x.map((t) => (Array.isArray(t) ? t[0] : t)),
          );
          const tokenize = (t) =>
            String(t || "")
              .replace(/[¿?¡!.,]/g, "")
              .trim()
              .split(/\s+/)
              .filter(Boolean);
          const contextualPairs = pool.filter(
            (t) => tokenize(t[0]).length >= 3 && String(t[1] || "").trim(),
          );
          const clozePair =
            contextualPairs[(i * 6 + j) % contextualPairs.length] || w;
          const phrase =
            mode === 7
              ? clozePair[0]
              : lines[(i * 6 + j) % lines.length] || w[0];
          const words = tokenize(phrase);
          const missing = words[(i + j) % words.length];
          const blank = words
            .map((v, z) => (z === (i + j) % words.length ? "___" : v))
            .join(" ");
          const dialogue = (lesson.dialogs || [lesson.dialog])[
            (i + j) % (lesson.dialogs || [lesson.dialog]).length
          ];
          const lineIndex =
            (Math.floor(j / 2) * 2) % Math.max(2, dialogue.length - 1);
          const plain = (t) => (Array.isArray(t) ? t[0] : t);
          const question = plain(dialogue[lineIndex]);
          const reply = plain(dialogue[lineIndex + 1]) || phrase;
          let expected = thematic
            ? thematic.expected
            : grammar
              ? grammar[1]
              : mode === 0 || mode === 5
                ? w[1]
                : mode === 7
                  ? words.length >= 3
                    ? missing
                    : w[0]
                  : mode === 8
                    ? words.join(" ")
                    : mode === 9
                      ? reply
                      : w[0];
          const override = lesson.exercise_edits?.[k];
          if (override?.expected) expected = override.expected;
          const personal =
            d === 1 && i === 15 && !override
              ? [
                  ["Soy", "Напиши своё имя. Soy ___"],
                  ["Me llamo", "Представься: Me llamo ___"],
                  ["Soy de", "Напиши, откуда ты: Soy de ___"],
                  ["Vivo en", "Напиши, где ты живёшь: Vivo en ___"],
                  ["Soy", "Напиши своё имя или профессию: Soy ___"],
                  ["Me llamo", "Напиши своё имя: Me llamo ___"],
                ][j] || null
              : null;
          if (personal) expected = "__MOVA_PERSONAL__";
          window.MovaLessonCore.renderRoundHeader(
            stage,
            i + 1,
            count(d),
            d === 30
              ? examTopics[i < 12 ? 0 : i < 22 ? 1 : i < 30 ? 2 : 3]
              : names[i % names.length],
            j + 1,
            rounds(d),
            "ru",
          );
          if (thematic) e("p", "Грамматика текущего урока", stage);
          const promptText =
            personal?.[1] ||
            override?.prompt ||
            (thematic
              ? thematic.prompt
              : grammar
                ? grammar[0]
                : mode === 0
                  ? "Выбери перевод: " + w[0]
                  : mode === 1
                    ? "Напиши по-испански: " + w[1]
                    : mode === 2
                      ? "Прослушай и напиши"
                      : mode === 3
                        ? "Найди испанское соответствие: " + w[1]
                        : mode === 4
                          ? "Собери слово или фразу: " +
                            w[0]
                              .split(" ")
                              .map((t) => t.split("").reverse().join(""))
                              .join(" / ") +
                            " · " +
                            w[1]
                          : mode === 5
                            ? "Прослушай и выбери перевод"
                            : mode === 7
                              ? words.length >= 3
                                ? "Вставь пропущенное слово: " +
                                  blank +
                                  " · " +
                                  clozePair[1]
                                : "Переведи на испанский: " + w[1]
                              : mode === 8
                                ? "Собери предложение из слов"
                                : mode === 9
                                  ? "Продолжи диалог: " + question
                                  : "Запиши по-испански: " + w[1]);
          const promptNode = e("p", promptText, stage);
          promptNode.style.cssText =
            "font-weight:700;font-size:1.15em;line-height:1.5";
          if (d !== 30 && i !== 16 && !personal && !thematic && !override) {
            const source = mode === 8 ? phrase : mode === 9 ? question : w[0];
            const pair = [
              ...pool,
              ...(lesson.dialogs || [lesson.dialog]).flat(),
            ].find((t) => Array.isArray(t) && norm(t[0]) === norm(source));
            const translation =
              mode === 7 && words.length >= 3 ? clozePair[1] : pair?.[1];
            if (translation) {
              const hint = e("p", "Перевод: " + translation, stage);
              hint.hidden = mode !== 8 && mode !== 9 && mode !== 7;
              hint.style.cssText =
                "padding:10px;border-radius:10px;background:rgba(0,150,170,.09)";
              const toggle = button(
                stage,
                hint.hidden ? "Показать перевод" : "Скрыть перевод",
                () => {
                  hint.hidden = !hint.hidden;
                  toggle.textContent = hint.hidden
                    ? "Показать перевод"
                    : "Скрыть перевод";
                },
              );
            }
          }
          if (!personal && !thematic && (mode === 2 || mode === 5)) {
            const spoken = override?.audio || w[0];
            button(stage, "🔊 Прослушать", () => audio(spoken));
            button(stage, "Показать фразу", () => e("p", spoken, stage));
          }
          const previous = current(k);
          const f = e(
            "p",
            review && previous
              ? (previous.correct ? "✓ " : "✗ ") +
                  "Ответ ученика: " +
                  previous.answer
              : "",
            stage,
          );
          const explanation = e("div", "", stage);
          explanation.setAttribute("aria-live", "polite");
          explanation.style.cssText =
            "margin:12px 0;padding:12px;border-radius:12px;background:#e6f4f5;color:#17495c;white-space:pre-wrap";
          explanation.hidden = true;
          const answerText = Array.isArray(expected)
            ? expected.join(" / ")
            : String(expected);
          const explain = () => {
            if (personal)
              return "В испанском можно представляться с помощью Soy (я —), Me llamo (меня зовут), Soy de (я из) и Vivo en (я живу в). Здесь важны твои собственные данные, а не имя из диалога.";
            if (override?.explanation) return override.explanation;
            if (thematic || grammar) {
              const p = thematic?.prompt || grammar?.[0] || "";
              const filled = p.replace(/_{2,}/, answerText);
              const rules = {
                soy: "Soy — форма ser для yo. Она обозначает происхождение, профессию или личность.",
                eres: "Eres — форма ser для tú.",
                está: "Está — форма estar для él/ella/usted. Она обозначает местоположение или состояние.",
                hay: "Hay обозначает наличие предмета или человека.",
                llamo: "Me llamo — форма llamarse для yo.",
                llamas: "Te llamas — форма llamarse для tú.",
                días: "Buenos согласуется с существительным días в мужском роде и множественном числе. Buenos días — устойчивое приветствие.",
                noches:
                  "Buenas noches — устойчивое приветствие; buenas согласуется с noches.",
                gustan:
                  "Gustan употребляется с подлежащим во множественном числе.",
                estudiamos: "Estudiamos — форма estudiar для nosotros.",
                libros:
                  "После dos существительное ставится во множественном числе.",
                blanca:
                  "Blanca согласуется с существительным camisa в женском роде и единственном числе.",
                a: "Для указания времени на часах используется a.",
                en: "Для обозначения транспорта в выражении ir en autobús используется en.",
              };
              return (
                "Полная фраза: " +
                filled +
                "\n" +
                (thematic?.explanation ||
                  rules[answerText.toLowerCase()] ||
                  "Правило текущего урока: " +
                    String(lesson.grammar || "").trim())
              );
            }
            if (mode === 7 && words.length >= 3)
              return (
                "Полное предложение: " +
                phrase +
                " — " +
                clozePair[1] +
                ". Пропущенное слово «" +
                answerText +
                "» занимает это место в испанской фразе и восстанавливает её смысл."
              );
            if (mode === 8)
              return (
                "Порядок слов: " +
                words.join(" ") +
                ". " +
                (pool.find((x) => norm(x[0]) === norm(phrase))?.[1] ||
                  "Собери слова в том порядке, в котором они звучат в исходном диалоге.")
              );
            if (mode === 9)
              return (
                "Вопрос: " +
                question +
                "\nОтвет: " +
                reply +
                "\nЭта реплика продолжает исходный диалог. " +
                (pool.find((x) => norm(x[0]) === norm(reply))?.[1] || "")
              );
            return (
              "Испанский: " +
              w[0] +
              "\nРусский: " +
              w[1] +
              ". " +
              (mode === 2 || mode === 5
                ? "Сопоставь услышанную испанскую фразу с её написанием и значением."
                : "Это соответствие испанской фразы и её русского значения в словаре урока.")
            );
          };
          function reveal() {
            explanation.hidden = false;
            explanation.textContent =
              (personal
                ? "Как построить ответ:"
                : "Правильный ответ: " + answerText) +
              "\n" +
              explain();
          }
          if (review && previous) reveal();
          const submit = window.MovaLessonCore.createAnswerSubmission({
            normalize: personal
              ? (value) => {
                  const raw = String(value).trim();
                  if (raw === "__MOVA_PERSONAL__") return "";
                  const prefix = personal[0].toLowerCase();
                  const cleaned = norm(raw);
                  const tail = cleaned.startsWith(prefix + " ")
                    ? cleaned.slice(prefix.length).trim()
                    : cleaned;
                  return /^[\p{L}][\p{L}\p{M}\s'’-]*$/u.test(tail) &&
                    cleaned !== prefix &&
                    !/^(soy|me llamo|soy de|vivo en)$/i.test(tail)
                    ? ""
                    : raw
                      ? "invalid"
                      : "empty";
                }
              : norm,
            readOnly: review,
            isCurrent: valid,
            write: async ({ value, correct }) => {
              if (!correct && current(k)?.correct) return;
              const record = {
                user_id: uid,
                course_id: ES_COURSE,
                day: d,
                task: k,
                answer: value,
                correct,
                updated_at: new Date().toISOString(),
              };
              if (preview) {
                temp.set(k, record);
                return;
              }
              f.textContent = "Сохранение…";
              const result = await window.MovaLearningStore.create(
                context.client,
              ).save("answers", record);
              if (result.error) throw result.error;
              if (valid()) {
                answers.set(d + ":" + k, record);
                refresh();
              }
            },
          });
          async function save(v) {
            const result = await submit(v, expected);
            if (!valid() || bi !== i || ri !== j) return;
            if (result.status === "error") {
              f.textContent = "Не удалось сохранить. Повтори попытку.";
              return;
            }
            if (result.status !== "saved") return;
            const { correct } = result;
            const failures = correct ? 0 : (attempts.get(d + ":" + k) || 0) + 1;
            attempts.set(d + ":" + k, failures);
            f.textContent = correct
              ? personal
                ? "✓ Ответ сохранён"
                : "✓ Верно"
              : "✗ Попробуй ещё раз · попытка " +
                Math.min(failures, 3) +
                " / 3";
            if (correct || failures >= 3) reveal();
            f.style.color = correct ? "#16734a" : "#a33930";
            updatePractice();
            if (
              correct &&
              d !== 30 &&
              !stage.querySelector("[data-next-round]")
            ) {
              const n = button(stage, "Продолжить →", forward);
              n.dataset.nextRound = "1";
            }
          }
          const kind = personal
            ? "write"
            : mode === 8 && !grammar && !thematic
              ? "order"
              : thematic ||
                  mode === 0 ||
                  mode === 3 ||
                  mode === 5 ||
                  mode === 9 ||
                  grammar
                ? "choice"
                : "write";
          const options =
            kind === "choice"
              ? override?.options?.length
                ? override.options
                : thematic
                  ? thematic.options
                  : grammar
                    ? grammar[2]
                    : mode === 9
                      ? [
                          expected,
                          ...lines
                            .filter((x) => x !== expected && x !== question)
                            .slice(0, 3),
                        ]
                      : [
                          expected,
                          ...pool
                            .filter((x) => x !== w)
                            .slice(0, 3)
                            .map((x) =>
                              mode === 0 || mode === 5 ? x[1] : x[0],
                            ),
                        ]
              : [];
          window.MovaLessonCore.renderPracticeInput({
            parent: stage,
            kind,
            options,
            words,
            previous: review ? previous : null,
            readOnly: review,
            onAnswer: save,
            labels: {
              placeholder: "Ответ",
              check: "Проверить",
              reset: "Сбросить",
              space: "Пробел ␣",
            },
            button,
            element: e,
            shuffle,
          });
          editFields(
            stage,
            "Editar ejercicio",
            [
              ["Pregunta", promptText],
              ["Respuesta correcta", personal ? "" : expected],
              ["Audio (Español)", override?.audio || w[0]],
              [
                "Opciones (una por línea, opcional)",
                (override?.options || []).join("\n"),
              ],
              ["Объяснение ответа", override?.explanation || ""],
            ],
            (n, v) => {
              if (!v[0].trim() || !v[1].trim())
                throw Error("Completa pregunta y respuesta");
              const opts = v[3]
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean);
              if (opts.length && !opts.includes(v[1]))
                throw Error("Incluye la respuesta correcta en las opciones");
              n.exercise_edits = n.exercise_edits || {};
              n.exercise_edits[k] = {
                prompt: v[0],
                expected: v[1],
                audio: v[2],
                options: opts,
                explanation: v[4]?.trim() || "",
              };
            },
            drawRound,
          );
          button(controls, "← Назад", () => cursor.previous());
          button(controls, review ? "Далее →" : "Пропустить пока", forward);
        }
        practiceReady = true;
        startPractice();
        initializingPractice = false;
        const extra = block("06 · Письмо и произношение");
        pages.push(extra);
        extra.hidden = true;
        button(menu, "Письмо и голос", () => page(pages.indexOf(extra)));
        e("p", "Напиши 3–5 фраз на тему: " + lesson.title, extra);
        const written = e("textarea", "", extra);
        written.style.cssText =
          "width:100%;min-height:120px;box-sizing:border-box;font:inherit";
        written.value = artifacts.get(d + ":writing:main")?.text || "";
        written.readOnly = review;
        const feedbackWrite = e("p", "", extra);
        if (!review)
          button(extra, "Сохранить для проверки", async () => {
            try {
              if (!written.value.trim()) return;
              if (
                await saveArtifact(d, "writing", "main", {
                  text: written.value,
                })
              )
                feedbackWrite.textContent = "✓ Сохранено для преподавателя";
            } catch (err) {
              feedbackWrite.textContent = "Ошибка сохранения";
            }
          });
        e("h4", "Запись произношения", extra);
        for (const line of (lesson.dialog || []).slice(0, 4)) {
          const p = e("p", Array.isArray(line) ? line[0] : line, extra);
          button(p, "🔊", () => audio(Array.isArray(line) ? line[0] : line));
        }
        const recPlayer = e("audio", "", extra);
        recPlayer.controls = true;
        recPlayer.style.maxWidth = "100%";
        const recStatus = e("p", "", extra);
        const recPath = (student || uid) + "/" + d + "/es-recording-main";
        let recorder,
          recStream,
          recTimer,
          recUrl,
          recEpoch = 0;
        async function playSaved() {
          const q = await context.client.storage
            .from("mova-voice")
            .createSignedUrl(recPath, 120);
          if (!q.error && valid() && extra.isConnected)
            recPlayer.src = q.data.signedUrl;
          else recStatus.textContent = "Запись недоступна";
        }
        if (artifacts.has(d + ":recording:main"))
          button(extra, "Прослушать сохранённую запись", playSaved);
        if (!review) {
          const record = button(extra, "🎙 Записать голос", async () => {
            if (recorder?.state === "recording" || record.disabled) return;
            record.disabled = true;
            const gen = ++recEpoch;
            try {
              const mic = await navigator.mediaDevices.getUserMedia({
                audio: true,
              });
              if (!valid() || !extra.isConnected || gen !== recEpoch) {
                mic.getTracks().forEach((t) => t.stop());
                return;
              }
              recStream = mic;
              recorder = new MediaRecorder(mic);
              const chunks = [];
              recorder.ondataavailable = (ev) => chunks.push(ev.data);
              recorder.onstop = async () => {
                clearTimeout(recTimer);
                mic.getTracks().forEach((t) => t.stop());
                record.disabled = false;
                if (!valid() || !extra.isConnected || gen !== recEpoch) return;
                const blob = new Blob(chunks, { type: recorder.mimeType });
                if (recUrl) URL.revokeObjectURL(recUrl);
                recUrl = URL.createObjectURL(blob);
                recPlayer.src = recUrl;
                recStatus.textContent = "Запись готова";
                if (preview) return;
                try {
                  await window.movaVoiceStorage(
                    "save",
                    d,
                    "es-recording-main",
                    blob,
                    uid,
                  );
                  await saveArtifact(d, "recording", "main", { path: recPath });
                  recStatus.textContent =
                    "✓ Запись сохранена для преподавателя";
                } catch (err) {
                  recStatus.textContent = "Не удалось сохранить запись";
                }
              };
              recorder.start();
              recStatus.textContent = "Запись…";
              recTimer = setTimeout(() => {
                if (recorder.state === "recording") recorder.stop();
              }, 60000);
            } catch (err) {
              record.disabled = false;
              recStream?.getTracks().forEach((t) => t.stop());
              recStatus.textContent = "Микрофон недоступен";
            }
          });
          button(extra, "Остановить", () => {
            if (recorder?.state === "recording") recorder.stop();
          });
          const stopRec = () => {
            recEpoch++;
            clearTimeout(recTimer);
            if (recorder?.state === "recording") recorder.stop();
            recStream?.getTracks().forEach((t) => t.stop());
            if (recUrl) URL.revokeObjectURL(recUrl);
            recWatch.disconnect();
          };
          const recWatch = new MutationObserver(() => {
            if (!extra.isConnected) stopRec();
          });
          recWatch.observe(host, { childList: true, subtree: true });
          window.addEventListener("pagehide", stopRec, { once: true });
        }
        const resultPanel = block("Результаты и проверка");
        pages.push(resultPanel);
        resultPanel.hidden = true;
        button(menu, "Результаты", () => {
          page(pages.indexOf(resultPanel));
          renderResults();
        });
        function renderResults() {
          resultPanel.replaceChildren();
          e("h3", "Результаты урока", resultPanel);
          const done = Array.from({ length: count(d) }, (_, i) =>
            blockDone(d, i),
          ).filter(Boolean).length;
          const points = window.MovaSpecialExercises.examScore([
            { title: "", total: count(d), correct: done },
          ]).percent;
          e("p", done + " / " + count(d) + " · " + points + "%", resultPanel);
          for (const [k, v] of artifacts) {
            if (k.startsWith(d + ":game:"))
              e(
                "p",
                k.split(":").at(-1) + " · " + v.score + "/" + v.total,
                resultPanel,
              );
          }
          const old = reviews.get(d);
          if (old)
            e(
              "p",
              "Преподаватель: " + (old.score ?? "—") + "/100 · " + old.feedback,
              resultPanel,
            );
          if (review) {
            const score = e("input", "", resultPanel);
            score.type = "number";
            score.min = 0;
            score.max = 100;
            score.value = old?.score ?? "";
            const note = e("textarea", "", resultPanel);
            note.value = old?.feedback || "";
            const label = e("label", "Устная часть сдана ", resultPanel);
            const oral = e("input", "", label);
            oral.type = "checkbox";
            oral.checked = !!old?.oral_pass;
            const feedback = e("p", "", resultPanel);
            button(resultPanel, "Guardar revisión", async () => {
              const value = score.value === "" ? null : Number(score.value);
              if (
                value !== null &&
                (!Number.isInteger(value) || value < 0 || value > 100)
              ) {
                feedback.textContent = "Оценка от 0 до 100";
                return;
              }
              const row = {
                user_id: student,
                course_id: ES_COURSE,
                day: d,
                score: value,
                feedback: note.value,
                oral_pass: oral.checked,
                updated_at: new Date().toISOString(),
              };
              const q = await window.MovaLearningStore.create(
                context.client,
              ).save("reviews", row);
              if (q.error) feedback.textContent = "Не удалось сохранить";
              else {
                reviews.set(d, row);
                feedback.textContent = "✓ Guardado";
              }
            });
          }
          if (d === 30 && !review && !preview) {
            e(
              "p",
              independent
                ? "Сертификат самостоятельного обучения: минимум 80% объективных заданий. Устная практика не является независимой аттестацией."
                : "Сертификат: минимум 80% и подтверждённая преподавателем устная часть.",
              resultPanel,
            );
            if (
              points >= 80 &&
              (independent || old?.oral_pass) &&
              Array.from({ length: 29 }, (_, i) => completed(i + 1)).every(
                Boolean,
              )
            ) {
              window.MovaLessonCore.certificate(resultPanel, {
                course: "Español en 30 días",
                score: points,
                language: "ru",
                accountId: uid,
                eligible: () =>
                  valid() &&
                  points >= 80 &&
                  (independent || !!reviews.get(30)?.oral_pass) &&
                  Array.from({ length: 29 }, (_, i) => completed(i + 1)).every(
                    Boolean,
                  ),
              });
            }
          }
        }
        const mission = block(
          d === 30 ? "Устная часть экзамена" : "Разговорная миссия",
        );
        pages.push(mission);
        mission.hidden = true;
        button(menu, "Разговор", () => page(pages.length - 1));
        if (d === 30) {
          const good = Array.from(
            { length: 38 },
            (_, i) => answers.get("30:" + i)?.correct,
          ).filter(Boolean).length;
          e(
            "p",
            "Результат письменных и объективных заданий: " +
              good +
              "/38 · " +
              Math.round((good / 38) * 100) +
              "%. При самостоятельном обучении устная практика не оценивается преподавателем.",
            mission,
          );
        }
        e(
          "p",
          "Прочитай диалог вслух, затем разыграй его своими словами без подсказки.",
          mission,
        );
        const portrait = e("img", "", mission);
        portrait.src = "nika-v1.png";
        portrait.alt = "NIKA";
        portrait.style.cssText =
          "display:block;width:132px;height:132px;object-fit:cover;border-radius:50%;margin:16px auto";
        e("h4", "NIKA · Твой преподаватель", mission);
        e(
          "p",
          "Ника объясняет по-русски и практикует с тобой испанский. Тема: " +
            lesson.title +
            ".",
          mission,
        );
        const voiceStatus = e("p", "Готова к разговору", mission);
        const transcript = e("div", "", mission);
        transcript.style.cssText =
          "max-height:240px;overflow:auto;white-space:pre-wrap";
        const player = e("audio", "", mission);
        player.autoplay = true;
        player.setAttribute("playsinline", "");
        window.MovaNikaVoice.mount({
          parent: mission,
          root: modal,
          player,
          status: voiceStatus,
          transcript,
          button,
          element: e,
          readOnly: review,
          isCurrent: valid,
          language: "ru",
          getSession: async () =>
            (await context.client.auth.getSession()).data.session,
          instructions:
            "Ты NIKA, преподаватель испанского языка для русскоязычного ученика A1. Объясняй по-русски, примеры и вопросы произноси по-испански (Мексика). Тема урока " +
            lesson.title +
            ". Не обучай русскому языку. Задавай по одному вопросу, жди ответа, мягко исправляй ошибки. " +
            (d === 30
              ? "Проведи устную проверку по знакомству, повседневным ситуациям и грамматике. Не выдавай сертификат."
              : "Используй слова и грамматику этого урока."),
          firstPrompt:
            "Поприветствуй ученика по-русски, назови тему " +
            lesson.title +
            " и задай первый короткий вопрос по-испански.",
        });
        button(body, "Следующий урок →", () => {
          if (d < 30 && (readOnly || completed(d))) {
            chooseDay(d + 1);
            window.scrollTo(0, 0);
          } else if (d < 30)
            status.textContent = "Сначала выполни все задания урока.";
        });
      }
      refresh();
      draw(selectedDay);
    } catch (err) {
      if (valid())
        status.textContent = err.message || "Error al cargar el curso";
    }
  }
  const originalCourseRender = renderCourses;
  renderCourses = function () {
    originalCourseRender();
    if (!window.movaCourseOwner && !window.movaCourseLanguage) return;
    const grid = document.getElementById("course-grid");
    const card = document.createElement("article");
    card.className = "course-card";
    const title = document.createElement("h3");
    title.textContent = "Español en 30 días";
    const p = document.createElement("p");
    p.textContent = "A1 · 30 lecciones · Русский → Español";
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Abrir curso →";
    b.onclick = () => openSpanish();
    card.append(title, p, b);
    grid.append(card);
  };

  return { openSpanish, ES_COURSE };
}
