export const directions = {
  'porsche-911-gt3-rs': {color:'#c7d4cb', ink:'#131918', label:'3D / WebGL', hook:'Управлять машиной прямо в браузере', tag:'Три ракурса', modes:['Студия','Профиль','Корма']},
  okoshko: {color:'#f9a58f',ink:'#371b28',label:'Продукт / Сервис записи',hook:'От свободного окна до подтверждения', tag:'Запись',modes:['Услуга','Время','Запись']},
  'hse-coffee': {color:'#e4c28a',ink:'#272522',label:'Совместная разработка',hook:'Пары, оценки и дедлайны в Telegram',tag:'Учебный день',modes:['Расписание','Оценки','Дедлайны']},
  'one-zaabeel': {color:'#c3cfca',ink:'#1a2e3c',label:'Архитектура / Веб',hook:'Маршрут через The Link',tag:'Маршрут по зданию',modes:['Башни','The Link','Резиденции']},
  faithoverfear: {color:'#d2c2d5',ink:'#252129',label:'Заказная работа / Магазин',hook:'Витрина бренда одежды',tag:'Экраны витрины',modes:['О бренде','Каталог','Сохранённая версия']},
  latelier: {color:'#dbe4a2',ink:'#272a19',label:'Продукт / Мобильное приложение',hook:'Рецепт из того, что уже есть дома',tag:'От продуктов к блюду',modes:['Продукты','Подбор','Рецепт']},
  'last-wind': {color:'#d8c0a3',ink:'#2b241f',label:'Скролл-фильм',hook:'Сцена меняется в такт прокрутке',tag:'Слои фильма',modes:['Поле','Ронин','Сцена']},
  'freelance-bot': {color:'#9eadeb',ink:'#1c223c',label:'Автоматизация',hook:'Из потока заказов в короткий список',tag:'Обработка заказа',modes:['Входящие','Отбор','Черновик']},
  lektoriy: {color:'#c1d9e7',ink:'#24283b',label:'Совместная разработка',hook:'От записи лекции до конспекта',tag:'Разбор лекции',modes:['Запись','Конспект','Экспорт']},
  xcelmini: {color:'#c4e3bf',ink:'#18352a',label:'Учебный продукт',hook:'Excel через упражнения в Telegram',tag:'Практика',modes:['Формула','Задание','Результат']},
  rusjet: {color:'#c6b5ec',ink:'#292139',label:'Независимый веб-концепт',hook:'От перрона до взлёта',tag:'Кадры концепта',modes:['Перрон','Руление','Вечер']},
  'glavny-geroy': {color:'#e6ab9a',ink:'#381e38',label:'Игровой прототип',hook:'История, в которой можно выбирать',tag:'Схема сценария',modes:['Сцена','Выбор','Продолжение']},
  orbit: {color:'#a1b9f4',ink:'#161d35',label:'Процедурная 3D-графика',hook:'Атлас вымышленных планет',tag:'Три мира',modes:['Мир 1','Мир 2','Мир 3']},
  sochi: {color:'#e5cda9',ink:'#3f3028',label:'Командный проект НИУ ВШЭ',hook:'История Сочи через карты и архив',tag:'Слои хроники',modes:['Хроника','Сравнение','Источники']},
  'vlados-quiz': {color:'#f0c1a0',ink:'#382137',label:'Мультиплеер / Викторина',hook:'Три экрана одной игры',tag:'Роли в викторине',modes:['Ведущий','Зал','Игрок']},
  'focus-plus': {color:'#e5ce91',ink:'#302727',label:'Учебное исследование',hook:'Один выбор, два ценовых условия',tag:'Схема исследования',modes:['Условие A','Условие B','Протокол']},
  'b2-sprint': {color:'#cde3aa',ink:'#242c2c',label:'Учебный тренажёр',hook:'Семь дней практики английского',tag:'Учебный маршрут',modes:['Диагностика','Практика','Повторение']}
};

