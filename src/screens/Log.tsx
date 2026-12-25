import { Soon } from '../components/Soon';

export function Log({ root }: { root?: boolean }) {
  return <Soon root={root} title="Prayer log" icon="list-checks" />;
}
