import type { LifelineKind, Lifelines, Seat } from '../../game';
import { t } from '../strings';
import type { GameView } from '../view';

export interface LifelineInfo {
  icon: string;
  name: string;
  desc: string;
}

export const LIFELINE_INFO: Record<LifelineKind, LifelineInfo> = {
  removeTwo: { icon: '✂️', name: t.removeTwo, desc: 'يحذف إجابتين خاطئتين من سؤالك' },
  double: { icon: '✖️2', name: t.double, desc: 'فعّلها قبل اختيار السؤال لتتضاعف نقاطه إن أصبت' },
  timeCut: { icon: '⏳', name: t.timeCut, desc: 'يصبح وقت خصمك في سؤاله القادم 15 ثانية' },
  swap: {
    icon: '🔄',
    name: 'تبديل السؤال',
    desc: 'سؤال آخر من الفئة والقيمة نفسيهما، ويبدأ الوقت من جديد',
  },
  extraTime: { icon: '⏱️', name: 'وقت إضافي', desc: '15 ثانية إضافية على سؤالك' },
  blockSteal: { icon: '🛡️', name: 'منع السرقة', desc: 'إن أخطأت فلا يحق لخصمك السرقة' },
  twoAnswers: { icon: '✌️', name: 'إجابتان', desc: 'اختر إجابتين، وإن أصابت إحداهما تفوز بالنقاط' },
  freeze: { icon: '🧊', name: 'تجميد', desc: 'لا يستخدم خصمك أي مساعدة في سؤاله القادم' },
  stealTurn: { icon: '🦅', name: 'خطف الدور', desc: 'اختر السؤال التالي بدلاً من خصمك في دوره' },
};

/** Buttons for the help options `seat` can use right now. */
export function LifelineBar({
  view,
  seat,
  avail,
  label,
}: {
  view: GameView;
  seat: Seat;
  avail: Lifelines;
  /** Optional prefix (e.g. the player's name on a shared phone). */
  label?: string;
}) {
  const kinds = (Object.keys(LIFELINE_INFO) as LifelineKind[]).filter((k) => avail[k]);
  if (kinds.length === 0) return null;
  return (
    <div class="lifelines" aria-label={t.lifelines}>
      {kinds.map((kind) => (
        <button
          key={kind}
          class="btn secondary small"
          title={LIFELINE_INFO[kind].desc}
          onClick={() => view.send(seat, { type: 'useLifeline', kind })}
        >
          <span aria-hidden="true">{LIFELINE_INFO[kind].icon}</span> {label ? `${label}: ` : ''}
          {LIFELINE_INFO[kind].name}
        </button>
      ))}
    </div>
  );
}