const cards = {
  okoshko:[['Стрижка','Услуга выбрана'],['Пт, 18:30','Свободное время'],['Запись создана','Уведомление в Telegram']],
  'hse-coffee':[['10:30','Бизнес-информатика'],['Ведомость','Оценки по дисциплинам'],['До пятницы','Задание по курсу']],
  faithoverfear:[['Faith over Fear','Главный экран'],['Коллекция','Карточка товара'],['HTML-архив','Главная и блоки о бренде']],
  latelier:[['Рис · яйцо · лук','Из списка запасов'],['Жареный рис','Подходит к продуктам'],['15 минут','Шаги приготовления']],
  'freelance-bot':[['4 новых заказа','Поток Telegram-каналов'],['Лендинг · подходит','Критерии совпали'],['Черновик отклика','Проверка перед отправкой']],
  lektoriy:[['Лекция · 42 мин','Запись занятия'],['3 темы','Структура конспекта'],['Конспект.docx','Файл для редактирования']],
  xcelmini:[['=СУММ(A1:A5)','Урок по формулам'],['Заполните итог','Практическое задание'],['Миссия пройдена','Прогресс сохранён']],
  'glavny-geroy':[['Глава 01','Начальная сцена'],['Открыть дверь','Решение игрока'],['Глава 02','Продолжение истории']],
  orbit:[['01','Минеральный мир'],['02','Атмосфера и кольца'],['03','Тёмная поверхность']],
  sochi:[['12 глав','История города'],['Тогда / Сейчас','Два кадра одной точки'],['Карта','География и источники']],
  'vlados-quiz':[['Раунд 02','Пульт ведущего'],['Вопрос на экране','Общая сцена'],['Ответ принят','Телефон игрока']],
  'focus-plus':[['Нулевая цена','Гипотетический выбор'],['Другая цена','То же задание'],['Протокол','Условия и сбор ответов']],
  'b2-sprint':[['День 01','Стартовая проверка'],['День 04','Грамматика и речь'],['День 07','Итоговая проверка']]
};

const photos={
  'porsche-911-gt3-rs':[
    ['gt3rs-studio.webp','Белый Porsche в тёмной студии'],
    ['gt3rs-profile.webp','Профиль белого Porsche'],
    ['gt3rs-rear.webp','Антикрыло и задняя часть Porsche']
  ],
  'one-zaabeel':[
    ['v5/one-zaabeel-link.jpg','Две башни и мост The Link'],
    ['zaabeel-gallery.jpg','Стеклянная галерея с диагональными балками в Дубае'],
    ['zaabeel-interior.jpg','Кадр из главы об интерьере']
  ],
  'last-wind':[
    ['v5/last-wind-field.webp','Поле на фоне гор'],
    ['v5/last-wind-ronin.webp','Силуэт ронина'],
    ['v5/last-wind-site.jpg','Опубликованная сцена LAST WIND']
  ],
  rusjet:[
    ['v5/rusjet-taxi-poster.jpg','Самолёт на перроне'],
    ['v5/rusjet-taxi-poster.jpg','Самолёт на рулёжной дорожке'],
    ['v5/rusjet-dusk-poster.jpg','Самолёт в сумерках']
  ]
};

const stepCopy = {
  'porsche-911-gt3-rs':['Открывающий ракурс задаёт масштаб модели.', 'Сбоку хорошо видны воздухозаборники, арки и положение колёс.', 'Сзади над кузовом вынесено антикрыло с подвижной створкой.'],
  okoshko:['Клиент начинает с услуги и её длительности.', 'Приложение показывает время, свободное в рабочем графике мастера.', 'После подтверждения запись появляется у мастера и клиента.'],
  'hse-coffee':['Студент выбирает учебную группу и смотрит пары.', 'Оценки подтягиваются из подключённых ведомостей.', 'Для задач курса можно открыть сроки и прикреплённые материалы.'],
  'one-zaabeel':['Прокрутка начинает маршрут над городом.', 'Камера проходит под соединяющим башни мостом.', 'В каталоге резиденций можно сравнить схемы квартир.'],
  faithoverfear:['Сохранённая главная показывает визуальный язык бренда.', 'В рабочем магазине коллекции вели на карточки товаров.', 'Сейчас можно открыть частичный статический архив.'],
  latelier:['Пользователь выбирает продукты, которые уже есть.', 'Система сопоставляет ингредиенты с возможными блюдами.', 'Pocket Chef умеет делать подбор офлайн.'],
  'last-wind':['Отдельный слой поля задаёт глубину кадра.', 'Персонаж движется на переднем плане.', 'Скролл дозирует движение камеры и открывает полную композицию.'],
  'freelance-bot':['Бот читает настроенные каналы с объявлениями.', 'Фильтр отбирает заявки по предмету и условиям.', 'Система готовит текст отклика для ручной проверки.'],
  lektoriy:['Аудиозапись прикрепляется к учебному предмету.', 'Распознанный текст становится структурированным конспектом.', 'Конспект можно выгрузить в Word.'],
  xcelmini:['Перед практикой тренажёр даёт короткий урок.', 'Пользователь применяет формулу на задании.', 'Прогресс квеста сохраняется в приложении.'],
  rusjet:['Первая сцена знакомит с самолётом на перроне.', 'Переходы по прокрутке синхронизируют видео и текст.', 'Сумеречный кадр завершает визуальный маршрут.'],
  'glavny-geroy':['Игрок открывает 3D-сцену по ссылке.', 'Действие выбирается внутри сценария.', 'История продолжается в следующей сцене.'],
  orbit:['Каждый мир можно повернуть и приблизить.', 'Ландшафт, атмосфера и кольца строятся процедурно.', 'Генерируемый звук включается по желанию.'],
  sochi:['В двенадцати главах собраны разные периоды города.', 'Фото позволяют сопоставить прошлое и современность.', 'Карты и список источников дополняют материалы команды.'],
  'vlados-quiz':['Ведущий переключает раунды и контролирует ход игры.', 'Зал видит вопрос и общий таймер.', 'Игрок отвечает с телефона.'],
  'focus-plus':['Первой группе показывается одно условие цены.', 'Второй группе предлагается тот же выбор с другой ценой.', 'Интерпретация ограничена гипотетическим выбором и условиями протокола.'],
  'b2-sprint':['Стартовый тест отмечает темы для повторения.', 'Семидневный маршрут совмещает задания и разговорную практику.', 'Итоговая проверка помогает увидеть оставшиеся пробелы.']
};

