import { Soon } from '../components/Soon';

export function Calendar({ root }: { root?: boolean }) {
  return <Soon root={root} title="Hijri calendar" icon="calendar-dots" />;
}
