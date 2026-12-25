import { GuideHead } from './GuideHead';

export function GuideType() {
  return (
    <>
      <GuideHead
        title="Один шрифт, Onest"
        text="Український текст у ньому виглядає природно. Заголовки великі й щільні, решта тексту спокійна."
      />
      <div className="sg-type">
        <p className="sg-cap">Головний заголовок</p>
        <p className="sg-h1">Один день на вашому даху</p>
        <p className="sg-cap">Час секції та її заголовок</p>
        <div>
          <p className="time">10:00</p>
          <p className="sg-h2">Панелі лягають туди, де немає тіні</p>
        </div>
        <p className="sg-cap">Вступний текст</p>
        <p className="lead">
          Дерева, димар і сусідні будинки затіняють дах. Ми рахуємо ці тіні для вашої адреси й
          ставимо панелі лише на світлі місця.
        </p>
        <p className="sg-cap">Звичайний текст</p>
        <p className="sg-body">
          Удень панелі зарядили батарею на стіні. Увечері від неї працюють лампи, холодильник і
          роутер.
        </p>
      </div>
    </>
  );
}