// Poster studies use the same artwork in three states. All geometry is local to
// a cover, so repeated cards can share a page without SVG fragment collisions.
const repeat = (size, fn) => Array.from({length:size}, (_,i) => fn(i)).join('');
const draw = (body, cls='') => `<svg viewBox="0 0 1000 560" class="pm-drawing ${cls}" fill="none" stroke="currentColor" aria-hidden="true">${body}</svg>`;
const rail = (values,i) => values.map((value,k)=>`<span${k===i?' class="pm-on"':''}>${value}</span>`).join('');
const tick = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path class="pm-move" pathLength="1" d="M5 16l7 7L27 8"/></svg>';
const dust = (count=12) => repeat(count, n=>`<i class="pm-move pm-dust" style="--y:${(n*31+22)%94}%;--t:${3+n%5}s;--lag:-${(n*.71).toFixed(2)}s"></i>`);

function studyScene(slug,i,name,caption,mode) {
  const sub = `<small>${caption}</small>`;
  const heading = `<strong>${name}</strong>`;
  switch (slug) {
    case 'hse-coffee':
      return `<div class="pm-cup pm-move"><div><i></i><b class="pm-move"></b></div></div>
        <div class="pm-agenda"><small>HSE Coffee &nbsp; / &nbsp; ${mode}</small>
        <strong class="pm-move">${['10<span class="pm-move">:</span>30','8<span>,</span>5','Пт'][i]}</strong>
        <p>${['Бизнес-информатика','Средний балл','Сдать задание'][i]}</p>
        <div class="pm-dates">${rail(['Пн','Вт','Ср','Чт','Пт','Сб'],[1,2,4][i])}</div></div>`;
    case 'latelier':
      return `<div class="pm-plate pm-move"><div class="pm-bowl">
          <div class="pm-rice"></div><div class="pm-egg pm-move"><i></i></div>
          ${repeat(6,k=>`<div class="pm-leaf pm-move" style="--leaf:${k*61}deg;--lag:-${(k*.58).toFixed(3)}s"></div>`)}
        </div></div><div class="pm-chef"><small>Pocket Chef &nbsp; / &nbsp; 0${i+1}</small>
        <strong>${['Рис<br>яйцо<br>лук','Жареный<br>рис','15 мин'][i]}</strong>${sub}</div>`;
    case 'freelance-bot':
      return `<div class="pm-input">${['Telegram','Магазин','Лендинг','Сервис'].map((x,n)=>`<span class="pm-move" style="--lag:-${(n*1.01).toFixed(3)}s">${x}</span>`).join('')}</div>
        ${draw(repeat(4,n=>`<path opacity=".24" d="M210 ${100+n*120}C355 ${100+n*120} 325 280 444 280"/><path class="pm-move pm-stream" style="--lag:-${(n*1.01).toFixed(3)}s" pathLength="1" d="M210 ${100+n*120}C355 ${100+n*120} 325 280 444 280"/>`)+
          '<path opacity=".3" d="M475 280H970"/><path class="pm-move pm-stream" pathLength="1" d="M475 280H970"/>')}
        <div class="pm-gate pm-move"><div></div></div>
        <div class="pm-result"><small>Freelance Bot</small>${heading}${sub}</div>`;
    case 'lektoriy':
      return `<div class="pm-tape"><small>Лекторий &nbsp; / &nbsp; ${mode}</small>
        <div class="pm-wave">${repeat(42,n=>{
          const h=12+Math.round(77*(.5+.5*Math.sin(n*.49))*Math.abs(Math.cos(n*.74)) + 11*Math.abs(Math.sin(n*.33)));
          return `<i class="pm-move" style="--h:${h}%;--lag:-${(n*.23).toFixed(2)}s"></i>`;
        })}</div>
        <strong>${['42:00','3 темы','Конспект.docx'][i]}</strong></div>
        <div class="pm-note pm-move"><small>0${i+1} &nbsp; / &nbsp; 03</small>
          <b>${['Аудио','Темы','Word'][i]}</b>${repeat(7,n=>`<i class="pm-move" style="--lag:-${((7-n)*.3).toFixed(3)}s;--length:${[95,75,92,58,86,79,56][n]}%"></i>`)}</div>`;
    case 'vlados-quiz':
      return `<div class="pm-show"><small>Кто знает Владоса?</small>${heading}${sub}</div>
        <div class="pm-buzzer pm-move"><div class="pm-orbitals pm-move">${'ABCD'.split('').map((letter,n)=>`<span style="--ang:${n*90}deg"><i class="pm-move">${letter}</i></span>`).join('')}</div>
          <b>${i===2?tick:'?'}</b></div>`;
    case 'focus-plus':
      return `<div class="pm-test"><small>Focus+ &nbsp; / &nbsp; ${mode}</small>
        <div class="pm-test-options">${[0,1].map(n=>`<div>
          <b class="pm-candy pm-move"><i></i></b><strong>${i===2?['A','B'][n]:[[14,0],[15,1]][i][n]+' ₽'}</strong></div>`).join('')}</div>
        <small>${i===2?'Условия исследования':'Какую конфету выберете?'}</small></div>`;
    case 'b2-sprint':
      return `${draw(repeat(7,n=>{
        const path=`M${n*35+228} 620c106 -239 384 -122 384 -383 S832 ${n*7-120} 1050 ${n*33+44}`;
        return `<path d="${path}" opacity=".28" stroke-width="2"/><path class="pm-move pm-lane" d="${path}" pathLength="1" stroke-width="${n===i*3?12:3}" style="--lag:-${(n*.26).toFixed(3)}s"/>`;
      }))}
      <div class="pm-sprint"><small>${caption}</small><strong>B2</strong>
        <div>${repeat(7,n=>`<b class="${n===i*3?'pm-on':''}">0${n+1}</b>`)}</div></div>`;
    case 'okoshko':
      return `<div class="pm-clock pm-move"><div class="pm-hour pm-move"></div><div class="pm-minute pm-move"></div><b>${i===2?tick:''}</b></div>
        <div class="pm-book">${sub}${heading}<div>${rail(i===0?['Стрижка','Укладка']:['17:00','18:30','19:15'],i===0?0:1)}</div></div>`;
    case 'faithoverfear':
      return `<div class="pm-fashion">${sub}${heading}</div>${draw('<path class="pm-move pm-trace" pathLength="1" stroke-width="3" d="M708 118C727 146 774 146 796 118L878 144L932 241L865 276L846 242L858 451H645L657 242L638 276L571 241L625 144ZM708 118C720 168 785 168 796 118M654 428H849"/><path d="M745 218V284M726 241H764" stroke-width="4"/>')}`;
    case 'xcelmini':
      return `<div class="pm-sheet"><div><small>ƒx</small><strong>${['=СУММ(A1:A5)','=СУММ(…)','=СУММ(A1:A5)'][i]}</strong></div>
      <div class="pm-cells">${['','A','B','C', '1','12','','','2','25','','','3','14','','','4','7','','','5','22','','','6',i===2?'80':'?','',''].map((val,n)=>`<b class="${n%4===1&&n>1?'pm-move':''}" style="--lag:${(n*.044).toFixed(3)}s">${val}</b>`).join('')}</div></div>`;
    case 'glavny-geroy':
      return `${draw('<path stroke-width="3" d="M115 281H394C531 281 450 140 598 140H856M394 281C531 281 450 422 598 422H856" opacity=".3"/><path class="pm-move pm-stream" pathLength="1" d="M115 281H394C531 281 450 140 598 140H856"/>')}
        <div class="pm-quest">${heading}${sub}</div><div class="pm-doors">${rail(['Войти','Остаться'],0)}</div>`;
    case 'orbit':
      return `<div class="pm-orb pm-move"><i class="pm-move"></i></div><div class="pm-world"><small>Orbit &nbsp; / &nbsp; 0${i+1}</small><strong>${caption}</strong></div>`;
    case 'sochi':
      return `<div class="pm-chronicle"><small>Сочи &nbsp; / &nbsp; ${mode}</small>${heading}</div>
        ${draw('<path class="pm-move pm-trace" stroke-width="3" pathLength="1" d="M30 435C259 330 357 528 565 404S704 387 970 222"/>'+[[30,435],[565,404],[970,222]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="11"/><circle cx="${x}" cy="${y}" r="4" fill="currentColor"/>`).join(''))}`;
    default:
      throw new Error('Missing poster scene for '+slug);
  }
}

// Photo overlays reference the actual material of each case.
function overlay(slug) {
  switch (slug) {
    case 'porsche-911-gt3-rs':
      return `<div class="pm-speed">${repeat(6,k=>`<i class="pm-move" style="--y:${[5,9,13,87,92,95][k]}%;--lag:-${(k*.81).toFixed(3)}s;--t:${(1.45+k*.21).toFixed(3)}s"></i>`)}</div><div class="pm-rpm"><small>GT3 RS</small><b class="pm-move"></b></div>`;
    case 'rusjet':
      return `${draw('<path d="M48 502C455 526 679 343 930 64" opacity=".54"/><path class="pm-move pm-flight" pathLength="1" d="M48 502C455 526 679 343 930 64"/><circle cx="48" cy="502" r="8"/><circle cx="930" cy="64" r="8"/>','pm-airway')}`;
    case 'one-zaabeel':
      return `<div class="pm-lift pm-move"></div>${draw('<path class="pm-trace pm-move" pathLength="1" d="M125 560V134L323 69V560M323 340L715 238V142L850 96V560M323 399L715 298V560M715 238L850 267" stroke-width="2"/>','pm-structure')}`;
    case 'last-wind': return dust(14);
    case 'okoshko': return `<div class="pm-rsvp pm-move">Пт &nbsp; 18:30 ${tick}</div>`;
    case 'glavny-geroy': return `<div class="pm-embers">${dust(9)}</div>`;
    case 'orbit':return '<div class="pm-orbit pm-move"><i></i></div><div class="pm-orbit pm-move"><i></i></div>';
    case 'sochi': return '<div class="pm-era pm-move"></div><span class="pm-coast">Сочи</span>';
    case 'faithoverfear': return '<div class="pm-foil pm-move"></div>';
    case 'xcelmini': return `<span class="pm-formula pm-move">ƒx &nbsp; =СУММ(A1:A5)</span>`;
    default: return '';
  }
}

export function kit(project, escape, base) {
  const slug=project.slug, d=directions[slug];
  const photo=(file,alt,eager=false,extra='')=>`<img class="art-image ${extra}" src="${base}assets/${escape(file)}" alt="${escape(alt)}" loading="${eager?'eager':'lazy'}" decoding="async" draggable="false">`;
  const imageAlt=project.imageAlt || project.name;
  const illustrative=!project.image;
  const workSurface=(i=0)=>{
    const [main,caption]=cards[slug][i];
    return `<div class="pm-box" role="img" aria-label="${escape(project.name)}. ${escape(main)}. ${escape(caption)}">
      <div class="pm-stage" aria-hidden="true">${studyScene(slug,i,escape(main),escape(caption),escape(d.modes[i]))}</div>
    </div>`;
  };
  const art=(eager=false)=>{
    if (illustrative) return workSurface();
    let visual=photo(project.image,imageAlt,eager);
    if(slug==='last-wind') visual=photo('v5/last-wind-field.webp','Поле в проекте LAST WIND',eager)+
      '<span class="art-title wind-title" aria-hidden="true">LAST<br>WIND</span>'+photo('v5/last-wind-ronin.webp','Ронин',eager,'pm-ronin');
    if(slug==='rusjet') visual=photo('v5/rusjet-dusk-poster.jpg','Самолёт на перроне в сумерках',eager);
    return visual+`<div class="pm-film" aria-hidden="true">${overlay(slug)}</div>`;
  };
  const surface=(eager=false)=>`<div class="art" data-art="${slug}" data-art-type="${illustrative?'diagram':project.imageKind}" style="--art-accent:${d.color};--art-ink:${d.ink}">${art(eager)}</div>`;
  const step=(i)=>{
    if(slug==='rusjet'&&i===1){
      return `<video class="study-film" controls muted playsinline preload="none" poster="${base}assets/v5/rusjet-taxi-poster.jpg" aria-label="Руление самолёта"><source src="${base}assets/v5/rusjet-taxi.mp4" type="video/mp4"></video>`;
    }
    const shot=photos[slug]?.[i];
    return shot ? photo(...shot, i===0, 'study-image') : workSurface(i);
  };
  return {d,surface,step,caption:i=>stepCopy[slug][i],illustrative};
}
