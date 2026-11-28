import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { APACHE_2_0, FREQUENCYWORDS_MIT, ZEMBEREK_NOTICE } from '../src/licenses/texts';
import { useColors } from '../src/theme/useColors';

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.block, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text style={[styles.title, { color: c.ink }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function LicensesScreen() {
  const c = useColors();
  const p = [styles.p, { color: c.ink }];
  const mono = [styles.mono, { color: c.ink, backgroundColor: c.surfaceAlt }];
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.wrap}>
      <Text style={[styles.p, { color: c.inkMuted }]}>
        Kelime Zinciri’nin kelime havuzları aşağıdaki açık lisanslı kaynaklardan üretilmiştir. Kelime anlamları
        yalnızca istek üzerine, tek kelimelik sorguyla TDK Güncel Türkçe Sözlük’ten alınır ve uygulamaya gömülmez.
      </Text>

      <Block title="Zemberek-NLP — master-dictionary.dict">
        <Text style={p}>Kaynak: github.com/ahmetaa/zemberek-nlp · Lisans: Apache License 2.0</Text>
        <Text style={p}>
          Değişiklikler: özel isim, kısaltma, noktalama, ikileme, ünlem ve birleşik maddeler ayıklandı; yalnızca
          29 Türkçe harfli 4–6 harfli maddeler alındı ve büyük harfe çevrildi.
        </Text>
        <Text style={mono} selectable>
          {ZEMBEREK_NOTICE}
        </Text>
        <Text style={mono} selectable>
          {APACHE_2_0}
        </Text>
      </Block>

      <Block title="hermitdave/FrequencyWords — tr_50k.txt">
        <Text style={p}>
          Kaynak: github.com/hermitdave/FrequencyWords (OpenSubtitles 2018 derleminden). Proje kodu MIT lisanslıdır;
          proje belgelerine göre sıklık listeleri (içerik) Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA
          4.0) ile sunulur: creativecommons.org/licenses/by-sa/4.0/
        </Text>
        <Text style={p}>
          Bu listeden türetilen kelime havuzları (assets/words/answers.json ve allowed.json) aynı CC BY-SA 4.0
          lisansıyla paylaşılır. Değişiklikler: 4–6 harfli, 29 Türkçe harfli formlar seçildi, sıklık eşiği
          uygulandı, argo/kaba kelimeler çıkarıldı.
        </Text>
        <Text style={mono} selectable>
          {FREQUENCYWORDS_MIT}
        </Text>
      </Block>

      <Block title="Kelime anlamları">
        <Text style={p}>
          “Anlamını gör” sonuçları sozluk.gov.tr (TDK Güncel Türkçe Sözlük) adresinden tek kelime için alınır ve
          yalnızca bu cihazda önbelleklenir. Kaynak: TDK Güncel Türkçe Sözlük.
        </Text>
      </Block>

      <Block title="Uygulama">
        <Text style={p}>
          Expo, React Native, Reanimated, Zustand ve AsyncStorage açık kaynak (MIT) kütüphaneleriyle yapılmıştır.
          “Wordle”, The New York Times Company’nin tescilli markasıdır; bu uygulamanın onunla bir bağı yoktur.
        </Text>
      </Block>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 48 },
  block: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  title: { fontSize: 16, fontWeight: '800' },
  p: { fontSize: 14, lineHeight: 20 },
  mono: { fontFamily: 'monospace', fontSize: 11, lineHeight: 15, padding: 10, borderRadius: 8 },
});
