const arrow =
  '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20 20 4 M5 4h15v15"/></svg>';
const link = (slug, name) =>
  `<a class="cut-link" href="projects/${slug}.html" aria-label="Смотреть проект ${name}">Смотреть проект ${arrow}</a>`;
const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const times = ['10:00', '12:00', '13:30', '16:00', '18:30', '20:00'];
const step = (value, label) =>
  `<button type="button" data-cut-step="${value}" aria-label="${label}"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M3 4v12h2V4zM7 10l10 6V4z"/></svg></button>`;

export function cut() {
  return `<section id="cut" aria-label="Монтажная. Три интерактивных проекта">
  <article class="cut-gt">
    <div class="cut-screen">
      <div class="cut-head"><span>Монтажная <i>01 / 03</i></span> <span>Покадровая сборка</span></div>
      <h2 class="cut-mark"><em>Porsche</em> <span>911</span> <b>GT3 RS</b></h2>
      <video class="cut-movie" controls preload="none" muted playsinline aria-label="Разборка и сборка Porsche 911 GT3 RS" poster="assets/plates/porsche-911-gt3-rs.webp" src="assets/plates/gt3.mp4"></video>
      <canvas class="cut-car" aria-hidden="true"></canvas>
      <div class="cut-deck">
        <div class="cut-track" hidden>
          ${step(-1, 'Предыдущий кадр')}
          <input type="range" min="1" max="210" value="1" aria-label="Кадр разборки Porsche">
          ${step(1, 'Следующий кадр')}
        </div>
        <div class="cut-foot"><div class="cut-time" hidden><span>001</span> / 210</div><p hidden>Разберите машину по кадрам</p>${link('porsche-911-gt3-rs', 'Porsche 911 GT3 RS')}</div>
      </div>
    </div>
  </article>
  <article class="cut-wind">
    <div class="cut-screen">
      <img class="cut-field" alt="" loading="lazy" src="assets/v5/last-wind-field.webp">
      <div class="cut-moon"></div>
      <h2><span>Last</span> <em>Wind</em></h2>
      <img class="cut-ronin" loading="lazy" src="assets/v5/last-wind-ronin.webp" alt="Странник с мечом в лунном поле">
      <canvas class="cut-leaves" aria-hidden="true"></canvas>
      <div class="cut-head"><span>Монтажная <i>02 / 03</i></span><span>Скролл-фильм</span></div>
      <div class="cut-foot">
        <button type="button" class="cut-gust" hidden><svg aria-hidden="true" width="44" height="30" viewBox="0 0 44 30" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 10h23a4 4 0 1 0-4-4M7 15h30a4 4 0 1 0-4-4M0 20h30a4 4 0 1 1-4 4"/></svg>Поднять ветер</button>
        ${link('last-wind', 'Last Wind')}
      </div>
    </div>
  </article>
  <article class="cut-app">
    <div class="cut-head"><span>Монтажная <i>03 / 03</i></span><span>Онлайн-запись</span></div>
    <div class="cut-spread">
      <div class="cut-clock">
        <div class="cut-ring" aria-hidden="true"><div class="cut-hand"></div><div class="cut-minute"></div></div>
        <h2><em>Окошко</em></h2>
        <div class="cut-digits">18:30</div>
        <p class="cut-when">Пятница, 18 октября</p>
      </div>
      <div class="cut-book">
        <div class="cut-label">Консультация</div>
        <p>Пример записи к специалисту. Данные не отправляются.</p>
        <div class="cut-demo"><div class="cut-select" hidden>
          <div class="cut-days" role="group" aria-label="День в октябре">
            ${days.map((day, i) => `<button type="button" aria-pressed="${i === 4}">${day}<b>${14 + i}</b></button>`).join('')}
          </div>
          <div class="cut-slots" role="group" aria-label="Время начала">
            ${times.map((time) => `<button type="button" aria-pressed="${time === '18:30'}">${time}</button>`).join('')}
          </div>
          <button type="button" class="cut-confirm">Подтвердить время ${arrow}</button>
        </div>
        <div class="cut-done" hidden>
          <p role="status" tabindex="-1"></p>
          <button type="button" class="cut-reset">Изменить время</button>
        </div></div>
      </div>
    </div>
    <div class="cut-foot"><span>Окошко</span>${link('okoshko', 'Окошко')}</div>
  </article>
</section>`;
}
