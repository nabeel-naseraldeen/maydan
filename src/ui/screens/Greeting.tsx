import { useMemo } from 'preact/hooks';
import { t } from '../strings';

/** Which greetings fit this hour: morning, afternoon, evening or night. */
export function greetingsFor(hour: number): readonly ((name: string) => string)[] {
  if (hour >= 5 && hour < 12) return t.greetMorning;
  if (hour >= 12 && hour < 17) return t.greetDay;
  if (hour >= 17 && hour < 21) return t.greetEvening;
  return t.greetNight;
}

/** أبو ميدان welcomes the player on the home screen, in a line that suits the time of day. */
export function Greeting({ name }: { name: string }) {
  const pick = useMemo(() => Math.random(), []);
  const lines = greetingsFor(new Date().getHours());
  const line = lines[Math.floor(pick * lines.length)];
  return (
    <div class="greeting">
      <img
        class="greeting-face"
        src={`${import.meta.env.BASE_URL}avatars/abu-maydan.webp`}
        alt={t.handBotName}
      />
      <p class="greeting-bubble">{line(name.trim())}</p>
    </div>
  );
}
