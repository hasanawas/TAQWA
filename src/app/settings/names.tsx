import { Box, Card, Field, Page, Pick, Section, Txt } from '../../components/ui';
import { rtl, t } from '../../i18n';
import { NAME_PRESETS, NAMED } from '../../state/clock';
import { patch, useApp } from '../../state/store';

export default function PrayerNames() {
  const names = useApp((s) => s.names);
  const preset = NAME_PRESETS[names.preset] ?? NAME_PRESETS.standard;
  return (
    <Page title={t('Prayer names')}>
      <Txt style={{ marginTop: 6, marginBottom: 14 }}>{t('Choose the names your family uses. They appear everywhere, also in reminders.')}</Txt>
      <Box><Pick options={Object.entries(NAME_PRESETS).map(([id, p]) => ({ id, label: p.label }))} value={names.preset} onChange={(id) => patch('names', { preset: id })} /></Box>
      <Section title={t('Or write your own')}>
        <Card style={{ gap: 14 }}>
          {NAMED.map((k) => (
            <Field key={k} label={(rtl() ? NAME_PRESETS.arabic : NAME_PRESETS.standard).names[k]} placeholder={preset.names[k]} value={names.own[k] ?? ''} maxLength={18} onChangeText={(text) => patch('names', { own: { ...names.own, [k]: text } })} />
          ))}
        </Card>
      </Section>
    </Page>
  );
}
