# Kelime Zinciri

**Hazır APK:** [`release/kelime-zinciri-v1.0.0.apk`](release/kelime-zinciri-v1.0.0.apk)

```bash
adb install release/kelime-zinciri-v1.0.0.apk
```

Türkçe, tek oyunculu, internetsiz çalışan kelime tahmin oyunu. Her tur **9 kelimelik bir zincir**:
4, 5 ve 6 harfliden üçer kelime, kısadan uzuna. Tahmin hakkı harf sayısı kadar.

![Ana ekran, oyun, sonuç ve koyu tema](docs/ekranlar.png)

## Telefona kurma

**Bilgisayar olmadan:**

1. `release/kelime-zinciri-v1.0.0.apk` dosyasını telefona gönderin (GitHub'da dosyayı açıp **Download**,
   ya da e-posta / Drive / USB kablo).
2. Telefonda **Dosyalar** uygulamasında APK'ya dokunun.
3. "Bilinmeyen uygulamaları yükle" izni sorulursa o uygulama (Dosyalar/Chrome) için izin verin.
4. **Yükle**'ye dokunun. Uygulama "Kelime Zinciri" adıyla açılır.

**adb ile:** telefonda Geliştirici seçenekleri → USB hata ayıklama açık, kabloyla bağlayın:

```bash
adb install -r release/kelime-zinciri-v1.0.0.apk
```

APK 43 MB, `arm64-v8a` ve `armeabi-v7a` işlemcili telefonlar içindir (son 10 yılın Android telefonlarının tamamı).
Debug anahtarıyla imzalıdır: telefona kurulur, Play Store'a yüklenemez.

APK'yı GitHub Actions (`.github/workflows/kelime-zinciri-android.yml`) her kod değişikliğinde yeniden derler,
**kelime-zinciri-apk** artifact'ı olarak yükler ve 50 MB altındaysa bu klasöre commit'ler.

## Nasıl oynanır

- Kelimeyi ekrandaki klavyeyle yazıp **↵** ile gönderin. Cihaz klavyesi hiç açılmaz.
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
npm test           # 68 birim testi (Vitest)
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

### Online güncelleme (isteğe bağlı)

Oyun internetsiz tam çalışır. Statik bir sunucu kullanmak için derlemede iki ortam değişkeni verin:

```bash
KZ_DAILY_BASE_URL=https://ornek.github.io/kz \
KZ_WORDLIST_VERSION_URL=https://ornek.github.io/kz/wordlist/version.json npm run apk
```

- `<KZ_DAILY_BASE_URL>/daily/2026-11-28.json` → `{ "date": "2026-11-28", "listVersion": 7, "words": { "4": [..3..], "5": [..3..], "6": [..3..] } }`
  Tur başlarken 2 sn denenir, olmazsa yerel seed kullanılır. Seçilen kelimeler o günün kaydına çivilenir.
- `version.json` → `{ "version": 7, "updatedAt": "2026-11-20", "answersUrl": "…", "allowedUrl": "…", "sha256": { "answers": "…", "allowed": "…" } }`
  Günde en fazla bir kez kontrol edilir. sha256 tutmazsa veya tek satır bile geçersizse dosyanın tamamı reddedilir.
  Yarım tur varken yeni liste devreye alınmaz. `npm run words` sha256 değerlerini yazdırır.

Boş bırakılırsa (varsayılan) online kısım tamamen kapalıdır.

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
