# Kelime Zinciri

**Hazır APK:** [`release/kelime-zinciri-v1.1.0.apk`](release/kelime-zinciri-v1.1.0.apk)

```bash
adb install release/kelime-zinciri-v1.1.0.apk
```

Türkçe, tek oyunculu, internetsiz çalışan kelime tahmin oyunu. Her tur **9 kelimelik bir zincir**:
4, 5 ve 6 harfliden üçer kelime, kısadan uzuna. Her kelime için 6 tahmin hakkı.

![Ana ekran, oyun, sonuç ve koyu tema](docs/ekranlar.png)

## Telefona kurma

1.1.0, 1.0.0'ın üstüne verileriniz silinmeden kurulur (aynı imza).

**Bilgisayar olmadan:**

1. `release/kelime-zinciri-v1.1.0.apk` dosyasını telefona gönderin (GitHub'da dosyayı açıp **Download**,
   ya da e-posta / Drive / USB kablo).
2. Telefonda **Dosyalar** uygulamasında APK'ya dokunun.
3. "Bilinmeyen uygulamaları yükle" izni sorulursa o uygulama (Dosyalar/Chrome) için izin verin.
4. **Yükle**'ye dokunun. Uygulama "Kelime Zinciri" adıyla açılır.

**adb ile:** telefonda Geliştirici seçenekleri → USB hata ayıklama açık, kabloyla bağlayın:

```bash
adb install -r release/kelime-zinciri-v1.1.0.apk
```

APK 43 MB, `arm64-v8a` ve `armeabi-v7a` işlemcili telefonlar içindir (son 10 yılın Android telefonlarının tamamı).
Debug anahtarıyla imzalıdır: telefona kurulur, Play Store'a yüklenemez.

APK'yı GitHub Actions (`.github/workflows/kelime-zinciri-android.yml`) her kod değişikliğinde yeniden derler,
**kelime-zinciri-apk** artifact'ı olarak yükler ve 50 MB altındaysa bu klasöre commit'ler.

## Nasıl oynanır

- Kelimeyi ekrandaki klavyeyle yazıp **↵** ile gönderin (alt satırın solunda; **⌫** sağ ucunda). Cihaz klavyesi hiç açılmaz.
- Kelimede olmadığı anlaşılan harflerin tuşu silikleşir ve üstü çizilir; yeşil/sarı harfler tuşta renkli kalır.
- **Yeşil ▲** harf doğru yerde, **sarı △** kelimede var ama başka yerde, **gri** yok.
  Renk körlüğü modunda yeşil → mavi, sarı → turuncu; köşe işaretleri her modda görünür.
- Çift harf kuralı klasik Wordle'daki gibi: `KALEM` için `KELLE` → K yeşil, E sarı, L yeşil, L gri, E gri.
- Listede olmayan kelime: kutular sallanır, **hak harcanmaz**. Eksik harfli tahmin gönderilemez.
- Can yok: haklar bitince doğru cevap 2 sn gösterilir, sıradaki kelimeye geçilir. Tur daima 9. kelimede biter.
- **Günlük tur:** aynı gün her cihazda aynı 9 kelime (tarih → mulberry32). Bitince o gün tekrar oynanmaz;
  yarım kalırsa kaldığı yerden devam eder. Seri (streak) günlük turu bitirdiğiniz her gün artar.
- **Serbest oyun:** sınırsız, rastgele; seriyi ve günlük istatistiği etkilemez.

### Puan

Bulunan kelime: `(10 + kalan hak × 5 + süreli modda kalan saniye) × çarpan` — 4 harf ×1, 5 harf ×1,25,
6 harf ×1,5. Kaçırılan kelime 0 puan. Sabitler: `src/game/scoring.ts`.

### Süre (Ayarlar → Zorluk)

| Mod | 4 harf | 5 harf | 6 harf |
| --- | --- | --- | --- |
| Süresiz (varsayılan) | — | — | — |
| Süreli – Rahat | 30 sn | 45 sn | 60 sn |
| Süreli – Zorlu | 20 sn | 30 sn | 40 sn |

Süre her tahmin için baştan başlar. Dolarsa satır boş ve gri işaretlenir, bir hak düşer. Son 10 saniyede çubuk
kırmızı, son 5 saniyede hafif titreşim. Uygulama arka plandayken süre durur. Süreli ve süresiz istatistikler ayrı.

