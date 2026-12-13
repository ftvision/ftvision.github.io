// Small ink drawings shared by both languages. All labels belong to the control.
const icon=(name,paths)=>'<svg class="glyph '+name+'" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'+paths.map(d=>'<path d="'+d+'"/>').join('')+'</svg>';
const translate=icon('translate',[
 'M7.6 2.9 8 5M2.4 6.3Q8.7 5.9 14.6 6',
 'M11.9 6.2Q10.6 13.4 3.1 17.3M5.1 9Q6.8 13.1 10.8 15.2',
 'M11.4 20.7 16.2 9.6Q16.6 8.8 16.9 9.7L21.7 20.6M13.3 16.7Q16.7 16.4 19.7 16.5'
]);
const contents=icon('chapters',[
 'M3 5.4h.25M3 11.9h.25M3 18.4h.25',
 'M8 5.5Q14.9 5.1 21.1 5.4M8 12Q13.4 11.7 18.4 11.9M8 18.6Q12.3 18.3 15.9 18.4'
]);
const arrow=icon('continue',[
 'M2.6 12.2C8.2 11.9 15.7 12.5 21 11.7M14.8 6.5Q17.9 9.6 21.2 11.7Q17.3 14.3 15 17.5'
]);
const library=icon('books',[
 'M7.2 7.5Q4.8 10 2.6 12.2Q5.2 14.2 7.4 16.9M2.9 12.2Q6.7 12.1 10.5 12.1',
 'M12.3 6.3 21.1 6.1M13.7 12Q17.9 11.8 20.9 12M12.5 17.8 21.1 17.7'
]);
const home=icon('house',[
 'M2.7 11.5Q7.2 7.8 11.8 3.5Q16.7 7.2 21.3 11.2',
 'M5.1 9.5 5.3 20.1 10 19.9 10.1 14.1 14 14 14.1 19.9 18.9 19.8 18.8 9.4'
]);
module.exports={home,translate,contents,arrow,library};
