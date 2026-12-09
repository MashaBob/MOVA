/** Учебные данные русского курса — день 9. */
(()=>{
  const words = [
    ["хлеб","pan","🍞"],
    ["сыр","queso","🧀"],
    ["мясо","carne","🥩"],
    ["рыба","pescado","🐟"],
    ["курица","pollo","🍗"],
    ["рис","arroz","🍚"],
    ["суп","sopa","🍲"],
    ["салат","ensalada","🥗"],
    ["яблоко","manzana","🍎"],
    ["банан","plátano","🍌"],
    ["апельсин","naranja","🍊"],
    ["помидор","tomate","🍅"],
    ["картофель","papa","🥔"],
    ["морковь","zanahoria","🥕"],
    ["огурец","pepino","🥒"],
    ["клубника","fresa","🍓"],
    ["вода","agua","💧"],
    ["чай","té","🍵"],
    ["кофе","café","☕"],
    ["молоко","leche","🥛"],
    ["сок","jugo","🧃"],
    ["лимонад","limonada","🍋"],
    ["Я хочу","Quiero"],
    ["Я ем","Como"],
    ["Я пью","Bebo"],
    ["Я покупаю","Compro"],
    ["Я хочу воду","Quiero agua"],
    ["Я ем рыбу","Como pescado"],
    ["Я покупаю курицу","Compro pollo"],
    ["Я пью молоко","Bebo leche"],
    ["Я хочу чай","Quiero té"],
    ["Я ем яблоко","Como una manzana"],
    ["Без сахара, пожалуйста","Sin azúcar, por favor"],
    ["Что вы хотите?","¿Qué desea?"],
    ["Очень вкусно","Muy rico"],
    ["Я не ем мясо","No como carne"],
    ["Мне, пожалуйста, суп","Una sopa, por favor"],
    ["Я хочу клубнику","Quiero fresas"]
  ];

  const dialogs = [
    [["Что вы хотите?","¿Qué desea?"],["Я хочу чай и хлеб.","Quiero té y pan."],["Без сахара, пожалуйста.","Sin azúcar, por favor."]],
    [["Что ты ешь?","¿Qué comes?"],["Я ем рыбу и рис.","Como pescado y arroz."],["Очень вкусно!","¡Muy rico!"]],
    [["Что ты пьёшь?","¿Qué bebes?"],["Я пью воду.","Bebo agua."],["А я пью сок.","Y yo bebo jugo."]],
    [["Что вы покупаете?","¿Qué compra?"],["Я покупаю курицу и сыр.","Compro pollo y queso."],["Спасибо.","Gracias."]],
    [["Вы едите мясо?","¿Come carne?"],["Нет, я не ем мясо.","No, no como carne."],["А рыбу?","¿Y pescado?"],["Да.","Sí."]],
    [["Мне, пожалуйста, суп.","Una sopa, por favor."],["И напиток?","¿Y una bebida?"],["Я хочу воду.","Quiero agua."]],
    [["Что ты хочешь?","¿Qué quieres?"],["Я хочу яблоко.","Quiero una manzana."],["А я хочу банан.","Y yo quiero un plátano."]],
    [["Сколько стоит сок?","¿Cuánto cuesta el jugo?"],["Сто рублей.","100 rublos."],["Я возьму сок.","Me llevo el jugo."]],
    [["Что на завтрак?","¿Qué hay de desayuno?"],["Хлеб, сыр и кофе.","Pan, queso y café."],["Я хочу молоко.","Quiero leche."]],
    [["Что ты покупаешь?","¿Qué compras?"],["Я покупаю клубнику.","Compro fresas."],["А я покупаю помидоры.","Y yo compro tomates."]]
  ];

  const tasks = [
    ["Comida","choice",0,1,2,3,4,5,6,7],
    ["Frutas y verduras","choice",8,9,10,11,12,13,14,15],
    ["Bebidas","choice",16,17,18,19,20,21],
    ["Escucha comida","listen",0,2,3,5,7],
    ["Escucha frutas","listen",8,10,11,13,15],
    ["Escucha bebidas","listen",16,17,18,19,20,21],
    ["Escribe comida","write",0,1,3,4,6,7],
    ["Escribe frutas","write",8,9,11,12,14,15],
    ["Escribe bebidas","write",16,17,18,19,20,21],
    ["Dictado","dict",0,3,8,15,16,20],
    ["El acusativo","theory"],
    ["Verbos útiles","choice",22,23,24,25],
    ["Quiero y como","write",26,27,30,31],
    ["Compro y bebo","write",28,29],
    ["Terminaciones femeninas","write",26,27,28,37],
    ["Sin cambios","write",29,30,31,35],
    ["Frases útiles","choice",32,33,34,35,36],
    ["Escucha frases","listen",26,27,28,29,32,36],
    ["Dictado de frases","dict",26,27,28,29,35],
    ["Ordena frases","order",26,27,28,29,30],
    ["Lee sin audio","silent",26,27,28,29,37],
    ["Lee y graba","record",26,27,28,29,32,36],
    ["Escritura libre","free"],
    ["Practica con NIKA","nika"],
    ["Evaluación escrita","write",3,8,16,20,26,27,28,29,35,37],
    ["Evaluación auditiva","dict",1,15,17,26,28,32]
  ];

  const grammarRows = [
    ["Objeto directo","En español decimos Quiero agua. En ruso el objeto directo suele ir en acusativo.","Я хочу воду"],
    ["Femenino singular","La terminación -а cambia a -у y -я a -ю en muchos sustantivos.","вода → воду","рыба → рыбу","клубника → клубнику"],
    ["Masculino inanimado y neutro","En singular conservan su forma.","чай → чай","молоко → молоко","яблоко → яблоко"],
    ["Verbos","Practica cuatro verbos en primera persona.","Я хочу — quiero","Я ем — como","Я пью — bebo","Я покупаю — compro"]
  ];
window.MovaRussianData=window.MovaRussianData||{};window.MovaRussianData[9]={words,dialogs,tasks,grammarRows};})();
