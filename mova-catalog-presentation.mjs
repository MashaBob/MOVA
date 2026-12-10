/** Course cover illustrations and catalog grouping. */
export function catalogCover(card,key,title=''){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 150');svg.setAttribute('aria-hidden','true');svg.style.cssText='display:block;width:100%;height:auto;border-radius:16px;margin-bottom:12px';
 const shape=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n};
 const rect=(x,y,w,h,fill,rx=8)=>shape('rect',{x,y,width:w,height:h,rx,fill});const circle=(cx,cy,r,fill)=>shape('circle',{cx,cy,r,fill});const line=(d,stroke,width=4)=>shape('path',{d,fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});const poly=(points,fill)=>shape('polygon',{points,fill});
 const ink='#24545c',mint='#63c9bd',gold='#f5bc68',coral='#e68d79',cream='#fff7e8';rect(0,0,320,150,key==='ru'?'#dceef4':key==='es-es'?'#fce8ce':'#d9f1e8',0);circle(270,32,23,gold);shape('ellipse',{cx:160,cy:133,rx:140,ry:10,fill:'#b8dcd6'});
 const book=(x,y)=>{rect(x,y,54,67,ink);rect(x+6,y+5,42,55,cream,3);line('M'+(x+13)+' '+(y+20)+'h27m-27 10h23m-23 10h27',mint,3)};
 const cup=(x,y)=>{line('M'+(x+36)+' '+(y+10)+'q25 -5 19 13q-4 9 -19 9',ink,5);rect(x,y,39,43,coral,8);line('M'+(x+12)+' '+(y-8)+'q-7 -9 0 -16',ink,2)};
 const person=(x,y,c)=>{circle(x,y,15,'#eab48e');rect(x-19,y+17,38,53,c,15);line('M'+(x-12)+' '+(y+69)+'v17m24 -17v17',ink,6)};
 if(!title&&key==='ru'){rect(48,89,224,43,coral,2);for(const [x,h,c] of [[68,53,mint],[116,75,coral],[160,96,gold],[204,72,mint],[252,49,coral]]){rect(x-13,130-h,26,h,cream,2);shape('path',{d:'M'+(x-19)+' '+(130-h)+' Q'+(x-24)+' '+(111-h)+' '+x+' '+(94-h)+' Q'+(x+24)+' '+(111-h)+' '+(x+19)+' '+(130-h)+'Z',fill:c,stroke:ink,'stroke-width':2});line('M'+x+' '+(94-h)+'v-8',ink,2);rect(x-4,111,8,18,ink,2)}}
 else if(!title&&key==='es-mx'){rect(35,119,250,13,ink,2);rect(48,78,224,42,cream,2);rect(102,60,116,60,'#f9e1bd',2);shape('path',{d:'M113 60 Q113 14 160 14 Q207 14 207 60Z',fill:gold,stroke:ink,'stroke-width':2});line('M160 14v-9M140 20q-17 17 -17 40M180 20q17 17 17 40',coral,3);for(const x of [61,83,112,137,160,183,208,237,259]){rect(x-5,88,10,31,ink,5)}rect(146,79,28,41,ink,12);line('M48 78h224M102 60h116',coral,3)}
 else if(!title&&key==='es-es'){rect(55,94,210,37,cream,2);for(const [x,h] of [[86,78],[125,103],[195,103],[234,78]]){poly((x-16)+',118 '+(x-10)+','+(132-h)+' '+x+','+(115-h)+' '+(x+10)+','+(132-h)+' '+(x+16)+',118',gold);circle(x,115-h,5,coral);line('M'+x+' '+(139-h)+'v'+(h-28),ink,3)}rect(140,65,40,65,coral,4);rect(151,95,18,35,ink,9);circle(160,80,8,cream)}
 else if(/sustantivos/i.test(title)){book(49,57);cup(129,77);rect(213,58,53,65,mint,12);line('M227 58v-9q12 -15 25 0v9',ink,5);circle(184,109,14,coral);line('M184 95l4 -8',ink,3)}
 else if(/casos|падеж/i.test(title)){person(73,39,mint);person(247,39,coral);rect(139,68,42,35,gold,4);line('M160 68v35m-21 -23h42',cream,3);line('M93 78l42 5m92 -5l-42 5',ink,5);line('M117 42h80m-12 -8l12 8 -12 8',ink,3)}
 else if(/kids/i.test(title)){circle(80,80,36,gold);circle(67,72,4,ink);circle(93,72,4,ink);line('M68 90q12 13 24 0',ink,3);book(130,48);rect(211,77,43,43,coral);circle(232,58,21,mint)}
 else if(/повседнев/i.test(title)){cup(56,78);person(165,38,mint);book(225,57)}
 else if(key==='ru'){for(const [x,h,c] of [[45,52,coral],[104,73,mint],[166,91,coral],[228,60,mint]]){rect(x,130-h,42,h,c,2);poly(x+','+(130-h)+' '+(x+21)+','+(103-h)+' '+(x+42)+','+(130-h),ink);rect(x+15,108,12,22,cream,2)}}
 else if(key==='es-es'){rect(45,46,94,84,cream,2);rect(153,35,105,95,coral,2);for(const x of [60,92,169,207]){rect(x,58,18,27,ink,8);rect(x,95,18,22,mint,5)}poly('35,90 148,90 132,106 49,106',gold);cup(267,91)}
 else {rect(43,69,82,61,coral,3);rect(137,52,85,78,cream,3);poly('35,69 84,38 133,69',ink);poly('130,52 179,22 229,52',gold);for(const x of [60,92,153,187])rect(x,86,16,27,ink,6);line('M264 125V66m0 30q-24 0 -24 -24m24 13q23 0 23 -24', '#36977b',10);if(/30 días/i.test(title)){book(109,72)}}
 card.append(svg);
}
export function catalogGroup(c){return c.language==='es'?(/méxico|мексик/i.test(c.title)?'es-mx':/españa|испани[ия]/i.test(c.title)?'es-es':'es-mx'):c.language}
