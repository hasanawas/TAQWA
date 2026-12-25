import { View } from 'react-native';
import { Field, Page, Pick, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { TIMES } from '../../lib/prayer.ts';
import { NAME_PRESETS } from '../../state/clock';
import { patch, useApp } from '../../state/store';

export default function PrayerNames() {
  const names = useApp((s) => s.names);
  const preset = NAME_PRESETS[names.preset] ?? NAME_PRESETS.standard;
  return (
    <Page title={t('Prayer names')}>
      <Txt kind="small" style={{ marginTop: 6 }}>{t('Choose the names your family uses. They appear everywhere, also in reminders.')}</Txt>
      <Pick options={Object.entries(NAME_PRESETS).map(([id, p]) => ({ id, label: p.label }))} value={names.preset} onChange={(id) => patch('names', { preset: id })} />
      <Section title={t('Or write your own')}>
        <View style={{ gap: 14, marginTop: 6 }}>
          {TIMES.map((k) => (
            <Field key={k} label={NAME_PRESETS.standard.names[k]} placeholder={preset.names[k]} value={names.own[k] ?? ''} maxLength={18} onChangeText={(text) => patch('names', { own: { ...names.own, [k]: text } })} />
          ))}
        </View>
      </Section>
    </Page>
  );
}