## Geliştirme

```bash
npm ci
npm run words      # kelime listelerini kaynak sözlüklerden üret (scripts/build-wordlists.ts)
npm test           # 70 birim testi (Vitest)
npm run typecheck  # TypeScript strict
npm run lint       # ESLint (toUpperCase/toLowerCase/localeCompare/TextInput yasak)
npm run web        # tarayıcıda dene
npm run apk        # yerel APK: JDK 17 + Android SDK/NDK gerekir → release/
```

EAS ile (Android SDK kurmadan): `npm i -g eas-cli && eas login && eas build -p android --profile preview`,
inen `.apk`'yı `release/` içine koyun.

### Kelime havuzu

`scripts/build-wordlists.ts`, Zemberek-NLP sözlüğü (Apache 2.0) ve FrequencyWords `tr_50k` (MIT kod,
CC BY-SA 4.0 içerik) dosyalarından iki liste üretir. Kaynaklar `scripts/sources/` içinde.

| Harf | Cevap havuzu (freq ≥ 500) | Kabul havuzu | Cevapta mastar |
| --- | --- | --- | --- |
| 4 | 703 | 3.380 | 1 (%0,1) |
| 5 | 1.330 | 7.690 | 21 (%1,6) |
| 6 | 890 | 9.211 | 78 (%8,8) |
| **Toplam** | **2.923** | **20.281** | |

Eşikler betiğin başında tek sabit (`ANSWER_MIN_FREQ`, `MAX_INFINITIVE_RATIO`…). Argo/kaba kelimeler
`assets/words/blocklist.txt` ile iki havuzdan da çıkarılır.

### Kelime listesi güncellemesi (arka planda, otomatik)

Oyun internetsiz tam çalışır. İnternet olduğunda uygulama açılışta ve öne her gelişte (en fazla günde bir kez)
`online/wordlist/version.json` dosyasını sessizce kontrol eder; ayarlarda bir şey yapmak gerekmez.

- Yeni liste yayınlamak: `assets/words/blocklist.txt` veya eşikleri değiştirip `npm run words` çalıştırın. İçerik
  değiştiyse liste sürümü bir artar; `assets/words/` ve `online/wordlist/` birlikte güncellenir. Commit'leyip
  `main` dalına alın.
- Uygulama sha256'yı doğrular; tutmazsa veya tek satır bile geçersizse dosyanın tamamı reddedilir. Yarım tur varken
  yeni liste devreye alınmaz, tur bitince uygulanır.
- Varsayılan adres `raw.githubusercontent.com/psmemin1-cell/games/main/kelime-zinciri/online/wordlist/`.
  **Bu adres yalnızca depo herkese açıksa çalışır.** Depo gizliyken istek sessizce başarısız olur ve gömülü liste
  kullanılır. Başka bir yerde yayınlamak için `scripts/build-wordlists.ts` içindeki `PUBLISH_BASE_URL`'i ve
  derlemede `KZ_WORDLIST_VERSION_URL`'i değiştirin.
- İsteğe bağlı günlük kelimeler: `KZ_DAILY_BASE_URL` verilirse `<url>/daily/YYYY-MM-DD.json` 2 sn denenir
  (biçim: `{ "date", "listVersion", "words": { "4": [3], "5": [3], "6": [3] } }`), olmazsa yerel seed kullanılır.

### Proje yapısı

```
app/            ekranlar (expo-router): ana, oyun, istatistik, ayarlar, lisanslar
src/game/       motor (renklendirme, tur akışı), puan, günlük seed, süre, istatistik, paylaşım
src/words/      Türkçe harf işlemleri, liste yükleyici/doğrulayıcı, sha256, TDK anlam sorgusu
src/store/      Zustand depoları, AsyncStorage kalıcılığı, şema geçişleri
src/ui/         Board, Tile, Keyboard, Key, TimerBar, RoundHeader, ResultSheet…
src/theme/      tüm renkler (colors.ts)
assets/words/   answers.json, allowed.json, version.json, blocklist.txt
scripts/        build-wordlists.ts, build-apk.mjs, sources/
tests/          birim testleri
```

Kararlar: [DECISIONS.md](DECISIONS.md) · Lisanslar: [LICENSES.md](LICENSES.md)

"Wordle" The New York Times'ın markasıdır; bu oyunla bağı yoktur.
