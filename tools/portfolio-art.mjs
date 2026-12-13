export const directions = {
  'porsche-911-gt3-rs': {color:'#dddeda',ink:'#161718', label:'3D / WebGL', hook:'Управлять машиной прямо в браузере', tag:'Три ракурса', modes:['Студия','Профиль','Корма']},
  okoshko: {color:'#e3cfca',ink:'#242021',label:'Продукт / Сервис записи',hook:'От свободного окна до подтверждения', tag:'Запись',modes:['Услуга','Время','Запись']},
  'hse-coffee': {color:'#d8caba',ink:'#221e1b',label:'Совместная разработка',hook:'Пары, оценки и дедлайны в Telegram',tag:'Учебный день',modes:['Расписание','Оценки','Дедлайны']},
  'one-zaabeel': {color:'#c5ced1',ink:'#192023',label:'Архитектура / Веб',hook:'Маршрут через The Link',tag:'Маршрут по зданию',modes:['Башни','The Link','Резиденции']},
  faithoverfear: {color:'#d7cdb5',ink:'#171b24',label:'Заказная работа / Магазин',hook:'Витрина бренда одежды',tag:'Экраны витрины',modes:['О бренде','Каталог','Сохранённая версия']},
  latelier: {color:'#d1d1b3',ink:'#1c221c',label:'Продукт / Мобильное приложение',hook:'Рецепт из того, что уже есть дома',tag:'От продуктов к блюду',modes:['Продукты','Подбор','Рецепт']},
  'last-wind': {color:'#d3d0c6',ink:'#191d21',label:'Скролл-фильм',hook:'Сцена меняется в такт прокрутке',tag:'Слои фильма',modes:['Поле','Ронин','Сцена']},
  'freelance-bot': {color:'#bccad7',ink:'#13181c',label:'Автоматизация',hook:'Из потока заказов в короткий список',tag:'Обработка заказа',modes:['Входящие','Отбор','Черновик']},
  lektoriy: {color:'#c4d2d3',ink:'#131919',label:'Совместная разработка',hook:'От записи лекции до конспекта',tag:'Разбор лекции',modes:['Запись','Конспект','Экспорт']},
  xcelmini: {color:'#bccbc0',ink:'#19221e',label:'Учебный продукт',hook:'Excel через упражнения в Telegram',tag:'Практика',modes:['Формула','Задание','Результат']},
  rusjet: {color:'#c5cdd2',ink:'#171d21',label:'Независимый веб-концепт',hook:'От перрона до взлёта',tag:'Кадры концепта',modes:['Перрон','Руление','Вечер']},
  'glavny-geroy': {color:'#d9cac0',ink:'#231e1c',label:'Игровой прототип',hook:'История, в которой можно выбирать',tag:'Схема сценария',modes:['Сцена','Выбор','Продолжение']},
  orbit: {color:'#cbd2d5',ink:'#11171c',label:'Процедурная 3D-графика',hook:'Атлас вымышленных планет',tag:'Три мира',modes:['Мир 1','Мир 2','Мир 3']},
  sochi: {color:'#d5c6b5',ink:'#251e18',label:'Командный проект НИУ ВШЭ',hook:'История Сочи через карты и архив',tag:'Слои хроники',modes:['Хроника','Сравнение','Источники']},
  'vlados-quiz': {color:'#cfc9d3',ink:'#1f1b22',label:'Мультиплеер / Викторина',hook:'Три экрана одной игры',tag:'Роли в викторине',modes:['Ведущий','Зал','Игрок']},
  'focus-plus': {color:'#ded7cb',ink:'#201f1d',label:'Учебное исследование',hook:'Один выбор, два ценовых условия',tag:'Схема исследования',modes:['Условие A','Условие B','Протокол']},
  'b2-sprint': {color:'#c8d3c8',ink:'#19211e',label:'Учебный тренажёр',hook:'Семь дней практики английского',tag:'Учебный маршрут',modes:['Диагностика','Практика','Повторение']}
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
const rail = (values,i) => values.map((value,k)=>`<span style="--n:${k}"${k===i?' class="pm-on"':''}>${value}</span>`).join('');
const tick = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path class="pm-move" pathLength="1" d="M5 16l7 7L27 8"/></svg>';
const dust = (count=12) => repeat(count, n=>`<i class="pm-move pm-dust" style="--y:${(n*31+22)%94}%;--t:${3+n%5}s;--lag:-${(n*.71).toFixed(2)}s"></i>`);

function studyScene(slug,i,name,caption,mode) {
  const sub = `<small>${caption}</small>`;
  const heading = `<strong>${name}</strong>`;
  switch (slug) {
    case 'hse-coffee':
      return `<div class="pm-dial">
          <div class="pm-rotor pm-move"><div class="pm-hand"></div><i class="pm-move"></i></div>
          <div class="pm-marker" style="--at:${[315,56,180][i]}deg"></div></div>
        <div class="pm-agenda"><small>HSE Coffee &nbsp; / &nbsp; ${mode}</small>
        <strong class="pm-time">${['10<span class="pm-move">:</span>30','Балл','Пт'][i]}</strong>
        <p>${['Бизнес-информатика','Оценки по дисциплинам','Сдать задание'][i]}</p>
        <div class="pm-dates">${rail(['Пн','Вт','Ср','Чт','Пт','Сб'],[1,2,4][i])}</div></div>`;
    case 'latelier': {
      // The recipe illustration unfolds like a botanical engraving.
      const blade=(n)=>{
        const x=630+n*31,y=470-n*52,l=93+n*7;
        return '<g transform="translate('+x+' '+y+') rotate('+(n%2?54:-31)+')"><path class="pm-move pm-vein" style="--lag:'+(.1*n).toFixed(2)+'s" pathLength="1" d="M0 0Q-48 -69 12 -'+l+'Q34 -36 0 0M0 0L12 -'+l+'"/></g>';
      };
      return `${draw('<path class="pm-move pm-vein" pathLength="1" d="M571 568Q785 218 884 56"/>'+repeat(8,blade),'pm-herb')}
        <div class="pm-chef"><small>Pocket Chef &nbsp; / &nbsp; 0${i+1}</small>
        <strong>${['Рис<br>яйцо<br>лук','Жареный<br>рис','15 мин'][i]}</strong>${sub}</div>`;
    }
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
        <div class="pm-answers">${'ABCD'.split('').map((letter,n)=>`<div style="--n:${n}"><span class="pm-move">${letter}</span></div>`).join('')}</div>`;
    case 'focus-plus':
      return `<div class="pm-test"><small>Focus+ &nbsp; / &nbsp; ${mode}</small>
        <div class="pm-test-options">${[0,1].map(n=>`<div><div class="pm-amount">
          <span class="pm-move">${i===2?['A','B'][n]:[[14,0],[15,1]][i][n]+'<i> ₽</i>'}</span>
          <b class="pm-move"></b></div></div>`).join('')}</div>
        <small>${i===2?'Условия исследования':'Какую конфету выберете?'}</small></div>`;
    case 'b2-sprint':
      return `${draw(repeat(7,n=>{
        const path=`M${n*35+228} 620c106 -239 384 -122 384 -383 S832 ${n*7-120} 1050 ${n*33+44}`;
        return `<path d="${path}" opacity=".28" stroke-width="2"/><path class="pm-move pm-lane" d="${path}" pathLength="1" stroke-width="${n===i*3?12:3}" style="--lag:-${(n*.26).toFixed(3)}s"/>`;
      }))}
      <div class="pm-sprint"><small>${caption}</small><strong>B2</strong>
        <div>${repeat(7,n=>`<b style="--n:${n}" class="${n===i*3?'pm-on':''}">0${n+1}</b>`)}</div></div>`;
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
      return '<div class="pm-rpm"><small>GT3 RS</small></div>';
    case 'rusjet':
      return '<div class="pm-runway pm-move"></div>';
    case 'one-zaabeel':
      return '<div class="pm-lift pm-move"></div>';
    case 'last-wind': return dust(14);
    case 'okoshko': return `<div class="pm-rsvp pm-move">Пятница &nbsp;&nbsp; 18:30 ${tick}</div>`;
    case 'glavny-geroy': return `<div class="pm-embers">${dust(9)}</div>`;
    case 'orbit':return '<div class="pm-orbit pm-move"><i></i></div><div class="pm-orbit pm-move"><i></i></div>';
    case 'sochi': return '<div class="pm-era pm-move"></div><span class="pm-coast">Сочи</span>';
    case 'faithoverfear': return '<div class="pm-foil pm-move"></div>';
    case 'xcelmini': return `<span class="pm-formula pm-move">=СУММ(A1:A5)</span>`;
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
