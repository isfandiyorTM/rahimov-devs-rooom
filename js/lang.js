/* ---------- Languages: Uzbek (default) and English. Add a key to both. ---------- */
(()=>{
const up=s=>s.charAt(0).toUpperCase()+s.slice(1);
const TXT={
en:{
 title:'Before the bell',
 opening:'Opening the classroom',loadEngine:'Loading the 3D engine',loadControls:'Loading controls',loadDesks:'Placing desks, chairs and computers',loadPosters:'Hanging the posters',loadLights:'Switching on the lights',
 engineFail:'The 3D engine did not load',engineFailText:'Check the internet connection, then reload this page.',
 oopsTitle:'The picture stopped',oopsText:'The device ran out of graphics memory.',startAgain:'Start again',
 showJobs:'Show all jobs',toBell:'to the bell',showHints:'Show hints',hintsKey:'Hints (H)',pause:'Pause',pauseKey:'Pause (Esc)',
 seeAs:'See the room as',teacher:'Teacher',grade9:'Grade 9',grade5:'Grade 5',tall176:'1.76 m tall',tall165:'1.65 m tall',tall142:'1.42 m tall',sound:'Sound',sway:'Walking sway',
 goal:m=>`The bell rings in ${m} minutes. Get the classroom ready!`,lvEasy:'Easy',lvNormal:'Normal',lvHard:'Hard',lvDaily:'Daily',dailySmall:'Same for all',dailyOf:d=>`Daily challenge, ${d}`,goalDaily:m=>`Today’s mess is the same for every player. The bell rings in ${m} minutes.`,minutes:m=>`${m} min`,settings:'Settings',badgesBtn:'Badges',badgeGot:n=>`🏅 New badge: ${n}`,badgeCount:(a,b)=>`${a} of ${b} badges`,badges:{firstWin:['First lesson','Get the classroom ready once.'],stars3:['Three stars','Win any level with three stars.'],hard3:['Hard and fast','Get three stars on Hard.'],secret:['Secret shot','Find the secret shot.'],bank:['Off the wall','Bounce a paper ball off a wall into the bin.'],streak3:['Three in a row','Throw three paper balls in a row into the bin.'],coder:['Coder','Type a line of code at a student computer.'],coder10:['Ten lines','Type ten lines of code.'],daily:['Daily player','Win a daily challenge.'],daily3:['Three days','Win the daily challenge on three different days.']},gfx:'Graphics',gfxAuto:'Auto',gfxAutoS:w=>w?'Now: simple':'Now: full',gfxLow:'Simple',gfxLowS:'Runs faster',gfxHigh:'Full',gfxHighS:'Soft shadows',gfxNote:'Changing this restarts the game.',controls:'Controls',record:t=>`🏆 Best: finished with ${t} left`,
 shotsStat:n=>`${n} paper ball${n>1?'s':''} thrown into the bin`,paused:'Paused',classReady:'The class is ready',bellRang:'The bell rang',takeTime:'Take your time.',
 leftBefore:t=>`${t} left before the bell.`,finishedWith:t=>`You finished with ${t} left before the bell.`,newBest:'🏆 New record!',shareTg:'Share on Telegram',shareText:(t,lv,n)=>`I got the classroom ready with ${t} left before the bell (${lv}, ${'★'.repeat(n)}). Can you beat my time?`,
 notFinished:n=>`${n} job${n>1?'s were':' was'} not finished.`,hintTouch:'The light bulb button shows what is left.',hintKeys:'Hints (H) show what is left.',
 stars:n=>`${n} of 3 stars`,
 startGame:'Start the game',lookAround:'Just look around',carryOn:'Carry on',leave:'Leave',playAgain:'Play again',keepWalking:'Keep walking around',
 keysTouch:[['Left thumb','walk, push to the edge to run'],['Right thumb','drag to look around'],['Green button','use what you look at'],['Throw button','throw a paper ball'],['Tap a thing','use it straight away']],
 keysDesk:[['W A S D','walk, hold Shift to run'],['Mouse','look around'],['E or click','use what you look at'],['Q or right click','throw a paper ball'],['C','crouch'],['H','show hints'],['Esc','pause']],
 job_light:'Turn on the lights',job_pc:'Switch on computers',job_chair:'Push in chairs',job_trash:'Bin the paper balls',job_lost:'Return lost things',job_board:'Start the smart board',job_win:'Close the windows',job_ring:'Turn off the ring light',job_air:'Turn off the air conditioner',airOn:'Turn on the air conditioner',airOff:'Turn off the air conditioner',
 allDone:'All done',jobDone:j=>`${j}: done`,
 standTouch:'Move the stick to stand up',standKeys:'Press a walking key to stand up',
 pickBall:'Pick up the paper ball',pickUp:n=>`Pick up the ${n}`,toBinKeys:'Throw it at the blue bin by the door with Q, or carry it there',toBinTouch:'Throw it at the blue bin by the door, or carry it there',
 throwOne:'Throw the paper ball',throwBtn:'Throw',hit:'In!',longShot:'Long shot! +5 s',bankShot:'Bank shot! +3 s',teacherShot:'Secret shot from the teacher’s desk! +10 s',teacherHint:'Try a shot from here!',streak:n=>`${n} in a row!`,miss:'Missed! Pick it up and try again',toTable:'Put it on the side table, under “Qoldirilgan buyumlar”',
 laptopClose:'Close the laptop screen',laptopWake:'Wake the laptop',pcOff:'Turn off the computer',pcOn:'Turn on the computer',
 nextSlide:'Next slide',boardOn:'Start the smart board',lightsOff:'Turn off the lights',lightsOn:'Turn on the lights',
 throwBalls:n=>`Throw away ${n} paper ball${n>1?'s':''}`,leaveHere:l=>`Leave the ${l.join(' and ')} here`,
 pushChair:'Push the chair in',sitDown:'Sit down',ringOff:'Turn off the ring light',ringOn:'Turn on the ring light',winOpen:'Open the window',winClose:'Close the window',
 door:'Door',doorFree:'The corridor is not built yet. Stay and look around.',doorGame:'No time to leave, the lesson is about to start!',
 lookCert:'Look at the certificate',certText:'A framed certificate, hung in the corner next to the new posters',
 
 dragLook:'Hold the mouse button and drag to look around',
 freeStart:'Walk around. Sit at any desk to see what a student sees.',gameStart:'The light switch is on the wall behind you, left of the door as you face it',
 writeCode:'Write code',sitCode:'Turn on the computer and try writing code!',codeT:n=>`Type this line of ${n}`,codeStep:(a,n,i,t)=>`Level ${a} · ${n} · line ${i} of ${t}`,codeAll:'You finished all three levels. Here is any line to practise.',codeNext:'Next line',codeUnlock:n=>`Well done! The ${n} level is open.`,codeFinish:'Well done! You finished all three levels!',cssDemoP:'I am learning CSS',cssDemoBtn:'Click me',jsSays:'This page says',typo:'There is a typo, check it',codeOk:'Well done! Your code is on the smart board.',codeLook:'Look at the board',codeBonus:'Your code works! +10 s',resultTitle:'Your code in the browser',
 codeSteps:[['<h1>Hello, world!</h1>','<p>I am learning HTML</p>','<button>Click me</button>','<h2>Rahimov Devs</h2>','<li>My first list</li>'],['h1 { color: green; }','h1 { font-size: 90px; }','body { background: yellow; }','button { border-radius: 30px; }','p { text-align: center; }'],['alert("Hello!")','console.log(2 + 3)','document.title = "My site"','console.log("Rahimov" + " Devs")','document.body.style.background = "pink"']],
 board:'Leaderboard',yourName:'Your name for the leaderboard',save:'Save',player:'Player',lbTitle:l=>`Top 10 on this device · ${l}`,lbAll:l=>`Top 10 of all players · ${l}`,lbOffline:'The shared leaderboard could not be reached, so only this device’s results are shown.',nameRude:'Please choose another name.',namePublic:'All players will see this name.',saving:'Saving…',leftShort:t=>`${t} left`,boardEmpty:'No results yet. Finish a game to get on the board!',placeMsg:n=>`🏆 You are number ${n} on the leaderboard!`,
 openPoster:n=>`Open project ${n}`,openNamed:s=>`Open “${s}”`,project:n=>`Project ${n}`,noLink:n=>`Project ${n} has no link yet`,openRD:'Open rahimovdevs.tech',askOpen:'Open this website?',askYes:'Open',askNo:'Cancel',askNote:'It opens in a new tab. The game waits for you here.',
 guideLight:'Light switch',guideNext:'Well done! Now do the other jobs in the list at the top left',
 boardTitle:'Your first web page',boardSub:'Type this in index.html, then open it in the browser',scrSite:'Websites built by our students',scrSiteBtn:'See projects',scrLesson:'HTML: tags and structure',scrMySite:'My first site',
 items:{'water bottle':'water bottle',notebook:'notebook','pencil case':'pencil case'}
},
uz:{
 title:'Qo‘ng‘iroqdan oldin',
 opening:'Sinfxona ochilmoqda',loadEngine:'3D dvigatel yuklanmoqda',loadControls:'Boshqaruv yuklanmoqda',loadDesks:'Partalar, stullar va kompyuterlar joylanmoqda',loadPosters:'Plakatlar osilmoqda',loadLights:'Chiroqlar yoqilmoqda',
 engineFail:'3D dvigatel yuklanmadi',engineFailText:'Internet aloqasini tekshiring va sahifani qayta yuklang.',
 oopsTitle:'Tasvir to‘xtab qoldi',oopsText:'Qurilmada grafik xotira yetmay qoldi.',startAgain:'Qaytadan boshlash',
 showJobs:'Barcha vazifalarni ko‘rsatish',toBell:'qo‘ng‘iroqqacha',showHints:'Maslahatlarni ko‘rsatish',hintsKey:'Maslahatlar (H)',pause:'Pauza',pauseKey:'Pauza (Esc)',
 seeAs:'Xonani kim bo‘lib ko‘rasiz',teacher:'O‘qituvchi',grade9:'9-sinf',grade5:'5-sinf',tall176:'bo‘yi 1,76 m',tall165:'bo‘yi 1,65 m',tall142:'bo‘yi 1,42 m',sound:'Ovoz',sway:'Yurganda chayqalish',
 goal:m=>`Qo‘ng‘iroqqa ${m} daqiqa qoldi. Sinfni darsga tayyorlang!`,lvEasy:'Oson',lvNormal:'O‘rta',lvHard:'Qiyin',lvDaily:'Kunlik',dailySmall:'Hammaga bir xil',dailyOf:d=>`Kunlik sinov, ${d}`,goalDaily:m=>`Bugungi tartibsizlik hamma o‘yinchilar uchun bir xil. Qo‘ng‘iroqqa ${m} daqiqa qoldi.`,minutes:m=>`${m} daqiqa`,settings:'Sozlamalar',badgesBtn:'Nishonlar',badgeGot:n=>`🏅 Yangi nishon: ${n}`,badgeCount:(a,b)=>`${b} tadan ${a} ta nishon`,badges:{firstWin:['Birinchi dars','Sinfni bir marta darsga tayyorlang.'],stars3:['Uch yulduz','Istalgan darajada uch yulduz bilan yuting.'],hard3:['Qiyin va tez','“Qiyin” darajada uch yulduz oling.'],secret:['Sirli zarba','Sirli zarbani toping.'],bank:['Devordan qaytib','G‘ijim qog‘ozni devordan qaytarib savatga tushiring.'],streak3:['Ketma-ket uchta','Uchta g‘ijim qog‘ozni ketma-ket savatga tushiring.'],coder:['Dasturchi','O‘quvchi kompyuterida bir qator kod yozing.'],coder10:['O‘n qator','O‘n qator kod yozing.'],daily:['Kunlik o‘yinchi','Kunlik sinovda yuting.'],daily3:['Uch kun','Kunlik sinovda uch xil kunda yuting.']},gfx:'Grafika',gfxAuto:'Avto',gfxAutoS:w=>w?'Hozir: oddiy':'Hozir: to‘liq',gfxLow:'Oddiy',gfxLowS:'Tezroq ishlaydi',gfxHigh:'To‘liq',gfxHighS:'Yumshoq soyalar',gfxNote:'O‘zgartirsangiz, o‘yin qaytadan yuklanadi.',controls:'Boshqaruv',record:t=>`🏆 Rekord: ${t} vaqt qolganda tugatilgan`,
 shotsStat:n=>`Savatga ${n} ta qog‘oz otib tushirildi`,paused:'Pauza',classReady:'Sinf tayyor',bellRang:'Qo‘ng‘iroq chalindi',takeTime:'Shoshilmang.',
 leftBefore:t=>`Qo‘ng‘iroqqacha ${t} qoldi.`,finishedWith:t=>`Qo‘ng‘iroqqacha ${t} qolganda tugatdingiz.`,newBest:'🏆 Yangi rekord!',shareTg:'Telegram’da ulashish',shareText:(t,lv,n)=>`Sinfni qo‘ng‘iroqqa ${t} qolganda darsga tayyorladim (${lv}, ${'★'.repeat(n)}). Mendan tezroq bajara olasizmi?`,
 notFinished:n=>`${n} ta vazifa bajarilmay qoldi.`,hintTouch:'Nima qolganini lampochka tugmasi ko‘rsatadi.',hintKeys:'Nima qolganini maslahatlar (H) ko‘rsatadi.',
 stars:n=>`3 tadan ${n} ta yulduz`,
 startGame:'O‘yinni boshlash',lookAround:'Shunchaki aylanib ko‘rish',carryOn:'Davom etish',leave:'Chiqish',playAgain:'Yana o‘ynash',keepWalking:'Aylanishda davom etish',
 keysTouch:[['Chap bosh barmoq','yurish, chetigacha sursangiz yugurasiz'],['O‘ng bosh barmoq','surib atrofga qarash'],['Yashil tugma','qarab turgan narsangizni ishlatish'],['Otish tugmasi','qog‘oz otish'],['Narsaga bosing','u darhol ishlatiladi']],
 keysDesk:[['W A S D','yurish, yugurish uchun Shift ni bosib turing'],['Sichqoncha','atrofga qarash'],['E yoki bosish','qarab turgan narsangizni ishlatish'],['Q yoki o‘ng tugma','qog‘oz otish'],['C','cho‘kkalash'],['H','maslahatlarni ko‘rsatish'],['Esc','pauza']],
 job_light:'Chiroqlarni yoqing',job_pc:'Kompyuterlarni yoqing',job_chair:'Stullarni joyiga suring',job_trash:'G‘ijim qog‘ozlarni tashlang',job_lost:'Yo‘qolgan narsalarni joyiga qo‘ying',job_board:'Smart doskani yoqing',job_win:'Derazalarni yoping',job_ring:'Halqa chiroqni o‘chiring',job_air:'Konditsionerni o‘chiring',airOn:'Konditsionerni yoqish',airOff:'Konditsionerni o‘chirish',
 allDone:'Hammasi bajarildi',jobDone:j=>`${j}: bajarildi`,
 standTouch:'Turish uchun dastakni suring',standKeys:'Turish uchun yurish tugmasini bosing',
 pickBall:'G‘ijim qog‘ozni olish',pickUp:n=>`${up(n)}ni olish`,toBinKeys:'Uni eshik yonidagi ko‘k savatga Q bilan oting yoki olib borib tashlang',toBinTouch:'Uni eshik yonidagi ko‘k savatga oting yoki olib borib tashlang',
 throwOne:'Qog‘ozni otish',throwBtn:'Otish',hit:'Tushdi!',longShot:'Uzoqdan! +5 s',bankShot:'Devordan qaytib tushdi! +3 s',teacherShot:'Sirli zarba: o‘qituvchi joyidan! +10 s',teacherHint:'Shu yerdan otib ko‘ring!',streak:n=>`Ketma-ket ${n} ta!`,miss:'Tegmadi! Olib, yana urinib ko‘ring',toTable:'Uni “Qoldirilgan buyumlar” yozuvi ostidagi yon stolga qo‘ying',
 laptopClose:'Noutbuk ekranini yopish',laptopWake:'Noutbukni uyg‘otish',pcOff:'Kompyuterni o‘chirish',pcOn:'Kompyuterni yoqish',
 nextSlide:'Keyingi slayd',boardOn:'Smart doskani yoqish',lightsOff:'Chiroqlarni o‘chirish',lightsOn:'Chiroqlarni yoqish',
 throwBalls:n=>`${n} ta g‘ijim qog‘ozni tashlash`,leaveHere:l=>`${up(l.join(' va '))}ni shu yerga qo‘yish`,
 pushChair:'Stulni joyiga surish',sitDown:'O‘tirish',ringOff:'Halqa chiroqni o‘chirish',ringOn:'Halqa chiroqni yoqish',winOpen:'Derazani ochish',winClose:'Derazani yopish',
 door:'Eshik',doorFree:'Yo‘lak hali qurilmagan. Shu yerda qolib, atrofni tomosha qiling.',doorGame:'Chiqishga vaqt yo‘q, dars hozir boshlanadi!',
 lookCert:'Sertifikatni ko‘rish',certText:'Yangi plakatlar yonida, burchakda osilgan ramkali sertifikat',
 
 dragLook:'Atrofga qarash uchun sichqoncha tugmasini bosib turib suring',
 freeStart:'Aylanib chiqing. O‘quvchi nimani ko‘rishini bilish uchun istalgan partaga o‘tiring.',gameStart:'Chiroq o‘chirgichi orqangizdagi devorda, eshikka qaraganingizda uning chap tomonida',
 writeCode:'Kod yozish',sitCode:'Kompyuterni yoqing va kod yozib ko‘ring!',codeT:n=>`Shu ${n} qatorini yozing`,codeStep:(a,n,i,t)=>`${a}-bosqich · ${n} · ${t} tadan ${i}-qator`,codeAll:'Uchala bosqichni tugatdingiz. Mashq uchun istalgan qator.',codeNext:'Keyingi qator',codeUnlock:n=>`Barakalla! ${n} bosqichi ochildi.`,codeFinish:'Barakalla! Uchala bosqichni tugatdingiz!',cssDemoP:'Men CSS o‘rganyapman',cssDemoBtn:'Bosing',jsSays:'Bu sahifa aytmoqda',typo:'Xato bor, tekshirib ko‘ring',codeOk:'Barakalla! Kodingiz natijasi smart doskada.',codeLook:'Doskaga qarash',codeBonus:'Kod ishladi! +10 s',resultTitle:'Kodingiz brauzerda',
 codeSteps:[['<h1>Salom, dunyo!</h1>','<p>Men HTML yozaman</p>','<button>Bosing</button>','<h2>Rahimov Devs</h2>','<li>Mening saytim</li>'],['h1 { color: green; }','h1 { font-size: 90px; }','body { background: yellow; }','button { border-radius: 30px; }','p { text-align: center; }'],['alert("Salom!")','console.log(2 + 3)','document.title = "Mening saytim"','console.log("Rahimov" + " Devs")','document.body.style.background = "pink"']],
 board:'Reyting',yourName:'Reyting uchun ismingiz',save:'Saqlash',player:'O‘yinchi',lbTitle:l=>`Shu qurilmadagi eng yaxshi 10 · ${l}`,lbAll:l=>`Barcha o‘yinchilar orasida eng yaxshi 10 · ${l}`,lbOffline:'Umumiy reytingga ulanib bo‘lmadi, shuning uchun faqat shu qurilmadagi natijalar ko‘rsatilmoqda.',nameRude:'Iltimos, boshqa ism tanlang.',namePublic:'Bu ismni barcha o‘yinchilar ko‘radi.',saving:'Saqlanmoqda…',leftShort:t=>`${t} qoldi`,boardEmpty:'Hozircha natija yo‘q. O‘yinni tugatib, reytingga kiring!',placeMsg:n=>`🏆 Siz reytingda ${n}-o‘rindasiz!`,
 openPoster:n=>`${n}-loyihani ochish`,openNamed:s=>`“${s}” saytini ochish`,project:n=>`${n}-loyiha`,noLink:n=>`${n}-loyihaning havolasi hali qo‘shilmagan`,openRD:'rahimovdevs.tech saytini ochish',askOpen:'Bu veb-saytni ochaymi?',askYes:'Ochish',askNo:'Bekor qilish',askNote:'Sayt yangi oynada ochiladi. O‘yin sizni shu yerda kutib turadi.',
 guideLight:'Chiroq o‘chirgichi',guideNext:'Barakalla! Endi yuqori chapdagi ro‘yxatdagi boshqa vazifalarni bajaring',
 boardTitle:'Birinchi veb-sahifangiz',boardSub:'Buni index.html fayliga yozing va brauzerda oching',scrSite:'O‘quvchilarimiz yaratgan saytlar',scrSiteBtn:'Loyihalarni ko‘rish',scrLesson:'HTML: teglar va tuzilma',scrMySite:'Mening birinchi saytim',
 items:{'water bottle':'suv idishi',notebook:'daftar','pencil case':'qalamdon'}
}};
let lang='uz';try{const s=JSON.parse(localStorage.getItem('bell-lang'));if(TXT[s])lang=s}catch{}
window.tr=(k,...a)=>{const v=TXT[lang][k]??TXT.en[k];return typeof v==='function'?v(...a):v};
window.itemName=n=>TXT[lang].items[n]??n;
// put the chosen language into the page itself: everything marked with data-t, data-tn, data-ta or data-tt
window.setLang=l=>{if(!TXT[l])return;lang=l;try{localStorage.setItem('bell-lang',JSON.stringify(l))}catch{}
  document.documentElement.lang=l;document.title=tr('title');
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);
  for(const e of document.querySelectorAll('[data-tn]')){const n=[...e.childNodes].find(c=>c.nodeType===3&&c.nodeValue.trim());if(n)n.nodeValue=tr(e.dataset.tn)}
  for(const e of document.querySelectorAll('[data-ta]'))e.setAttribute('aria-label',tr(e.dataset.ta));
  for(const e of document.querySelectorAll('[data-tt]'))e.title=tr(e.dataset.tt);
  for(const b of document.querySelectorAll('#lang button'))b.setAttribute('aria-pressed',b.dataset.l===l)};
setLang(lang);
})();
