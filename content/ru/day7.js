/** Учебные данные русского курса — день 7. */
(()=>{
  const words = [
    ["десять","10"],
    ["одиннадцать","11"],
    ["двенадцать","12"],
    ["тринадцать","13"],
    ["четырнадцать","14"],
    ["пятнадцать","15"],
    ["шестнадцать","16"],
    ["семнадцать","17"],
    ["восемнадцать","18"],
    ["девятнадцать","19"],
    ["двадцать","20"],
    ["тридцать","30"],
    ["сорок","40"],
    ["пятьдесят","50"],
    ["шестьдесят","60"],
    ["семьдесят","70"],
    ["восемьдесят","80"],
    ["девяносто","90"],
    ["двадцать один","21"],
    ["тридцать два","32"],
    ["сорок пять","45"],
    ["девяносто девять","99"],
    ["одиннадцать котов","11 gatos"],
    ["двадцать один кот","21 gatos"],
    ["двадцать два кота","22 gatos"],
    ["двадцать пять котов","25 gatos"],
    ["тридцать одна книга","31 libros"],
    ["тридцать две книги","32 libros"],
    ["тридцать пять книг","35 libros"],
    ["сорок рублей","40 rublos"],
    ["Мне двадцать лет","Tengo veinte años"],
    ["дом номер двадцать три","casa número 23"],
    ["двенадцать окон","12 ventanas"],
    ["двадцать одно окно","21 ventanas"],
    ["двадцать четыре окна","24 ventanas"],
    ["девяносто девять рублей","99 rublos"]
  ];

  const dialogs = [
    [["Сколько стоит чай?","¿Cuánto cuesta el té?"],["Сорок рублей.","Cuarenta rublos."],["Спасибо!","¡Gracias!"]],
    [["Сколько тебе лет?","¿Cuántos años tienes?"],["Мне двадцать лет.","Tengo veinte años."],["А тебе?","¿Y tú?"],["Мне двадцать два года.","Tengo veintidós años."]],
    [["Где дом номер двадцать три?","¿Dónde está la casa número 23?"],["Вот он.","Aquí está."],["Спасибо.","Gracias."]],
    [["Сколько книг?","¿Cuántos libros?"],["Тридцать две книги.","Treinta y dos libros."]],
    [["Сколько окон?","¿Cuántas ventanas?"],["Двенадцать окон.","Doce ventanas."]],
    [["Сколько стоит билет?","¿Cuánto cuesta el boleto?"],["Девяносто девять рублей.","Noventa y nueve rublos."]],
    [["Ваш номер?","¿Su número?"],["Двадцать один.","Veintiuno."],["Спасибо!","¡Gracias!"]]
  ];

  const tasks = [
    ["Del 10 al 14","choice",0,1,2,3,4],
    ["Del 15 al 19","choice",5,6,7,8,9],
    ["Las decenas","choice",10,11,12,13,14,15,16,17],
    ["Escucha los números","listen",1,3,5,7,9],
    ["Escucha las decenas","listen",10,12,14,16,17],
    ["Escribe del 11 al 19","write",1,2,3,4,5,6,7,8,9],
    ["Escribe las decenas","write",10,11,12,13,14,15,16,17],
    ["Combina decenas y unidades","write",18,19,20,21],
    ["Dictado","dict",1,4,7,10,12,18,21],
    ["Completa letras","missing",1,3,5,10,12],
    ["Construye números","build",1,5,10,12],
    ["Escucha y elige en ruso","soundru",1,4,7,10,12],
    ["Lee sin audio","silent",18,19,20,21],
    ["Regla de las cantidades","theory"],
    ["La excepción 11–19","write",22,32],
    ["Terminación en uno","write",23,26,33],
    ["Terminación en dos a cuatro","write",24,27,34],
    ["Terminación en cinco a nueve","write",25,28,35],
    ["Cantidades mezcladas","write",22,23,24,25,26,27,28,32,33,34],
    ["Escucha cantidades","listen",22,24,26,28,32,34],
    ["Dictado de cantidades","dict",23,25,27,33,35],
    ["Precios","write",29,35],
    ["Edad","write",30],
    ["Direcciones","write",31],
    ["Lee y graba","record",18,19,20,21,23,27,30],
    ["Escritura libre","free"],
    ["Practica con NIKA","nika"],
    ["Evaluación final","write",1,7,12,18,22,24,26,28,34,35]
  ];

  const grammarRows = [
    ["Decenas y unidades","En español decimos treinta y dos. En ruso no usamos y.","тридцать два — treinta y dos"],
    ["La última cifra","1: nominativo singular. 2–4: genitivo singular. 0 y 5–9: genitivo plural.","двадцать один кот","двадцать два кота","двадцать пять котов"],
    ["Excepción","Si las dos últimas cifras son 11–14, usamos genitivo plural.","одиннадцать котов","двенадцать окон"],
    ["Género","Uno y dos cambian según el género ruso.","тридцать одна книга","тридцать две книги"]
  ];
window.MovaRussianData=window.MovaRussianData||{};window.MovaRussianData[7]={words,dialogs,tasks,grammarRows};})();
